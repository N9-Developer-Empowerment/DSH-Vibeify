import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./align-profile-versions.mjs", import.meta.url));
const qualified = JSON.parse(readFileSync(new URL("../plugins/dsh-vibeify/package.json", import.meta.url), "utf8")).peerDependencies["@deepseek-ai/dsh-agent"];
const framework = ["4.2.1", "3.20.1"];

test("web profiles own both runtime bundles so agent scopes cannot fall back to another installation", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-scope-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const path = join(directory, "package.json");
  const original = {
    dependencies: { "@deepseek-ai/dsh-tools": qualified },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-vibeify"] } },
  };
  await writeFile(path, JSON.stringify(original));
  const runtime = join(directory, "runtime");
  await mkdir(runtime, { recursive: true });
  const anchor = join(runtime, "package.json");
  await writeFile(anchor, JSON.stringify({ name: "@deepseek-ai/dsh", version: qualified }));
  const manifests = {
    "dsh-base": { dependencies: { "@deepseek-ai/dsh-agent-preset": qualified, "@other/package": "1.0.0" } },
    "dsh-web-app": { dependencies: { "@deepseek-ai/dsh-agent-preset": qualified } },
    "dsh-app-boot": {},
    "cordis": { name: "@deepseek-ai/cordis", version: "4.0.8" },
    "schemastery": { name: "@deepseek-ai/schemastery", version: "3.18.8" },
    "cordis-plugin-include": { name: "@deepseek-ai/cordis-plugin-include", version: "1.2.1" },
    "dsh-agent-preset-registry": { peerDependencies: { "@deepseek-ai/dsh-agent": qualified } },
    "dsh-agent": { peerDependencies: { "@deepseek-ai/dsh-scope": qualified } },
    "dsh-scope": { dependencies: { "@deepseek-ai/dsh-session": qualified } },
    "dsh-session": {},
    "dsh-agent-preset": {},
  };
  for (const [name, manifest] of Object.entries(manifests)) {
    const folder = join(runtime, "node_modules", "@deepseek-ai", name);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "package.json"), JSON.stringify(manifest));
  }
  execFileSync(process.execPath, [script, path, anchor]);
  const updated = JSON.parse(await readFile(path, "utf8"));
  for (const name of ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"]) {
    assert.equal(updated.dependencies[name], qualified);
  }
  assert.equal(updated.pnpm.overrides["@deepseek-ai/cordis"], "4.0.8");
  assert.equal(updated.pnpm.overrides["@deepseek-ai/schemastery"], "3.18.8");
  assert.equal(updated.pnpm.overrides["@deepseek-ai/dsh-app-boot"], `link:${(await realpath(join(runtime, "node_modules", "@deepseek-ai", "dsh-app-boot"))).replaceAll("\\", "/")}`);
  assert.deepEqual(updated.dsh, original.dsh);
  for (const name of ["@deepseek-ai/dsh-agent-preset", "@deepseek-ai/dsh-agent", "@deepseek-ai/dsh-scope", "@deepseek-ai/dsh-session"]) {
    assert.equal(updated.dependencies[name], qualified, `${name} is a transitive qualified DSH runtime entry`);
  }
  assert.equal(updated.dependencies["@other/package"], undefined);
  const once = await readFile(path, "utf8");
  execFileSync(process.execPath, [script, path, anchor]);
  assert.equal(await readFile(path, "utf8"), once);
});

