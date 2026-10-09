/*
 * Server entry point: parse config, build the app, listen, and shut down
 * cleanly on SIGINT/SIGTERM so in-flight requests are allowed to finish.
 */
import { buildApp } from "./app.js";
import { parseEnv } from "./config/env.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main(): Promise<void> {
  let env;
  try {
    env = parseEnv();
  } catch (error) {
    // The logger does not exist yet at this point, so write plainly.
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }

  const app = await buildApp({ env });

  let shuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;

    app.log.info({ signal }, "shutting down");

    // Force-exit only if something refuses to let go, so a stuck handle cannot
    // hang the container forever.
    const forceExit = setTimeout(() => {
      app.log.error("shutdown timed out; forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    try {
      await app.close();
      app.log.info("shutdown complete");
      // Deliberately no process.exit(0): the log transport runs in a worker
      // thread and an immediate exit discards its buffered output. With the
      // server closed there are no handles left, so the process ends on its
      // own once the logs have flushed.
      clearTimeout(forceExit);
    } catch (error) {
      app.log.error({ err: error }, "error during shutdown");
      process.exitCode = 1;
      clearTimeout(forceExit);
    }
  };

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => void shutdown(signal));
  }

  process.on("unhandledRejection", (reason) => {
    app.log.error({ err: reason }, "unhandled rejection");
  });

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
  } catch (error) {
    app.log.error({ err: error }, "failed to start server");
    process.exit(1);
  }
}

void main();
