"use strict";

const { NWS_ALERTS_URL, FIRE_WEATHER_EVENTS } = require("./constants");
const { httpGetJson } = require("./http");

/**
 * @param {typeof fetch} fetchImpl
 * @param {string} stateCode two-letter
 */
async function fireWeatherAlertsForState(fetchImpl, stateCode) {
  const state = stateCode.toUpperCase();
  /** @type {import('./api').FireWeatherAlert[]} */
  const alerts = [];

  for (const event of FIRE_WEATHER_EVENTS) {
    const params = new URLSearchParams({
      area: state,
      event,
      status: "actual",
      message_type: "alert",
    });
    const url = `${NWS_ALERTS_URL}?${params}`;
    const data = await httpGetJson(fetchImpl, url);
    for (const feature of data?.features || []) {
      const p = feature.properties || {};
      alerts.push({
        id: p.id || feature.id,
        event: p.event || event,
        severity: p.severity,
        urgency: p.urgency,
        headline: p.headline,
        areaDesc: p.areaDesc,
        onset: p.onset,
        expires: p.expires,
        senderName: p.senderName,
        source: NWS_ALERTS_URL,
      });
    }
  }

  const seen = new Set();
  return alerts.filter((a) => {
    const key = a.id || `${a.event}:${a.headline}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { fireWeatherAlertsForState };
