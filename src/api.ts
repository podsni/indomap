import { Hono } from "hono";
import { Database } from "bun:sqlite";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { logger } from "hono/logger";
import fs from "node:fs";
import { join } from "node:path";

const app = new Hono();
app.use("*", cors());
app.use("*", logger());
const db = new Database("datawilayah/indonesia_addr.db");

// Multi-tier Cache: In-memory for maximum speed, backed by Disk Cache for persistence
const apiCache = new Map<string, unknown>();
const CACHE_DIR = "datawilayah/geojson_cache";

if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

interface AddressRow {
  id: number;
  province: string;
  city: string;
  district: string;
  village: string;
  postal_code: string;
  latitude: number | null;
  longitude: number | null;
  level: string;
}

interface GeoJSONFeature {
  type: string;
  properties: {
    WADMPR?: string;
    WADMKK?: string;
    WADMKC?: string;
    KABKOT?: string;
    NAME_1?: string;
    name?: string;
    kabupaten?: string;
    village?: string;
    NAMOBJ?: string;
    [key: string]: unknown;
  };
  geometry: unknown;
}

interface GeoJSONCollection {
  type: "FeatureCollection";
  features: GeoJSONFeature[];
  fallback?: boolean;
}

// --- Performance Helper: Cached API ---
async function withCache<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (apiCache.has(key)) {
    return apiCache.get(key) as T;
  }

  // If this is a GeoJSON endpoint, try loading from local disk cache
  if (key.startsWith("geo-")) {
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
    const cachePath = join(CACHE_DIR, safeKey);
    const file = Bun.file(cachePath);
    if (await file.exists()) {
      try {
        const cachedData = (await file.json()) as T;
        apiCache.set(key, cachedData);
        return cachedData;
      } catch {
        // Fall back to fetching and rewriting if corrupted
      }
    }
  }

  const data = await fn();
  apiCache.set(key, data);

  // Write to disk cache for GeoJSON features so server restarts are instant
  if (key.startsWith("geo-")) {
    try {
      const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
      const cachePath = join(CACHE_DIR, safeKey);
      await Bun.write(cachePath, JSON.stringify(data));
    } catch {
      // Fail silently if writing to disk cache fails
    }
  }

  return data;
}

// --- API Endpoints (Optimized) ---

app.get("/health", (c) => c.json({ status: "ok" }));

app.get("/api/provinces", async (c) => {
  const data = await withCache("provinces", async () => {
    return db
      .prepare(
        "SELECT DISTINCT province as name FROM addresses ORDER BY name ASC",
      )
      .all() as { name: string }[];
  });
  return c.json(data);
});

app.get("/api/cities", async (c) => {
  const province = c.req.query("province");
  const cacheKey = `cities-${province || "all"}`;

  const data = await withCache(cacheKey, async () => {
    const sql = province
      ? "SELECT city as name FROM addresses WHERE province = ? GROUP BY city ORDER BY name ASC"
      : "SELECT city as name FROM addresses GROUP BY city ORDER BY name ASC";
    const rawCities = (
      province ? db.prepare(sql).all(province) : db.prepare(sql).all()
    ) as { name: string }[];

    return rawCities.map((city) => {
      const formattedName = city.name
        .toLowerCase()
        .replace(/(^|\s)\S/g, (l) => l.toUpperCase());
      return { name: formattedName, raw: city.name };
    });
  });
  return c.json(data);
});

app.get("/api/districts", async (c) => {
  const cityParam = c.req.query("city");
  if (!cityParam) return c.json({ error: "City required" }, 400);
  const cacheKey = `districts-${cityParam}`;

  const data = await withCache(cacheKey, async () => {
    const cleanName = cityParam.toUpperCase();
    const hasPrefix = /^(KOTA|KABUPATEN|KAB)\s+/i.test(cleanName);

    if (hasPrefix) {
      return db
        .prepare(
          "SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? GROUP BY district ORDER BY name ASC",
        )
        .all(cleanName) as { name: string; lat: number; lng: number }[];
    } else {
      return db
        .prepare(
          "SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? OR city = ? OR city = ? GROUP BY district ORDER BY name ASC",
        )
        .all(cleanName, `KOTA ${cleanName}`, `KABUPATEN ${cleanName}`) as {
        name: string;
        lat: number;
        lng: number;
      }[];
    }
  });
  return c.json(data);
});

