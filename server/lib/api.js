"use strict";

const {
  DISCLAIMER,
  STATE_ADAPTERS,
  TEXAS_BURN_BAN_URL,
  NWS_ALERTS_URL,
  CENSUS_GEOCODE_URL,
} = require("./constants");
const { countyForAddress } = require("./geocode");
const { texasCountyBan, texasActiveBans } = require("./texas");
const { fireWeatherAlertsForState } = require("./nws");

/**
 * @typedef {object} FireWeatherAlert
 * @property {string} [id]
 * @property {string} event
 * @property {string} [severity]
 * @property {string} [urgency]
 * @property {string} [headline]
 * @property {string} [areaDesc]
 * @property {string} [onset]
 * @property {string} [expires]
 * @property {string} [senderName]
 * @property {string} source
 */

/**
 * @param {typeof fetch} [fetchImpl]
 */
function createApi(fetchImpl = globalThis.fetch) {
  if (!fetchImpl) {
    throw new Error("fetch is not available");
  }

  function envelope(body) {
    const fetchedAt = new Date().toISOString();
    return {
      disclaimer: DISCLAIMER,
      fetchedAt,
      ...body,
    };
  }

  function normalizeState(state) {
    if (!state || typeof state !== "string") {
      throw new Error("state is required (two-letter US state code)");
    }
    const s = state.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(s)) {
      throw new Error("state must be a two-letter code (e.g. TX)");
    }
    return s;
  }

  async function burn_status(args) {
    const state = normalizeState(args.state);
    const hasAddress = args.address != null && String(args.address).trim() !== "";
    const hasCounty = args.county != null && String(args.county).trim() !== "";
    if (!hasAddress && !hasCounty) {
      throw new Error("Provide either address or county");
    }
    if (hasAddress && hasCounty) {
      throw new Error("Provide only one of address or county");
    }

    /** @type {string[]} */
    const sources = [NWS_ALERTS_URL];
    let countyName = hasCounty ? String(args.county).trim() : null;
    let location = { state };

    if (hasAddress) {
      sources.push(CENSUS_GEOCODE_URL);
      const geo = await countyForAddress(fetchImpl, String(args.address).trim());
      if (!geo) {
        return envelope({
          state,
          error: "Could not geocode address to a county",
          sources,
          burnBan: null,
          fireWeatherAlerts: await fireWeatherAlertsForState(fetchImpl, state),
        });
      }
      countyName = geo.name;
      location = {
        state: geo.state || state,
        county: geo.fullName,
        matchedAddress: geo.matchedAddress,
        fips: geo.fips,
      };
      if (geo.state && geo.state !== state) {
        return envelope({
          ...location,
          warning: `Geocoded state ${geo.state} differs from requested state ${state}`,
          burnBan: await resolveBurnBan(fetchImpl, geo.state || state, countyName, sources),
          fireWeatherAlerts: await fireWeatherAlertsForState(
            fetchImpl,
            geo.state || state
          ),
          sources,
        });
      }
    } else {
      location.county = countyName;
    }

    const burnBan = await resolveBurnBan(fetchImpl, state, countyName, sources);
    const fireWeatherAlerts = await fireWeatherAlertsForState(fetchImpl, state);

    return envelope({
      ...location,
      county: countyName,
      burnBan,
      fireWeatherAlerts,
      sources: [...new Set(sources)],
    });
  }

  async function resolveBurnBan(fetchImpl, state, countyName, sources) {
    const adapter = STATE_ADAPTERS[state];
    if (!adapter?.banData) {
      return {
        available: false,
        message:
          "No ban data for this state; check your county or local fire marshal.",
        sources: [],
      };
    }
    if (state === "TX") {
      sources.push(TEXAS_BURN_BAN_URL);
      const row = await texasCountyBan(fetchImpl, countyName || "");
      if (!row.found) {
        return {
          available: true,
          active: null,
          message: `No burn ban record found for county "${countyName}" in Texas data.`,
          source: row.source,
        };
      }
      return {
        available: true,
        active: row.burnBan,
        county: row.county,
        fips: row.fips,
        startDate: row.startDate,
        source: row.source,
      };
    }
    return {
      available: false,
      message:
        "No ban data for this state; check your county or local fire marshal.",
      sources: [],
    };
  }

  async function list_bans(args) {
    const state = normalizeState(args.state);
    const sources = [NWS_ALERTS_URL];
    const fireWeatherAlerts = await fireWeatherAlertsForState(fetchImpl, state);

    const adapter = STATE_ADAPTERS[state];
    if (!adapter?.banData) {
      return envelope({
        state,
        countyBurnBans: [],
        countyBurnBanNote:
          "No ban data for this state; check your county or local fire marshal.",
        fireWeatherAlerts,
        sources,
      });
    }

    if (state === "TX") {
      sources.push(TEXAS_BURN_BAN_URL);
      const counties = await texasActiveBans(fetchImpl);
      return envelope({
        state,
        countyBurnBans: counties,
        fireWeatherAlerts,
        sources,
      });
    }

    return envelope({
      state,
      countyBurnBans: [],
      countyBurnBanNote:
        "No ban data for this state; check your county or local fire marshal.",
      fireWeatherAlerts,
      sources,
    });
  }

  function supported_states() {
    return envelope({
      countyBurnBanStates: Object.keys(STATE_ADAPTERS).filter(
        (s) => STATE_ADAPTERS[s].banData
      ),
      countyBurnBanDetails: STATE_ADAPTERS,
      nationwide: {
        fireWeatherAlerts: {
          events: ["Red Flag Warning", "Fire Weather Watch"],
          source: NWS_ALERTS_URL,
          note:
            "NWS alerts are fire-weather warnings, not county burn bans. All US states and territories covered by NWS are included.",
        },
      },
      northCarolina: {
        countyBurnBanFeed: false,
        note:
          "NC Forest Service burn ban status is published on the web (ncagr.gov) but no verified machine-readable county burn-ban API was found for v0.1.",
      },
      sources: [TEXAS_BURN_BAN_URL, NWS_ALERTS_URL, CENSUS_GEOCODE_URL],
    });
  }

  return { burn_status, list_bans, supported_states };
}

module.exports = { createApi };
