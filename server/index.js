"use strict";

const readline = require("readline");
const { createApi } = require("./lib/api");

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_NAME = "burn-ban-status";
const SERVER_VERSION = "0.1.0";

const api = createApi();

const TOOLS = [
  {
    name: "burn_status",
    description:
      "Burn ban status for a US county (Texas county data when available) plus active NWS Red Flag Warning and Fire Weather Watch alerts for the state. Provide address or county with state.",
    inputSchema: {
      type: "object",
      properties: {
        address: {
          type: "string",
          description: "Street address to geocode to county (US Census Geocoder)",
        },
        county: {
          type: "string",
          description: "County name without requiring geocoding",
        },
        state: {
          type: "string",
          description: "Two-letter state code (e.g. TX)",
        },
      },
      required: ["state"],
    },
  },
  {
    name: "list_bans",
    description:
      "List counties under burn ban for states with data (Texas) and active NWS fire-weather alerts for the state.",
    inputSchema: {
      type: "object",
      properties: {
        state: { type: "string", description: "Two-letter state code" },
      },
      required: ["state"],
    },
  },
  {
    name: "supported_states",
    description:
      "Which states have county-level burn ban adapters and what nationwide alert coverage exists.",
    inputSchema: { type: "object", properties: {} },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function toolResult(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

async function handleCall(name, args) {
  switch (name) {
    case "burn_status":
      return toolResult(await api.burn_status(args || {}));
    case "list_bans":
      return toolResult(await api.list_bans(args || {}));
    case "supported_states":
      return toolResult(api.supported_states());
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleMessage(msg) {
  if (msg.method === "notifications/initialized") {
    return;
  }

  const reply = (result) =>
    send({ jsonrpc: "2.0", id: msg.id, result });
  const replyError = (code, message) =>
    send({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code, message },
    });

  try {
    switch (msg.method) {
      case "initialize":
        reply({
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
        });
        return;
      case "ping":
        reply({});
        return;
      case "tools/list":
        reply({ tools: TOOLS });
        return;
      case "tools/call": {
        const params = msg.params || {};
        const result = await handleCall(params.name, params.arguments);
        reply(result);
        return;
      }
      default:
        if (msg.id !== undefined) {
          replyError(-32601, `Method not found: ${msg.method}`);
        }
    }
  } catch (err) {
    if (msg.id !== undefined) {
      replyError(-32000, err instanceof Error ? err.message : String(err));
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }
  void handleMessage(msg);
});
