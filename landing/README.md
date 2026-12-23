# Bussola landing page

The static site for **usebussola.com**, separate from the app in `../src`.
Plain HTML and one stylesheet: no build step, no dependencies, no JavaScript.
Every file is served as it sits on disk.

| File | |
|---|---|
| `index.html` | The whole pitch: sources, keys, pricing, self-hosting, questions |
| `privacy.html`, `terms.html`, `imprint.html` | Legal pages, **drafts** (see below) |
| `404.html` | Serve it for unmatched paths |
| `features.html`, `connectors.html`, `pricing.html`, `security.html`, `open-source.html` | Redirects from the former pages |
| `styles.css` | Tokens copied from `../src/app/globals.css`; `light-dark()` follows the system |

Preview with `npx serve landing`, or the `landing` entry in `.claude/launch.json`.

The compass is nine radio buttons. `:has(:checked)` turns the needle and shows
the reading, so it works from the keyboard and without a script.

## Keep it true

| Claim | Source of truth |
|---|---|
| 52 widgets and their names | `src/lib/widgets/registry.ts` |
| Nine sources and the token each needs | `src/lib/connectors/catalog.ts` |
| Prices, limits, history | `src/lib/billing/plans.ts` |

`assets/og-card.jpg` (1200×630) is the hero, photographed. Header and footer
are repeated in the four real pages on purpose; that is the price of no build.

## Before launch

- [ ] Fill in every `class="todo"` in the legal pages and have a lawyer read them.
- [ ] Point `hello@`, `privacy@` and `security@usebussola.com` at a real inbox.
- [ ] Check the processor table in `privacy.html` against the signed contracts.
