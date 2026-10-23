#!/usr/bin/env node
"use strict";

const { spawnSync } = require("child_process");
const path = require("path");

const testScript = path.join(__dirname, "..", "test", "run.js");
const result = spawnSync(process.execPath, [testScript], {
  stdio: "inherit",
  env: process.env,
});

process.exit(result.status === null ? 1 : result.status);
