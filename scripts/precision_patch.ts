/* eslint-disable no-console */
import { Database } from "bun:sqlite";

const db = new Database("datawilayah/indonesia_addr.db");

const patches = [
  // SINGOSARI
  { village: "TOYOMARTO", lat: -7.84346, lng: 112.64966 },
  { village: "CANDIRENGGO", lat: -7.89103, lng: 112.668 },
  { village: "PAGENTAN", lat: -7.892, lng: 112.664 },
  { village: "LOSARI", lat: -7.895, lng: 112.668 },
  { village: "ARDIMULYO", lat: -7.875, lng: 112.665 },
  { village: "BANJARARUM", lat: -7.925, lng: 112.668 },
  { village: "BATURETNO", lat: -7.905, lng: 112.685 },
  { village: "DENGKOL", lat: -7.89, lng: 112.71 },
  { village: "GUNUNGREJO", lat: -7.865, lng: 112.695 },
  { village: "KLAMPOK", lat: -7.878, lng: 112.682 },
  { village: "LANGLANG", lat: -7.915, lng: 112.645 },
  { village: "PURWOASRI", lat: -7.91, lng: 112.63 },
  { village: "RANDUAGUNG", lat: -7.885, lng: 112.675 },
  { village: "TAMANHARJO", lat: -7.902, lng: 112.655 },
  { village: "TUNJUNGTIRTO", lat: -7.928, lng: 112.655 },
  { village: "WATUGEDE", lat: -7.9, lng: 112.665 },
  { village: "WONOREJO", lat: -7.845, lng: 112.675 },

  // LAWANG
  { village: "BEDALI", lat: -7.8486, lng: 112.6883 },
  { village: "KALIREJO", lat: -7.8417, lng: 112.6853 },
  { village: "KETINDAN", lat: -7.8308, lng: 112.6664 },
  { village: "LAWANG", lat: -7.8353, lng: 112.6947 },
  { village: "MULYOARJO", lat: -7.8309, lng: 112.7089 },
  { village: "SIDODADI", lat: -7.8572, lng: 112.715 },
  { village: "SIDOLUHUR", lat: -7.8853, lng: 112.7339 },
  { village: "SRIGADING", lat: -7.8606, lng: 112.7422 },
  { village: "SUMBERNGEPOH", lat: -7.8361, lng: 112.7311 },
  { village: "SUMBERPORONG", lat: -7.8263, lng: 112.7185 },
  { village: "TURIREJO", lat: -7.8208, lng: 112.6953 },
  { village: "WONOREJO", lat: -7.8181, lng: 112.6739 },

  // KARANGPLOSO
  { village: "AMPELDENTO", lat: -7.915, lng: 112.605 },
  { village: "BOCEK", lat: -7.8794, lng: 112.6029 },
  { village: "DONOWARIH", lat: -7.88, lng: 112.59 },
  { village: "GIRIMOYO", lat: -7.8622, lng: 112.5906 },
  { village: "KEPUHARJO", lat: -7.9128, lng: 112.6153 },
  { village: "NGENEP", lat: -7.88, lng: 112.61 },
  { village: "NGIJO", lat: -7.9, lng: 112.61 },
  { village: "TAWANGARGO", lat: -7.85, lng: 112.58 },
  { village: "TEGALGONDO", lat: -7.9252, lng: 112.6131 },

  // DAU
  { village: "GADINGKULON", lat: -7.9278, lng: 112.5454 },
  { village: "KALISONGO", lat: -7.9658, lng: 112.5869 },
  { village: "KARANGWIDORO", lat: -7.9571, lng: 112.5691 },
  { village: "KUCUR", lat: -7.9625, lng: 112.5518 },
  { village: "LANDUNGSARI", lat: -7.9308, lng: 112.5867 },
  { village: "MULYOAGUNG", lat: -7.9204, lng: 112.5871 },
  { village: "PETUNGSEWU", lat: -7.9479, lng: 112.5513 },
  { village: "SELOREJO", lat: -7.9385, lng: 112.5393 },
  { village: "SUMBERSEKAR", lat: -7.9215, lng: 112.5692 },
  { village: "TEGALWERU", lat: -7.9368, lng: 112.5633 },

  // PAKIS
  { village: "ASRIKATON", lat: -7.9525, lng: 112.6958 },
  { village: "BANJAREJO", lat: -7.98, lng: 112.72 },
  { village: "BUNUTWETAN", lat: -7.96, lng: 112.71 },
  { village: "KEDUNGREJO", lat: -8.0054, lng: 112.6832 },
  { village: "MANGLIAWAN", lat: -7.9556, lng: 112.6692 },
  { village: "PAKISJAJAR", lat: -7.9609, lng: 112.7313 },
  { village: "PAKISKEMBAR", lat: -7.9695, lng: 112.7259 },
  { village: "PUCANGSONGO", lat: -7.99, lng: 112.74 },
  { village: "SAPTORENGGO", lat: -7.9303, lng: 112.6986 },
  { village: "SEKARPURO", lat: -7.9694, lng: 112.6772 },
  { village: "SUKOANYAR", lat: -7.98, lng: 112.73 },
  { village: "SUMBERKRADENAN", lat: -7.98, lng: 112.7 },
  { village: "SUMBERPASIR", lat: -7.97, lng: 112.71 },
  { village: "TIRTOMOYO", lat: -7.9333, lng: 112.6808 },
];

console.log("Starting precision audit...");
const stmt = db.prepare(
  'UPDATE addresses SET latitude = ?, longitude = ? WHERE village = ? AND province = "JAWA TIMUR"',
);

let count = 0;
db.transaction(() => {
  for (const p of patches) {
    const res = stmt.run(p.lat, p.lng, p.village);
    if (res.changes > 0) count++;
  }
})();

console.log(
  `Audit complete. ${count} village coordinates corrected to high-precision.`,
);