test("legacy profile pins are aligned and backed up without changing unrelated entries", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-align-"));
  t.after(async () => {
    const { rm } = await import("node:fs/promises");
    await rm(directory, { recursive: true, force: true });
  });
  const path = join(directory, "package.json");
  const original = {
    dependencies: {
      "@deepseek-ai/dsh-subagent-codex": "0.1.5-rc.3",
      "@deepseek-ai/dsh-code-runtime": "0.1.5-rc.3",
      "dsh-vibeify": "file:private-snapshot.tgz",
    },
    pnpm: { overrides: {
      "@deepseek-ai/dsh-session": "0.1.5-rc.3",
      "@deepseek-ai/dsh-settings": "0.1.5-rc.3",
      "@deepseek-ai/cordis": "4.0.2",
      "@deepseek-ai/schemastery": "3.18.2",
      "@other/package": "0.1.5-rc.3",
    } },
  };
  await writeFile(path, `${JSON.stringify(original)}\n`);
  execFileSync(process.execPath, [script, path]);
  const updated = JSON.parse(await readFile(path, "utf8"));
  assert.equal(updated.dependencies["@deepseek-ai/dsh-code-runtime"], undefined);
  assert.equal(updated.dependencies["@deepseek-ai/dsh-subagent-codex"], qualified);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/dsh-session"], qualified);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/dsh-settings"], qualified);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/cordis"], framework[0]);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/schemastery"], framework[1]);
  assert.equal(updated.pnpm.overrides["@other/package"], "0.1.5-rc.3");
  assert.deepEqual(JSON.parse(await readFile(`${path}.vibeify-pre-dsh-${qualified}-backup`, "utf8")), original);
  const once = await readFile(path, "utf8");
  execFileSync(process.execPath, [script, path]);
  assert.equal(await readFile(path, "utf8"), once);
});


test("transitive runtime alignment preserves independent DSH versions and fails clearly", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-align-independent-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const path = join(directory, "package.json");
  const original = {
    dependencies: { "@deepseek-ai/dsh-scope": "0.9.0" },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"] } },
  };
  await writeFile(path, JSON.stringify(original));
  const runtime = join(directory, "runtime");
  await mkdir(runtime, { recursive: true });
  const anchor = join(runtime, "package.json");
  await writeFile(anchor, JSON.stringify({ name: "@deepseek-ai/dsh", version: qualified }));
  for (const [name, manifest] of Object.entries({
    "dsh-app-boot": {},
    "cordis": { name: "@deepseek-ai/cordis", version: framework[0] },
    "schemastery": { name: "@deepseek-ai/schemastery", version: framework[1] },
    "dsh-base": {},
    "dsh-web-app": {},
    "cordis-plugin-include": { name: "@deepseek-ai/cordis-plugin-include", version: "1.2.1" },
    "dsh-agent-preset-registry": { peerDependencies: { "@deepseek-ai/dsh-agent": qualified } },
  })) {
    const folder = join(runtime, "node_modules", "@deepseek-ai", name);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "package.json"), JSON.stringify(manifest));
  }
  const agent = join(runtime, "node_modules", "@deepseek-ai", "dsh-agent");
  const scope = join(runtime, "node_modules", "@deepseek-ai", "dsh-scope");
  await mkdir(agent, { recursive: true });
  await mkdir(scope, { recursive: true });
  await writeFile(join(agent, "package.json"), JSON.stringify({ peerDependencies: { "@deepseek-ai/dsh-scope": qualified } }));
  await writeFile(join(scope, "package.json"), "{}");
  const result = await import("node:child_process").then(({ spawnSync }) => spawnSync(process.execPath, [script, path, anchor], { encoding: "utf8" }));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /independently configured runtime dependency: @deepseek-ai\/dsh-scope/);
  assert.deepEqual(JSON.parse(await readFile(path, "utf8")), original);
});


test("independent framework pins and private profile configuration survive alignment", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-private-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const path = join(directory, "package.json");
  const original = {
    dependencies: { "private-plugin": "file:private.tgz" },
    pnpm: { overrides: { "@deepseek-ai/cordis": "4.9.0", "@deepseek-ai/schemastery": "3.99.0" } },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-web-app"], privateSetting: "keep" } },
  };
  await writeFile(path, JSON.stringify(original));
  execFileSync(process.execPath, [script, path]);
  const updated = JSON.parse(await readFile(path, "utf8"));
  assert.equal(updated.pnpm.overrides["@deepseek-ai/cordis"], "4.9.0");
  assert.equal(updated.pnpm.overrides["@deepseek-ai/schemastery"], "3.99.0");
  assert.equal(updated.dependencies["private-plugin"], "file:private.tgz");
  assert.deepEqual(updated.dsh, original.dsh);
});


