import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const read = (relativePath) => readFile(path.join(root, relativePath), "utf8");

test("macOS download check works without an interactive terminal", {
  skip: process.platform !== "darwin",
}, () => {
  const result = spawnSync("bash", [path.join(root, "scripts", "Install DSH Vibeify.command"), "--check"], {
    env: { ...process.env, TERM: "dumb", DSH_VIBEIFY_SOURCE_DIRECTORY: root },
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /macOS downloader check passed/);
});

test("macOS and Linux installers provide a non-installing download check", async () => {
  for (const relativePath of [
    "scripts/Install DSH Vibeify.command",
    "scripts/install-dsh-vibeify-linux.sh",
  ]) {
    const source = await read(relativePath);
    assert.match(source, /--check/);
    assert.match(source, /installer-self-check\.mjs/);
    assert.match(source, /Nothing was installed, no profile changed, and no model was called/);
    assert.match(source, /check-node-version\.mjs/);
    assert.match(source, /chat\.deepseek\.com/);
    assert.match(source, /chatgpt\.com/);
    assert.match(source, /gemini\.google\.com/);
  }
});

test("Windows preview packages immutable plugins and requires explicit idle shutdown confirmation", async () => {
  const source = await read("scripts/Install DSH Vibeify.ps1");
  assert.match(source, /\[switch\]\$Check/);
  assert.match(source, /Get-FileHash -Algorithm SHA256/);
  assert.match(source, /validate-package-archive\.mjs/);
  assert.match(source, /dsh-visuals/);
  assert.match(source, /dsh-social-desk/);
  assert.match(source, /Settings > Images/);
  assert.match(source, /Finish active tasks first/);
  assert.match(source, /\$answer -cne "YES"/);
  assert.match(source, /Stop-Process -Id \$identity\.ProcessId -ErrorAction Stop/);
  assert.doesNotMatch(source, /Stop-Process[^\r\n]+-Name|taskkill|TerminateProcess/);
});

test("support report is deliberately metadata-only", async () => {
  const source = await read("scripts/support-report.mjs");
  assert.match(source, /privacy-safe support report/);
  assert.match(source, /excludes credentials, account details, file paths, prompts, sessions, and profile contents/);
  assert.doesNotMatch(source, /from "node:fs"|from "node:fs\/promises"|readFile\(|localStorage/);
});

test("FAQ names evidence levels and offers privacy-safe free-chat help", async () => {
  const faq = await read("docs/FAQ.md");
  assert.match(faq, /Tested on a real Apple-silicon Mac/);
  assert.match(faq, /Windows[\s\S]*Preview/);
  assert.match(faq, /Linux[\s\S]*Preview/);
  assert.match(faq, /DeepSeek Chat/);
  assert.match(faq, /ChatGPT/);
  assert.match(faq, /Google Gemini/);
  assert.match(faq, /do not ask me to paste API keys/);
});

test("detached starter strips OpenAI API-key fallbacks", async () => {
  const source = await read("scripts/start-dsh.mjs");
  assert.match(source, /delete environment\.OPENAI_API_KEY/);
  assert.match(source, /delete environment\.OPENAI_API_KEY_PATH/);
  assert.match(source, /detached: true/);
  assert.match(source, /127\.0\.0\.1|--host/);
  assert.match(source, /DSH profile name is invalid/);
  assert.match(source, /DSH port is invalid/);
});

test("every installer checks the DSH Node engine range before stopping or updating the runtime", async () => {
  const { supportsNode } = await import("./check-node-version.mjs");
  for (const version of ["24.22.3", "24.24.0", "26.13.1", "26.14.0", "27.0.0"])
    assert.equal(supportsNode(version), true, version);
  for (const version of ["22.24.0", "24.13.0", "24.22.2", "25.9.0", "26.13.0", "26.10.1", "26.13.1-rc.0", "unavailable"])
    assert.equal(supportsNode(version), false, version);
  for (const pkg of ["dsh-vibeify", "dsh-vibeify-experience", "dsh-vibeify-deepseek", "dsh-visuals", "dsh-social-desk"])
    assert.equal(JSON.parse(await read("plugins/" + pkg + "/package.json")).engines.node, "^24.22.3 || >=26.13.1");
  for (const [entry, marker] of [
    ["Install DSH Vibeify.command", "if ! command -v lsof"],
    ["Install DSH Vibeify.ps1", "$TargetVersion ="],
    ["install-dsh-vibeify-linux.sh", "qualified_pnpm_version="],
    ["install-dsh.sh", "npm install --global"],
    ["install-vibeify.sh", "align-profile-versions.mjs"],
  ]) {
    const source = await read("scripts/" + entry);
    const guard = source.indexOf("check-node-version.mjs");
    assert.ok(guard >= 0 && guard < source.indexOf(marker), entry);
  }
});
