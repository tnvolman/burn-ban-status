"use strict";

const fs = require("fs");
const path = require("path");

const FIXTURES = path.join(__dirname, "fixtures");

/**
 * @param {Record<string, string>} routeToFile basename without path
 */
function createMockFetch(routeToFile) {
  return async (url) => {
    const u = String(url);
    for (const [needle, file] of Object.entries(routeToFile)) {
      if (u.includes(needle)) {
        const body = fs.readFileSync(path.join(FIXTURES, file), "utf8");
        return {
          ok: true,
          async json() {
            return JSON.parse(body);
          },
          async text() {
            return body;
          },
        };
      }
    }
    return {
      ok: false,
      status: 404,
      async text() {
        return "not found";
      },
    };
  };
}

module.exports = { createMockFetch };
