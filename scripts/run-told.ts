/** HC-30 step 2: `... scripts/run-told.ts PORT qwen|llama FIRST COUNT` asks a local llama.cpp server and prints one JSON row per life. */
import { CASES, makeLife, tell } from '../src/game/consciousness/told.ts'
const [port, model, first, count] = process.argv.slice(2)
/** The small model starts with other words, so its answer is begun for it. The larger one names the colour at once. */
const START = model === 'qwen' ? 'Answer: the' : ''
const wrap = (q: string) => model === 'qwen'
  ? `<|im_start|>user\n${q} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n${START}`
  : `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${q}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n${START}`
const jobs = Array.from({ length: Number(count) }, (_, i) => Number(first) + i)
await Promise.all(Array.from({ length: 4 }, async (_, slot) => {
  for (let seed = jobs.shift(); seed !== undefined; seed = jobs.shift()) {
    const life = makeLife(seed)
    const answers = []
    for (const c of CASES) {
      const { text, good, bad } = tell(life, c)
      const r = await fetch(`http://127.0.0.1:${port}/completion`, { method: 'POST', body: JSON.stringify({ prompt: wrap(text), temperature: 0, n_predict: 1, n_probs: 20, cache_prompt: true, id_slot: slot }) })
      if (!r.ok) throw new Error(await r.text())
      const top: { token: string; logprob: number }[] = (await r.json()).completion_probabilities[0].top_logprobs
      // A colour counts by its first token, if that is not also the start of the other one.
      const sum = (word: string, other: string) => top.filter((t) => { const s = t.token.trim().toLowerCase(); return s.length > 1 && word.startsWith(s) && !other.startsWith(s) }).reduce((s, t) => s + Math.exp(t.logprob), 0)
      answers.push([sum(good, bad), sum(bad, good)].map((v) => Number(v.toPrecision(4))))
    }
    console.log(JSON.stringify({ model, seed, answers }))
  }
}))
