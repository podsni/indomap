import axios from 'axios';
import fs from 'node:fs';
import path from 'node:path';

const DATA_URL = 'https://raw.githubusercontent.com/LintangWisesa/Ujian_Fundamental_JCDS08/master/data/kodepos.json';
const OUTPUT_DIR = 'datawilayah';

interface RawEntry {
    urban: string;
    sub_district: string;
    city: string;
    province_code: string;
    postal_code: string;
}

async function run() {
    console.log('Downloading province names...');
    const provRes = await axios.get<{ id: string; name: string }[]>('https://emsifa.github.io/api-wilayah-indonesia/api/provinces.json');
    const provinceMap = provRes.data.reduce((acc, p) => ({ ...acc, [p.id]: p.name }), {
        "92": "PAPUA BARAT DAYA",
        "93": "PAPUA SELATAN",
        "95": "PAPUA TENGAH",
        "96": "PAPUA PEGUNUNGAN"
    } as Record<string, string>);

    console.log('Downloading postal code data...');
    const response = await axios.get<Record<string, RawEntry[]>>(DATA_URL);
    const data = response.data;

    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR);
    }

    const provinces: { id: string; name: string }[] = [];
    const allData: any[] = [];

    for (const [code, entries] of Object.entries(data)) {
        const provinceName = provinceMap[code] || `PROVINCE_${code}`;
        provinces.push({ id: code, name: provinceName });

        const provinceDir = path.join(OUTPUT_DIR, provinceName.replace(/\s+/g, '_').toLowerCase());
        if (!fs.existsSync(provinceDir)) {
            fs.mkdirSync(provinceDir);
        }

        // Group by city
        const cityGroups: Record<string, RawEntry[]> = {};
        for (const entry of entries) {
            if (!cityGroups[entry.city]) {
                cityGroups[entry.city] = [];
            }
            cityGroups[entry.city].push(entry);
            
            // For the user example format
            allData.push({
                alamat_1: "",
                alamat_2: "",
                kota_kabupaten: entry.city,
                provinsi: provinceName,
                kecamatan: entry.sub_district,
                kelurahan_desa: entry.urban,
                kode_pos: entry.postal_code,
                negara: "Indonesia"
            });
        }

        for (const [cityName, cityEntries] of Object.entries(cityGroups)) {
            const sanitizedCityName = cityName
                .replace(/\//g, '-') // Replace slashes with hyphens
                .replace(/\s+/g, '_')
                .replace(/[^\w-]/g, '') // Remove any other non-word chars
                .toLowerCase();
            const cityFile = path.join(provinceDir, `${sanitizedCityName}.json`);
            
            const structuredCityData = cityEntries.map(e => ({
                kecamatan: e.sub_district,
                kelurahan_desa: e.urban,
                kode_pos: e.postal_code
            }));

            fs.writeFileSync(cityFile, JSON.stringify(structuredCityData, null, 2));
        }

        console.log(`Processed ${provinceName}`);
    }

    fs.writeFileSync(path.join(OUTPUT_DIR, 'provinces.json'), JSON.stringify(provinces, null, 2));
    
    // Also create a sample of the first 100 entries in the requested format
    fs.writeFileSync(path.join(OUTPUT_DIR, 'sample_addresses.json'), JSON.stringify(allData.slice(0, 100), null, 2));

    console.log('Data processing complete.');
}

run().catch(console.error);
