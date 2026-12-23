import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import express from "express";
import { registerRoutes } from "../server/routes";

let server: Server;
let base: string;

const get = async (path: string) => {
  const res = await fetch(base + path);
  return { status: res.status, headers: res.headers, body: await res.json() };
};

before(async () => {
  const app = express();
  server = createServer(app);
  await registerRoutes(server, app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

test("lists cities and returns one by id", async () => {
  const cities = await get("/api/cities");
  assert.equal(cities.status, 200);
  assert.ok(cities.body.length > 0);

  const one = await get(`/api/cities/${cities.body[0].id}`);
  assert.deepEqual(one.body, cities.body[0]);
});

test("returns 404 for an unknown city and location", async () => {
  assert.equal((await get("/api/cities/nowhere")).status, 404);
  assert.equal((await get("/api/locations/nowhere")).status, 404);
});

test("filters locations by city and category", async () => {
  const all = await get("/api/locations");
  const { cityId, category } = all.body[0];

  const filtered = await get(`/api/locations?cityId=${cityId}&category=${category}`);
  assert.ok(filtered.body.length > 0);
  for (const location of filtered.body) {
    assert.equal(location.cityId, cityId);
    assert.equal(location.category, category);
  }
});

test("search needs both parameters and ignores case", async () => {
  assert.equal((await get("/api/search?cityId=x")).status, 400);
  assert.equal((await get("/api/search?q=fort")).status, 400);

  const { cityId, name } = (await get("/api/locations")).body[0];
  const found = await get(`/api/search?cityId=${cityId}&q=${encodeURIComponent(name.toUpperCase())}`);
  assert.ok(found.body.some((l: { name: string }) => l.name === name));
});

test("rejects a repeated query parameter instead of crashing", async () => {
  assert.equal((await get("/api/locations?cityId=a&cityId=b")).status, 400);
});

// Keep this last: it uses up the shared one-minute allowance.
test("limits a client to 120 requests a minute", async () => {
  const statuses = await Promise.all(
    Array.from({ length: 125 }, async () => (await get("/api/health")).status)
  );
  assert.ok(statuses.includes(429));
});
