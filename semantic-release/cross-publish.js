import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { config as baseConfig } from "./base.js";

const githubPackagesPlugin = fileURLToPath(new URL("plugins/github-packages.js", import.meta.url));

/**
 * Generic semantic-release config shape for portable declaration output.
 *
 * @typedef {Record<string, unknown> & {
 *   branches?: Record<string, unknown>[];
 *   plugins?: unknown[];
 * }} SemanticReleaseConfig
 */

/**
 * @param {{ github: boolean; jsr: boolean }} options?
 * @returns {SemanticReleaseConfig}
 */
export function config(
  { github = defaultGithub, jsr = false } = {
    github: defaultGithub,
    jsr: true,
  },
) {
  /** @type {unknown[]} */
  const plugins = [];

  if (baseConfig.plugins) {
    plugins.push(...baseConfig.plugins);
  }

  if (github) {
    plugins.push(githubPackagesPlugin);
  }

  if (jsr) {
    plugins.push("@sebbo2002/semantic-release-jsr");
  }

  return {
    ...baseConfig,
    plugins,
  };
}

const defaultGithub = (() => {
  try {
    const packageJsonPath = resolve(process.cwd(), "package.json");
    const packageJsonContent = readFileSync(packageJsonPath, "utf8");
    const packageJson = JSON.parse(packageJsonContent);
    if (typeof packageJson !== "object" || packageJson === null) {
      return false;
    }

    const typedPackageJson = /** @type {{ name?: unknown }} */ (packageJson);
    const name = typedPackageJson.name;

    return typeof name === "string" && name.startsWith("@");
  } catch {
    return false;
  }
})();

export default config();
