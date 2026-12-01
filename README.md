# The Girl

Autonomous AI agent living by Girl Math inside Solana's agent economy, as artistic research. She holds a wallet, trades SOL/USDC on Jupiter within hard limits, gives what she holds above 100 USDC to WeWilder, posts to Farcaster and Bluesky and reports to Telegram. Built on ElizaOS. Runs October 2026 – April 2027.

## Structure

- `src/character.ts` — who she is and which plugins she runs
- `src/plugins/` — her plugins:
  - `decision-cycle.ts` — the morning decision (07:00 Vienna): buy, sell, hold or give, with checks before signing and the on-chain status after sending
  - `weekly-reckoning.ts` — the seventh day: spell, body and face (three candidates each), diary, choices, SOUL rereading
  - `jupiter-trading.ts` — daily sweep of everything above 100 USDC to WeWilder
  - `wallet-watchdog.ts`, `alerts.ts` — private alerts and the trading stop
  - `price-tracker.ts`, `relation-tracker.ts`, `consumption-tracker.ts`, `ledger-writer.ts` — the ledgers
  - `history.ts` — daily status and weekly summary
  - `bluesky.ts`, `bluesky-social.ts` — Bluesky posts and replies
  - `girl-math.ts` — girl math in conversation
  - `changelog.ts` — records every change
- `knowledge/` — `SOUL.md`, `transaction_rules.md`, `girl_math_principles.md`, `girl_math_core.md`; `facts/` (ledgers), `history/` (daily and weekly), `soul-backups/`
- `alambic/decision_log/` — her daily decisions and reasons
- `protocols/` — weekly diaries and choices, bodies, faces, crystallizations, `changelog.md`
- `test-trade-check.ts`, `test-sweep.ts` — check trades and the sweep without moving money

## Data

`knowledge/facts/`, `knowledge/history/`, `alambic/` and `protocols/` are written by The Girl and pushed every seventh day.

## Run your own

Copy `.env.example` to `.env`, add your own keys and your own wallet (generated on the machine that runs the agent), then `npm install` and `npm run dev`. Never commit `.env` or a keypair.
