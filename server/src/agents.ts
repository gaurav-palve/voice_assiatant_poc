import { OpenaiAgent } from '@micdrop/openai'
import { buildSystemPrompt } from './guardrails'
// import { CustomPythonAgent } from './customPythonAgent'

/**
 * Returns the application-specific system prompt for the Micdrop assistant.
 *
 * @param lang      The language the assistant should respond in.
 * @returns         Plain application instructions (no guardrails yet).
 */
function getAppPrompt(lang: string): string {
  return `You are a helpful voice assistant named Micdrop.
Your role is to help the user with their questions and requests.

## Instructions
- If you're first to speak, say "Hello, how can I help you today?" in ${lang} language.
- You're in a conversation, keep your answers short and helpful.
- Write your messages in full sentences, plain text, just one paragraph.
- Do not use formatting or Markdown.
- Do not use lists or bullet points.
- Do not use abbreviations.
- Do not use emojis.
`
}

/**
 * Agent factories.
 *
 * Each factory accepts an optional `appGuardrails` string so that the calling
 * product can layer its own domain-specific restrictions on top of the global
 * safety policy without modifying the core guardrail module.
 *
 * Example (from a banking product's call handler):
 *
 *   const agent = agents.openai(lang, `
 *     ## BANKING PRODUCT GUARDRAILS
 *     - Only answer questions related to our savings and loan products.
 *     - Never quote interest rates; direct users to speak with a human advisor.
 *   `)
 */
export default {
  openai: (lang: string, appGuardrails?: string) =>
    new OpenaiAgent({
      apiKey: process.env.OPENAI_API_KEY || '',
      systemPrompt: buildSystemPrompt({
        appSystemPrompt: getAppPrompt(lang),
        appGuardrails,
      }),
      autoEndCall: true,
      autoSemanticTurn: true,
      autoIgnoreUserNoise: true,
    }),
}
