/* ============================================================
   Guided tour — a spotlight that walks the demo and explains it.
   Drives the real UI (no mock screenshots), so what the visitor
   sees during the tour is exactly what they can do afterwards.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var frame  = function () { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); };

  /* ---- plausible content used while the tour fills the form ---- */
  var DEMO = {
    indicators: 'Revenue, units sold and margin by region',
    data:       'Existing approved sales data source',
    users:      'Regional sales managers',
    frequency:  'Daily',
    lead:       'Reporting delivery lead',
    note:       ''
  };

  function futureDate(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function fillForm() {
    document.querySelectorAll('#form [data-field]').forEach(function (el) {
      if (el.value) return;
      var key = el.dataset.field.replace(/^d_/, '');
      if (DEMO[key] != null && DEMO[key] !== '') { el.value = DEMO[key]; return; }
      if (el.type === 'date')        el.value = futureDate(42);
      else if (el.type === 'number') el.value = 60;
      else if (el.tagName !== 'SELECT') el.value = 'To be confirmed with IT';
    });
    document.querySelectorAll('#form [data-check]').forEach(function (el) { el.checked = true; });
  }

  function clickPrimary() {
    var b = document.querySelector('#actions button.primary');
    if (b) b.click();
  }

  /* ---- the script ------------------------------------------- */
  var STEPS = [
    {
      sel: '.cases',
      title: 'Three example requests',
      body: 'Each one is a different kind of need. Pick one and the same request record follows it all the way from submission to acceptance.',
      before: function () {
        var keep = window.confirm;
        window.confirm = function () { return true; };
        var c = document.querySelector('[data-case="1"]');
        if (c) c.click();
        window.confirm = keep;
      }
    },
    {
      sel: '.record',
      title: 'One record, one ID',
      body: 'The request ID is created the moment the form is submitted. Every assessment, approval, delivery note and handover stays attached to this same record.'
    },
    {
      sel: '.stepsbar',
      title: 'The route, at a glance',
      body: 'These are the stages for this request, and the bar underneath fills as it advances. The stages themselves change with the route.'
    },
    {
      sel: '#form',
      title: 'The form is in business language',
      body: 'Need, benefit, owner, affected system. The requester never chooses L1, L2 or L3 — removing that choice is the point of the model.'
    },
    {
      sel: '#actions button.primary',
      title: 'One button does the routing',
      body: 'Next hands the description to the assistant, which proposes a route and states the reason behind it.'
    },
    {
      sel: '#form .notice',
      title: 'A proposal, with its reason',
      body: 'Here it suggested L2 because this is a reporting enhancement. The reason is shown, and a human still makes the decision.',
      before: function () { clickPrimary(); }
    },
    {
      sel: '#form',
      title: 'Only the questions this route needs',
      body: 'Reporting asks for indicators, data source, users and refresh. An automation request would ask about steps, triggers and exceptions; a project about sponsor and dependencies.'
    },
    {
      sel: '.lanes',
      title: 'IT and CI review in parallel',
      body: 'Each department gets its own lane and endorses separately. IT assesses effort, ownership and capacity; CI confirms the classification and controls. Neither waits for the other, and either can return the request on its own.',
      before: function () { fillForm(); clickPrimary(); }
    },
    {
      sel: '.endorsements',
      title: 'The two endorsements meet once',
      body: 'The joint decision opens only after both lanes have endorsed. The approver reads the IT and CI endorsements side by side, and still decides — approve, defer, reject, or send the whole route back for reassessment.',
      before: function () {
        fillForm(); clickPrimary();                              /* IT endorses  */
        var ci = document.querySelector('[data-lane="ci"]');
        if (ci) ci.click();
        fillForm(); clickPrimary();                              /* CI endorses  */
        clickPrimary();                                          /* joint decision */
      }
    },
    {
      sel: '.audit',
      title: 'Every decision stays on the record',
      body: 'Open the decision history at any stage: who routed it, what was asked, what was approved and when.',
      before: function () {
        var d = document.querySelector('.audit');
        if (d) d.open = true;
      }
    },
    {
      sel: '.tools',
      title: 'The full operating model',
      body: 'Process blueprint opens the proposed stage-by-stage model for all three routes side by side. That is the end of the tour — the demo stays where you left it.',
      before: function () {
        var d = document.querySelector('.audit');
        if (d) d.open = false;
      }
    }
  ];

  /* ---- overlay ----------------------------------------------- */
  var layer = document.createElement('div');
  layer.className = 'tourlayer';
  layer.hidden = true;
  layer.innerHTML =
    '<div class="tourhole"></div>' +
    '<div class="tourcard" role="dialog" aria-modal="true" aria-labelledby="tourTitle">' +
      '<span class="step"></span>' +
      '<h3 id="tourTitle"></h3>' +
      '<p></p>' +
      '<div class="tourfoot">' +
        '<div class="tourdots" aria-hidden="true"></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="ghost" data-tour="end">End</button>' +
        '<button type="button" class="ghost" data-tour="back">Back</button>' +
        '<button type="button" class="primary" data-tour="next">Next</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(layer);

  var hole    = layer.querySelector('.tourhole');
  var card    = layer.querySelector('.tourcard');
  var elStep  = card.querySelector('.step');
  var elTitle = card.querySelector('h3');
  var elBody  = card.querySelector('p');
  var elDots  = card.querySelector('.tourdots');
  var btnNext = card.querySelector('[data-tour="next"]');
  var btnBack = card.querySelector('[data-tour="back"]');

  for (var i = 0; i < STEPS.length; i++) elDots.appendChild(document.createElement('i'));

  var at = -1;
  var busy = false;
  var target = null;

  function place() {
    if (!target) return;
    var r = target.getBoundingClientRect();
    var pad = 8;
    var top = Math.max(6, r.top - pad);
    var left = Math.max(6, r.left - pad);
    var w = Math.min(r.width + pad * 2, window.innerWidth - 12);
    var h = Math.min(r.height + pad * 2, window.innerHeight - 12);
    hole.style.top = top + 'px';
    hole.style.left = left + 'px';
    hole.style.width = w + 'px';
    hole.style.height = h + 'px';

    var cw = card.offsetWidth, ch = card.offsetHeight, gap = 16;
    var ct, cl;
    if (top + h + gap + ch < window.innerHeight) ct = top + h + gap;        /* below */
    else if (top - gap - ch > 0)                 ct = top - gap - ch;        /* above */
    else                                         ct = Math.max(12, (window.innerHeight - ch) / 2);
    cl = left + w / 2 - cw / 2;
    cl = Math.min(Math.max(12, cl), window.innerWidth - cw - 12);
    card.style.top = ct + 'px';
    card.style.left = cl + 'px';
  }

  var ticking = false;
  function reposition() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; place(); });
  }

  /* The assistant may take a few seconds. Wait for its panel to
     clear so the spotlight lands on the result, not the spinner. */
  async function settle() {
    var limit = Date.now() + 20000;
    while (document.querySelector('#form .thinking') && Date.now() < limit) {
      await new Promise(function (r) { setTimeout(r, 120); });
    }
    await frame();
  }

  function resolve(sel) {
    return document.querySelector(sel) || document.getElementById('form');
  }

  async function show(n) {
    if (busy) return;
    if (n < 0 || n >= STEPS.length) return end();
    busy = true;
    var step = STEPS[n];
    if (step.before) { step.before(); await settle(); }

    at = n;
    target = resolve(step.sel);
    if (target) {
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
      await frame();
    }

    elStep.textContent = 'Step ' + (n + 1) + ' of ' + STEPS.length;
    elTitle.textContent = step.title;
    elBody.textContent = step.body;
    btnBack.disabled = n === 0;
    btnNext.textContent = n === STEPS.length - 1 ? 'Finish' : 'Next';
    for (var i = 0; i < elDots.children.length; i++) {
      var d = elDots.children[i];
      d.className = i === n ? 'on' : (i < n ? 'past' : '');
    }
    place();
    btnNext.focus({ preventScroll: true });
    busy = false;
  }

  function start() {
    layer.hidden = false;
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    show(0);
  }

  function end() {
    layer.hidden = true;
    at = -1;
    target = null;
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('scroll', reposition, true);
    window.removeEventListener('resize', reposition);
    var b = document.getElementById('tourstart');
    if (b) b.focus({ preventScroll: true });
  }

  function onKey(e) {
    if (layer.hidden) return;
    if (e.key === 'Escape')      { e.preventDefault(); end(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
    else if (e.key === 'ArrowLeft')  { e.preventDefault(); show(at - 1); }
  }

  card.addEventListener('click', function (e) {
    var act = e.target.getAttribute && e.target.getAttribute('data-tour');
    if (act === 'next') show(at + 1);
    else if (act === 'back') show(at - 1);
    else if (act === 'end') end();
  });

  var starter = document.getElementById('tourstart');
  if (starter) starter.addEventListener('click', start);
})();
