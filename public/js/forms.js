/* SulSerio Farm — invio moduli (contatti, investitori, prevalutazione).
   Endpoint configurato in src/config.ts (SITE.formEndpoint) → public/api/invia.php */
(function () {
  var me = document.currentScript;
  var ENDPOINT = (me && me.dataset.endpoint) || '/api/invia.php';
  var PREVIEW = me && me.dataset.preview === '1';

  function collect(form) {
    var out = {};
    new FormData(form).forEach(function (v, k) {
      if (typeof v !== 'string') return;
      v = v.trim();
      if (k in out) { out[k] = [].concat(out[k], v); } else { out[k] = v; }
    });
    return out;
  }

  function validate(scope) {
    var ok = true, first = null;
    scope.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.closest('.hp') || el.disabled || el.type === 'hidden') return;
      var field = el.closest('.field');
      if (el.type === 'tel') {
        var cifre = el.value.replace(/\D/g, '').length;
        el.setCustomValidity(el.value && (cifre < 8 || cifre > 15) ? 'Numero non valido' : '');
      }
      var valid = el.checkValidity();
      if (el.required && el.type === 'checkbox' && !el.name) valid = el.checked;
      // gruppi di checkbox/radio con data-required sul fieldset
      if (field && field.dataset.required && (el.type === 'checkbox' || el.type === 'radio')) {
        valid = !!field.querySelector('input:checked');
      }
      if (field) field.classList.toggle('invalid', !valid);
      el.setAttribute('aria-invalid', valid ? 'false' : 'true');
      if (!valid) { ok = false; if (!first) first = el; }
    });
    if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return ok;
  }

  function send(tipo, data, endpoint) {
    data = Object.assign({ modulo: tipo, pagina: location.pathname, inviato_il: new Date().toISOString() }, data);
    if (data.sito_web) return Promise.resolve({ ok: true }); // honeypot: bot
    if (PREVIEW) {
      console.info('[anteprima] invio simulato', data);
      return new Promise(function (r) { setTimeout(function () { r({ ok: true, preview: true }); }, 700); });
    }
    return fetch(endpoint || ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
    }).then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); });
  }

  function msg(form, ok, text, link) {
    var m = form.querySelector('.form-msg');
    if (!m) return;
    m.className = 'form-msg ' + (ok ? 'ok' : 'ko');
    m.textContent = text;
    if (link) { var a = document.createElement('a'); a.href = link.href; a.textContent = link.label; m.appendChild(document.createTextNode(' ')); m.appendChild(a); }
  }

  // Accesso al portfolio: nell'anteprima statica si simula con il browser; online decide il server (cookie).
  function segnaAccesso() { try { localStorage.setItem('ssf_acc', '1'); } catch (e) { try { sessionStorage.setItem('ssf_acc', '1'); } catch (e2) {} } }
  function destinazione(form) {
    var a = form.querySelector('.form-next'), href = a ? a.href : '/portfolio/';
    try { var n = new URLSearchParams(location.search).get('next'); if (n && /^\/portfolio(\/|$)/.test(n) && n.indexOf('//') === -1) href = n; } catch (e) {}
    return href;
  }

  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field');
      if (f && f.classList.contains('invalid')) { f.classList.remove('invalid'); e.target.setAttribute('aria-invalid', 'false'); }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) { msg(form, false, 'Controlla i campi evidenziati.'); return; }
      var btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.textContent = 'Invio in corso…';
      var tipo = form.dataset.form;
      var dati = collect(form);
      if (tipo === 'accesso-link') dati.next = (function () { try { return new URLSearchParams(location.search).get('next') || ''; } catch (e) { return ''; } })();
      send(tipo, dati, form.dataset.endpoint).then(function (res) {
        if (res && res.ok) {
          form.reset();
          if (tipo === 'investitore') {
            segnaAccesso();
            if (form.dataset.redirect === '1') { location.href = destinazione(form); return; }
            msg(form, true, 'Registrazione completata: il portfolio è ora consultabile.', { href: destinazione(form), label: 'Vai al portfolio' });
          } else if (tipo === 'accesso-link') {
            msg(form, true, res.preview
              ? "Anteprima: online riceveresti un'email con il link di accesso."
              : "Se l'indirizzo è registrato, riceverai a breve un'email con il link di accesso.");
          } else {
            msg(form, true, res.preview
              ? 'Anteprima: invio simulato. Online il messaggio arriverà a SulSerio e riceverai una conferma via email.'
              : 'Grazie, abbiamo ricevuto il messaggio. Ti risponderemo entro pochi giorni lavorativi.');
          }
        } else {
          msg(form, false, (res && res.error) || 'Invio non riuscito. Riprova o scrivi a info@sulseriofarm.it.');
        }
      }).catch(function () {
        msg(form, false, 'Invio non riuscito. Riprova o scrivi a info@sulseriofarm.it.');
      }).finally(function () { btn.disabled = false; btn.innerHTML = btn.dataset.label; });
    });
  });

  window.SSForms = { send: send, validate: validate, collect: collect };
})();
