/* eslint-disable no-console */
import fs from "node:fs";

async function generateMapping() {
  console.log("Downloading official data from cahyadsn/wilayah...");
  const response = await fetch(
    "https://raw.githubusercontent.com/cahyadsn/wilayah/master/db/wilayah_level_1_2.sql",
  );
  const sql = await response.text();

  const provinceMap: Record<string, string> = {};
  const cityHierarchy: Record<string, string[]> = {};

  const matches = sql.matchAll(/\('([\d.]+)',\s*'([^']+)',/g);

  const provinces: Record<string, string> = {};
  const rawData: { code: string; name: string }[] = [];

  for (const match of matches) {
    rawData.push({ code: match[1], name: match[2] });
    if (!match[1].includes(".")) {
      provinces[match[1]] = match[2];
      provinceMap[match[2].toUpperCase()] = match[2];
    }
  }

  provinceMap["DKI JAKARTA"] = "DKI Jakarta";
  provinceMap["DI YOGYAKARTA"] = "DI Yogyakarta";

  for (const item of rawData) {
    if (item.code.includes(".")) {
      const name = item.name;
      let standardized = name;

      if (name.startsWith("Kab. "))
        standardized = `Kabupaten ${name.replace("Kab. ", "")}`;

      // Core name for grouping (e.g. MALANG)
      const coreName = name
        .replace(/^(Kab\.\s+|Kota\s+|Administrasi\s+|Kabupaten\s+)/i, "")
        .toUpperCase()
        .trim();

      if (!cityHierarchy[coreName]) cityHierarchy[coreName] = [];
      if (!cityHierarchy[coreName].includes(standardized)) {
        cityHierarchy[coreName].push(standardized);
      }
    }
  }

  const mapping = { provinces: provinceMap, cities: cityHierarchy };
  fs.writeFileSync("public/mapping.json", JSON.stringify(mapping, null, 2));
  console.log("Advanced Hierarchy Mapping refined.");
}

generateMapping();
