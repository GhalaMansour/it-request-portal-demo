# IT Request Portal — concept prototype

An interactive prototype of a proposed IT request intake and delivery process:
one intake form, an assistant that proposes a route, and three delivery routes
(L1 service, L2 delivery, L3 project). A guided tour walks and explains the
flow on the real interface.

**Live demo:** see the GitHub Pages link in the repository's About section.

## What it shows

- One intake form in business language — the requester never picks a level.
- A route proposed automatically **with its reason**, kept as a proposal for a human.
- Route-specific questions: reporting, automation and project each ask differently.
- One request record and ID carried through assessment, approval, delivery and acceptance.
- A decision history on the same record.

## Two routing engines

| `config.js` | Routing | Needs |
| --- | --- | --- |
| `aiEndpoint: ""` *(default)* | Built-in keyword rules — instant, offline, free | nothing |
| `aiEndpoint: "https://…workers.dev"` | Claude, through your own worker | a Cloudflare worker + an API key |

The page always falls back to the rules if the worker is unreachable, and
labels on screen which engine produced the proposal. See
[`ai-worker/README.md`](ai-worker/README.md) to turn the model on.

**No API key is in this repository, and none belongs here.** The page is
static, so anything it can read is public. The key lives only in the worker's
encrypted secrets.

## Scope

Everything here is illustrative. No real requests are sent, nothing is stored,
and no proposed role or control is an approved policy.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup and the entrance-motion layer |
| `style.css` | Design system: tokens, components, motion |
| `app.js` | Request state machine, keyword rules, assistant call |
| `tour.js` | Guided spotlight tour |
| `config.js` | Which routing engine to use |
| `ai-worker/` | Cloudflare worker that holds the API key |

## Run locally

    python -m http.server 8000

Then open <http://127.0.0.1:8000>.
