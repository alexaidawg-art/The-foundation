# The Foundation

A top-down 16-bit pixel-art exploration RPG set in an underground containment facility. Walk the site, talk with staff, and run live consciousness experiments on six contained anomalies.

## Play

```bash
npm install
npm run dev
```

- Desktop: WASD or arrow keys to move, `E` or `Space` to open doors / talk / use a chamber console, `F3` toggles the collision mask.
- Mobile: on-screen D-pad, tap-to-walk, and the Interact button.

## Local LLM

Open **Local LLM Settings** and point the game at Ollama, LM Studio, or any OpenAI-compatible endpoint such as `http://localhost:11434/v1/chat/completions`. If no local server is running, NPCs use the built-in fallback brain and still hold role-aware, location-aware conversations.

The local server must allow browser requests from the game origin (for Ollama, set `OLLAMA_ORIGINS=*`).

## Anomaly experiments

Each Heavy Containment chamber runs a simplified, theory-inspired computational model (HC-06 advances on explicit trials). These models are not tests that establish subjective consciousness:

1. HC-01 Pale Statue — observer-effect / Orch-OR inspired collapse
2. HC-02 Dimensional Rift — Kuramoto phase-coupling and tunable carrier frequency
3. HC-03 Abyssal Tank — simplified integration proxy inspired by Integrated Information Theory
4. HC-04 Living Tree — predictive processing / free energy
5. HC-05 Wheel-Lock Vault — Global Workspace competition
6. HC-06 Counterfactual Mirror — action/outcome learning, actuator reversal and matched frozen-model control

See [laboratory protocol](docs/lab-protocol.md) for the HC-06 experiment, reproducibility, limitations and the proposed LLM operator. The console can export paired trials as JSON.

## Keycards

Every door already stores `clearanceLevel` (0–5) and `locked`. All doors are unlocked in this build so the site is fully playable; keycard gating can be layered on later.

## Scripts

```bash
npm test
npm run build
```
