/* SulSerio Farm — Prevalutazione online (percorsi Startup e PMI).
   - Navigazione a passi con validazione per passo
   - Bozza salvata sul dispositivo (localStorage) finché non si invia
   - Classificazione interna (priorità A/B/C) inviata solo a SulSerio, mai mostrata all'utente */
(function () {
  var KEY = 'ss-prevalutazione-';
  var entrances = document.querySelectorAll('.entrance');
  var wizards = {};

  function arr(v) { return v ? [].concat(v) : []; }
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  /* ---------- Classificazione interna ---------- */
  var currentForm = null;
  function interessiAlti() {
    if (!currentForm) return [];
    return [].filter.call(currentForm.querySelectorAll('.scale'), function (r) {
      var c = r.querySelector('input:checked'); return c && +c.value >= 4;
    }).map(function (r) { return r.dataset.label; });
  }

  var SCORE = {
    startup: function (d) {
      var s = 0;
      s += { 'Sì, con almeno una exit': 3, 'Sì': 2 }[d.esperienza] || 0;
      s += { 'Tutti i soci a tempo pieno': 3, 'Almeno un socio a tempo pieno': 2 }[d.impegno] || 0;
      s += { '1': 1, '2': 3, '3': 3, '4 o più': 2 }[d.n_soci] || 0;
      s += Math.min(arr(d.competenze).length, 4);
      s += { 'Prototipo': 1, 'MVP o progetto pilota': 2, 'Primi clienti paganti': 3, 'Ricavi ricorrenti': 4 }[d.stadio] || 0;
      var ev = arr(d.evidenze).filter(function (x) { return x.indexOf('Nessun') !== 0; });
      s += Math.min(ev.length, 3);
      s += { 'Fino a 10.000 €': 1, '10.000 – 50.000 €': 2, 'Oltre 50.000 €': 3 }[d.capitale_founder] || 0;
      s += { "Sì, anche all'incubatore": 3, 'Sì, a investitori esterni': 2 }[d.equity] || 0;
      s += { 'Contatti in corso': 1, 'Impegni o term sheet ricevuti': 3 }[d.investitori] || 0;
      var note = [];
      if (d.equity === "Sì, anche all'incubatore") note.push("Aperta all'ingresso dell'incubatore nel capitale");
      if (d.impegno === 'Tutti part-time') note.push('Nessun socio a tempo pieno');
      var alti = interessiAlti(); if (alti.length) note.push('Interesse alto (4–5) per: ' + alti.join('; '));
      return { punteggio: s, massimo: 29, priorita: s >= 18 ? 'A' : s >= 11 ? 'B' : 'C', note: note };
    },
    pmi: function (d) {
      var s = 0;
      s += ({ 'Entro 6 mesi': 3, 'Tra 6 e 12 mesi': 2, 'Oltre 12 mesi': 1 }[d.orizzonte] || 0) * 2;
      s += { '1 – 5 M€': 1, '5 – 20 M€': 2, '20 – 50 M€': 3, 'Oltre 50 M€': 3 }[d.fatturato] || 0;
      s += { '5 – 10': 1, '10 – 25': 2, 'Oltre 25': 2 }[d.anni] || 0;
      var note = [];
      if (d.advisor === 'Sì') note.push('Altri advisor già coinvolti');
      var crit = arr(d.situazione).filter(function (x) { return /Centrale Rischi|Erario|Debiti da rateizzare|Assenza di ricavi/.test(x); });
      if (crit.length) note.push('Da approfondire: ' + crit.join(', '));
      return { punteggio: s, massimo: 11, priorita: s >= 8 ? 'A' : s >= 5 ? 'B' : 'C', note: note };
    },
  };

  function init(w) {
    var k = w.dataset.path, key = KEY + k;
    var form = w.querySelector('form');
    var steps = [].slice.call(form.querySelectorAll('.step'));
    var bar = w.querySelector('.progress__bar i');
    var tTitle = w.querySelector('.wz-step-title'), tN = w.querySelector('.wz-step-n');
    var prev = w.querySelector('.wz-prev'), next = w.querySelector('.wz-next'), send = w.querySelector('.wz-send');
    var summary = w.querySelector('.summary'), done = w.querySelector('.done'), progress = w.querySelector('.progress');
    var i = 0, testo = '';

    function show(n, focus) {
      i = Math.max(0, Math.min(n, steps.length - 1));
      steps.forEach(function (s, j) { s.classList.toggle('active', j === i); });
      bar.style.width = ((i + 1) / steps.length * 100) + '%';
      tTitle.textContent = steps[i].dataset.title;
      tN.textContent = 'Passo ' + (i + 1) + ' di ' + steps.length;
      prev.style.visibility = i === 0 ? 'hidden' : 'visible';
      var last = i === steps.length - 1;
      next.hidden = last; send.hidden = !last;
      if (last) buildSummary();
      if (focus) {
        var h = steps[i].querySelector('h2');
        h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
        w.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      save();
    }

    function scheda() {
      return steps.slice(0, -1).map(function (s, j) {
        var campi = [];
        s.querySelectorAll('.field[data-label], .scale[data-label]').forEach(function (f) {
          var v;
          if (f.querySelector('input[type=radio], input[type=checkbox]')) {
            v = [].map.call(f.querySelectorAll('input:checked'), function (x) { return x.value; }).join(', ');
          } else {
            var el = f.querySelector('input, select, textarea'); v = el ? el.value.trim() : '';
          }
          if (v) campi.push({ label: f.dataset.label, valore: v + (f.dataset.suffix || '') });
        });
        return { sezione: s.dataset.title, passo: j, campi: campi };
      });
    }

    function buildSummary() {
      var sc = scheda();
      summary.textContent = '';
      testo = 'PREVALUTAZIONE ' + k.toUpperCase() + ' — SulSerio Farm\n';
      sc.forEach(function (sez) {
        var sec = document.createElement('section');
        var h = document.createElement('h3'); h.textContent = sez.sezione;
        var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Modifica';
        b.addEventListener('click', function () { show(sez.passo, true); });
        h.appendChild(b); sec.appendChild(h);
        var dl = document.createElement('dl');
        testo += '\n' + sez.sezione.toUpperCase() + '\n';
        sez.campi.forEach(function (c) {
          var dt = document.createElement('dt'); dt.textContent = c.label;
          var dd = document.createElement('dd'); dd.textContent = c.valore;
          dl.appendChild(dt); dl.appendChild(dd);
          testo += c.label + ': ' + c.valore + '\n';
        });
        if (!sez.campi.length) { var dd = document.createElement('dd'); dd.textContent = 'Nessuna risposta'; dl.appendChild(dd); }
        sec.appendChild(dl); summary.appendChild(sec);
      });
    }

    function save() {
      var d = SSForms.collect(form); delete d.privacy; delete d.sito_web;
      store(key, { step: i, data: d });
    }
    function restore() {
      var s = load(key); if (!s || !s.data) return;
      Object.keys(s.data).forEach(function (n) {
        var vals = arr(s.data[n]);
        form.querySelectorAll('[name="' + n + '"]').forEach(function (el) {
          if (el.type === 'checkbox' || el.type === 'radio') el.checked = vals.indexOf(el.value) !== -1;
          else el.value = vals[0] || '';
        });
      });
      i = Math.min(s.step || 0, steps.length - 1);
    }

    function marcaScale() { form.querySelectorAll('.scale').forEach(function (r) { r.classList.toggle('has-value', !!r.querySelector('input:checked')); }); }
    form.querySelectorAll('.scale__clear').forEach(function (b) {
      b.addEventListener('click', function () {
        b.closest('.scale').querySelectorAll('input').forEach(function (x) { x.checked = false; });
        marcaScale(); save();
      });
    });
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.closest('.scale')) marcaScale();
      // "Nessuno/Nessuna" esclude le altre voci, e viceversa
      if (t.type === 'checkbox' && t.name !== 'privacy') {
        var group = form.querySelectorAll('input[name="' + t.name + '"]');
        var isNone = t.value.indexOf('Nessun') === 0;
        if (t.checked) group.forEach(function (x) { if (x !== t && (isNone || x.value.indexOf('Nessun') === 0)) x.checked = false; });
      }
      var f = t.closest('.field'); if (f) f.classList.remove('invalid');
      save();
    });
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field');
      if (f && f.classList.contains('invalid')) { f.classList.remove('invalid'); e.target.setAttribute('aria-invalid', 'false'); }
      save();
    });

    next.addEventListener('click', function () { if (SSForms.validate(steps[i])) show(i + 1, true); });
    prev.addEventListener('click', function () { show(i - 1, true); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (i < steps.length - 1) { if (SSForms.validate(steps[i])) show(i + 1, true); return; }
      var m = steps[i].querySelector('.form-msg');
      if (!SSForms.validate(steps[i])) { m.className = 'form-msg ko'; m.textContent = 'Serve il consenso privacy per inviare la scheda.'; return; }
      var d = SSForms.collect(form);
      currentForm = form;
      var cl = SCORE[k](d);
      var payload = Object.assign({}, d, {
        percorso: k,
        priorita: cl.priorita,
        punteggio: cl.punteggio + '/' + cl.massimo,
        note_interne: cl.note,
        scheda: scheda(),
      });
      send.disabled = true; var lbl = send.innerHTML; send.textContent = 'Invio in corso…';
      SSForms.send('prevalutazione-' + k, payload).then(function (res) {
        if (res && res.ok) {
          store(key, null);
          form.hidden = true; progress.hidden = true; done.hidden = false;
          if (res.preview) w.querySelector('.wz-preview-note').hidden = false;
          done.querySelector('h2').setAttribute('tabindex', '-1'); done.querySelector('h2').focus({ preventScroll: true });
          w.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          m.className = 'form-msg ko'; m.textContent = (res && res.error) || 'Invio non riuscito. Riprova tra poco o scrivi a info@sulseriofarm.it.';
        }
      }).catch(function () {
        m.className = 'form-msg ko'; m.textContent = 'Invio non riuscito. Riprova tra poco o scrivi a info@sulseriofarm.it.';
      }).finally(function () { send.disabled = false; send.innerHTML = lbl; });
    });

    w.querySelector('.wz-copy').addEventListener('click', function (e) {
      var b = e.currentTarget;
      try {
        navigator.clipboard.writeText(testo).then(function () { b.textContent = 'Scheda copiata'; }, function () { b.textContent = 'Copia non disponibile'; });
      } catch (err) { b.textContent = 'Copia non disponibile'; }
    });

    restore();
    marcaScale();
    show(i, false);
    return { el: w };
  }

  document.querySelectorAll('.wz').forEach(function (w) { wizards[w.dataset.path] = init(w); });

  function choose(k, scroll) {
    if (!wizards[k]) return;
    entrances.forEach(function (e) { e.setAttribute('aria-pressed', String(e.dataset.path === k)); });
    Object.keys(wizards).forEach(function (x) { wizards[x].el.hidden = x !== k; });
    if (scroll) wizards[k].el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  entrances.forEach(function (e) {
    e.addEventListener('click', function () {
      choose(e.dataset.path, true);
      try { history.replaceState(null, '', '#' + e.dataset.path); } catch (err) {}
    });
  });
  function fromHash() { var h = location.hash.replace('#', ''); if (wizards[h]) choose(h, false); }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
