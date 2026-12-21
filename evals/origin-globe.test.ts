import { readFile } from "node:fs/promises";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import RequestOriginGlobe from "../src/lib/design-system/components/RequestOriginGlobe.svelte";
import type { Area, CityCenter, OriginGlobeData } from "../src/lib/design-system/origin-geography";

// Use a small real catalog for DOM interactions; the geography tests validate
// the complete bundled map independently of jsdom layout and rendering speed.
const asset = async (name: string) => JSON.parse(await readFile(`${process.cwd()}/src/lib/design-system/assets/geography/${name}.json`, "utf8"));
const countries = (await asset("countries")).features.filter((area: Area) => area.properties.code === "US");
const cities = (await asset("cities")).filter((city: CityCenter) => city.country === "US");
const regions = (await asset("regions/US")).features.filter((area: Area) => ["US-CO", "US-CA"].includes(area.properties.code));
const loaders = { loadGeography: async () => ({ countries, cities }), loadRegions: async () => regions };

const data: OriginGlobeData = {
  locations: [
    { country: "US", region: "US-CO", city: "Denver", requests: 120 },
    { country: "US", region: "", city: "Denver", requests: 10 },
    { country: "US", region: "US-CO", city: "", requests: 5 },
    { country: "US", region: "US-CA", city: "San Francisco", requests: 80 },
    { country: "", region: "", city: "", requests: 20 },
  ],
  total_requests: 235,
  omitted_requests: 0,

};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("country → state → city clicks update the globe, counts, breadcrumbs and maximum zoom", async () => {
  const onselect = vi.fn();
  const { container } = render(RequestOriginGlobe, { data, ...loaders, onselect });
  await fireEvent.click(
    await screen.findByRole("button", { name: /United States of America, 215 requests/ }),
  );
  await fireEvent.click(await screen.findByRole("button", { name: /Colorado, 135 requests/ }));
  await fireEvent.click(await screen.findByRole("button", { name: /Denver, 130 requests/ }));
  expect(screen.getByText("City level · maximum zoom")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Zoom in" }) as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(container.querySelectorAll(".breadcrumbs button").length).toBe(4);
  expect(container.querySelector(".selection-summary")?.textContent).toContain("130 requests");
  expect(container.querySelector(".request-marker")).toBeTruthy();
  expect(onselect.mock.lastCall?.[0].map((area: { level: string }) => area.level)).toEqual(["country", "region", "city"]);
  expect(
    [...container.querySelectorAll(".land")].some(
      (land) => (land.getAttribute("d")?.length ?? 0) > 0,
    ),
  ).toBe(true);
  await fireEvent.click(screen.getByRole("button", { name: "Reset globe" }));
  expect(container.querySelector(".selection-summary")?.textContent).toContain("235 requests");
  expect(container.querySelectorAll(".breadcrumbs button").length).toBe(1);
  expect((screen.getByRole("button", { name: "Zoom out" }) as HTMLButtonElement).disabled).toBe(
    true,
  );
});

test("map clicks select areas and search keeps missing locations visible in the totals", async () => {
  const { container } = render(RequestOriginGlobe, { data, ...loaders });
  await screen.findByRole("button", { name: /United States of America, 215 requests/ });
  const globe = screen.getByRole("application");
  vi.spyOn(globe, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 760,
    bottom: 480,
    width: 760,
    height: 480,
    toJSON: () => ({}),
  });
  await fireEvent.click(globe, { clientX: 380, clientY: 240 });
  await waitFor(() => expect(container.querySelectorAll(".breadcrumbs button").length).toBe(2));
  await screen.findByRole("button", { name: /Colorado, 135 requests/ });
  await fireEvent.input(screen.getByRole("searchbox"), { target: { value: "California" } });
  expect(screen.queryByRole("button", { name: /Colorado, 135 requests/ })).toBeNull();
  expect(screen.getByRole("button", { name: /California, 80 requests/ })).toBeTruthy();
  expect(container.querySelector(".selection-summary")?.textContent).toContain("215 requests");
});

test("a map download failure retains counts and offers retry", async () => {
  const { container } = render(RequestOriginGlobe, { data, loadGeography: vi.fn().mockRejectedValue(new Error("Offline")) });
  expect(await screen.findByRole("button", { name: "Retry map" })).toBeTruthy();
  expect(container.querySelector(".selection-summary")?.textContent).toContain("235 requests");
  expect(screen.getByRole("button", { name: /Unknown country, 20 requests/ })).toBeTruthy();
});