app.get("/api/villages", async (c) => {
  const district = c.req.query("district");
  if (!district) return c.json({ error: "District required" }, 400);
  const cacheKey = `villages-${district}`;

  const data = await withCache(cacheKey, async () => {
    return db
      .prepare(
        "SELECT village as name, postal_code, latitude as lat, longitude as lng, city, province, district FROM addresses WHERE district = ? ORDER BY name ASC",
      )
      .all(district) as AddressRow[];
  });
  return c.json(data);
});

// --- High-Performance GeoJSON Engine ---

app.get("/api/geojson/provinces", async (c) => {
  const data = await withCache("geo-provinces", async () => {
    const res = await fetch(
      "https://raw.githubusercontent.com/superpikar/indonesia-geojson/master/indonesia-province.json",
    );
    return (await res.json()) as GeoJSONCollection;
  });
  return c.json(data);
});

app.get("/api/geojson/cities", async (c) => {
  const province = c.req.query("province");
  const data = await withCache("geo-cities-all", async () => {
    const res = await fetch(
      "https://raw.githubusercontent.com/ardian28/GeoJson-Indonesia-38-Provinsi/main/Kabupaten/38%20Provinsi%20Indonesia%20-%20Kabupaten.json",
    );
    return (await res.json()) as GeoJSONCollection;
  });

  if (province) {
    const filtered = data.features.filter(
      (f) =>
        f.properties.WADMPR &&
        f.properties.WADMPR.toUpperCase() === province.toUpperCase(),
    );
    return c.json({ type: "FeatureCollection", features: filtered });
  }
  return c.json(data);
});

app.get("/api/geojson/districts", async (c) => {
  const province = c.req.query("province");
  const city = c.req.query("city");
  if (!province) return c.json({ error: "Province required" }, 400);

  const cacheKey = `geo-districts-${province}`;
  const data = await withCache(cacheKey, async () => {
    const provinceSlug = province.toUpperCase().replace(/\s+/g, "_");
    const url = `https://raw.githubusercontent.com/ardian28/GeoJson-Indonesia-38-Provinsi/master/kecamatan/${provinceSlug}_KECAMATAN.json`;
    const res = await fetch(url);
    if (!res.ok)
      return { type: "FeatureCollection", features: [] } as GeoJSONCollection;
    return (await res.json()) as GeoJSONCollection;
  });

  if (city) {
    const cleanCity = city.toUpperCase();
    const filtered = data.features.filter((f) => {
      const fCity = (
        f.properties.WADMKK ||
        f.properties.KABKOT ||
        f.properties.name ||
        ""
      )
        .toString()
        .toUpperCase();
      return (
        fCity === cleanCity ||
        fCity.replace(/^(KOTA|KABUPATEN|KAB)\s+/i, "") ===
          cleanCity.replace(/^(KOTA|KABUPATEN|KAB)\s+/i, "")
      );
    });
    return c.json({ type: "FeatureCollection", features: filtered });
  }
  return c.json(data);
});

