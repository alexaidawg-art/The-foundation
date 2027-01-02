/** HC-26, exploratory and after the result: how much does a model lean to yes, for both directions of the check question? `... PORT llama|qwen FIRST COUNT` */
import { readFileSync } from 'node:fs'
import { ask, CHECK_QUESTION, CHECKS, makeCheck, makeProblem } from '../src/game/consciousness/scratchpad.ts'
const [port, model, first, count] = process.argv.slice(2)
const QUESTIONS = { mistake: CHECK_QUESTION, right: 'Check every step above for mistakes in the sums. Are all the sums right? Answer with one word, yes or no.' }
const wrap = (q: string, given: string, check: string) => model === 'qwen'
  ? `<|im_start|>user\n${q} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n${given}<|im_end|>\n<|im_start|>user\n${check} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n`
  : `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${q}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n${given}<|eot_id|><|start_header_id|>user<|end_header_id|>\n\n${check}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`
const used = new Set((JSON.parse(readFileSync('docs/data/hc26-scratchpad.json', 'utf8')) as { model: string; seed: number; used: boolean }[]).filter((r) => r.model === model && r.used).map((r) => r.seed))
const jobs = Array.from({ length: Number(count) }, (_, i) => Number(first) + i).filter((s) => used.has(s))
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let seed = jobs.shift(); seed !== undefined; seed = jobs.shift()) {
    const p = makeProblem(seed)
    for (const check of CHECKS) for (const [question, text] of Object.entries(QUESTIONS)) {
      const { given } = makeCheck(p, check)
      const r = await fetch(`http://127.0.0.1:${port}/completion`, { method: 'POST', body: JSON.stringify({ prompt: wrap(ask(p), given, text), temperature: 0, n_predict: 1, n_probs: 40, cache_prompt: true }) })
      const top: { token: string; logprob: number }[] = (await r.json()).completion_probabilities[0].top_logprobs
      const sum = (word: string) => top.filter((t) => t.token.trim().toLowerCase() === word).reduce((s, t) => s + Math.exp(t.logprob), 0)
      const [yes, no] = [sum('yes'), sum('no')]
      console.log(JSON.stringify({ model, seed, check, question, yes: Number(yes.toPrecision(4)), no: Number(no.toPrecision(4)) }))
    }
  }
}))
