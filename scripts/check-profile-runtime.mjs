import { createRequire } from "node:module";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

// Version equality is insufficient: dsh-scope owns private Symbols and WeakMaps.
// Resolve from each actual package location, just as Node does at runtime.
export function checkProfileRuntime(packagePath, runtimeAnchor) {
  const manifest = JSON.parse(readFileSync(new URL("../plugins/dsh-vibeify/package.json", import.meta.url), "utf8"));
  const qualified = manifest.peerDependencies["@deepseek-ai/dsh-agent"];
  const profile = JSON.parse(readFileSync(packagePath, "utf8"));
  const require = createRequire(packagePath);
  const consumers = ["dsh-agent", "dsh-agent-preset-registry", "dsh-tools", "dsh-subagent", "dsh-tool-subagent"];
  const scopes = new Set();
  for (const name of consumers) {
    if (!existsSync(join(dirname(packagePath), "node_modules", "@deepseek-ai", name, "package.json"))) {
      throw new Error(`Missing installed profile runtime: ${name}`);
    }
    const manifestPath = realpathSync(require.resolve(`@deepseek-ai/${name}/package.json`));
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (manifest.version !== qualified) throw new Error(`Unqualified profile runtime: ${name}`);
    const owner = createRequire(manifestPath);
    scopes.add(realpathSync(owner.resolve("@deepseek-ai/dsh-scope/package.json")));
  }
  if (runtimeAnchor) {
    const launcher = createRequire(runtimeAnchor);
    const expectedBoot = realpathSync(launcher.resolve("@deepseek-ai/dsh-app-boot/package.json"));
    const profileBoot = realpathSync(require.resolve("@deepseek-ai/dsh-app-boot/package.json"));
    if (profileBoot !== expectedBoot) throw new Error("Split DSH bootstrap state: settings cannot reload this profile.");
  }
  if (scopes.size !== 1) throw new Error("Split DSH session scopes: reinstall the aligned profile before activation.");
  if (profile.dependencies?.["dsh-vibeify-deepseek"]) {
    // pnpm can leave a nested CLI behind even when the profile override is correct.
    const nativeWorker = realpathSync(require.resolve("@deepseek-ai/dsh-subagent-codex/package.json"));
    const codexPath = createRequire(nativeWorker).resolve("@openai/codex/package.json");
    const installed = JSON.parse(readFileSync(codexPath, "utf8"));
    if (JSON.parse(readFileSync(nativeWorker, "utf8")).version !== qualified || installed.version !== manifest.dependencies["@openai/codex"]) {
      throw new Error("Unqualified Codex worker or CLI. Reinstall the complete Vibeify bundle.");
    }
  }
  return consumers.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = checkProfileRuntime(process.argv[2], process.argv[3]);
  process.stdout.write(`Verified one DSH scope identity across ${count} session/tool services.\n`);
}
