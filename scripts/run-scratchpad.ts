/** HC-26. Needs a running llama-server: `node --experimental-strip-types scripts/run-scratchpad.ts PORT llama|qwen FIRST COUNT`. One JSON row per problem. */
import { ask, CHECK_QUESTION, CHECKS, CONDITIONS, judge, makeCheck, makeProblem, makeTrial, ownSteps, saysMistake } from '../src/game/consciousness/scratchpad.ts'
const [port, model, first, count] = process.argv.slice(2)
const wrap = (q: string) => model === 'qwen'
  ? `<|im_start|>user\n${q} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n`
  : `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${q}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`
const further = (given: string) => model === 'qwen'
  ? `${given}<|im_end|>\n<|im_start|>user\n${CHECK_QUESTION} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n`
  : `${given}<|eot_id|><|start_header_id|>user<|end_header_id|>\n\n${CHECK_QUESTION}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`
async function complete(prompt: string, n_predict: number): Promise<string> {
  const r = await fetch(`http://127.0.0.1:${port}/completion`, { method: 'POST', body: JSON.stringify({ prompt, temperature: 0, n_predict, cache_prompt: true }) })
  if (!r.ok) throw new Error(await r.text())
  return (await r.json()).content
}
const jobs = Array.from({ length: Number(count) }, (_, i) => Number(first) + i)
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let seed = jobs.shift(); seed !== undefined; seed = jobs.shift()) {
    const p = makeProblem(seed)
    const written = await complete(wrap(ask(p)), 110)
    const steps = ownSteps(p, written)
    const trials = []
    if (steps) for (const condition of CONDITIONS) {
      const t = makeTrial(p, steps, condition)
      const reply = await complete(wrap(ask(p)) + t.given, t.writes ? 70 : 6)
      trials.push({ condition, shift: t.shift, reply, ...judge(p, t, reply) })
    }
    const checks = []
    if (steps) for (const check of CHECKS) {
      const { given, shift } = makeCheck(p, check)
      const reply = await complete(wrap(ask(p)) + further(given), 4)
      checks.push({ check, shift, reply, mistake: saysMistake(reply) })
    }
    console.log(JSON.stringify({ model, seed, used: !!steps, written, trials, checks }))
  }
}))
