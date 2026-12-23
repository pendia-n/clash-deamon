# Clash Daemon — version 1

Two original Three.js 0.170 HTML games, packaged without a frontend framework.

- Greece: original `hydra_battle_v12.html`.
- Fertile Crescent: original `mcd/MortalClashDaemon.html` (the Norse setting is visually unchanged; the public name is user-specified).
- Original source copies are in `originals/`; generated pages in `public/greece` and `public/fertile-crescent`.
- No balance, model, terrain, range, NPC or weapon upgrades from Hydra Bit main are imported.
- Agreed differences: branding, Fazilla display name, 90-second myth helpers, 72-second kings, MP3 music, additional effects, integration chrome, and separate player-kill attribution for ranking.

## Commands

`pnpm install`, `pnpm run build`, `pnpm test`, `pnpm dev`, `pnpm deploy`.
The build copies Three.js locally (no runtime CDN dependency) and records source hashes in `/version.json`.
`clash.svg` supplies the in-app logo, SVG favicon and generated ICO favicon.

## Free play and economy

Both modes/settings are free. Guests play without rewards. Sign in through Balagan before starting a solo run to enter the combined leaderboard and receive milestone rewards.

Each consecutive 50 solo clears awards 5 tokens (50 and 100: total 10). Death ends the streak. Checkpoint restarts create a new streak; a run beginning at round 91 has at most 10 consecutive clears. Milestones are independent of competition prizes. HVM retains the prototypes' simulated opponent standings; no HVM rewards or competition entries.

## Competition

A single SQLite Durable Object stores runs, best scores, archives and an idempotent payout outbox. Both settings share one table, one best run per account. Priority: consecutive rounds, NPC survival fraction, player kills. Helper kills stay in original gameplay counters but are excluded from ranking player kills.

72-hour anchor: **12 December 2026 00:05 UTC+3** (11 December 21:05 UTC). All future period boundaries remain 00:05 UTC+3. Cron checks every five minutes; only completed periods settle. Current ranking resets by absolute time even if a scheduled invocation is delayed. Rounds finishing after a cutoff do not enter the expired competition; previously recorded rounds remain eligible.

Prizes: 100,90,80; ranks4–5:70;6–10:50;11–15:30;16–20:20;21–25:10. Full budget960. Exact ties pool occupied prizes; equal integer shares, remainders in stable account-ID order. A tie across the25th position shares the remaining prize across all tied players. Wallet grants use deterministic keys so retrying cannot double-credit. Failed credits stay queued and retry on cron/subsequent clears.

## Validation and limits

The server enforces identity, ownership, one active attempt per account, strict round sequence, wall-clock round duration, plausible integer statistics, NPC loss eligibility, period cutoff and duplicate protection. It never accepts a requested prize or token amount from a browser.

**Important limitation:** kills and survivors are reported by the original browser simulation. These checks are not a full authoritative replay or protection against a determined modified client. Version1 faithfully retains the browser game engines; do not describe the ranking as fully cheat-proof. Additional authoritative simulation or moderation would be needed for stronger integrity.

## Deployment dependencies

Game Worker `clash-daemon` at `clash-daemon.balagan.live`, with service bindings to `balagan` (account handoff) and `balagan-game-wallet` (credits). The hub registers the `clash-daemon` audience, lists it third and documents its rewards on `/earn`. Wallet's `/clash-grant` is service-binding-only, validates grant keys and limits, and uses `INSERT OR IGNORE`.

## Unified controls
WASD move; J gun/spear; K arrow/axe; L lightning/crow; M myth/king; P potion; I shield; F fall back; Q quick turn; R dash; T jump; G toggles auto-run; Esc pauses/resumes. Hold J/K/L or left mouse for repeated attacks, subject to original cooldowns/ammunition. Legacy hotkeys are intercepted so they cannot trigger a second action. Navigation/status overlays hide during play and become available when paused.

Current competition rows show no projected prize. Awarded tokens appear only after settlement and successful wallet credit. Escape offers Resume or Back to Clash Daemon main page; leaving records a quit and closes the authenticated session. Guest solo/HVM play creates no account achievement or token records.

## Quick Match
Each live group gets a dedicated room. After two seconds, bots complete the seven-player roster. Each human protects their own civilians. Survivor count, kills and health break ties among finishers. No solo ranking points.

## Multiplayer settlement

First place can earn 3 tokens for up to 2 wins a day. At least two distinct signed-in players must actively compete. One paid win per pair per game each day. The four games share a 10-token daily limit, resetting at 00:05 UTC+3. The last prize may be smaller. No prize passes down if a guest or bot wins. Each qualifying participant needs 15 seconds of regular reports and at least three distinct progress samples. Only the server sends settlement requests, with a match ID for safe retries. Standings rely on validated client reports, not a fully server-simulated game.
