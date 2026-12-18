"use strict";

const path = require("node:path");
const modules = process.env.CHECKOUT_NODE_MODULES ?? path.join(
  process.env.USERPROFILE, ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "node", "node_modules",
);
const executablePath = process.env.CHECKOUT_CHROMIUM ?? path.join(
  process.env.LOCALAPPDATA, "ms-playwright", "chromium_headless_shell-1259", "chrome-headless-shell-win64", "chrome-headless-shell.exe",
);
const { chromium } = require(path.join(modules, "playwright"));

function launch(engine) {
  return engine.launch({
    headless: true, executablePath,
    args: ["--disable-gpu", "--disable-background-networking", "--disable-component-update", "--no-pings"],
  });
}

module.exports = { chromium, launch };
