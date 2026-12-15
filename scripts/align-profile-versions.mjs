import { copyFile, lstat, readFile, rename, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const packagePath = process.argv[2];
const runtimeAnchor = process.argv[3];
if (!packagePath) throw new Error("usage: node align-profile-versions.mjs <profile-package.json>");

let source;
try {
  source = await readFile(packagePath, "utf8");
} catch (error) {
  if (error?.code === "ENOENT") process.exit(0);
  throw error;
}
const profile = JSON.parse(source);
// These packages were retired or split after 0.1.5; keeping their old pins
// forces an incompatible legacy runtime into the current bundle.
const retired = new Set([
  "@deepseek-ai/dsh-code-runtime",
  "@deepseek-ai/dsh-code-runtime-worker-thread",
  "@deepseek-ai/dsh-agent-presets",
  "@deepseek-ai/dsh-settings-file",
  "@deepseek-ai/dsh-workflow-worker-thread",
]);
const qualified = JSON.parse(await readFile(new URL("../plugins/dsh-vibeify/package.json", import.meta.url), "utf8")).peerDependencies["@deepseek-ai/dsh-agent"];
const previous = new Set(["0.1.5-rc.3", "0.1.7-rc.2", "0.2.0-rc.2", "0.2.1-rc.2", "0.2.2-rc.5"].filter((version) => version !== qualified));
// The supported runtime releases after the 0.2.0 line removed these root pins.
const retiredIn021 = new Set(["@deepseek-ai/dsh-invariants", "@deepseek-ai/dsh-subagent-in-process-driver"]);
// These rc2-only packages have no rc5 release. An exact inherited pin must be
// removed rather than advanced to a nonexistent package version.
const retiredIn022 = new Set([
  "@deepseek-ai/dsh-api-account-controller",
  "@deepseek-ai/dsh-client-ui-deepseek-model-label-1017",
  "@deepseek-ai/dsh-deepseek-account-platform",
  "@deepseek-ai/dsh-office-to-pdf",
]);

// DSH 0.3 moved plugin management and replaced the old tool executors.
// Only remove known inherited versions. Custom dependencies stay intact.
const retiredIn030 = new Set([
  "@deepseek-ai/dsh-client-ui-settings-plugin-inventory",
  "@deepseek-ai/dsh-client-ui-settings-plugins",
  "@deepseek-ai/dsh-tool-executor-native",
  "@deepseek-ai/dsh-tool-executor-ptc",
  "@deepseek-ai/dsh-tool-office",
  "@deepseek-ai/dsh-tool-working-directory",
]);
const removedPackages = new Set([...retired, ...retiredIn021, ...retiredIn022, ...retiredIn030]);

const frameworkTargets = {
  "@deepseek-ai/cordis": "4.2.1",
  "@deepseek-ai/schemastery": "3.20.1",
  "@deepseek-ai/cordis-plugin-include": "1.2.1",
};
const frameworkPrevious = {
  "@deepseek-ai/cordis": new Set(["4.0.2", "4.0.4", "4.0.5", "4.1.0"]),
  "@deepseek-ai/schemastery": new Set(["3.18.2", "3.18.4", "3.18.5", "3.19.0"]),
  "@deepseek-ai/cordis-plugin-include": new Set(["1.0.8", "1.0.9", "1.0.10", "1.1.0"]),
};
let changes = 0;
// A profile that only owns selected peer packages mixes its scope registry with
// CLI fallback bundles. Equal versions still have different Symbols/WeakMaps.
// Install the declared core bundles into the same dependency graph as plugins.
const bundles = profile.dsh?.profile?.bundles;
const upgradeInstalledGraph = runtimeAnchor && Array.isArray(bundles) && bundles.includes("@deepseek-ai/dsh-web-app")
  && ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"].some((name) => previous.has(profile.dependencies?.[name]));
if (Array.isArray(bundles) && bundles.includes("@deepseek-ai/dsh-web-app")) {
  profile.dependencies ??= {};
  profile.pnpm ??= {};
  profile.pnpm.overrides ??= {};
  for (const name of ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"]) {
    const version = profile.dependencies[name];
    if (runtimeAnchor && version !== undefined && version !== qualified && !previous.has(version)) {
      throw new Error(`Cannot align an independently configured runtime dependency: ${name}`);
    }
    if (version === undefined || previous.has(version)) {
      profile.dependencies[name] = qualified;
      changes += 1;
    }
  }
  if (runtimeAnchor) {
    const runtime = JSON.parse(await readFile(runtimeAnchor, "utf8"));
    if (runtime.name !== "@deepseek-ai/dsh" || runtime.version !== qualified) {
      throw new Error("Profile alignment requires the qualified DSH installation.");
    }
    const require = createRequire(runtimeAnchor);
    // DSH bootstrap owns a private WeakMap used by settings/profile reload.
    // The launcher and profile consumers must resolve the same physical module.
    const bootPath = await realpath(require.resolve("@deepseek-ai/dsh-app-boot/package.json"));
    for (const name of Object.keys(frameworkTargets)) {
      const resolvedPath = require.resolve(`${name}/package.json`);
      const manifest = JSON.parse(await readFile(resolvedPath, "utf8"));
      if (manifest.name !== name || typeof manifest.version !== "string" || !manifest.version) {
        throw new Error(`Invalid resolved runtime manifest: ${name}`);
      }
      frameworkTargets[name] = manifest.version;
    }
    const bootLink = `link:${dirname(bootPath).replaceAll("\\", "/")}`;
    if (profile.pnpm.overrides["@deepseek-ai/dsh-app-boot"] !== bootLink) {
      profile.pnpm.overrides["@deepseek-ai/dsh-app-boot"] = bootLink;
      changes += 1;
    }
    const existingRegistry = profile.dependencies["@deepseek-ai/dsh-agent-preset-registry"];
    if (existingRegistry !== undefined && existingRegistry !== qualified && !previous.has(existingRegistry)) {
      throw new Error("Cannot align an independently configured runtime dependency: @deepseek-ai/dsh-agent-preset-registry");
    }
    if (existingRegistry !== qualified) {
      profile.dependencies["@deepseek-ai/dsh-agent-preset-registry"] = qualified;
      changes += 1;
    }
    // Use the upstream manifests as the single list of loader-visible runtime
    // entries. With pnpm, transitive dependencies alone are not root entries:
    // an absent entry falls back to the CLI copy even when bundles are local.
    // Walk qualified DSH dependencies and peers transitively because a package
    // such as dsh-agent may itself expose loader-visible scope peers.
    const visitedRuntimePackages = new Set();
    const alignRuntimePackage = async (packageName) => {
      if (visitedRuntimePackages.has(packageName)) return;
      visitedRuntimePackages.add(packageName);
      const manifestPath = require.resolve(`${packageName}/package.json`);
      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.peerDependencies })) {
        if (!name.startsWith("@deepseek-ai/dsh-") || version !== qualified) continue;
        const existing = profile.dependencies[name];
        if (existing !== undefined && !previous.has(existing) && existing !== version) {
          throw new Error(`Cannot align an independently configured runtime dependency: ${name}`);
        }
        if (existing !== version) {
          profile.dependencies[name] = version;
          changes += 1;
        }
        await alignRuntimePackage(name);
      }
    };
    for (const packageName of [
      "@deepseek-ai/dsh-base",
      "@deepseek-ai/dsh-web-app",
      "@deepseek-ai/dsh-agent-preset-registry",
    ]) {
      await alignRuntimePackage(packageName);
    }
  }
  for (const [name, version] of Object.entries(frameworkTargets)) {
    if (profile.pnpm.overrides[name] === undefined) {
      profile.pnpm.overrides[name] = version;
      changes += 1;
    }
  }
}
for (const entries of [profile.dependencies, profile.devDependencies, profile.pnpm?.overrides]) {
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) continue;
  for (const [name, version] of Object.entries(entries)) {
    if (removedPackages.has(name) && previous.has(version)) {
      delete entries[name];
      changes += 1;
      continue;
    }
    let replacement;
    if ((name === "@deepseek-ai/dsh" || name.startsWith("@deepseek-ai/dsh-")) && previous.has(version)) {
      replacement = qualified;
    } else if (frameworkPrevious[name]?.has(version) && version !== frameworkTargets[name]) {
      replacement = frameworkTargets[name];
    }
    if (replacement) {
      entries[name] = replacement;
      changes += 1;
    }
  }
}
async function present(file) {
  try {
    await lstat(file);
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

if (changes) {
  const backupPath = `${packagePath}.vibeify-pre-dsh-${qualified}-backup`;
  const temporaryPath = join(dirname(packagePath), `.vibeify-profile-${process.pid}.tmp`);
  try { await copyFile(packagePath, backupPath, 1); } catch (error) { if (error?.code !== "EEXIST") throw error; }
  const graph = join(dirname(packagePath), "node_modules");
  const graphBackup = `${graph}.vibeify-pre-dsh-${qualified}-backup`;
  let movedGraph = false;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(profile, null, 2)}\n`, { mode: 0o600 });
    if (upgradeInstalledGraph && await present(graph)) {
      // pnpm can leave physically reachable previous-runtime peers in the old
      // graph even after every lock entry is updated. Keep the lock to preserve
      // unrelated versions, but rebuild the installed tree from it.
      if (await present(graphBackup)) throw new Error("A prior DSH dependency backup already exists; restore or move it before retrying.");
      const lock = join(dirname(packagePath), "pnpm-lock.yaml");
      if (await present(lock)) await copyFile(lock, `${lock}.vibeify-pre-dsh-${qualified}-backup`, 1).catch(error => {
        if (error?.code !== "EEXIST") throw error;
      });
      await rename(graph, graphBackup);
      movedGraph = true;
    }
    await rename(temporaryPath, packagePath);
  } catch (error) {
    if (movedGraph) await rename(graphBackup, graph);
    await rm(temporaryPath, { force: true });
    throw error;
  }
}
process.stdout.write(`Aligned ${changes} legacy DSH profile version pins.\n`);
