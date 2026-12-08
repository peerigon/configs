import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, isAbsolute, join } from "node:path";
import { Writable } from "node:stream";

import { config as baseConfig } from "./base.js";
import { config as crossPublishConfig } from "./cross-publish.js";
import * as githubPackages from "./plugins/github-packages.js";
import * as verifyRelease from "./plugins/verify-release.js";

// Our own plugins are referenced by absolute path. A package name like
// "@semantic-release/exec" would need to be installed, and exec's required peer
// dependency on semantic-release would then be installed into every consumer.
const plugins = crossPublishConfig({ github: true, jsr: true }).plugins ?? [];
const pluginNames = plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));

assert.ok(
  !pluginNames.includes("@semantic-release/exec"),
  "presets must not depend on @semantic-release/exec",
);

for (const name of pluginNames) {
  if (typeof name !== "string" || name.startsWith("@")) {
    continue;
  }

  assert.ok(isAbsolute(name), `local plugin "${name}" must be an absolute path`);
  assert.ok(existsSync(name), `local plugin "${name}" must exist`);
}

assert.ok(
  pluginNames.some((name) => String(name).endsWith("github-packages.js")),
  "cross-publish must publish to GitHub Packages when github is true",
);
assert.ok(
  (crossPublishConfig({ github: false, jsr: false }).plugins ?? []).every(
    (name) => !String(name).endsWith("github-packages.js"),
  ),
  "cross-publish must not publish to GitHub Packages when github is false",
);
assert.equal(
  baseConfig.plugins?.[0],
  pluginNames[0],
  "base must run the verify-release plugin first",
);

const directory = await mkdtemp(join(tmpdir(), "peerigon-configs-plugins-test-"));
const silent = new Writable({
  write(_chunk, _encoding, callback) {
    callback();
  },
});
/**
 * @param {Record<string, string>} env
 * @returns {import("./plugins/run.js").PluginContext}
 */
function createContext(env) {
  return {
    cwd: directory,
    env,
    stdout: silent,
    stderr: silent,
    logger: { log() {} },
  };
}

try {
  await writeFile(join(directory, "CHANGELOG.md"), "");

  await assert.rejects(
    verifyRelease.verifyConditions({}, createContext({})),
    /CHANGELOG\.md is present/,
    "verify-release must abort when CHANGELOG.md is present",
  );

  // With the bypass, the changelog check passes and the publishability check runs. It fails here
  // because the directory has no package.json.
  await assert.rejects(
    verifyRelease.verifyConditions(
      {},
      createContext({ ...process.env, SEMANTIC_RELEASE_ALLOW_CHANGELOG: "true" }),
    ),
    /verify-publishable\.js" failed/,
    "verify-release must run verify-publishable when the changelog check is bypassed",
  );

  await assert.rejects(
    githubPackages.verifyConditions({}, createContext({})),
    /GITHUB_TOKEN is not set/,
    "github-packages must require GITHUB_TOKEN",
  );

  // A stub `npm` first on PATH records how github-packages invokes it, without touching a registry.
  const { PATH: systemPath = "" } = process.env;
  const binDirectory = join(directory, "bin");
  const logFile = join(directory, "npm-calls.log");

  await mkdir(binDirectory);
  await writeFile(
    join(binDirectory, "npm"),
    [
      "#!/bin/sh",
      `log="${logFile}"`,
      String.raw`printf "%s\n" "$PWD" "$*" >> "$log"`,
      'while [ "$#" -gt 0 ]; do',
      '  if [ "$1" = "--userconfig" ]; then cat "$2" >> "$log"; fi',
      "  shift",
      "done",
      "",
    ].join("\n"),
    { mode: 0o755 },
  );

  for (const channel of ["latest", "beta"]) {
    await rm(logFile, { force: true });
    await githubPackages.publish(
      {},
      {
        ...createContext({
          ...process.env,
          PATH: `${binDirectory}${delimiter}${systemPath}`,
          GITHUB_TOKEN: "test-token",
        }),
        nextRelease: { version: "1.0.0", channel },
      },
    );

    const [cwd = "", args = "", ...userconfig] = (await readFile(logFile, "utf8")).split("\n");
    const userconfigPath = /--userconfig (\S+)/.exec(args)?.[1] ?? "";

    assert.equal(await realpath(cwd), await realpath(directory), "npm must run in the release cwd");
    assert.equal(
      args,
      `publish --userconfig ${userconfigPath} --tag ${channel} --no-git-tag-version`,
      `github-packages must publish with the "${channel}" dist-tag`,
    );
    assert.deepEqual(
      userconfig.filter(Boolean),
      ["registry=https://npm.pkg.github.com/", "//npm.pkg.github.com/:_authToken=test-token"],
      "github-packages must authenticate against GitHub Packages",
    );
    assert.ok(!existsSync(userconfigPath), "github-packages must remove the temporary userconfig");
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}
