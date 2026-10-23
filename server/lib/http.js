"use strict";

const { USER_AGENT } = require("./constants");

/**
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {{ accept?: string }} [opts]
 */
async function httpGetJson(fetchImpl, url, opts = {}) {
  const res = await fetchImpl(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: opts.accept || "application/json",
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

module.exports = { httpGetJson };
