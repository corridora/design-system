# Request origin geography

Public-domain Natural Earth boundaries and populated-place centers, downloaded
December 21, 2026 from
[natural-earth-vector](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson).
[Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)
place these geographic data in the public domain.

- `countries.json`: `ne_50m_admin_0_countries.geojson`, simplified with
  Mapshaper (`-simplify 12% keep-shapes`, precision 0.001 degrees).
- `regions/*.json`: `ne_10m_admin_1_states_provinces.geojson`, simplified
  with Mapshaper (`-simplify 5% keep-shapes`, precision 0.001 degrees), split
  by country. These files load only when that country is selected.
- `cities.json`: `ne_10m_populated_places_simple.geojson`, keeping names,
  country, region and approximate city-center coordinates rounded to 0.001 degrees.

Only name/code aliases are retained from boundary properties. Polygon rings use
D3's clockwise spherical winding. Country features sharing an ISO code are
combined into a MultiPolygon. Subdivisions sharing an older ISO code use the
unique Natural Earth `adm1_code`, keeping their ISO codes as aliases.

City centers are reference geography, not visitor coordinates. Cities absent
from this catalog, or names that cannot be resolved unambiguously within their
country/region, remain in the request counts without a marker. No third-party
map requests, geolocation permission, street layers or street zoom are used.
