import { Hono } from 'hono';
import { Database } from 'bun:sqlite';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/bun';

const app = new Hono();
const db = new Database('datawilayah/indonesia_addr.db');

app.use('*', cors());

// --- API Endpoints ---

app.get('/api/provinces', (c) => {
    const data = db.prepare("SELECT DISTINCT province as name FROM addresses ORDER BY name").all();
    return c.json(data);
});

app.get('/api/cities', (c) => {
    const province = c.req.query('province');
    const query = province 
        ? db.prepare("SELECT city as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE province = ? GROUP BY city ORDER BY name").all(province)
        : db.prepare("SELECT city as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses GROUP BY city ORDER BY name").all();
    return c.json(query);
});

app.get('/api/districts', (c) => {
    const city = c.req.query('city');
    const province = c.req.query('province');
    if (!city) return c.json({ error: "City query param required" }, 400);
    
    let query;
    if (province) {
        query = db.prepare("SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? AND province = ? GROUP BY district ORDER BY name").all(city, province);
    } else {
        query = db.prepare("SELECT district as name, AVG(latitude) as lat, AVG(longitude) as lng FROM addresses WHERE city = ? GROUP BY district ORDER BY name").all(city);
    }
    return c.json(query);
});

app.get('/api/villages', (c) => {
    const district = c.req.query('district');
    const city = c.req.query('city');
    if (!district) return c.json({ error: "District query param required" }, 400);
    
    let query;
    if (city) {
        query = db.prepare("SELECT village as name, postal_code, latitude as lat, longitude as lng, city, province, district FROM addresses WHERE district = ? AND city = ? ORDER BY name").all(district, city);
    } else {
        query = db.prepare("SELECT village as name, postal_code, latitude as lat, longitude as lng, city, province, district FROM addresses WHERE district = ? ORDER BY name").all(district);
    }
    return c.json(query);
});

app.get('/api/search', (c) => {
    const q = c.req.query('q');
    if (!q || q.length < 3) return c.json({ error: "Search query must be at least 3 chars" }, 400);
    
    const results = db.prepare(`
        SELECT * FROM addresses 
        WHERE village LIKE ? OR city LIKE ? OR district LIKE ? 
        LIMIT 20
    `).all(`%${q}%`, `%${q}%`, `%${q}%`);
    
    return c.json(results);
});

app.get('/api/stats', (c) => {
    const province = c.req.query('province');
    if (province) {
        const cities = db.prepare("SELECT COUNT(DISTINCT city) as count FROM addresses WHERE province = ?").get(province) as any;
        const districts = db.prepare("SELECT COUNT(DISTINCT district) as count FROM addresses WHERE province = ?").get(province) as any;
        const villages = db.prepare("SELECT COUNT(*) as count FROM addresses WHERE province = ?").get(province) as any;
        return c.json({ cities: cities.count, districts: districts.count, villages: villages.count });
    }
    const total = db.prepare("SELECT COUNT(*) as count FROM addresses").get() as any;
    return c.json({ total: total.count });
});

app.get('/api/nearby', (c) => {
    const lat = parseFloat(c.req.query('lat') || '');
    const lng = parseFloat(c.req.query('lng') || '');
    if (isNaN(lat) || isNaN(lng)) return c.json({ error: "Lat and Lng required" }, 400);

    const results = db.prepare(`
        SELECT *, 
        (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?)) + sin(radians(?)) * sin(radians(latitude)))) AS distance 
        FROM addresses 
        WHERE latitude IS NOT NULL 
        ORDER BY distance 
        LIMIT 10
    `).all(lat, lng, lat);

    return c.json(results);
});

app.get('/api/geojson/provinces', async (c) => {
    const res = await fetch('https://raw.githubusercontent.com/superpikar/indonesia-geojson/master/indonesia-province.json');
    return c.json(await res.json());
});

app.get('/api/docs', (c) => {
    return c.html(`
        <html>
        <head>
            <title>IndoMap Pro API Docs</title>
            <style>
                body{font-family:'Plus Jakarta Sans',sans-serif;max-width:900px;margin:40px auto;line-height:1.6;color:#1e293b;background:#f8fafc;}
                pre{background:#1e293b;color:#f8fafc;padding:1rem;border-radius:8px;overflow-x:auto;}
                code{color:#c0392b;font-weight:bold;}
                h1{color:#c0392b;border-bottom:2px solid #e2e8f0;padding-bottom:10px;}
            </style>
        </head>
        <body>
            <h1>🇮🇩 IndoMap Pro API</h1>
            <h3>Base URL: <code>/api</code></h3>
            <pre>GET /api/provinces</pre>
            <pre>GET /api/cities?province=...</pre>
            <pre>GET /api/districts?city=...&province=...</pre>
            <pre>GET /api/villages?district=...&city=...</pre>
            <pre>GET /api/search?q=...</pre>
            <pre>GET /api/stats?province=...</pre>
        </body>
        </html>
    `);
});

// --- Static Files ---
app.get('/', serveStatic({ path: './public/index.html' }));
app.get('/*', serveStatic({ root: './public' }));

import { networkInterfaces } from 'node:os';

const port = process.env.PORT || 3000;
const hostname = '0.0.0.0';

const nets = networkInterfaces();
const hosts: string[] = [];

for (const name of Object.keys(nets)) {
    for (const net of nets[name]!) {
        if (net.family === 'IPv4') hosts.push(net.address);
    }
}

console.log(`🚀 IndoMap Pro is active at port ${port}`);

export default {
    port,
    hostname,
    fetch: app.fetch,
};
