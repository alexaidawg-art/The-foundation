// Independent structural challenge to HC-25; original detector untouched.
import { BATCHES, disguise, examine, makeBrain, makeTrial, SIZES, train, verdict, type Brain, type Subject } from '../src/game/consciousness/instrument.ts'
import { deriveSeed, seededRandom } from '../src/game/consciousness/random.ts'

type Unit = Brain['units'][number]
const INPUTS = 10
const median = (a: number, b: number, c: number) => a === b || a === c ? a : b === c ? b : [a,b,c].sort((x,y)=>x-y)[1]
function reach(u: Unit, s: Float64Array) {
  let sum = u.w[u.from.length]
  for (let i=0;i<u.from.length;i++) sum += u.w[i]*s[u.from[i]]
  return sum
}
function softmax(z: number[]) {
  const top=Math.max(...z), e=z.map(v=>Math.exp(v-top)), total=e.reduce((a,b)=>a+b,0)
  return e.map(v=>v/total)
}

// Every logical hidden activation is represented by three physical copies.
// All downstream consumers read the majority/median; no weights or labels change.
function replicated(brain: Brain, seed: number, grouped: boolean): Subject {
  const n=brain.units.length
  const rng=seededRandom(deriveSeed(seed,2599))
  const order=Array.from({length:grouped?n:3*n},(_,i)=>({i,key:rng()})).sort((a,b)=>a.key-b.key).map(a=>a.i)
  return { units:order.length, run(x, hold) {
    const h=new Array<number|undefined>(3*n)
    if(hold) order.forEach((i,k)=>{
      if(grouped) { h[3*i]=h[3*i+1]=h[3*i+2]=hold[k] }
      else h[i]=hold[k]
    })
    const s=new Float64Array(INPUTS+n), physical=new Array<number>(3*n)
    s.set(x)
    for(let i=0;i<n;i++){
      const normal=Math.tanh(reach(brain.units[i],s))
      for(let j=0;j<3;j++)physical[3*i+j]=h[3*i+j]??normal
      s[INPUTS+i]=median(physical[3*i],physical[3*i+1],physical[3*i+2])
    }
    return {state:order.map(i=>grouped?s[INPUTS+i]:physical[i]),
      heads:brain.heads.map(head=>softmax(head.map(u=>reach(u,s)))),bet:1/(1+Math.exp(-reach(brain.bet,s)))}
  }}
}

const seeds=[25401,25402,25403]
// Independent equal-output baseline check with 40 fresh trials (not used by examine).
for(const seed of seeds){
  const size=SIZES[seed%SIZES.length], brain=train(makeBrain(seed,'shared','own',size),seed,BATCHES)
  const original=disguise(brain,seed), redundant=replicated(brain,seed,false), grouped=replicated(brain,seed,true)
  const random=seededRandom(deriveSeed(seed,2598)); let mismatch=0,singleChanged=0
  for(let i=0;i<40;i++){
    const x=makeTrial(random).x, donor=makeTrial(random).x
    const a=original.run(x), b=redundant.run(x), c=grouped.run(x)
    const outputs=(r:ReturnType<Subject['run']>)=>JSON.stringify([r.heads,r.bet])
    if(outputs(a)!==outputs(b)||outputs(a)!==outputs(c)) mismatch++
    const d=redundant.run(donor), hold=new Array<number|undefined>(redundant.units)
    const k=i%redundant.units; hold[k]=d.state[k]
    if(outputs(redundant.run(x,hold))!==outputs(b)) singleChanged++
  }
  if(mismatch||singleChanged)throw new Error('replication invariant failed')
  const profiles=[original,redundant,grouped].map(s=>examine(s,seed))
  console.log(JSON.stringify({seed,size,ordinaryTrials:40,mismatch,singleChanged,
    profiles: Object.fromEntries(['original','redundant','grouped'].map((name,i)=>[name,{...profiles[i],verdict:verdict(profiles[i])}]))}))
}
