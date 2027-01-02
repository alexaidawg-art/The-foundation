# The Foundation

A top-down 16-bit pixel-art exploration RPG set in an underground containment facility. Walk the site, talk with staff, and run live machine-cognition experiments in nine containment chambers.

## Play

```bash
npm install
npm run dev
```

- Desktop: WASD or arrow keys to move, `E` or `Space` to open doors / talk / use a chamber console, `F3` toggles the collision mask. Zoom with the mouse wheel, `+` / `-`, or the on-screen zoom buttons. `0` or double-tap resets zoom.
- Mobile: on-screen D-pad, tap-to-walk, pinch-to-zoom, zoom buttons, and the Interact button. The last zoom level is remembered.

## Local LLM

Open **Local LLM Settings** and point the game at Ollama, LM Studio, or any OpenAI-compatible endpoint such as `http://localhost:11434/v1/chat/completions`. If no local server is running, NPCs use the built-in fallback brain and still hold role-aware, location-aware conversations.

The local server must allow browser requests from the game origin (for Ollama, set `OLLAMA_ORIGINS=*`).

## Anomaly experiments

Each Heavy Containment chamber runs a simplified, theory-inspired computational model (HC-06 advances on explicit trials). These models are not tests that establish subjective consciousness:

Chambers report measurements only. They never speak in the first person or claim an inner life; setting text is labeled *Fiction*. HC-02, HC-03 and HC-05 are early placeholders.

1. HC-01 Pale Statue — sees people and shapes, and tests whether rhythm helps it see
2. HC-02 Dimensional Rift — Kuramoto phase-coupling and tunable carrier frequency
3. HC-03 Abyssal Tank — recurrent network with a minimum-cut measure (not Φ), and a disconnected control
4. HC-04 Living Tree — a learning maze that tests the test itself
5. HC-05 Wheel-Lock Vault — workspace competition with a real broadcast, and a cut-broadcast control
6. HC-06 Counterfactual Mirror — action/outcome learning, actuator reversal and matched frozen-model control

HC-09 The Observer, south of the patrol corridor, tests whether a language model gains from its own last thought. It needs a local language model to run, and shows a recorded trial without one.

HC-07 The Mnemosyne, at the east end of the service corridor, lets a memory fade by retelling and tests whether the model notices when a note disagrees with it. It also needs a local language model.

HC-15 The Blank, off the lobby, is a small spiking network that starts with no connection to its outputs. It needs no language model: watch it wire itself up, or fail to.

See [laboratory protocol](docs/lab-protocol.md) for the HC-06 experiment, reproducibility, limitations and the proposed LLM operator. The console can export paired trials as JSON.

## O5 council

Stand at the world map in Command & Control, or tap **O5 Council**. Five roles played by your local language model propose an experiment, vote on one and predict its result before it runs. The simulation runs it and scores every prediction, including yours. Without a language model the council does not meet, but you can still order experiments yourself. On a phone, the endpoint must be a computer the phone can reach, not `localhost`. See the [protocol](docs/lab-protocol.md).

## Keycards

Every door already stores `clearanceLevel` (0–5) and `locked`. All doors are unlocked in this build so the site is fully playable; keycard gating can be layered on later.

## Scripts

```bash
npm test
npm run build
```
