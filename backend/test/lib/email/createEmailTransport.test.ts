import { describe, expect, it } from "vitest";

import { createEmailTransport } from "../../../src/lib/email/index.js";
import { parseEnv } from "../../../src/config/env.js";
import { createCollectingLogger } from "../../helpers/collectingLogger.js";

describe("createEmailTransport", () => {
  it("returns the console transport when EMAIL_TRANSPORT=console (the default)", () => {
    const env = parseEnv({ NODE_ENV: "test", CORS_ALLOWED_ORIGINS: "http://localhost:3000" });
    const transport = createEmailTransport(env, createCollectingLogger());
    expect(transport.name).toBe("console");
  });

  it("returns the disabled transport when EMAIL_TRANSPORT=disabled", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      EMAIL_TRANSPORT: "disabled",
    });
    const transport = createEmailTransport(env, createCollectingLogger());
    expect(transport.name).toBe("disabled");
  });

  it("returns the smtp transport when EMAIL_TRANSPORT=smtp", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      EMAIL_TRANSPORT: "smtp",
    });
    const transport = createEmailTransport(env, createCollectingLogger());
    expect(transport.name).toBe("smtp");
  });

  it("the disabled transport never requires MAIL_USER/MAIL_PASS to be set", () => {
    // No MAIL_USER/MAIL_PASS supplied at all — parseEnv must not reject this,
    // and createEmailTransport must not throw building the transport.
    const env = parseEnv({
      NODE_ENV: "development",
      CORS_ALLOWED_ORIGINS: "http://localhost:3000",
      EMAIL_TRANSPORT: "disabled",
    });
    expect(() => createEmailTransport(env, createCollectingLogger())).not.toThrow();
  });
});
