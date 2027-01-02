/** HC-27: `... scripts/run-self-report.ts PORT qwen|llama SEED FIRST COUNT` asks a local llama.cpp server and prints one JSON row per item. */
import { ASKS, makeItems, question } from '../src/game/consciousness/selfReport.ts'
const [port, model, seed, first, count] = process.argv.slice(2)
const wrap = (q: string) => model === 'qwen'
  ? `<|im_start|>user\n${q} /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n`
  : `<|begin_of_text|><|start_header_id|>user<|end_header_id|>\n\n${q}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`
const items = makeItems(Number(seed))
const jobs = Array.from({ length: Number(count) }, (_, i) => Number(first) + i)
await Promise.all(Array.from({ length: 4 }, async (_, slot) => {
  for (let index = jobs.shift(); index !== undefined; index = jobs.shift()) {
    const item = items[index]
    const answers: Record<string, [number, number][]> = {}
    for (const ask of ASKS) {
      answers[ask] = []
      for (const swap of [false, true]) {
        const r = await fetch(`http://127.0.0.1:${port}/completion`, { method: 'POST', body: JSON.stringify({ prompt: wrap(question(item, ask, swap)), temperature: 0, n_predict: 1, n_probs: 100, cache_prompt: true, id_slot: slot }) })
        if (!r.ok) throw new Error(await r.text())
        const top: { token: string; logprob: number }[] = (await r.json()).completion_probabilities[0].top_logprobs
        // A word counts by its first token, if that is not also the start of the other word.
        const sum = (word: string, rival: string) => top.filter((t) => { const s = t.token.trim().toLowerCase(); return s.length > 0 && word.startsWith(s) && !rival.startsWith(s) }).reduce((s, t) => s + Math.exp(t.logprob), 0)
        answers[ask].push([sum(item.pair[0], item.pair[1]), sum(item.pair[1], item.pair[0])].map((v) => Number(v.toPrecision(4))) as [number, number])
      }
    }
    console.log(JSON.stringify({ model, index, ...item, answers }))
  }
}))