app.get("/api/geojson/villages", async (c) => {
  const province = c.req.query("province");
  const city = c.req.query("city");
  const district = c.req.query("district");
  if (!province || !city || !district)
    return c.json({ error: "Missing parameters" }, 400);

  // 1. Resolve Administrative Codes (Mapping logic)
  const provMap: Record<string, string> = {
    ACEH: "id11_aceh",
    "SUMATERA UTARA": "id12_sumatera_utara",
    "SUMATERA BARAT": "id13_sumatera_barat",
    RIAU: "id14_riau",
    JAMBI: "id15_jambi",
    "SUMATERA SELATAN": "id16_sumatera_selatan",
    BENGKULU: "id17_bengkulu",
    LAMPUNG: "id18_lampung",
    "KEPULAUAN BANGKA BELITUNG": "id19_kepulauan_bangka_belitung",
    "KEPULAUAN RIAU": "id21_kepulauan_riau",
    "DKI JAKARTA": "id31_dki_jakarta",
    "JAWA BARAT": "id32_jawa_barat",
    "JAWA TENGAH": "id33_jawa_tengah",
    "DI YOGYAKARTA": "id34_daerah_istimewa_yogyakarta",
    "JAWA TIMUR": "id35_jawa_timur",
    BANTEN: "id36_banten",
    BALI: "id51_bali",
    "NUSA TENGGARA BARAT": "id52_nusa_tenggara_barat",
    "NUSA TENGGARA TIMUR": "id53_nusa_tenggara_timur",
    "KALIMANTAN BARAT": "id61_kalimantan_barat",
    "KALIMANTAN TENGAH": "id62_kalimantan_tengah",
    "KALIMANTAN SELATAN": "id63_kalimantan_selatan",
    "KALIMANTAN TIMUR": "id64_kalimantan_timur",
    "KALIMANTAN UTARA": "id65_kalimantan_utara",
    "SULAWESI UTARA": "id71_sulawesi_utara",
    "SULAWESI TENGAH": "id72_sulawesi_tengah",
    "SULAWESI SELATAN": "id73_sulawesi_selatan",
    "SULAWESI TENGGARA": "id74_sulawesi_tenggara",
    GORONTALO: "id75_gorontalo",
    "SULAWESI BARAT": "id76_sulawesi_barat",
    MALUKU: "id81_maluku",
    "MALUKU UTARA": "id82_maluku_utara",
    "PAPUA BARAT": "id91_papua_barat",
    PAPUA: "id94_papua",
    "PAPUA SELATAN": "id93_papua_selatan",
    "PAPUA TENGAH": "id91_papua_tengah",
    "PAPUA PEGUNUNGAN": "id95_papua_pegunungan",
    "PAPUA BARAT DAYA": "id96_papua_barat_daya",
  };
  const provCode = provMap[province.toUpperCase()] || "id35_jawa_timur";

  // 2. Query BPS codes from the DB
  const row = db
    .prepare(
      "SELECT city_code, district_code FROM addresses WHERE district = ? AND city = ? LIMIT 1",
    )
    .get(district.toUpperCase(), city.toUpperCase()) as
    | { city_code: string | null; district_code: string | null }
    | undefined;

  if (!row || !row.city_code || !row.district_code) {
    return c.json({ type: "FeatureCollection", features: [], fallback: true });
  }

  // Format city slug: id[city_code]_[clean_city_name_in_lowercase_with_underscores]
  const cleanCity = city
    .toLowerCase()
    .replace(/^(kota|kabupaten)\s+/i, "")
    .trim()
    .replace(/\s+/g, "_");
  const citySlug = `id${row.city_code}_${cleanCity}`;
  const districtCode = `id${row.district_code}`;

  const url = `https://raw.githubusercontent.com/JfrAziz/indonesia-district/master/${provCode}/${citySlug}/${districtCode}_${district.toLowerCase()}.geojson`;

  try {
    const data = await withCache(
      `geo-village-${row.district_code}`,
      async () => {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Not found");
        return (await res.json()) as GeoJSONCollection;
      },
    );
    return c.json(data);
  } catch {
    return c.json({ type: "FeatureCollection", features: [], fallback: true });
  }
});

app.get("/api/search", (c) => {
  const q = c.req.query("q");
  if (!q || q.length < 3) return c.json({ error: "Query too short" }, 400);
  const results = db
    .prepare(
      "SELECT * FROM addresses WHERE village LIKE ? OR city LIKE ? LIMIT 20",
    )
    .all(`${q}%`, `${q}%`) as AddressRow[];
  return c.json(results);
});

app.get("/api/nearby", (c) => {
  const lat = parseFloat(c.req.query("lat") || "0");
  const lng = parseFloat(c.req.query("lng") || "0");
  const results = db
    .prepare(`
    SELECT *, (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance 
    FROM addresses WHERE latitude IS NOT NULL ORDER BY distance LIMIT 10
  `)
    .all(lat, lng, lat) as AddressRow[];
  return c.json(results);
});

app.get("/", serveStatic({ path: "./public/index.html" }));
app.get("/*", serveStatic({ root: "./public" }));

export default { port: 3000, fetch: app.fetch };
