import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { isExternalLocation, searchExternalPlaces } from "../client/src/lib/discovery";
import { escapeHtml, initialOf } from "../client/src/lib/utils";
import { MemStorage } from "../server/storage";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const stubFetch = (body: unknown, status = 200) => {
  const urls: string[] = [];
  globalThis.fetch = async (input) => {
    urls.push(String(input));
    return new Response(JSON.stringify(body), { status });
  };
  return urls;
};

test("escapeHtml neutralises markup in place names", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('1')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;"
  );
  assert.equal(escapeHtml(null), "");
});

test("initialOf copes with empty names", () => {
  assert.equal(initialOf("  amber fort"), "A");
  assert.equal(initialOf(""), "?");
  assert.equal(initialOf(undefined), "?");
});

test("place search drops bad coordinates and duplicate names", async () => {
  const urls = stubFetch([
    { place_id: 1, display_name: "Hawa Mahal, Jaipur", lat: "26.92", lon: "75.82", type: "tourist_attraction" },
    { place_id: 2, display_name: "Hawa Mahal, Rajasthan", lat: "26.93", lon: "75.83" },
    { place_id: 3, display_name: "Broken", lat: "north", lon: "75.8" },
  ]);

  const places = await searchExternalPlaces({ query: "mahal & fort", limit: 5, viewbox: [1, 2, 3, 4] });

  assert.deepEqual(places.map((p) => p.name), ["Hawa Mahal"]);
  assert.equal(places[0].shortDescription, "tourist attraction");
  assert.ok(isExternalLocation(places[0]));

  const params = new URL(urls[0]).searchParams;
  assert.equal(params.get("q"), "mahal & fort");
  assert.equal(params.get("viewbox"), "1,2,3,4");
  assert.equal(params.get("bounded"), "1");
});

test("place search reports a failed request", async () => {
  stubFetch({}, 503);
  await assert.rejects(searchExternalPlaces({ query: "fort" }), /503/);
});

test("a new city gets null for the fields it leaves out", async () => {
  const storage = new MemStorage();
  const city = await storage.createCity({ name: "Bundi", country: "India", latitude: 25.44, longitude: 75.64 });
  assert.equal(city.description, null);
  assert.equal(city.isDefault, false);
  assert.deepEqual(await storage.getCity(city.id), city);
});
