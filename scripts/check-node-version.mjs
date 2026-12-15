import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// DSH deliberately excludes Node 25. Use the plugin's exact pair of ranges
// for every platform, including the standalone source installers.
const { engines } = JSON.parse(readFileSync(new URL("../plugins/dsh-vibeify/package.json", import.meta.url), "utf8"));
const range = /^\^(\d+)\.(\d+)\.(\d+) \|\| >=(\d+)\.(\d+)\.(\d+)$/.exec(engines.node);
if (!range) throw new Error("Unrecognised Vibeify Node.js compatibility range.");
const [a, b, c, x, y, z] = range.slice(1).map(Number);

export function supportsNode(input) {
  if (!/^\d+\.\d+\.\d+$/.test(input)) return false;
  const [major, minor, patch] = input.split(".").map(Number);
  const atLeast = (m, p) => minor > m || (minor === m && patch >= p);
  return (major === a && atLeast(b, c)) || major > x || (major === x && atLeast(y, z));
}

export function checkNode() {
  if (!supportsNode(process.versions.node)) {
    console.error(`DSH needs Node.js ${a}.${b}.${c} or newer on the ${a}.x line, or ${x}.${y}.${z} or later. Found ${process.version}. Please update Node.js at https://nodejs.org/en/download.`);
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) checkNode();
