---
name: burn-ban-status
description: Look up US county burn bans (Texas v0.1) and NWS Red Flag / Fire Weather Watch alerts. Use when the user asks about burn bans, outdoor burning restrictions, or fire weather for a location.
---

# Burn ban status

Use the **burn-ban-status** MCP server (stdio plugin).

## Tools

| Tool | Use when |
| --- | --- |
| `burn_status` | User gives an address or county + state |
| `list_bans` | User wants all counties under ban in a state (TX only for bans) |
| `supported_states` | User asks what states have county ban data |

## Rules

- Every response includes `disclaimer`, `fetchedAt`, and `sources` — repeat the disclaimer to the user.
- Only **Texas** has county burn-ban data in v0.1. Other states: say plainly there is no ban data and they should check their county.
- NWS alerts are **fire-weather warnings**, not burn bans — say that clearly.
- Do not treat MCP output as legal permission to burn.

## Example

`burn_status({ "address": "1000 Congress Ave, Austin, TX 78701", "state": "TX" })`
