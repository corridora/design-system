import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { geoContains, geoArea } from "d3-geo";
import {
  originAreas,
  CITY_ZOOM,
  clampGlobeZoom,
} from "../src/lib/design-system/origin-geography.ts";

const read = async (file) =>
  JSON.parse(await readFile(new URL(`../src/lib/design-system/assets/geography/${file}.json`, import.meta.url), "utf8"));
const countries = (await read("countries")).features;
const regions = (await read("regions/US")).features;
const cities = await read("cities");
const locations = [
  { country: "US", region: "US-CO", city: "Denver", requests: 8 },
  { country: "US", region: "", city: "Denver", requests: 4 },
  { country: "US", region: "US-CO", city: "", requests: 3 },
  { country: "US", region: "US-CA", city: "San Francisco", requests: 2 },
  { country: "CA", region: "", city: "Toronto", requests: 6 },
  { country: "", region: "", city: "", requests: 7 },
];

test("country, province and city drilldowns reconcile counts, including unknown geography", () => {
  const world = originAreas(locations, countries, cities, [], []);
  assert.equal(
    world.reduce((sum, row) => sum + row.requests, 0),
    30,
  );
  const us = world.find((area) => area.country === "US");
  assert.equal(us.requests, 17);
  assert.equal(world.find((area) => !area.country).requests, 7);
  const states = originAreas(locations, countries, cities, regions, [us]);
  assert.equal(
    states.reduce((sum, row) => sum + row.requests, 0),
    us.requests,
  );
  const colorado = states.find((area) => area.region === "US-CO");
  assert.equal(colorado.requests, 15);
  const local = originAreas(locations, countries, cities, regions, [us, colorado]);
  assert.equal(local.find((area) => area.city === "Denver").requests, 12);
  const center = local.find((area) => area.city === "Denver").center;
  assert.ok(Math.abs(center[0] + 104.99) < 0.05 && Math.abs(center[1] - 39.74) < 0.05);
  assert.equal(local.find((area) => !area.city).requests, 3);
  assert.equal(
    local.reduce((sum, row) => sum + row.requests, 0),
    colorado.requests,
  );
});

test("ambiguous or missing city names never receive invented coordinates", () => {
  const us = originAreas(locations, countries, [], [], []).find((area) => area.country === "US");
  const duplicateCities = [
    { country: "US", region: "A", name: "Springfield", aliases: [], center: [1, 2] },
    { country: "US", region: "B", name: "Springfield", aliases: [], center: [3, 4] },
    { country: "CA", region: "A", name: "Springfield", aliases: [], center: [5, 6] },
  ];
  const rows = originAreas(
    [{ country: "US", region: "", city: "Springfield", requests: 5 }],
    countries,
    duplicateCities,
    [],
    [us],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].center, undefined);
  assert.equal(rows[0].requests, 5);
  assert.deepEqual(originAreas([], countries, cities, regions), []);
});

test("globe boundaries have valid spherical winding and identify known cities", () => {
  for (const [code, point] of [
    ["US", [-104.99, 39.74]],
    ["FR", [2.35, 48.86]],
    ["AU", [151.2, -33.86]],
  ]) {
    const country = countries.find((area) => area.properties.code === code);
    assert.ok(geoContains(country, point));
    assert.ok(geoArea(country) < Math.PI);
  }
  const colorado = regions.find((area) => area.properties.code === "US-CO");
  assert.ok(geoContains(colorado, [-104.99, 39.74]));
  assert.ok(!geoContains(colorado, [-122.4, 37.7]));
  assert.equal(new Set(countries.map((area) => area.properties.code)).size, countries.length);
});

test("zoom is bounded at city scale", () => {
  assert.equal(clampGlobeZoom(0), 1);
  assert.equal(clampGlobeZoom(CITY_ZOOM * 100), CITY_ZOOM);
  assert.equal(clampGlobeZoom(5), 5);
});

