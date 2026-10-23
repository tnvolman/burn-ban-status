"use strict";

const DISCLAIMER =
  "Unofficial: confirm with your county/fire marshal";

const TEXAS_BURN_BAN_URL =
  "https://gis.tfs.tamu.edu/arcgis/rest/services/EOC/BurnBan/FeatureServer/0";

const NWS_ALERTS_URL = "https://api.weather.gov/alerts/active";

const CENSUS_GEOCODE_URL =
  "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress";

const USER_AGENT =
  "BurnBanStatusMCP/0.1 (cursor-agent-plugin; +https://github.com/burn-ban-status)";

const FIRE_WEATHER_EVENTS = ["Red Flag Warning", "Fire Weather Watch"];

/** @type {Record<string, { banData: boolean, label: string }>} */
const STATE_ADAPTERS = {
  TX: {
    banData: true,
    label: "Texas A&M Forest Service BurnBan FeatureServer",
  },
};

module.exports = {
  DISCLAIMER,
  TEXAS_BURN_BAN_URL,
  NWS_ALERTS_URL,
  CENSUS_GEOCODE_URL,
  USER_AGENT,
  FIRE_WEATHER_EVENTS,
  STATE_ADAPTERS,
};
