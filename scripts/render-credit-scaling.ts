// Post-run visualization only: renders archived values without retraining.
import { readFileSync, writeFileSync } from 'node:fs'
import { CREDIT_ARMS, CREDIT_INTERVAL, CREDIT_STEPS, WIDTHS } from '../src/game/consciousness/creditScaling.ts'
import type { CreditResult } from '../src/game/consciousness/creditScaling.ts'
const rows: CreditResult[] = JSON.parse(readFileSync('docs/data/credit-scaling-v1.json','utf8'))
const colors = ['#d94841','#d18419','#1669af','#178348','#737a82']
const W=980, H=640, pw=425, ph=200
const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Credit scaling held-out accuracy curves across four widths, 24 seed average"><rect width="100%" height="100%" fill="#fff"/><style>text{font-family:Arial,sans-serif;font-size:14px;fill:#212529} .title{font-size:22px;font-weight:bold} .panel{font-size:16px;font-weight:bold} .grid{stroke:#ddd;stroke-width:1}</style><text x="35" y="34" class="title">Credit assignment · 24 fresh seeds · mean held-out accuracy</text><text x="35" y="55">Same 1,800 binary feedback exposures; frozen exam at each checkpoint</text>`]
for(let i=0;i<WIDTHS.length;i++){
 const x0=65+(i%2)*470,y0=98+Math.floor(i/2)*267
 out.push(`<text x="${x0}" y="${y0-11}" class="panel">${WIDTHS[i]} fixed feature cells</text>`)
 for(const val of [.0,.25,.5,.75,1]){
  const y=y0+(1-val)*ph
  out.push(`<line x1="${x0}" x2="${x0+pw}" y1="${y}" y2="${y}" class="grid"/><text text-anchor="end" x="${x0-8}" y="${y+5}">${Math.round(100*val)}%</text>`)
 }
 for(const step of [0,450,900,1350,1800]){
  const x=x0+step/CREDIT_STEPS*pw
  out.push(`<text text-anchor="middle" x="${x}" y="${y0+ph+19}">${step}</text>`)
 }
 for(let j=0;j<CREDIT_ARMS.length;j++){
  const cohort=rows.filter(r=>r.width===WIDTHS[i]&&r.arm===CREDIT_ARMS[j])
  const pts=cohort[0].curve.map((_,k)=>{
   const m=cohort.reduce((s,r)=>s+r.curve[k],0)/cohort.length
   return `${(x0+k*CREDIT_INTERVAL/CREDIT_STEPS*pw).toFixed(2)},${(y0+(1-m)*ph).toFixed(2)}`
  }).join(' ')
  out.push(`<polyline points="${pts}" fill="none" stroke="${colors[j]}" stroke-width="3" ${j===4?'stroke-dasharray="5 4"':''}/>`)
 }
}
const labels=['Global perturbation','Eligibility trace','Local prediction error','Interaction prior','Frozen']
for(let j=0;j<labels.length;j++){
 const x=35+j*188
 out.push(`<line x1="${x}" x2="${x+19}" y1="618" y2="618" stroke="${colors[j]}" stroke-width="3"/><text x="${x+25}" y="623" font-size="12">${labels[j]}</text>`)
}
out.push('</svg>')
writeFileSync('docs/data/credit-scaling-v1.svg',out.join('\n')+'\n')
