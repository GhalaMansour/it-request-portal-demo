/* ============================================================
   Demo configuration.

   aiEndpoint: the URL of your routing worker (see ai-worker/).
   Leave it empty and the demo uses its built-in keyword rules —
   deterministic, offline, free. Paste the worker URL and the
   same demo routes with a real model instead, falling back to
   the rules automatically if the worker is unreachable.

   No API key goes in this file, or anywhere else in this
   repository. The key lives only in the worker's secrets.
   ============================================================ */
window.DEMO_CONFIG = {
  aiEndpoint: "https://it-request-router.ghalamansour.workers.dev"
};
