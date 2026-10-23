# Privacy

## What this plugin does

The burn-ban-status MCP server calls **public US government APIs** when you invoke a tool:

| Destination | Data sent |
| --- | --- |
| Texas A&M Forest Service ArcGIS (`gis.tfs.tamu.edu`) | County name in query parameters |
| US Census Geocoder (`geocoding.geo.census.gov`) | Full street address you provide (when using `address`) |
| National Weather Service (`api.weather.gov`) | US state code; standard `User-Agent` header |

No analytics, accounts, or plugin-operated backend are involved. Requests go directly from your machine to those hosts.

## What we do not collect

This plugin does not log, store, or transmit your queries to the plugin author.

## Your responsibilities

- Addresses and locations you pass into tools may be retained by federal servers under their own policies.
- Burn ban and alert data can be wrong or stale; confirm with local officials before burning.
