/**
 * Generic semantic-release config shape for portable declaration output.
 *
 * We intentionally avoid `import("semantic-release")` JSDoc types here, because those generate
 * declaration symbols that break JSR's API symbol parser.
 *
 * @typedef {Record<string, unknown> & {
 *   branches?: Record<string, unknown>[];
 *   plugins?: unknown[];
 * }} SemanticReleaseConfig
 */

import { fileURLToPath } from "node:url";

const verifyReleasePlugin = fileURLToPath(new URL("plugins/verify-release.js", import.meta.url));
// semantic-release resolves a `preset` by name from the plugin or the project's node_modules, so it
// would load whatever version npm hoisted there (e.g. one that another package such as
// @commitlint/config-conventional brings along). A path loads the version this package depends on.
const conventionalCommitsPreset = fileURLToPath(
  import.meta.resolve("conventional-changelog-conventionalcommits"),
);

/** @type {SemanticReleaseConfig} */
export const config = {
  branches: [
    {
      name: "main",
      channel: "latest",
    },
    { name: "beta", prerelease: true },
  ],
  plugins: [
    // Aborts the release if CHANGELOG.md is present or the package isn't publishable.
    // We used to commit CHANGELOG.md, but that adds significant complexity for
    // projects with branch protection rules.
    // To avoid stale release artifacts in git, we no longer update/commit it.
    // Consumers can bypass this by setting SEMANTIC_RELEASE_ALLOW_CHANGELOG=true.
    // Our own plugins are referenced by absolute path, so they resolve without
    // being exported or installed separately.
    verifyReleasePlugin,
    // The default angular preset ignores the `!` in `feat(scope)!:` and would silently skip
    // the release unless the body has a `BREAKING CHANGE:` footer. conventionalcommits honors both.
    ["@semantic-release/commit-analyzer", { config: conventionalCommitsPreset }],
    ["@semantic-release/release-notes-generator", { config: conventionalCommitsPreset }],
    [
      "@semantic-release/npm",
      {
        tarballDir: ".semantic-release",
      },
    ],
    [
      "@semantic-release/github",
      {
        assets: ".semantic-release/*.tgz",
      },
    ],
  ],
};

export default config;
