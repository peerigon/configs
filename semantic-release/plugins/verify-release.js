/**
 * @file Semantic-release plugin that aborts a release before anything is tagged or published when
 *   the repository still has a `CHANGELOG.md` (bypass with `SEMANTIC_RELEASE_ALLOW_CHANGELOG=true`)
 *   or when the package is not correctly configured for publishing (see `verify-publishable.js`).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { run } from "./run.js";

/** @typedef {import("./run.js").PluginContext} PluginContext */

const verifyPublishableScript = fileURLToPath(new URL("../verify-publishable.js", import.meta.url));

/**
 * @param {unknown} _pluginConfig
 * @param {PluginContext} context
 * @returns {Promise<void>}
 */
export async function verifyConditions(_pluginConfig, context) {
  const { SEMANTIC_RELEASE_ALLOW_CHANGELOG: allowChangelog } = context.env;

  if (allowChangelog !== "true" && existsSync(join(context.cwd, "CHANGELOG.md"))) {
    throw new Error(
      "Release aborted: CHANGELOG.md is present. Remove it or set SEMANTIC_RELEASE_ALLOW_CHANGELOG=true to bypass this check.",
    );
  }

  await run(process.execPath, [verifyPublishableScript], context);
}
