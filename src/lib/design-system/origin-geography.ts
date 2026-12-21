import { geoCentroid } from "d3-geo";
import type { Feature, Polygon, MultiPolygon } from "geojson";

export interface RequestOrigin {
  country: string;
  region: string;
  city: string;
  requests: number;
}
export interface OriginGlobeData {
  locations: RequestOrigin[];
  total_requests: number;
  omitted_requests: number;
}
export type Area = Feature<
  Polygon | MultiPolygon,
  {
    code: string;
    name: string;
    aliases: string[];
    country?: string;
  }
>;
export interface CityCenter {
  country: string;
  region: string;
  name: string;
  aliases: string[];
  center: [number, number];
}
export interface OriginArea {
  id: string;
  level: "country" | "region" | "city";
  name: string;
  country: string;
  region: string;
  city: string;
  requests: number;
  feature?: Area;
  center?: [number, number];
}
export const CITY_ZOOM = 140;
export const clampGlobeZoom = (zoom: number) => Math.max(1, Math.min(CITY_ZOOM, zoom));
export const placeKey = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
const matches = (area: Area, name: string) =>
  [
    area.properties.code,
    area.properties.name,
    ...area.properties.aliases,
    ...(area.properties.country ? [area.properties.code.split("-").at(-1) ?? ""] : []),
  ].some((alias) => placeKey(alias) === placeKey(name));

/** Only unambiguous city names get a marker. Missing geography stays in explicit buckets. */
export function originAreas(
  locations: RequestOrigin[],
  countries: Area[],
  cities: CityCenter[],
  regions: Area[],
  selection: OriginArea[] = [],
): OriginArea[] {
  const groups = new Map<string, OriginArea>();
  const countryIndex = new Map<string, Area>();
  for (const area of countries) {
    for (const name of [area.properties.code, area.properties.name, ...area.properties.aliases])
      countryIndex.set(placeKey(name), area);
  }
  const cityIndex = new Map<string, CityCenter[]>();
  for (const city of cities) {
    for (const name of new Set([city.name, ...city.aliases].map(placeKey))) {
      const key = JSON.stringify([city.country, name]);
      cityIndex.set(key, [...(cityIndex.get(key) ?? []), city]);
    }
  }
  const selectedCountry = selection[0]?.country;
  const selectedRegion = selection.find((area) => area.level === "region")?.region;
  for (const row of locations) {
    const countryFeature = countryIndex.get(placeKey(row.country));
    const country = countryFeature?.properties.code ?? row.country;
    if (selectedCountry !== undefined && country !== selectedCountry) continue;
    const matchingRegions = regions.filter((area) => matches(area, row.region));
    const regionFeature = matchingRegions.length === 1 ? matchingRegions[0] : undefined;
    const candidates = (cityIndex.get(JSON.stringify([country, placeKey(row.city)])) ?? []).filter(
      (city) =>
        !row.region ||
        placeKey(city.region) === placeKey(regionFeature?.properties.name ?? row.region) ||
        matchingRegions.some((area) => matches(area, city.region)),
    );
    const city = candidates.length === 1 ? candidates[0] : undefined;
    const cityRegions = regions.filter((area) => matches(area, city?.region ?? ""));
    const inferredRegion = regionFeature ?? (cityRegions.length === 1 ? cityRegions[0] : undefined);
    const region = inferredRegion?.properties.code ?? row.region ?? "";
    if (selectedRegion !== undefined && region !== selectedRegion) continue;
    let area: OriginArea;
    if (!selection.length) {
      area = {
        id: JSON.stringify([country]),
        level: "country",
        country,
        region: "",
        city: "",
        name: countryFeature?.properties.name ?? (country || "Unknown country"),
        requests: 0,
        feature: countryFeature,
        center: countryFeature ? geoCentroid(countryFeature) : undefined,
      };
    } else if (selectedRegion === undefined && (region || inferredRegion)) {
      area = {
        id: JSON.stringify([country, region]),
        level: "region",
        country,
        region,
        city: "",
        name: inferredRegion?.properties.name ?? row.region,
        requests: 0,
        feature: inferredRegion,
        center: inferredRegion ? geoCentroid(inferredRegion) : undefined,
      };
    } else {
      area = {
        id: JSON.stringify([country, region, city?.name ?? row.city]),
        level: "city",
        country,
        region,
        city: city?.name ?? row.city,
        name: city?.name ?? (row.city || "City unavailable"),
        requests: 0,
        center: city?.center,
      };
    }
    const existing = groups.get(area.id);
    if (existing) existing.requests += row.requests;
    else groups.set(area.id, { ...area, requests: row.requests });
  }
  return [...groups.values()].sort(
    (a, b) => b.requests - a.requests || a.name.localeCompare(b.name),
  );
}

export interface OriginMap {
  countries: Area[];
  cities: CityCenter[];
}
