import { expect, test, describe } from "bun:test";
import app from "./api";

interface NameResult {
  name: string;
}

interface VillageResult extends NameResult {
  postal_code: string;
}

describe("Indonesia Address API Tests", () => {
  test("GET /api/provinces should return a list of provinces", async () => {
    const res = await app.fetch(new Request("http://localhost/api/provinces"));
    expect(res.status).toBe(200);
    const data = (await res.json()) as NameResult[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]).toHaveProperty("name");
  });

  test("GET /api/cities should return cities for a province", async () => {
    const res = await app.fetch(
      new Request("http://localhost/api/cities?province=SUMATERA%20SELATAN"),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as NameResult[];
    expect(Array.isArray(data)).toBe(true);
    expect(
      data.some(
        (c) =>
          c.name.toUpperCase() === "PALEMBANG" ||
          c.name.toUpperCase() === "KOTA PALEMBANG",
      ),
    ).toBe(true);
  });

  test("GET /api/districts should return districts for a city", async () => {
    const res = await app.fetch(
      new Request("http://localhost/api/districts?city=PALEMBANG"),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as NameResult[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.some((d) => d.name === "ILIR BARAT I")).toBe(true);
  });

  test("GET /api/villages should return villages for a district", async () => {
    const res = await app.fetch(
      new Request("http://localhost/api/villages?district=ILIR%20BARAT%20I"),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as VillageResult[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.some((v) => v.name === "BUKIT LAMA")).toBe(true);
    expect(data[0]).toHaveProperty("postal_code");
  });

  test("GET /api/search should find locations", async () => {
    const res = await app.fetch(
      new Request("http://localhost/api/search?q=Palembang"),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as unknown[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
  });

  test("GET /api/search with short query should return 400", async () => {
    const res = await app.fetch(
      new Request("http://localhost/api/search?q=pa"),
    );
    expect(res.status).toBe(400);
  });

  test("GET / should serve index.html", async () => {
    const res = await app.fetch(new Request("http://localhost/"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
  });
});
