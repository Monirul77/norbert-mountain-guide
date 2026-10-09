import type { EmailLogger } from "../../src/lib/email/types.js";

export interface LogCall {
  level: "info" | "error";
  obj: Record<string, unknown>;
  msg?: string;
}

export interface CollectingLogger extends EmailLogger {
  calls: LogCall[];
}

/** A minimal EmailLogger that records every call instead of writing anywhere. */
export function createCollectingLogger(): CollectingLogger {
  const calls: LogCall[] = [];
  return {
    calls,
    info(obj, msg) {
      calls.push({ level: "info", obj, msg });
    },
    error(obj, msg) {
      calls.push({ level: "error", obj, msg });
    },
  };
}
