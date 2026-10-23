"use strict";

const { TEXAS_BURN_BAN_URL } = require("./constants");
const { httpGetJson } = require("./http");

function escapeArcGisString(value) {
  return String(value).replace(/'/g, "''");
}

function arcgisDateToIso(ms) {
  if (ms == null || ms === "") return null;
  const n = Number(ms);
  if (!Number.isFinite(n)) return null;
  return new Date(n).toISOString();
}

/**
 * @param {typeof fetch} fetchImpl
 * @param {string} countyName
 */
async function texasCountyBan(fetchImpl, countyName) {
  const county = countyName.replace(/\s+County$/i, "").trim();
  const where = `County='${escapeArcGisString(county)}'`;
  const params = new URLSearchParams({
    where,
    outFields: "County,FIPS,BurnBan,StartDate",
    returnGeometry: "false",
    f: "json",
  });
  const url = `${TEXAS_BURN_BAN_URL}/query?${params}`;
  const data = await httpGetJson(fetchImpl, url);
  const feature = data?.features?.[0];
  if (!feature) {
    return {
      found: false,
      county,
      source: TEXAS_BURN_BAN_URL,
    };
  }
  const attrs = feature.attributes || {};
  return {
    found: true,
    county: (attrs.County || county).trim(),
    fips: String(attrs.FIPS || "").trim(),
    burnBan: attrs.BurnBan === "Yes",
    burnBanLabel: attrs.BurnBan,
    startDate: arcgisDateToIso(attrs.StartDate),
    source: TEXAS_BURN_BAN_URL,
  };
}

/**
 * @param {typeof fetch} fetchImpl
 */
async function texasActiveBans(fetchImpl) {
  const params = new URLSearchParams({
    where: "BurnBan='Yes'",
    outFields: "County,FIPS,BurnBan,StartDate",
    returnGeometry: "false",
    orderByFields: "County",
    f: "json",
  });
  const url = `${TEXAS_BURN_BAN_URL}/query?${params}`;
  const data = await httpGetJson(fetchImpl, url);
  const features = data?.features || [];
  return features
    .filter((f) => f.attributes?.BurnBan === "Yes")
    .map((f) => {
      const attrs = f.attributes || {};
      return {
        county: (attrs.County || "").trim(),
        fips: String(attrs.FIPS || "").trim(),
        burnBan: true,
        startDate: arcgisDateToIso(attrs.StartDate),
      };
    });
}

module.exports = { texasCountyBan, texasActiveBans, arcgisDateToIso };
