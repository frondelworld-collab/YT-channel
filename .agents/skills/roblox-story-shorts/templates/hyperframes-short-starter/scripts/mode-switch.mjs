#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2];

if (!["wuiby", "baseplate"].includes(mode)) {
  console.error("Usage: node scripts/mode-switch.mjs <wuiby|baseplate>");
  process.exit(1);
}

const isBase = mode === "baseplate";
const W = isBase ? 720 : 1080;
const H = isBase ? 1280 : 1440;
const dur = isBase ? "8" : "7.6";

// 1. Update scripts/config.js
const configPath = path.join(root, "scripts/config.js");
let cfg = fs.readFileSync(configPath, "utf8");
cfg = cfg.replace(/export const MODE = "(wuiby|baseplate)";/, `export const MODE = "${mode}";`);
fs.writeFileSync(configPath, cfg);

// 2. Sync root and sub-composition dimensions & body width/height
const files = [
  "index.html",
  "compositions/scene-3d.html",
  "compositions/captions.html"
];

for (const rel of files) {
  const p = path.join(root, rel);
  let html = fs.readFileSync(p, "utf8");
  html = html.replace(/width=\d+, height=\d+/g, `width=${W}, height=${H}`);
  html = html.replace(/width:\s*\d+px;\s*\n\s*height:\s*\d+px;/g, `width: ${W}px;\n        height: ${H}px;`);
  html = html.replace(/data-width="\d+"/g, `data-width="${W}"`);
  html = html.replace(/data-height="\d+"/g, `data-height="${H}"`);
  html = html.replace(/data-duration="[0-9.]+"/g, `data-duration="${dur}"`);
  html = html.replace(/duration:\s*[0-9.]+/g, `duration: ${dur}`);
  fs.writeFileSync(p, html);
}

console.log(`Switched hyperframes-short-starter -> MODE=${mode} (${W}x${H}, duration=${dur}s)`);
