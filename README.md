# IT Request Portal — concept prototype

An interactive prototype of a proposed IT request intake and delivery process:
one intake form, an assistant that proposes a route, and three delivery routes
(L1 service, L2 delivery, L3 project). It includes a guided tour that walks and
explains the flow on the real interface.

**Live demo:** see the GitHub Pages link in the repository's About section.

## What it shows

- One intake form in business language — the requester never picks a level.
- Automatic route proposal with a stated reason, kept as a proposal for a human.
- Route-specific questions: reporting, automation and project each ask differently.
- One request record and ID carried through assessment, approval, delivery and acceptance.
- A decision history on the same record.

## Scope

Everything here is illustrative. Routing uses simple keyword rules, not a live AI
model. No real requests are sent, nothing is stored, and no proposed role or
control is an approved policy.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup and the entrance-motion layer |
| `style.css` | Design system: tokens, components, motion |
| `app.js` | Request state machine and routing rules |
| `tour.js` | Guided spotlight tour |

## Run locally

    python -m http.server 8000

Then open <http://127.0.0.1:8000>.
