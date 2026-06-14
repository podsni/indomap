import axios from 'axios';
import fs from 'node:fs';
import path from 'node:path';

const DATA_URL = 'https://raw.githubusercontent.com/LintangWisesa/Ujian_Fundamental_JCDS08/master/data/kodepos.json';
const OUTPUT_DIR = 'datawilayah-beta';

interface RawEntry {
    urban: string;
    sub_district: string;
    city: string;
    province_code: string;
    postal_code: string;
}

interface Village {
    name: string;
    postal_code: string;
}

interface District {
    name: string;
    villages: Village[];
}

interface City {
    name: string;
    districts: District[];
}

interface ProvinceData {
    id: string;
    name: string;
    cities: City[];
}

async function run() {
    console.log('Fetching province names...');
    const provRes = await axios.get<{ id: string; name: string }[]>('https://emsifa.github.io/api-wilayah-indonesia/api/provinces.json');
    const provinceNames = provRes.data.reduce((acc, p) => ({ ...acc, [p.id]: p.name }), {
        "92": "PAPUA BARAT DAYA",
        "93": "PAPUA SELATAN",
        "95": "PAPUA TENGAH",
        "96": "PAPUA PEGUNUNGAN"
    } as Record<string, string>);

    console.log('Downloading postal code data (this may take a while)...');
    const response = await axios.get<Record<string, RawEntry[]>>(DATA_URL);
    const rawData = response.data;

    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR);
    }

    const provinceList: { id: string; name: string; file: string }[] = [];

    for (const [provCode, entries] of Object.entries(rawData)) {
        const provinceName = provinceNames[provCode] || `PROVINCE_${provCode}`;
        const fileName = `${provinceName.replace(/\s+/g, '_').toLowerCase()}.json`;
        
        provinceList.push({ id: provCode, name: provinceName, file: fileName });

        const provinceData: ProvinceData = {
            id: provCode,
            name: provinceName,
            cities: []
        };

        // Group by City
        const cityMap: Record<string, Record<string, Village[]>> = {};

        for (const entry of entries) {
            if (!cityMap[entry.city]) {
                cityMap[entry.city] = {};
            }
            if (!cityMap[entry.city][entry.sub_district]) {
                cityMap[entry.city][entry.sub_district] = [];
            }
            cityMap[entry.city][entry.sub_district].push({
                name: entry.urban,
                postal_code: entry.postal_code
            });
        }

        // Convert Map to hierarchical structure
        for (const [cityName, districts] of Object.entries(cityMap)) {
            const cityObj: City = {
                name: cityName,
                districts: []
            };

            for (const [districtName, villages] of Object.entries(districts)) {
                cityObj.districts.push({
                    name: districtName,
                    villages: villages.sort((a, b) => a.name.localeCompare(b.name))
                });
            }

            cityObj.districts.sort((a, b) => a.name.localeCompare(b.name));
            provinceData.cities.push(cityObj);
        }

        provinceData.cities.sort((a, b) => a.name.localeCompare(b.name));

        fs.writeFileSync(
            path.join(OUTPUT_DIR, fileName),
            JSON.stringify(provinceData, null, 2)
        );

        console.log(`✓ Processed ${provinceName} (${provinceData.cities.length} cities)`);
    }

    fs.writeFileSync(
        path.join(OUTPUT_DIR, 'index.json'),
        JSON.stringify(provinceList.sort((a, b) => a.name.localeCompare(b.name)), null, 2)
    );

    console.log('\nSuccess! Data structured hierarchically in "datawilayah-beta".');
}

run().catch(console.error);
