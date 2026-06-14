import axios from 'axios';
import { Database } from 'bun:sqlite';
import fs from 'node:fs';

const PROVINCES_URL = 'https://emsifa.github.io/api-wilayah-indonesia/api/provinces.json';
const REGENCY_COORDS_URL = 'https://raw.githubusercontent.com/yusufsyaifudin/wilayah-indonesia/master/data/list_of_area/regencies.json';
const DISTRICT_COORDS_URL = 'https://raw.githubusercontent.com/yusufsyaifudin/wilayah-indonesia/master/data/list_of_area/districts.json';
const POSTAL_DATA_URL = 'https://raw.githubusercontent.com/LintangWisesa/Ujian_Fundamental_JCDS08/master/data/kodepos.json';

const DB_PATH = 'datawilayah/indonesia_addr.db';

async function run() {
    console.log('🚀 Starting Deep Sync with Official Data...');
    
    if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
    const db = new Database(DB_PATH);

    db.run(`
        CREATE TABLE addresses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            province TEXT,
            city TEXT,
            district TEXT,
            village TEXT,
            postal_code TEXT,
            latitude REAL,
            longitude REAL,
            level TEXT
        )
    `);

    const insert = db.prepare(`
        INSERT INTO addresses (province, city, district, village, postal_code, latitude, longitude, level) 
        VALUES ($province, $city, $district, $village, $postal_code, $lat, $lng, $level)
    `);

    // 1. Fetch Provinces
    console.log('  - Fetching Provinces...');
    const provs = (await axios.get(PROVINCES_URL)).data;

    // 2. Fetch Coordinates
    console.log('  - Fetching Regency & District Coordinates...');
    const regencyCoords = (await axios.get(REGENCY_COORDS_URL)).data;
    const districtCoords = (await axios.get(DISTRICT_COORDS_URL)).data;

    // 3. Fetch Postal Data (Legacy but useful for mapping)
    console.log('  - Fetching Postal Data...');
    const postalData = (await axios.get(POSTAL_DATA_URL)).data;

    const transaction = db.transaction(() => {
        for (const prov of provs) {
            console.log(`    Processing ${prov.name}...`);
            const provEntries = postalData[prov.id] || [];
            
            for (const entry of provEntries) {
                // Find best coordinate
                let lat = null;
                let lng = null;
                let level = 'none';

                // Try District Match
                const dCoord = districtCoords.find((c: any) => 
                    c.name === entry.sub_district && c.regency_id.startsWith(prov.id)
                );
                
                if (dCoord) {
                    lat = dCoord.latitude;
                    lng = dCoord.longitude;
                    level = 'district';
                } else {
                    // Try Regency Match
                    const rCoord = regencyCoords.find((c: any) => 
                        entry.city.includes(c.name.replace('KABUPATEN ', '').replace('KOTA ', ''))
                    );
                    if (rCoord) {
                        lat = rCoord.latitude;
                        lng = rCoord.longitude;
                        level = 'regency';
                    }
                }

                insert.run({
                    $province: prov.name,
                    $city: entry.city,
                    $district: entry.sub_district,
                    $village: entry.urban,
                    $postal_code: entry.postal_code,
                    $lat: lat,
                    $lng: lng,
                    $level: level
                });
            }
        }
    });

    transaction();
    
    console.log('⚡ Creating Indexes...');
    db.run("CREATE INDEX idx_search ON addresses(village, district, city)");
    
    console.log('✨ Data Sync Complete!');
    db.close();
}

run().catch(console.error);
