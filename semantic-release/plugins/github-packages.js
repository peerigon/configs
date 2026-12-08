/**
 * @file Semantic-release plugin that publishes the package to GitHub Packages
 *   (`https://npm.pkg.github.com/`) in addition to the registry `@semantic-release/npm` publishes
 *   to. It authenticates with `GITHUB_TOKEN` through a temporary npm userconfig that only exists
 *   while a step runs, so the token never ends up in a file that outlives the release.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "./run.js";

/** @typedef {import("./run.js").PluginContext} PluginContext */

const registry = "https://npm.pkg.github.com/";

/**
 * Creates a temporary npm userconfig for GitHub Packages, passes its path to `callback` and removes
 * it afterwards.
 *
 * @param {PluginContext} context
 * @param {(userconfig: string) => Promise<void>} callback
 * @returns {Promise<void>}
 */
async function withGithubUserconfig(context, callback) {
  const { GITHUB_TOKEN: token } = context.env;

  if (!token) {
    throw new Error(
      "GITHUB_TOKEN is not set. It is required to publish to GitHub Packages. Set it or disable GitHub publishing with `config({ github: false, jsr: true })`.",
    );
  }

  const directory = await mkdtemp(join(tmpdir(), "peerigon-configs-github-npmrc-"));
  const userconfig = join(directory, ".npmrc");

  try {
    await writeFile(
      userconfig,
      `registry=${registry}\n//npm.pkg.github.com/:_authToken=${token}\n`,
      { mode: 0o600 },
    );
    await callback(userconfig);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * @param {unknown} _pluginConfig
 * @param {PluginContext} context
 * @returns {Promise<void>}
 */
export async function verifyConditions(_pluginConfig, context) {
  await withGithubUserconfig(context, async (userconfig) => {
    await run("npm", ["whoami", "--userconfig", userconfig], context);
  });
}

/**
 * @param {unknown} _pluginConfig
 * @param {PluginContext} context
 * @returns {Promise<void>}
 */
export async function publish(_pluginConfig, context) {
  const channel = context.nextRelease?.channel;

  await withGithubUserconfig(context, async (userconfig) => {
    await run(
      "npm",
      [
        "publish",
        "--userconfig",
        userconfig,
        ...(channel ? ["--tag", channel] : []),
        "--no-git-tag-version",
      ],
      context,
    );
  });
  context.logger.log("Published to GitHub Packages (%s)", registry);
}
