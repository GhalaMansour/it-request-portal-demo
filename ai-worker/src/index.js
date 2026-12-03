/* ============================================================
   IT Request Portal — routing worker

   Holds the Anthropic API key server-side so the public demo
   page never sees it. Takes a request description, returns a
   proposed route (L1/L2/L3) with the reason behind it.

   The page treats every failure here as "fall back to the
   deterministic keyword rules", so the demo cannot break in
   front of an audience.
   ============================================================ */

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';   // the SDK's zodOutputFormat helper reads zod v4 internals
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

/* Change to 'claude-haiku-5-5' for ~40x lower cost and lower
   latency; Opus is the better judge of an ambiguous request. */
const MODEL = 'claude-opus-5-5';

const MAX_BODY_BYTES = 4096;   // a request form, not an essay
const MAX_FIELD_CHARS = 600;

const RouteSchema = z.object({
  level: z.enum(['L1', 'L2', 'L3', 'UNCLEAR']),
  subtype: z.enum(['service', 'report', 'automation', 'project', 'unknown']),
  reason: z.string(),
  question: z.string(),
  confidence: z.enum(['low', 'medium', 'high'])
});

const SYSTEM = `You route incoming IT requests for Johnson Controls Arabia into one of three delivery routes. You are a proposal step: a human reviewer always decides, and your output is shown to the business user who wrote the request.

The three routes:

L1 — IT request. An existing service, access or permission, a reset, a routine change to something that already runs. Goes straight to the IT service queue. No business questionnaire, no CI approval.

L2 — Delivery project. A bounded enhancement that needs build work but does not change how the business operates across departments. Two kinds:
  - subtype "report": a dashboard, report or analytics output.
  - subtype "automation": a workflow, approval flow or process automation.

L3 — Key project. Connects or changes two or more systems, changes a shared business process, spans departments, or needs a sponsor and a managed set of dependencies. subtype "project".

Rules you must follow:
- Judge scope and impact, never effort. You are not given hours, and hours do not decide the route. IT estimates effort later; 40+ hours is a trigger for review, not an automatic L3.
- The requester never chose a level. Do not treat their wording as a decision.
- If the description genuinely does not say enough to separate an existing service from new build work, or a bounded enhancement from a cross-system change, return level "UNCLEAR" and put one specific question in "question". Do not guess. Use UNCLEAR sparingly — only when the answer would actually change the route.
- "reason": one sentence, under 25 words, plain business English, addressed to the requester. Say what in their request drove the route. No jargon, no restating the rules back.
- "question": the follow-up question when level is UNCLEAR, otherwise an empty string.
- "subtype": "service" for L1, "report" or "automation" for L2, "project" for L3, "unknown" only with UNCLEAR.`;

function corsHeaders(origin, allowed) {
  const ok = origin && allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}

function clean(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, MAX_FIELD_CHARS);
}

export default {
  async fetch(request, env) {
    const allowed = (env.ALLOWED_ORIGINS || '')
      .split(',').map(s => s.trim()).filter(Boolean);
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST')    return json({ error: 'method_not_allowed' }, 405, cors);

    if (allowed.length && (!origin || !allowed.includes(origin))) {
      return json({ error: 'origin_not_allowed' }, 403, cors);
    }

    const declared = Number(request.headers.get('Content-Length') || 0);
    if (declared > MAX_BODY_BYTES) return json({ error: 'payload_too_large' }, 413, cors);

    let input;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json({ error: 'payload_too_large' }, 413, cors);
      input = JSON.parse(text);
    } catch {
      return json({ error: 'invalid_json' }, 400, cors);
    }

    const title   = clean(input.title);
    const need    = clean(input.need);
    const benefit = clean(input.benefit);
    const system  = clean(input.system);
    if (!need && !title) return json({ error: 'empty_request' }, 400, cors);

    if (!env.ANTHROPIC_API_KEY) return json({ error: 'not_configured' }, 503, cors);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

    try {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 2048,
        system: SYSTEM,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: 'low',
          format: zodOutputFormat(RouteSchema)
        },
        messages: [{
          role: 'user',
          content:
            `Request title: ${title}\n` +
            `Business need: ${need}\n` +
            `Expected benefit: ${benefit}\n` +
            `Affected system: ${system}`
        }]
      });

      if (response.stop_reason === 'refusal') {
        return json({ error: 'refused' }, 502, cors);
      }

      const text = response.content
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('');

      const parsed = RouteSchema.safeParse(JSON.parse(text));
      if (!parsed.success) return json({ error: 'bad_model_output' }, 502, cors);

      return json({ ...parsed.data, model: response.model }, 200, cors);

    } catch (err) {
      if (err instanceof Anthropic.RateLimitError)     return json({ error: 'rate_limited' }, 429, cors);
      if (err instanceof Anthropic.AuthenticationError) return json({ error: 'auth_failed' }, 502, cors);
      if (err instanceof Anthropic.APIConnectionError)  return json({ error: 'upstream_unreachable' }, 504, cors);
      if (err instanceof Anthropic.APIError)            return json({ error: 'upstream_error', detail: String(err && err.message || err).slice(0, 300) }, 502, cors);
      return json({ error: 'unexpected', detail: String(err && err.message || err).slice(0, 300) }, 500, cors);
    }
  }
};
