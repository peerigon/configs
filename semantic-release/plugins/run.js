/**
 * @file Shared helpers for the semantic-release plugins that ship with this package. They live here
 *   instead of in `@semantic-release/exec`, because that plugin has a required peer dependency on
 *   `semantic-release`, which npm would then install into every project that uses
 *   `@peerigon/configs`, including the ones that never release with semantic-release.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";

/**
 * Error that semantic-release recognizes as an expected release failure: it is logged as `<code>
 * <message>` and passed to the `fail` step (e.g. `@semantic-release/github` opens an issue with
 * `details`). Plain errors are logged with a stack trace and skip the `fail` step. Same shape as
 * `@semantic-release/error`, which we don't depend on to keep the dependency tree small.
 */
export class SemanticReleaseError extends Error {
  /**
   * @param {string} message
   * @param {string} code
   * @param {string} [details]
   */
  constructor(message, code, details) {
    super(message);
    this.name = "SemanticReleaseError";
    this.code = code;
    this.details = details;
    this.semanticRelease = true;
  }
}

/**
 * The subset of the semantic-release plugin context that our plugins use.
 *
 * @typedef {{
 *   cwd: string;
 *   env: Record<string, string | undefined>;
 *   stdout: NodeJS.WritableStream;
 *   stderr: NodeJS.WritableStream;
 *   logger: { log: (...args: unknown[]) => void };
 *   nextRelease?: { version: string; channel?: string | null };
 * }} PluginContext
 */

/**
 * Runs a command in the release's working directory and environment, forwards its output to
 * semantic-release's streams and rejects if it fails.
 *
 * @param {string} command
 * @param {string[]} args
 * @param {Pick<PluginContext, "cwd" | "env" | "stdout" | "stderr">} context
 * @returns {Promise<void>}
 */
export async function run(command, args, { cwd, env, stdout, stderr }) {
  const child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });

  child.stdout.pipe(stdout, { end: false });
  child.stderr.pipe(stderr, { end: false });

  const [code, signal] = await once(child, "close");

  if (code !== 0) {
    throw new Error(
      `Command "${[command, ...args].join(" ")}" failed with ${signal ? `signal ${signal}` : `exit code ${code}`}.`,
    );
  }
}
