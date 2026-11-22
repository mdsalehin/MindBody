# Mindbody — project quick facts

| | |
|---|---|
| What | Fitness & wellness studio platform (classes, appointments, memberships, check-in, payments, staff schedules, branded client app) |
| Platform | SELISE Blocks OS — IAM, Data, Logic, Mail, Storage |
| Frontend | React + Vite in `web/`, talks to Blocks only via `@seliseblocks/client` |
| Blocks project | Mindbody · `Df5dcc33cc7b4429bad1a357a1d9ae617` · dev · https://dfeepq.slsblx.com |
| CLI | `blocks` 0.11.0, account `default`, project selected |
| Login client | Mindbody Web `8dce40a3-615f-442b-8117-45a2e05875c2` |
| App user | md.salahin@selisegroup.com (role `clouduser`) |
| GitHub | https://github.com/mdsalehin/MindBody (user `mdsalehin`; empty and public on 2026-11-19; not yet connected in Blocks) |

## Run locally (Terminal)
```
cd /Users/salahin/Mindbody/web
npm run dev
```
Open **https://dfeepq.slsblx.com** (no port; the dev server listens on 443) — not `http://`, not `localhost`. Blocks' own pages (activation, password reset) send people back to this address.

## Check Blocks state (Terminal)
```
blocks doctor
blocks auth status
```

## Folders
- `web/` — React app (scaffolded by `blocks new web`)
- `docs/superpowers/specs/` — designs
- `.agents/skills/` — Blocks skills (source of truth); `AGENTS.md` — Blocks rules
- `claude/` — these notes
- `docs/prd/word/` — formal PRD + Tech Design (Word, BN/EN); `docs/prd/pdf/` — same as PDF; generator and how to rebuild in `docs/prd/word/generator/README.md`
