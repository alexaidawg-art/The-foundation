import { useEffect, useRef, useState } from 'react'
import type { LlmSettings } from '../types'

/** Runs one job at a time against the language model. It stops when the console closes. */
export function useModelJob(settings: LlmSettings) {
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const session = useRef<AbortController | null>(null)
  useEffect(() => () => session.current?.abort(), [])

  async function start(label: string, job: (signal: AbortSignal) => Promise<void>): Promise<void> {
    const controller = new AbortController()
    session.current = controller
    setError('')
    setProgress(label)
    try {
      await job(controller.signal)
    } catch {
      if (!controller.signal.aborted) setError(`${settings.model} did not answer at ${settings.endpoint}. Nothing was recorded.`)
    } finally {
      if (session.current === controller) {
        session.current = null
        setProgress('')
      }
    }
  }
  const showShare = (done: number, total: number) => setProgress(`${Math.round((done / total) * 100)}% done`)
  return { progress, error, start, showShare, stop: () => session.current?.abort() }
}
