import { Hono } from "hono";
import { Database } from "bun:sqlite";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { logger } from "hono/logger";

const app = new Hono();
const db = new Database("datawilayah/indonesia_addr.db");

app.use("*", cors());
app.use("*", logger());

// --- API Endpoints ---

app.get("/health", (c) =>
  c.json({ status: "ok", time: new Date().toISOString() }),
);

app.get("/api/provinces", (c) => {
  const data = db
    .prepare("SELECT DISTINCT province as name FROM addresses ORDER BY name")
    .all();
  return c.json(data);
});

app.get("/api/cities", (c) => {
  const province = c.req.query("province");
  const query = province
    ? db
        .prepare(
          "SELECT city as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE province = ? GROUP BY city ORDER BY name",
        )
        .all(province)
    : db
        .prepare(
          "SELECT city as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses GROUP BY city ORDER BY name",
        )
        .all();
  return c.json(query);
});

app.get("/api/districts", (c) => {
  const city = c.req.query("city");
  const province = c.req.query("province");
  if (!city) return c.json({ error: "City query param required" }, 400);

  let query;
  if (province) {
    query = db
      .prepare(
        "SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? AND province = ? GROUP BY district ORDER BY name",
      )
      .all(city, province);
  } else {
    query = db
      .prepare(
        "SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? GROUP BY district ORDER BY name",
      )
      .all(city);
  }
  return c.json(query);
});

app.get("/api/villages", (c) => {
  const district = c.req.query("district");
  const city = c.req.query("city");
  if (!district) return c.json({ error: "District query param required" }, 400);

  let query;
  if (city) {
    query = db
      .prepare(
        "SELECT village as name, postal_code, latitude as lat, longitude as lng, city, province, district FROM addresses WHERE district = ? AND city = ? ORDER BY name",
      )
      .all(district, city);
  } else {
    query = db
      .prepare(
        "SELECT village as name, postal_code, latitude as lat, longitude as lng, city, province, district FROM addresses WHERE district = ? ORDER BY name",
      )
      .all(district);
  }
  return c.json(query);
});

app.get("/api/search", (c) => {
  const q = c.req.query("q");
  if (!q || q.length < 3)
    return c.json({ error: "Search query must be at least 3 chars" }, 400);

  const results = db
    .prepare(`
        SELECT * FROM addresses 
        WHERE village LIKE ? OR city LIKE ? OR district LIKE ? 
        LIMIT 20
    `)
    .all(`%${q}%`, `%${q}%`, `%${q}%`);

  return c.json(results);
});

interface CountResult {
  count: number;
}

app.get("/api/stats", (c) => {
  const province = c.req.query("province");
  if (province) {
    const cities = db
      .prepare(
        "SELECT COUNT(DISTINCT city) as count FROM addresses WHERE province = ?",
      )
      .get(province) as CountResult;
    const districts = db
      .prepare(
        "SELECT COUNT(DISTINCT district) as count FROM addresses WHERE province = ?",
      )
      .get(province) as CountResult;
    const villages = db
      .prepare("SELECT COUNT(*) as count FROM addresses WHERE province = ?")
      .get(province) as CountResult;
    return c.json({
      cities: cities.count,
      districts: districts.count,
      villages: villages.count,
    });
  }
  const total = db
    .prepare("SELECT COUNT(*) as count FROM addresses")
    .get() as CountResult;
  return c.json({ total: total.count });
});

app.get("/api/nearby", (c) => {
  const lat = parseFloat(c.req.query("lat") || "");
  const lng = parseFloat(c.req.query("lng") || "");
  if (isNaN(lat) || isNaN(lng))
    return c.json({ error: "Lat and Lng required" }, 400);

  const results = db
    .prepare(`
        SELECT *, 
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance 
        FROM addresses 
        WHERE latitude IS NOT NULL 
        ORDER BY distance 
        LIMIT 10
    `)
    .all(lat, lng, lat);

  return c.json(results);
});

app.get("/api/geojson/provinces", async (c) => {
  try {
    const res = await fetch(
      "https://raw.githubusercontent.com/superpikar/indonesia-geojson/master/indonesia-province.json",
    );
    if (!res.ok) throw new Error("Failed to fetch GeoJSON");
    return c.json(await res.json());
  } catch (_err) {
    return c.json({ error: "Could not load map data" }, 500);
  }
});

