/**
 * @file Shared helpers for the semantic-release plugins that ship with this package. They live here
 *   instead of in `@semantic-release/exec`, because that plugin has a required peer dependency on
 *   `semantic-release`, which npm would then install into every project that uses
 *   `@peerigon/configs`, including the ones that never release with semantic-release.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";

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
