import { describe, expect, it, vi } from 'vitest'
import { fallbackReply } from './npc/fallbackBrain'
import { completeNpcDialogue, normalizeSettings } from './npc/localLlm'

const ctx = {
  name: 'Officer Hale',
  role: 'guard' as const,
  location: 'Heavy Containment Patrol Corridor',
  playerLine: 'Who are you?',
  history: [],
}

describe('local LLM adapter and fallback', () => {
  it('normalizes default Ollama-compatible settings', () => {
    const settings = normalizeSettings({})
    expect(settings.endpoint).toContain('/v1/chat/completions')
    expect(settings.model.length).toBeGreaterThan(0)
  })

  it('returns role-aware fallback dialogue without a server', async () => {
    const result = await completeNpcDialogue(ctx, normalizeSettings({ enabled: false }))
    expect(result.source).toBe('fallback')
    expect(result.text.toLowerCase()).toContain('officer hale')
    expect(fallbackReply({ ...ctx, playerLine: 'Where are we?' })).toContain('Heavy Containment')
  })

  it('uses a successful local OpenAI-compatible response', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Hold at the glass, agent.' } }] }), { status: 200 }),
    ) as unknown as typeof fetch
    const result = await completeNpcDialogue(ctx, normalizeSettings({ enabled: true }), fetchImpl)
    expect(result.source).toBe('llm')
    expect(result.text).toBe('Hold at the glass, agent.')
  })

  it('falls back when the local endpoint fails', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('ECONNREFUSED')
    }) as unknown as typeof fetch
    const result = await completeNpcDialogue(ctx, normalizeSettings({ enabled: true }), fetchImpl)
    expect(result.source).toBe('fallback')
    expect(result.text.length).toBeGreaterThan(8)
    expect(result.error).toContain('ECONNREFUSED')
  })
})
