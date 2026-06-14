/* eslint-disable no-console */
import axios from "axios";
import { Database } from "bun:sqlite";
import fs from "node:fs";

const PROVINCES_URL =
  "https://emsifa.github.io/api-wilayah-indonesia/api/provinces.json";
const REGENCY_COORDS_URL =
  "https://raw.githubusercontent.com/yusufsyaifudin/wilayah-indonesia/master/data/list_of_area/regencies.json";
const DISTRICT_COORDS_URL =
  "https://raw.githubusercontent.com/yusufsyaifudin/wilayah-indonesia/master/data/list_of_area/districts.json";
const POSTAL_DATA_URL =
  "https://raw.githubusercontent.com/LintangWisesa/Ujian_Fundamental_JCDS08/master/data/kodepos.json";

const DB_PATH = "datawilayah/indonesia_addr.db";

interface ProvinceEntry {
  id: string;
  name: string;
}

interface RegencyCoord {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface DistrictCoord {
  name: string;
  regency_id: string;
  latitude: number;
  longitude: number;
  id: string;
}

interface PostalEntry {
  city: string;
  sub_district: string;
  urban: string;
  postal_code: string;
}

async function run() {
  console.log("🚀 Starting Deep Sync with Official Data...");

  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
  const db = new Database(DB_PATH);

  db.run(`
        CREATE TABLE addresses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            province TEXT,
            city TEXT,
            city_code TEXT,
            district TEXT,
            district_code TEXT,
            village TEXT,
            postal_code TEXT,
            latitude REAL,
            longitude REAL,
            level TEXT
        )
    `);

  const insert = db.prepare(`
        INSERT INTO addresses (province, city, city_code, district, district_code, village, postal_code, latitude, longitude, level) 
        VALUES ($province, $city, $city_code, $district, $district_code, $village, $postal_code, $lat, $lng, $level)
    `);

  // 1. Fetch Provinces
  console.log("  - Fetching Provinces...");
  const provs = (await axios.get(PROVINCES_URL)).data as ProvinceEntry[];

  // 2. Fetch Coordinates
  console.log("  - Fetching Regency & District Coordinates...");
  const regencyCoords = (await axios.get(REGENCY_COORDS_URL))
    .data as RegencyCoord[];
  const districtCoords = (await axios.get(DISTRICT_COORDS_URL))
    .data as DistrictCoord[];

  // 3. Fetch Postal Data (Legacy but useful for mapping)
  console.log("  - Fetching Postal Data...");
  const postalData = (await axios.get(POSTAL_DATA_URL)).data as Record<
    string,
    PostalEntry[]
  >;

  const transaction = db.transaction(() => {
    for (const prov of provs) {
      console.log(`    Processing ${prov.name}...`);
      const provEntries = postalData[prov.id] || [];

      for (const entry of provEntries) {
        // Find best coordinate
        let lat: number | null = null;
        let lng: number | null = null;
        let level = "none";
        let officialCityName = entry.city;
        let cityCode: string | null = null;
        let districtCode: string | null = null;

        // Try District Match
        const dCoord = districtCoords.find(
          (c) =>
            c.name === entry.sub_district && c.regency_id.startsWith(prov.id),
        );

        if (dCoord) {
          lat = dCoord.latitude;
          lng = dCoord.longitude;
          level = "district";
          districtCode = dCoord.id;
          cityCode = dCoord.regency_id;

          // Match with official regency/city name
          const rCoord = regencyCoords.find((c) => c.id === dCoord.regency_id);
          if (rCoord) {
            officialCityName = rCoord.name;
          }
        } else {
          // Try Regency Match
          const rCoord = regencyCoords.find((c) =>
            entry.city.includes(
              c.name.replace("KABUPATEN ", "").replace("KOTA ", ""),
            ),
          );
          if (rCoord) {
            lat = rCoord.latitude;
            lng = rCoord.longitude;
            level = "regency";
            officialCityName = rCoord.name;
            cityCode = rCoord.id;
          }
        }

        insert.run({
          $province: prov.name,
          $city: officialCityName,
          $city_code: cityCode,
          $district: entry.sub_district,
          $district_code: districtCode,
          $village: entry.urban,
          $postal_code: entry.postal_code,
          $lat: lat,
          $lng: lng,
          $level: level,
        });
      }
    }
  });

  transaction();

  console.log("⚡ Creating Indexes...");
  db.run("CREATE INDEX idx_search ON addresses(village, district, city)");

  console.log("✨ Data Sync Complete!");
  db.close();
}

run().catch(console.error);
