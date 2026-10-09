/*
 * Minimal, dependency-free argument parsing shared by the waiver operator
 * CLIs. Deliberately not a general-purpose parser — these scripts take
 * exactly one positional argument (a waiver id) plus `--actor` and
 * `--reason`, which both the decrypt and erase tools require so every
 * privileged read or write carries a human-readable "who and why" into the
 * audit log.
 */
export interface WaiverCliArgs {
  waiverId: string;
  actor: string;
  reason: string;
}

export class CliUsageError extends Error {}

export function parseWaiverCliArgs(argv: string[], usage: string): WaiverCliArgs {
  const positional: string[] = [];
  const flags: Record<string, string> = {};

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token?.startsWith("--")) {
      const name = token.slice(2);
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new CliUsageError(`Missing value for --${name}.\n\n${usage}`);
      }
      flags[name] = value;
      i += 1;
    } else if (token !== undefined) {
      positional.push(token);
    }
  }

  const waiverId = positional[0];
  if (!waiverId) {
    throw new CliUsageError(`Missing waiver id.\n\n${usage}`);
  }
  if (!flags.actor) {
    throw new CliUsageError(`Missing --actor (who is running this).\n\n${usage}`);
  }
  if (!flags.reason) {
    throw new CliUsageError(`Missing --reason (why this is being run).\n\n${usage}`);
  }

  return { waiverId, actor: flags.actor, reason: flags.reason };
}
