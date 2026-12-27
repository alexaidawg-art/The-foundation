import { useEffect, useRef, useState } from 'react'

/** Runs a long calculation in short slices, so the screen keeps moving. The generator yields its progress from 0 to 1. */
export function useSlicedWork<T>() {
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<T | null>(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function start(work: Generator<number, T>): void {
    clearTimeout(timer.current)
    setResult(null)
    setProgress(0)
    const slice = () => {
      const until = performance.now() + 12
      let step = work.next()
      while (!step.done && performance.now() < until) step = work.next()
      if (step.done) {
        setResult(step.value)
        setProgress(null)
      } else {
        setProgress(step.value)
        timer.current = window.setTimeout(slice, 0)
      }
    }
    slice()
  }
  return { progress, result, start }
}
