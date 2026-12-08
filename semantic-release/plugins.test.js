import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, isAbsolute, join } from "node:path";
import { Writable } from "node:stream";

import { config as crossPublishConfig } from "./cross-publish.js";
import * as githubPackages from "./plugins/github-packages.js";
import * as verifyRelease from "./plugins/verify-release.js";

/** @typedef {import("./plugins/run.js").PluginContext} PluginContext */

const directory = await mkdtemp(join(tmpdir(), "peerigon-configs-plugins-test-"));
const binDirectory = join(directory, "bin");
const npmLogFile = join(directory, "npm-calls.log");
const { PATH: systemPath = "" } = process.env;

const silent = new Writable({
  write(_chunk, _encoding, callback) {
    callback();
  },
});

/**
 * @param {Record<string, string | undefined>} env
 * @returns {PluginContext}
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

/**
 * Context whose `npm` is the stub from `createNpmStub`, authenticated with a test token.
 *
 * @param {Record<string, string>} [env]
 * @returns {PluginContext}
 */
function createStubContext(env = {}) {
  return createContext({
    ...process.env,
    PATH: `${binDirectory}${delimiter}${systemPath}`,
    GITHUB_TOKEN: "test-token",
    ...env,
  });
}

/**
 * Semantic-release only passes errors marked `semanticRelease` to the `fail` step (e.g. the GitHub
 * failure issue), so expected failures must carry that flag and a code.
 *
 * @param {string} code
 * @returns {Record<string, unknown>}
 */
function releaseError(code) {
  return { semanticRelease: true, code };
}

/**
 * Puts a stub `npm` first on PATH that records its cwd, arguments and the contents of the
 * `--userconfig` file, without touching a registry. It exits with 1 when NPM_STUB_FAIL is set.
 */
async function createNpmStub() {
  await mkdir(binDirectory);
  await writeFile(
    join(binDirectory, "npm"),
    [
      "#!/bin/sh",
      `log="${npmLogFile}"`,
      String.raw`printf "%s\n" "$PWD" "$*" >> "$log"`,
      'while [ "$#" -gt 0 ]; do',
      '  if [ "$1" = "--userconfig" ]; then cat "$2" >> "$log"; fi',
      "  shift",
      "done",
      'if [ -n "$NPM_STUB_FAIL" ]; then exit 1; fi',
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
}

/**
 * Reads and resets the call the stub recorded last.
 *
 * @returns {Promise<{ cwd: string; args: string; userconfig: string[]; userconfigPath: string }>}
 */
async function readNpmCall() {
  const [cwd = "", args = "", ...userconfig] = (await readFile(npmLogFile, "utf8")).split("\n");

  await rm(npmLogFile);

  return {
    cwd: await realpath(cwd),
    args,
    userconfig: userconfig.filter(Boolean),
    userconfigPath: /--userconfig (\S+)/.exec(args)?.[1] ?? "",
  };
}

/** @param {Awaited<ReturnType<typeof readNpmCall>>} call */
async function assertGithubPackagesCall({ cwd, userconfig, userconfigPath }) {
  assert.equal(cwd, await realpath(directory), "npm should run in the release cwd");
  assert.deepEqual(
    userconfig,
    ["registry=https://npm.pkg.github.com/", "//npm.pkg.github.com/:_authToken=test-token"],
    "github-packages should authenticate against GitHub Packages",
  );
  assert.equal(
    existsSync(userconfigPath),
    false,
    "github-packages should remove the temporary userconfig",
  );
}

// Our own plugins are referenced by absolute path. A package name like
// "@semantic-release/exec" would need to be installed, and exec's required peer
// dependency on semantic-release would then be installed into every consumer.
function testPresetPlugins() {
  const plugins = crossPublishConfig({ github: true, jsr: true }).plugins ?? [];
  const pluginNames = plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));

  assert.equal(
    pluginNames.includes("@semantic-release/exec"),
    false,
    "presets should not depend on @semantic-release/exec",
  );

  for (const name of pluginNames) {
    if (typeof name !== "string" || name.startsWith("@")) {
      continue;
    }

    assert.ok(isAbsolute(name), `local plugin "${name}" should be an absolute path`);
    assert.ok(existsSync(name), `local plugin "${name}" should exist`);
  }
}

async function testVerifyRelease() {
  await writeFile(join(directory, "CHANGELOG.md"), "");

  await assert.rejects(
    verifyRelease.verifyConditions({}, createContext({})),
    releaseError("ECHANGELOG"),
    "verify-release should abort when CHANGELOG.md is present",
  );

  // With the bypass, the changelog check passes and the publishability check runs. It fails here
  // because the directory has no package.json.
  await assert.rejects(
    verifyRelease.verifyConditions(
      {},
      createContext({ ...process.env, SEMANTIC_RELEASE_ALLOW_CHANGELOG: "true" }),
    ),
    releaseError("ENOTPUBLISHABLE"),
    "verify-release should run verify-publishable when the changelog check is bypassed",
  );
}

async function testGithubPackagesVerifyConditions() {
  await assert.rejects(
    githubPackages.verifyConditions({}, createContext({})),
    releaseError("ENOGHPACKAGESTOKEN"),
    "github-packages should require GITHUB_TOKEN",
  );

  await githubPackages.verifyConditions({}, createStubContext());

  const whoami = await readNpmCall();

  await assertGithubPackagesCall(whoami);
  assert.equal(whoami.args, `whoami --userconfig ${whoami.userconfigPath}`);

  await assert.rejects(
    githubPackages.verifyConditions({}, createStubContext({ NPM_STUB_FAIL: "1" })),
    releaseError("EGHPACKAGESAUTH"),
    "github-packages should report a rejected token as a release error",
  );
  // The userconfig is removed even when npm fails.
  await assertGithubPackagesCall(await readNpmCall());
}

async function testGithubPackagesPublish() {
  for (const channel of ["latest", "beta", undefined]) {
    await githubPackages.publish(
      {},
      { ...createStubContext(), nextRelease: { version: "1.0.0", channel } },
    );

    const publish = await readNpmCall();

    await assertGithubPackagesCall(publish);
    assert.equal(
      publish.args,
      `publish --userconfig ${publish.userconfigPath}${channel ? ` --tag ${channel}` : ""} --no-git-tag-version`,
      `github-packages should publish with the "${channel ?? "default"}" dist-tag`,
    );
  }
}

try {
  testPresetPlugins();
  await createNpmStub();
  await testVerifyRelease();
  await testGithubPackagesVerifyConditions();
  await testGithubPackagesPublish();
} finally {
  await rm(directory, { recursive: true, force: true });
}