test("0.2.1 profile upgrades to the qualified version without keeping retired packages or independent pin changes", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-upgrade-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const path = join(directory, "package.json");
  const fixtureScriptDirectory = join(directory, "scripts");
  const fixturePluginDirectory = join(directory, "plugins", "dsh-vibeify");
  await mkdir(fixtureScriptDirectory, { recursive: true });
  await mkdir(fixturePluginDirectory, { recursive: true });
  const fixtureScript = join(fixtureScriptDirectory, "align-profile-versions.mjs");
  await writeFile(fixtureScript, await readFile(script));
  await writeFile(join(fixturePluginDirectory, "package.json"), JSON.stringify({ peerDependencies: { "@deepseek-ai/dsh-agent": qualified } }));
  const previous = "0.2.1-rc.2";
  const retired = ["dsh-api-account-controller", "dsh-client-ui-deepseek-model-label-1017", "dsh-deepseek-account-platform", "dsh-office-to-pdf"];
  const original = {
    dependencies: {
      "@deepseek-ai/dsh-base": previous,
      "@deepseek-ai/dsh-web-app": previous,
      "@deepseek-ai/dsh-subagent-codex": previous,
      "@deepseek-ai/cordis-plugin-include": "1.0.10",
      ...Object.fromEntries(retired.map(name => ["@deepseek-ai/" + name, previous])),
      "private-plugin": "file:private.tgz",
    },
    pnpm: { overrides: { "@deepseek-ai/cordis": "4.0.5", "@deepseek-ai/schemastery": "3.18.5", "@deepseek-ai/dsh-subagent-codex>@openai/codex": "0.164.0" } },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-web-app", "private-plugin"] } },
  };
  await writeFile(path, JSON.stringify(original));
  execFileSync(process.execPath, [fixtureScript, path]);
  const updated = JSON.parse(await readFile(path, "utf8"));
  for (const name of ["dsh-base", "dsh-web-app", "dsh-subagent-codex"]) assert.equal(updated.dependencies["@deepseek-ai/" + name], qualified);
  for (const name of retired) assert.equal(updated.dependencies["@deepseek-ai/" + name], undefined);
  assert.equal(updated.dependencies["@deepseek-ai/cordis-plugin-include"], "1.2.1");
  assert.equal(updated.dependencies["private-plugin"], "file:private.tgz");
  assert.equal(updated.pnpm.overrides["@deepseek-ai/cordis"], framework[0]);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/schemastery"], framework[1]);
  assert.equal(updated.pnpm.overrides["@deepseek-ai/dsh-subagent-codex>@openai/codex"], "0.164.0");
  assert.deepEqual(updated.dsh, original.dsh);
  assert.deepEqual(JSON.parse(await readFile(`${path}.vibeify-pre-dsh-${qualified}-backup`, "utf8")), original);
  const once = await readFile(path, "utf8");
  assert.match(execFileSync(process.execPath, [fixtureScript, path], { encoding: "utf8" }), /Aligned 0/);
  assert.equal(await readFile(path, "utf8"), once);
});

