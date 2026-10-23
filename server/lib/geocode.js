"use strict";

const { CENSUS_GEOCODE_URL } = require("./constants");
const { httpGetJson } = require("./http");

/**
 * @param {typeof fetch} fetchImpl
 * @param {string} address
 */
async function countyForAddress(fetchImpl, address) {
  const params = new URLSearchParams({
    address,
    benchmark: "Public_AR_Current",
    vintage: "Current_Current",
    layers: "Counties",
    format: "json",
  });
  const url = `${CENSUS_GEOCODE_URL}?${params}`;
  const data = await httpGetJson(fetchImpl, url);
  const matches = data?.result?.addressMatches;
  if (!Array.isArray(matches) || matches.length === 0) {
    return null;
  }
  const counties = matches[0]?.geographies?.Counties;
  if (!Array.isArray(counties) || counties.length === 0) {
    return null;
  }
  const c = counties[0];
  return {
    name: c.NAME?.replace(/\s+County$/i, "") || c.BASENAME || c.NAME,
    fullName: c.NAME,
    state: stateFromFips(c.GEOID || `${c.STATE}${c.COUNTY}`),
    fips: (c.GEOID || `${c.STATE}${c.COUNTY}`).padStart(5, "0"),
    matchedAddress: matches[0].matchedAddress,
    coordinates: matches[0].coordinates,
  };
}

function stateFromFips(geoid) {
  const fips = String(geoid).padStart(5, "0");
  const stateFips = fips.slice(0, 2);
  /** @type {Record<string, string>} */
  const map = {
    "01": "AL",
    "02": "AK",
    "04": "AZ",
    "05": "AR",
    "06": "CA",
    "08": "CO",
    "09": "CT",
    "10": "DE",
    "11": "DC",
    "12": "FL",
    "13": "GA",
    "15": "HI",
    "16": "ID",
    "17": "IL",
    "18": "IN",
    "19": "IA",
    "20": "KS",
    "21": "KY",
    "22": "LA",
    "23": "ME",
    "24": "MD",
    "25": "MA",
    "26": "MI",
    "27": "MN",
    "28": "MS",
    "29": "MO",
    "30": "MT",
    "31": "NE",
    "32": "NV",
    "33": "NH",
    "34": "NJ",
    "35": "NM",
    "36": "NY",
    "37": "NC",
    "38": "ND",
    "39": "OH",
    "40": "OK",
    "41": "OR",
    "42": "PA",
    "44": "RI",
    "45": "SC",
    "46": "SD",
    "47": "TN",
    "48": "TX",
    "49": "UT",
    "50": "VT",
    "51": "VA",
    "53": "WA",
    "54": "WV",
    "55": "WI",
    "56": "WY",
    "72": "PR",
  };
  return map[stateFips] || "";
}

module.exports = { countyForAddress, stateFromFips };
