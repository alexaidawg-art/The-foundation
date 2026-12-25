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

export async function completeNpcDialogue(
  ctx: BrainContext,
  settings: LlmSettings,
  fetchImpl: typeof fetch = fetch,
): Promise<LlmResult> {
  if (!settings.enabled) {
    return { text: fallbackReply(ctx), source: 'fallback' }
  }

  const messages = [
    { role: 'system', content: buildSystemPrompt(ctx) },
    ...ctx.history.slice(-8).map((turn: ChatTurn) => ({
      role: turn.role === 'player' ? 'user' : 'assistant',
      content: turn.text,
    })),
    { role: 'user', content: ctx.playerLine },
  ]

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`
    const response = await fetchImpl(settings.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: settings.model,
        messages,
        temperature: 0.7,
        max_tokens: 180,
      }),
      signal: controller.signal,
    })
    if (!response.ok) {
      return { text: fallbackReply(ctx), source: 'fallback', error: `LLM HTTP ${response.status}` }
    }
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const text = data.choices?.[0]?.message?.content?.trim()
    if (!text) {
      return { text: fallbackReply(ctx), source: 'fallback', error: 'Empty LLM response' }
    }
    return { text, source: 'llm' }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'LLM request failed'
    return { text: fallbackReply(ctx), source: 'fallback', error: message }
  } finally {
    clearTimeout(timer)
  }
}
