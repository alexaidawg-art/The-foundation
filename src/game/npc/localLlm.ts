import { DEFAULT_LLM } from '../constants'
import type { ChatTurn, LlmSettings } from '../types'
import { buildSystemPrompt, fallbackReply, type BrainContext } from './fallbackBrain'

export interface LlmResult {
  text: string
  source: 'llm' | 'fallback'
  error?: string
}

export function normalizeSettings(partial?: Partial<LlmSettings>): LlmSettings {
  return {
    enabled: partial?.enabled ?? DEFAULT_LLM.enabled,
    endpoint: partial?.endpoint?.trim() || DEFAULT_LLM.endpoint,
    model: partial?.model?.trim() || DEFAULT_LLM.model,
    apiKey: partial?.apiKey ?? DEFAULT_LLM.apiKey,
  }
}

export const EMPTY_REPLY = 'Empty LLM response'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** One request to the configured OpenAI-compatible endpoint. Throws when there is no usable reply. */
export async function chat(
  messages: ChatMessage[],
  settings: LlmSettings,
  options: { fetchImpl?: typeof fetch; signal?: AbortSignal; timeoutMs?: number; maxTokens?: number; temperature?: number; seed?: number } = {},
): Promise<string> {
  const { fetchImpl = fetch, signal, timeoutMs = 8000, maxTokens = 180, temperature = 0.7, seed } = options
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, timeoutMs)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`
    const response = await fetchImpl(settings.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: settings.model, messages, temperature, max_tokens: maxTokens, seed }),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`LLM HTTP ${response.status}`)
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
    const text = data.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error(EMPTY_REPLY)
    return text
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

export async function completeNpcDialogue(
  ctx: BrainContext,
  settings: LlmSettings,
  fetchImpl: typeof fetch = fetch,
): Promise<LlmResult> {
  if (!settings.enabled) return { text: fallbackReply(ctx), source: 'fallback' }
  const messages: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(ctx) },
    ...ctx.history.slice(-8).map((turn: ChatTurn): ChatMessage => ({
      role: turn.role === 'player' ? 'user' : 'assistant',
      content: turn.text,
    })),
    { role: 'user', content: ctx.playerLine },
  ]
  try {
    return { text: await chat(messages, settings, { fetchImpl }), source: 'llm' }
  } catch (error) {
    return { text: fallbackReply(ctx), source: 'fallback', error: error instanceof Error ? error.message : 'LLM request failed' }
  }
}
