import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

// A key pasted on a phone often picks up a space or a new line.
const apiKey = () => process.env.LLM_API_KEY?.trim();

export const llmConfigured = () => Boolean(apiKey());

const DEFAULT_MODEL = "claude-opus-5-6";

/** One Claude call that must answer in the given shape. The API key never leaves the server. */
export async function generate({
  system,
  messages,
  schema,
}: {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  schema: z.ZodType;
}) {
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;
  // The address is spelled out on purpose. Netlify sets ANTHROPIC_BASE_URL to its own
  // AI service, and the SDK would pick that up and send the person's key there, where it's refused.
  const client = new Anthropic({
    apiKey: apiKey(),
    authToken: null,
    baseURL: process.env.LLM_BASE_URL || "https://api.anthropic.com",
    timeout: 45_000,
    maxRetries: 1,
  });

  // If a safety filter declines a request, these models can retry it on another Claude model.
  const canFallBack = /^claude-(opus-5|sonnet-5-[56]|fable-5)/.test(model);

  const response = await client.beta.messages.create({
    model,
    max_tokens: 16000,
    system,
    messages,
    output_config: { effort: "medium", format: zodOutputFormat(schema) },
    ...(canFallBack ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
  });

  const text = response.content.findLast((block) => block.type === "text");
  return { text: text?.type === "text" ? text.text : "", stopReason: response.stop_reason };
}

/** A message safe to show the person when the call itself fails. */
export function llmErrorMessage(error: unknown) {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return "The coach's API key was not accepted. Check LLM_API_KEY.";
  }
  if (error instanceof Anthropic.RateLimitError) return "The coach is busy. Try again in a minute.";
  if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) {
    return "The coach's API account is out of credit.";
  }
  return "I couldn't reach the coach just now. Please try again.";
}
