# burn-ban-status (v0.1)

Cursor / Agent plugin MCP server for **county burn ban status** (Texas) and **nationwide NWS fire-weather alerts**.

## Install

Add this repository as a Cursor plugin, or point MCP at `mcp.json`. The server runs as:

```bash
node server/index.js
```

## Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `burn_status` | `state` (required), plus `address` **or** `county` | County ban (if known), NWS alerts, sources, `fetchedAt`, disclaimer |
| `list_bans` | `state` | Counties with active TX bans + NWS alerts for the state |
| `supported_states` | none | Adapter coverage and notes |

Every tool response includes:

- `disclaimer`: **Unofficial: confirm with your county/fire marshal**
- `fetchedAt`: ISO-8601 UTC timestamp
- `sources`: URLs used for that answer

## Data sources

### Texas county burn bans (verified 2026-10-23)

- **Endpoint:** [BurnBan FeatureServer layer 0](https://gis.tfs.tamu.edu/arcgis/rest/services/EOC/BurnBan/FeatureServer/0)
- **Fields (live):** `County`, `FIPS`, `BurnBan` (`Yes` / `No`), `StartDate` (epoch ms, Central time metadata on layer)
- **Terms:** No use terms were found on the service metadata; treat as unofficial operational data.

### Nationwide fire weather (all states)

- **Endpoint:** [api.weather.gov alerts](https://api.weather.gov/alerts/active) filtered to `Red Flag Warning` and `Fire Weather Watch`
- **Terms:** [NWS API documentation](https://www.weather.gov/documentation/services-web-api) — free to use; requires a descriptive `User-Agent` (set by this server).

### Address geocoding (optional)

- **Endpoint:** [Census Geocoder](https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html) `geographies/onelineaddress` with `layers=Counties`
- Used only when `burn_status` is called with `address`.

### North Carolina

NC Forest Service publishes burn ban information on the web ([NC Forest Service](https://www.ncagr.gov/divisions/nc-forest-service)). **No verified machine-readable county burn-ban feed** was found for v0.1 (no stable JSON/ArcGIS FeatureServer dedicated to current bans). NC queries return NWS alerts only plus the standard “no ban data” message.

### Other states

Plain message: **no ban data for this state; check your county** (or local fire marshal). NWS fire-weather alerts still apply.

## Limits

- County burn bans are **not** the same as NWS Red Flag Warnings.
- Texas data is county-level; city bans may differ.
- Geocoder misses bad addresses; county-only input avoids geocoding.
- ArcGIS and NWS can be slow or unavailable; errors surface as tool failures.
- Legal risk if relied on for burning decisions — always confirm locally.

## Tests

```bash
node scripts/prove.js
# or
node test/run.js

# Live network tests
LIVE=1 node scripts/prove.js
```

Tests include fixture-based unit tests, MCP stdio round-trip, and optional live calls.

## Layout

```
plugin.json
mcp.json
PRIVACY.md
README.md
scripts/prove.js
skills/burn-ban-status/SKILL.md
server/index.js
server/lib/
test/
```

## License

MIT — see [LICENSE](LICENSE).

Built by Michael McClanahan (@tnvolman)
