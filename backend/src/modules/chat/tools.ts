/*
 * Tools offered to the chat model, and the dispatcher that runs them.
 *
 * There is exactly one tool. Everything else the assistant needs is static
 * site content and already sits in the system prompt — live weather is the
 * only fact a build-time snapshot cannot hold.
 */
import type { LlmToolCall, LlmToolDefinition } from "./llm.js";
import { CONDITION_SITE_IDS, getConditionsSummary } from "./weather.js";

export const CHAT_TOOLS: LlmToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "get_mountain_conditions",
      description:
        "Get the current weather observations for one of the three areas the " +
        "site reports on. Use this whenever the visitor asks about current or " +
        "recent conditions, weather, temperature, wind or snow. Returns " +
        "observations only — it does NOT return avalanche danger, and you must " +
        "not infer one from it.",
      parameters: {
        type: "object",
        properties: {
          site: {
            type: "string",
            enum: CONDITION_SITE_IDS,
            description: "Which area to report on.",
          },
        },
        required: ["site"],
        additionalProperties: false,
      },
    },
  },
];

/**
 * Runs one tool call and returns its result as a string for the model.
 *
 * Never throws: a failure is returned as text so the assistant can tell the
 * visitor what went wrong instead of the whole answer collapsing.
 */
export async function runToolCall(call: LlmToolCall): Promise<string> {
  if (call.function.name !== "get_mountain_conditions") {
    return `Unknown tool "${call.function.name}".`;
  }

  let site: unknown;
  try {
    // Arguments arrive as a JSON string and are model-generated, so they are
    // parsed defensively rather than trusted to match the schema.
    const args = JSON.parse(call.function.arguments || "{}") as { site?: unknown };
    site = args.site;
  } catch {
    return "Could not read the tool arguments. Ask the visitor which area they mean.";
  }

  if (typeof site !== "string") {
    return `Missing "site". Available areas: ${CONDITION_SITE_IDS.join(", ")}.`;
  }

  return getConditionsSummary(site);
}
