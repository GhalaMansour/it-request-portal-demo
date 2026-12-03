# Routing worker

Holds the Anthropic API key so the public demo page never sees it.

The demo page is static — anything it can read, every visitor can read. So the
key lives here instead, in Cloudflare's encrypted secret store. The page sends
the request description to this worker; the worker calls the model and returns
only the proposed route.

```
 browser (public)                 worker (private)              Anthropic
 ───────────────                  ────────────────              ─────────
 title, need, benefit  ────────▶  + system prompt    ────────▶  Opus 5.5
                                  + API key (secret)
 { level, reason }     ◀────────  validated JSON     ◀────────  strict JSON
```

**If this worker is unreachable, refuses, or is never deployed, the demo keeps
working** on its built-in keyword rules and says so on screen. The demo cannot
break in front of an audience because of this service.

## Setup

You need a Cloudflare account (free tier is enough) and an Anthropic API key
from <https://console.anthropic.com> → API keys.

```sh
cd ai-worker
npm install
npx wrangler login                      # opens your browser once
npx wrangler secret put ANTHROPIC_API_KEY   # paste the key; it is never written to disk
npx wrangler deploy
```

`deploy` prints a URL like `https://it-request-router.<your-subdomain>.workers.dev`.

Put that URL in `config.js` at the repository root, then commit and push:

```js
window.DEMO_CONFIG = {
  aiEndpoint: "https://it-request-router.<your-subdomain>.workers.dev"
};
```

Leave it `""` to go back to the keyword rules at any time.

## Settings

| Where | What |
| --- | --- |
| `wrangler.toml` → `ALLOWED_ORIGINS` | Which sites may call the worker. Anything else gets 403. |
| `src/index.js` → `MODEL` | `claude-opus-5-5` (default) or `claude-haiku-5-5` for ~40x less cost. |
| `src/index.js` → `SYSTEM` | The routing rules the model follows. Edit this to match a real policy. |

## What it costs

Roughly 900 input and 250 output tokens per classification.

| Model | Per request | Per 100 requests |
| --- | --- | --- |
| `claude-opus-5-5` | ~$0.009 | ~$0.90 |
| `claude-haiku-5-5` | ~$0.0002 | ~$0.02 |

A demo session is a handful of requests. Opus is the better judge of an
ambiguous description; Haiku is faster and cheaper if you are showing the flow
rather than the judgement.

## Before anyone else gets the link

This endpoint is public and spends your credits. It already restricts origins,
caps the body at 4 KB, trims every field, and caps output tokens. For anything
beyond a demo, add a Cloudflare **Rate limiting rule** on the worker's route
(Security → WAF → Rate limiting rules) — a few requests per minute per IP is
plenty — so a stranger with the URL cannot run up a bill.

## Notes

- Refusal fallback is on (`fallbacks: "default"`): if a safety classifier
  declines the request, the API retries it on another model inside the same
  call rather than failing.
- Output is constrained by a schema, so the worker never has to guess at
  free-text parsing. Anything that does not validate returns an error, and the
  page falls back to its rules.
