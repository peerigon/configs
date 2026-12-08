# Semantic release

- Preserve cross-publish behavior (npm, JSR and, for scoped packages by default, GitHub Packages) unless the task explicitly changes release targets.
- Keep CI release permissions and provenance in `.github/workflows/test-and-release.yml` in sync with the presets.
- This repo releases itself with these presets via `.releaserc.json`: check that it still extends them correctly after a change.
- Our own release steps live in `plugins/` and are referenced by absolute path. Don't add semantic-release plugins to `dependencies` that have a required peer dependency on `semantic-release` (e.g. `@semantic-release/exec`): npm would install `semantic-release` and the `npm` CLI into every consumer. `npm run test:semantic-release` checks that the presets use no `@semantic-release/exec`.