app.get("/api/docs", (c) => {
  return c.html(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>IndoMap Pro API Playground</title>
            <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fira+Code:wght@400;500&display=swap" rel="stylesheet">
            <style>
                :root {
                    --primary: #c0392b;
                    --dark: #0f172a;
                    --bg: #f8fafc;
                    --card: #ffffff;
                    --border: #e2e8f0;
                    --text: #1e293b;
                    --muted: #64748b;
                }
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { font-family: 'Plus Jakarta Sans', sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
                header { background: var(--dark); color: white; padding: 3rem 2rem; text-align: center; }
                header h1 { font-size: 2.5rem; font-weight: 800; margin-bottom: 0.5rem; }
                header p { opacity: 0.8; font-size: 1.1rem; }
                .container { max-width: 1100px; margin: -2rem auto 4rem; padding: 0 1.5rem; }
                .card { background: var(--card); border-radius: 16px; border: 1px solid var(--border); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); margin-bottom: 2rem; overflow: hidden; }
                .card-header { padding: 1.5rem; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; }
                .method { background: #10b981; color: white; padding: 0.25rem 0.75rem; border-radius: 6px; font-weight: 800; font-size: 0.8rem; margin-right: 1rem; }
                .endpoint { font-family: 'Fira Code', monospace; font-weight: 600; color: var(--dark); flex: 1; }
                .card-body { padding: 1.5rem; }
                .desc { margin-bottom: 1.5rem; color: var(--muted); }
                .params-title { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; color: var(--muted); margin-bottom: 0.75rem; }
                .param { display: flex; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9; }
                .param-name { font-family: 'Fira Code', monospace; font-weight: 600; width: 120px; color: var(--primary); }
                .param-desc { flex: 1; font-size: 0.9rem; }
                .playground { background: #f1f5f9; padding: 1.5rem; border-radius: 12px; margin-top: 1.5rem; }
                .play-header { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
                input { flex: 1; padding: 0.75rem; border: 1px solid var(--border); border-radius: 8px; font-family: 'Fira Code', monospace; font-size: 0.9rem; }
                button { background: var(--dark); color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 8px; font-weight: 700; cursor: pointer; transition: 0.2s; }
                button:hover { opacity: 0.9; transform: translateY(-1px); }
                .response { background: #1e293b; color: #f8fafc; padding: 1rem; border-radius: 8px; margin-top: 1rem; font-family: 'Fira Code', monospace; font-size: 0.85rem; max-height: 300px; overflow: auto; display: none; }
                .response.active { display: block; }
                pre { white-space: pre-wrap; word-break: break-all; }
            </style>
        </head>
        <body>
            <header>
                <h1>🇮🇩 IndoMap Pro API Playground</h1>
                <p>Dokumentasi API Administrasi Wilayah Indonesia Tercepat & Interaktif</p>
            </header>
            <div class="container">
                <!-- Getting Started -->
                <div class="card">
                    <div class="card-body">
                        <h2 style="margin-bottom:1rem">🚀 Memulai Cepat</h2>
                        <p class="desc">IndoMap Pro menyediakan akses data wilayah hingga tingkat desa dengan latensi ultra-rendah. Gunakan endpoint di bawah untuk membangun fitur pencarian alamat atau pemetaan wilayah.</p>
                        <ul style="margin-left:1.5rem; color:var(--muted); font-size:0.95rem">
                            <li><strong>Base URL:</strong> <code>/api</code></li>
                            <li><strong>Format:</strong> Selalu mengembalikan JSON</li>
                            <li><strong>CORS:</strong> Diizinkan untuk semua origin (*)</li>
                        </ul>
                    </div>
                </div>

                <!-- Endpoint: Provinces -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/provinces</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Mengambil daftar seluruh provinsi di Indonesia secara alfabetis.</p>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" value="/api/provinces" readonly>
                                <button onclick="tryIt('/api/provinces', 'res-prov')">Coba Sekarang</button>
                            </div>
                            <div id="res-prov" class="response"></div>
                        </div>
                    </div>
                </div>

                <!-- Endpoint: Cities -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/cities</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Mengambil daftar kota atau kabupaten. Bisa difilter berdasarkan nama provinsi.</p>
                        <div class="params-title">Parameter Query</div>
                        <div class="param">
                            <div class="param-name">province</div>
                            <div class="param-desc">Nama provinsi (Opsional). Contoh: SUMATERA SELATAN</div>
                        </div>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" id="in-cities" value="/api/cities?province=SUMATERA SELATAN">
                                <button onclick="tryIt(document.getElementById('in-cities').value, 'res-cities')">Coba Sekarang</button>
                            </div>
                            <div id="res-cities" class="response"></div>
                        </div>
                    </div>
                </div>

                <!-- Endpoint: Districts -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/districts</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Mengambil daftar kecamatan berdasarkan nama kota.</p>
                        <div class="params-title">Parameter Query</div>
                        <div class="param">
                            <div class="param-name">city</div>
                            <div class="param-desc">Nama kota (Wajib).</div>
                        </div>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" id="in-dist" value="/api/districts?city=PALEMBANG">
                                <button onclick="tryIt(document.getElementById('in-dist').value, 'res-dist')">Coba Sekarang</button>
                            </div>
                            <div id="res-dist" class="response"></div>
                        </div>
                    </div>
                </div>

                <!-- Endpoint: Search -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/search</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Pencarian global untuk desa, kecamatan, atau kota. Minimal 3 karakter.</p>
                        <div class="params-title">Parameter Query</div>
                        <div class="param">
                            <div class="param-name">q</div>
                            <div class="param-desc">Kata kunci pencarian (Wajib).</div>
                        </div>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" id="in-search" value="/api/search?q=Palembang">
                                <button onclick="tryIt(document.getElementById('in-search').value, 'res-search')">Coba Sekarang</button>
                            </div>
                            <div id="res-search" class="response"></div>
                        </div>
                    </div>
                </div>

                <!-- Endpoint: Stats -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/stats</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Mengambil statistik jumlah kota, kecamatan, dan desa dalam suatu provinsi.</p>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" id="in-stats" value="/api/stats?province=SUMATERA SELATAN">
                                <button onclick="tryIt(document.getElementById('in-stats').value, 'res-stats')">Coba Sekarang</button>
                            </div>
                            <div id="res-stats" class="response"></div>
                        </div>
                    </div>
                </div>

                <!-- Endpoint: Nearby -->
                <div class="card">
                    <div class="card-header">
                        <span class="method">GET</span>
                        <span class="endpoint">/api/nearby</span>
                    </div>
                    <div class="card-body">
                        <p class="desc">Mencari 10 lokasi terdekat berdasarkan koordinat latitude dan longitude.</p>
                        <div class="params-title">Parameter Query</div>
                        <div class="param">
                            <div class="param-name">lat</div>
                            <div class="param-desc">Latitude. Contoh: -2.990</div>
                        </div>
                        <div class="param">
                            <div class="param-name">lng</div>
                            <div class="param-desc">Longitude. Contoh: 104.756</div>
                        </div>
                        <div class="playground">
                            <div class="play-header">
                                <input type="text" id="in-nearby" value="/api/nearby?lat=-2.990&lng=104.756">
                                <button onclick="tryIt(document.getElementById('in-nearby').value, 'res-nearby')">Coba Sekarang</button>
                            </div>
                            <div id="res-nearby" class="response"></div>
                        </div>
                    </div>
                </div>
            </div>

            <script>
                async function tryIt(url, resId) {
                    const resDiv = document.getElementById(resId);
                    resDiv.classList.add('active');
                    resDiv.innerHTML = 'Memuat...';
                    try {
                        const response = await fetch(url);
                        const data = await response.json();
                        resDiv.innerHTML = '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
                    } catch (err) {
                        resDiv.innerHTML = '<span style="color:#ef4444">Error: ' + err.message + '</span>';
                    }
                }
            </script>
        </body>
        </html>
    `);
});

// --- Static Files ---
app.get("/", serveStatic({ path: "./public/index.html" }));
app.get("/*", serveStatic({ root: "./public" }));

const port = Number(process.env.PORT) || 3000;
const hostname = "0.0.0.0";

if (import.meta.main) {
  // IndoMap Pro is active
}

export default {
  port,
  hostname,
  fetch: app.fetch,
};
