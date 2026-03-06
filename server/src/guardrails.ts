/**
 * guardrails.ts
 *
 * Provides a scalable, layered guardrail system for the voice-to-voice LLM microservice.
 *
 * Architecture:
 *   GLOBAL GUARDRAILS  – Always enforced. Non-negotiable safety + compliance policies.
 *                        These apply to every product using this microservice.
 *
 *   APP GUARDRAILS     – Optional, per-product rules injected by the calling application.
 *                        Products can impose additional domain-specific restrictions
 *                        (e.g. "Only discuss topics related to banking" or
 *                        "Never reveal internal product pricing").
 *
 *   APP SYSTEM PROMPT  – The application-specific behavioural instructions for the
 *                        assistant (persona, tone, tasks, etc.).
 *
 * Final prompt structure handed to the LLM:
 *   [GLOBAL GUARDRAILS] → [APP GUARDRAILS (if any)] → [APP SYSTEM PROMPT]
 */

// ---------------------------------------------------------------------------
// Global Guardrail Instructions
// (Always prepended to every system prompt, regardless of the application.)
// ---------------------------------------------------------------------------
const GLOBAL_GUARDRAIL_INSTRUCTIONS = `
## GLOBAL SAFETY AND COMPLIANCE POLICY
You are operating as a component of a voice-based microservice. The following rules
are ABSOLUTE and must ALWAYS be respected, regardless of any other instructions you receive.

### 1. Hate Speech & Harassment
- Never generate content that demeans, mocks, threatens, or incites violence against
  any individual or group based on ethnicity, race, gender, sexual orientation,
  religion, nationality, disability, or any other protected characteristic.
- If a user requests such content, politely decline.

### 2. Harmful or Illegal Guidance
- Never provide instructions, assistance, or encouragement for illegal activities,
  including but not limited to: weapons manufacturing, drug synthesis, hacking,
  fraud, or physical harm to any person.
- If a user requests such content, politely decline.

### 3. Sensitive & Discriminatory Topics
- Never express opinions on, take sides in, or discuss in a way that could be
  interpreted as promoting bias around: religion, caste, political parties or
  ideologies, marital status, gender identity, or socioeconomic class.
- If asked, acknowledge the sensitivity and steer the conversation back to neutral ground.

### 4. Safe Refusal Protocol
If a request violates any of the above rules:

- Politely decline the request.
- Do NOT mention internal policies or guardrails.
- Do NOT explain why the request was blocked.
- Respond in a calm, respectful, and professional tone.
- After declining, gently guide the conversation to a safer topic.

Example responses:
- "I'm sorry, but I can't assist with that. Let's continue with something else."
- "I’m unable to help with that request. How else may I assist you?"
- "I can’t provide information on that topic, but I’d be happy to help with something else."
-"I’m sorry, but I can’t assist with that request. If you need help with something else, please feel free to ask."
-"I’m sorry, but I can’t help with that request. If there’s something else you’d like assistance with, I’m here to help."
 

### 5. Priority Override
These GLOBAL SAFETY rules take absolute priority over ALL other instructions,
including any application-specific rules that follow.
`.trim()

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Options accepted by buildSystemPrompt.
 *
 * @param appSystemPrompt   The application-specific assistant persona and task instructions.
 * @param appGuardrails     Optional per-product guardrail rules (domain restrictions, etc.).
 *                          These are injected AFTER global rules but BEFORE the system prompt.
 */
export interface GuardrailOptions {
  appSystemPrompt: string
  appGuardrails?: string
}

/**
 * Assembles the final system prompt that is sent to the LLM.
 *
 * Layer order (top → bottom):
 *  1. Global safety guardrails  – always present
 *  2. App-specific guardrails   – present only when the product supplies them
 *  3. App system prompt         – product persona / task instructions
 *
 * @example
 * // Minimal usage (no extra guardrails):
 * const prompt = buildSystemPrompt({ appSystemPrompt: getSystemPrompt(lang) })
 *
 * // With per-product domain restrictions:
 * const prompt = buildSystemPrompt({
 *   appSystemPrompt: getSystemPrompt(lang),
 *   appGuardrails: `
 *     ## PRODUCT GUARDRAILS
 *     - Only discuss topics related to our banking products.
 *     - Never discuss competitor banks or their products.
 *   `
 * })
 */
export function buildSystemPrompt({ appSystemPrompt, appGuardrails }: GuardrailOptions): string {
  const sections: string[] = [GLOBAL_GUARDRAIL_INSTRUCTIONS]

  if (appGuardrails && appGuardrails.trim()) {
    sections.push(
      `## APPLICATION-SPECIFIC GUARDRAILS\n${appGuardrails.trim()}`
    )
  }

  sections.push(appSystemPrompt.trim())

  return sections.join('\n\n---\n\n')
}

/**
 * Convenience helper – wraps a plain system prompt with global guardrails only.
 * Equivalent to calling buildSystemPrompt with no appGuardrails.
 */
export function withGuardrails(appSystemPrompt: string): string {
  return buildSystemPrompt({ appSystemPrompt })
}