test("upgrading an installed web profile backs up the old module graph and keeps its lockfile", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-installed-upgrade-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const path = join(directory, "package.json");
  const original = {
    dependencies: {
      "@deepseek-ai/dsh-base": "0.2.1-rc.2",
      "@deepseek-ai/dsh-web-app": "0.2.1-rc.2",
    },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"] } },
  };
  await writeFile(path, JSON.stringify(original));
  const oldGraph = join(directory, "node_modules");
  await mkdir(oldGraph);
  await writeFile(join(oldGraph, "old-scope.marker"), "old scope identity");
  const lock = join(directory, "pnpm-lock.yaml");
  await writeFile(lock, "old lockfile\n");
  const runtime = join(directory, "runtime");
  await mkdir(runtime);
  const anchor = join(runtime, "package.json");
  const manifests = {
    "dsh-base": {},
    "dsh-web-app": {},
    "dsh-agent-preset-registry": {},
    "dsh-app-boot": {},
    "cordis": { name: "@deepseek-ai/cordis", version: framework[0] },
    "schemastery": { name: "@deepseek-ai/schemastery", version: framework[1] },
    "cordis-plugin-include": { name: "@deepseek-ai/cordis-plugin-include", version: "1.2.1" },
  };
  await writeFile(anchor, JSON.stringify({ name: "@deepseek-ai/dsh", version: qualified }));
  for (const [name, manifest] of Object.entries(manifests)) {
    const folder = join(runtime, "node_modules", "@deepseek-ai", name);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "package.json"), JSON.stringify(manifest));
  }
  execFileSync(process.execPath, [script, path, anchor]);
  await assert.rejects(readFile(join(oldGraph, "old-scope.marker")), { code: "ENOENT" });
  const backupGraph = join(directory, `node_modules.vibeify-pre-dsh-${qualified}-backup`);
  assert.equal(await readFile(join(backupGraph, "old-scope.marker"), "utf8"), "old scope identity");
  assert.equal(await readFile(lock, "utf8"), "old lockfile\n");
  await mkdir(oldGraph);
  await writeFile(join(oldGraph, "new-scope.marker"), "new scope identity");
  assert.match(execFileSync(process.execPath, [script, path, anchor], { encoding: "utf8" }), /Aligned 0/);
  assert.equal(await readFile(join(oldGraph, "new-scope.marker"), "utf8"), "new scope identity");
});

test("0.2.2-rc.5 profiles retire replaced DSH packages without losing the Codex extension or custom settings", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vibeify-dsh03-"));
  t.after(async () => (await import("node:fs/promises")).rm(directory, { recursive: true, force: true }));
  const file = join(directory, "package.json");
  const previous = "0.2.2-rc.5";
  const retired = ["client-ui-settings-plugin-inventory", "client-ui-settings-plugins", "tool-executor-native", "tool-executor-ptc", "tool-office", "tool-working-directory"];
  const oldPins = Object.fromEntries(retired.map(name => ["@deepseek-ai/dsh-" + name, previous]));
  const original = {
    dependencies: {
      "@deepseek-ai/dsh-base": previous, "@deepseek-ai/dsh-web-app": previous,
      "@deepseek-ai/dsh-subagent-codex": previous, ...oldPins,
      "custom": "file:keep.tgz",
    },
    devDependencies: { "@deepseek-ai/dsh-tool-office": "custom-version" },
    pnpm: { overrides: { ...oldPins, "@deepseek-ai/cordis": "4.1.0", "@deepseek-ai/schemastery": "3.19.0",
      "@deepseek-ai/cordis-plugin-include": "1.1.0", "@deepseek-ai/dsh-subagent-codex>@openai/codex": "0.177.4" } },
    dsh: { profile: { bundles: ["@deepseek-ai/dsh-web-app", "custom"], setting: "unchanged" } },
  };
  await writeFile(file, JSON.stringify(original));
  execFileSync(process.execPath, [script, file]);
  const result = JSON.parse(await readFile(file));
  for (const name of Object.keys(oldPins)) {
    assert.equal(result.dependencies[name], undefined, name);
    assert.equal(result.pnpm.overrides[name], undefined, name);
  }
  assert.equal(result.dependencies["@deepseek-ai/dsh-subagent-codex"], "0.3.0-rc.2");
  assert.equal(result.pnpm.overrides["@deepseek-ai/dsh-subagent-codex>@openai/codex"], "0.177.4");
  assert.equal(result.pnpm.overrides["@deepseek-ai/cordis"], "4.2.1");
  assert.equal(result.pnpm.overrides["@deepseek-ai/schemastery"], "3.20.1");
  assert.equal(result.pnpm.overrides["@deepseek-ai/cordis-plugin-include"], "1.2.1");
  assert.equal(result.dependencies.custom, "file:keep.tgz");
  assert.deepEqual(result.devDependencies, original.devDependencies);
  assert.deepEqual(result.dsh, original.dsh);
  assert.deepEqual(JSON.parse(await readFile(file + ".vibeify-pre-dsh-0.3.0-rc.2-backup")), original);
  execFileSync(process.execPath, [script, file]);
  assert.deepEqual(JSON.parse(await readFile(file)), result);
});
