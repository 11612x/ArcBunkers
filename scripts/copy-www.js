const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const www = path.join(root, "www");

const files = [
  "index.html",
  "bunkers.css",
  "ports.js",
  "bunkers-standalone-shared.js",
  "arc-loading.js",
  "bunkers-tab.js",
  "manifest.json",
  "sw.js",
  "Favicon.svg"
];

const dirs = ["icons", "lib"];

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else copyFile(s, d);
  }
}

if (fs.existsSync(www)) fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });

for (const file of files) {
  copyFile(path.join(root, file), path.join(www, file));
}
for (const dir of dirs) {
  copyDir(path.join(root, dir), path.join(www, dir));
}

console.log("Copied web assets to www/");
