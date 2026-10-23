"use strict";

const assert = require("assert");
const { spawn } = require("child_process");
const path = require("path");
const { createApi } = require("../server/lib/api");
const { createMockFetch } = require("./mock-fetch");
const { texasCountyBan } = require("../server/lib/texas");

const mockFetch = createMockFetch({
  "BurnBan/FeatureServer/0/query": "texas-travis.json",
  "geographies/onelineaddress": "census-austin.json",
  "alerts/active": "nws-tx.json",
});

let passed = 0;
let failed = 0;

function test(name, fn) {
  return (async () => {
    try {
      await fn();
      passed++;
      console.log(`ok - ${name}`);
    } catch (err) {
      failed++;
      console.error(`not ok - ${name}`);
      console.error(err);
    }
  })();
}

async function runFixtureTests() {
  const api = createApi(mockFetch);

  await test("supported_states lists TX county adapter", async () => {
    const r = api.supported_states();
    assert.ok(r.countyBurnBanStates.includes("TX"));
    assert.equal(r.disclaimer, "Unofficial: confirm with your county/fire marshal");
    assert.ok(r.fetchedAt);
    assert.equal(r.northCarolina.countyBurnBanFeed, false);
  });

  await test("burn_status NC shows no ban data message", async () => {
    const r = await api.burn_status({ county: "Wake", state: "NC" });
    assert.equal(r.burnBan.available, false);
    assert.match(r.burnBan.message, /No ban data/);
    assert.ok(r.disclaimer);
    assert.ok(Array.isArray(r.fireWeatherAlerts));
  });

  await test("burn_status TX by county uses fixture", async () => {
    const r = await api.burn_status({ county: "Travis", state: "TX" });
    assert.equal(r.burnBan.available, true);
    assert.equal(r.burnBan.active, true);
    assert.equal(r.county, "Travis");
    assert.ok(r.sources.includes("https://gis.tfs.tamu.edu/arcgis/rest/services/EOC/BurnBan/FeatureServer/0"));
  });

  await test("burn_status by address geocodes then checks TX ban", async () => {
    const r = await api.burn_status({
      address: "1000 Congress Ave, Austin, TX 78701",
      state: "TX",
    });
    assert.equal(r.burnBan.active, true);
    assert.ok(r.matchedAddress);
  });

  await test("list_bans TX uses active yes query fixture", async () => {
    const listFetch = createMockFetch({
      "BurnBan/FeatureServer/0/query": "texas-list.json",
      "alerts/active": "nws-tx.json",
    });
    const api2 = createApi(listFetch);
    const r = await api2.list_bans({ state: "TX" });
    assert.ok(r.countyBurnBans.length >= 1);
    assert.equal(r.countyBurnBans[0].county, "Travis");
  });

  await test("texas StartDate converts to ISO", async () => {
    const row = await texasCountyBan(mockFetch, "Travis");
    assert.ok(row.startDate && row.startDate.endsWith("Z"));
  });
}

function mcpRoundTrip() {
  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, "..", "server", "index.js");
    const child = spawn("node", [serverPath], { stdio: ["pipe", "pipe", "pipe"] });
    let buf = "";
    const pending = [];

    child.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (pending.length) pending.shift()(msg);
      }
    });

    function send(msg) {
      return new Promise((res) => {
        pending.push(res);
        child.stdin.write(JSON.stringify(msg) + "\n");
      });
    }

    (async () => {
      const init = await send({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "prove", version: "0.1" },
        },
      });
      assert.equal(init.result.serverInfo.name, "burn-ban-status");

      const tools = await send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
      assert.equal(tools.result.tools.length, 3);

      const call = await send({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "supported_states", arguments: {} },
      });
      const text = call.result.content[0].text;
      const parsed = JSON.parse(text);
      assert.ok(parsed.countyBurnBanStates.includes("TX"));

      child.kill();
      passed++;
      console.log("ok - mcp stdio round-trip");
      resolve();
    })().catch((err) => {
      child.kill();
      reject(err);
    });
  });
}

async function runLiveTests() {
  if (process.env.LIVE !== "1") {
    console.log("# skip live tests (set LIVE=1)");
    return;
  }
  const api = createApi(globalThis.fetch);

  await test("live Texas FeatureServer fields", async () => {
    const r = await api.burn_status({ county: "Travis", state: "TX" });
    assert.equal(r.burnBan.available, true);
    assert.ok("active" in r.burnBan);
  });

  await test("live NWS responds for TX", async () => {
    const r = await api.list_bans({ state: "TX" });
    assert.ok(Array.isArray(r.fireWeatherAlerts));
    assert.ok(r.sources.includes("https://api.weather.gov/alerts/active"));
  });
}

(async () => {
  await runFixtureTests();
  try {
    await mcpRoundTrip();
  } catch (err) {
    failed++;
    console.error("not ok - mcp stdio round-trip");
    console.error(err);
  }
  await runLiveTests();

  console.log(`\n# tests ${passed + failed}`);
  console.log(`# pass ${passed}`);
  console.log(`# fail ${failed}`);
  process.exit(failed > 0 ? 1 : 0);
})();
