(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var zl = function (v) { return Math.round(v).toLocaleString('pl-PL') + ' zł'; };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EMAIL = 'jakubglagol@gmail.com';

  // Wysyłka formularza: na serwerze z panelem trafia do /api/lead; na hostingu statycznym
  // (brak API) otwiera program pocztowy z gotową wiadomością.
  window.gWyslij = function (dane, temat, tresc) {
    return fetch('api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) })
      .then(function (r) {
        if (r.status === 404 || r.status === 405 || r.status === 501) return { mailto: true };
        return r.json().then(function (j) { if (!r.ok) throw new Error(j.blad || 'Nie udało się wysłać.'); return j; });
      }, function () { return { mailto: true }; })
      .then(function (x) {
        if (x && x.mailto) {
          location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(temat) + '&body=' + encodeURIComponent(tresc);
          return { mailto: true };
        }
        return x;
      });
  };

  // dane z config.json (gdy działa serwer z panelem)
  fetch('api/firma').then(function (r) { return r.ok ? r.json() : null; }).then(function (f) {
    if (!f) return;
    var kal = $('[data-firma-kalendarz]');
    if (kal && /^https:\/\//.test(f.kalendarzUrl || '')) { kal.href = f.kalendarzUrl; kal.target = '_blank'; kal.rel = 'noopener'; kal.hidden = false; }
  }).catch(function () {});

  $$('[data-rok]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // menu mobilne
  var menuBtn = $('#menuBtn'), nav = $('#nav');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }); });
  }

  // odliczanie do 3.04.2027
  var start = new Date('2026-04-03T00:00:00+02:00').getTime();
  var koniec = new Date('2027-04-03T00:00:00+02:00').getTime();
  function odliczaj() {
    var now = Date.now();
    var dni = Math.max(0, Math.ceil((koniec - now) / 86400000));
    var proc = Math.min(100, Math.max(0, Math.round((now - start) / (koniec - start) * 100)));
    $$('[data-dni]').forEach(function (el) { el.textContent = dni; });
    $$('[data-proc]').forEach(function (el) { el.textContent = proc; });
    $$('[data-postep]').forEach(function (el) { el.style.width = proc + '%'; });
  }
  odliczaj();
  setInterval(odliczaj, 3600000);

  // demo procesu
  var demoBtn = $('#demoStart');
  if (demoBtn) {
    var kroki = $$('#demo .krok'), info = $('#demoInfo'), timers = [];
    demoBtn.addEventListener('click', function () {
      timers.forEach(clearTimeout); timers = [];
      kroki.forEach(function (k) { k.classList.remove('akt'); });
      demoBtn.disabled = true;
      var odstep = reduced ? 0 : 900;
      kroki.forEach(function (k, i) {
        timers.push(setTimeout(function () {
          k.classList.add('akt');
          info.textContent = 'Krok ' + (i + 1) + ' z ' + kroki.length + ': ' + $('strong', k).textContent + ' (' + $('.t', k).textContent + ')';
          if (i === kroki.length - 1) {
            demoBtn.disabled = false; demoBtn.textContent = 'Uruchom jeszcze raz';
            info.textContent = 'Gotowe: oferta wysłana po ok. 30 sekundach. Czas zależy od systemów, z którymi łączy się proces.';
          }
        }, i * odstep));
      });
    });
  }

  // kalkulator
  var pola = { h: $('#roiH'), s: $('#roiS'), p: $('#roiP'), w: $('#roiW'), a: $('#roiA') };
  function licz() {
    var h = +pola.h.value, s = +pola.s.value, p = +pola.p.value, w = +pola.w.value, a = +pola.a.value;
    $('#oH').textContent = h + ' h'; $('#oS').textContent = zl(s); $('#oP').textContent = p + '%'; $('#oW').textContent = zl(w); $('#oA').textContent = zl(a);
    var godz = h * 52 / 12 * p / 100, osz = godz * s, netto = osz - a;
    $('#rOsz').textContent = zl(osz);
    $('#rGodz').textContent = 'ok. ' + Math.round(godz) + ' godzin pracy miesięcznie wraca do zespołu';
    $('#rNetto').textContent = zl(netto);
    $('#rNetto').style.color = netto > 0 ? '' : 'var(--err)';
    $('#rZwrot').textContent = netto > 0 ? (w / netto < 1 ? 'w mniej niż miesiąc' : 'po ok. ' + Math.ceil(w / netto) + ' mies.') : 'przy tych liczbach się nie zwróci';
  }
  if (pola.h) { Object.keys(pola).forEach(function (k) { pola[k].addEventListener('input', licz); }); licz(); }

  function podziekuj(form, x, okTxt) {
    form.innerHTML = '';
    var h = document.createElement('h3');
    var p = document.createElement('p'); p.className = 'sub';
    if (x.mailto) { h.textContent = 'Otwieram Twój program pocztowy.'; p.textContent = 'Wiadomość jest gotowa, wystarczy ją wysłać. Jeśli program się nie otworzył, napisz na ' + EMAIL + ' albo zadzwoń: 572 331 824.'; }
    else { h.textContent = 'Dziękuję, zapytanie dotarło.'; p.textContent = okTxt; }
    form.appendChild(h); form.appendChild(p);
  }

  // zapytanie o wykonawcę
  var wForm = $('#wForm'), wMsg = $('#wMsg');
  if (wForm) wForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = wForm.elements;
    wMsg.className = ''; wMsg.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) { wMsg.className = 'err'; wMsg.textContent = 'Podaj poprawny adres e-mail.'; f.email.focus(); return; }
    if (!f.zgodaKontakt.checked || !f.zgodaPrzekazanie.checked) { wMsg.className = 'err'; wMsg.textContent = 'Do pośrednictwa potrzebne są obie zgody.'; return; }
    var btn = $('button[type=submit]', wForm); btn.disabled = true;
    gWyslij(
      { typ: 'kontakt', temat: 'wykonawca', kategoria: f.kategoria.value, lokalizacja: f.lokalizacja.value, wiadomosc: f.opis.value, imie: f.imie.value, firma: f.firma.value,
        email: f.email.value, telefon: f.telefon.value, www: f.www.value, zgodaKontakt: true, zgodaPrzekazanie: true, zrodlo: location.href },
      'Zapytanie o wykonawcę: ' + f.kategoria.value + (f.lokalizacja.value ? ' – ' + f.lokalizacja.value : ''),
      'Rodzaj inwestycji: ' + f.kategoria.value + '\nLokalizacja: ' + f.lokalizacja.value + '\nOpis: ' + f.opis.value + '\n\nImię i nazwisko: ' + f.imie.value + '\nFirma: ' + f.firma.value +
        '\nE-mail: ' + f.email.value + '\nTelefon: ' + f.telefon.value + '\n\nZgoda na kontakt: tak\nZgoda na przekazanie danych maks. 3 wykonawcom: tak'
    ).then(function (x) { podziekuj(wForm, x, 'Zadzwonię, żeby doprecyzować potrzeby, zwykle w ciągu jednego dnia roboczego.'); })
      .catch(function (err) { wMsg.className = 'err'; wMsg.textContent = err.message; btn.disabled = false; });
  });

  // formularz kontaktowy
  var form = $('#kForm'), msg = $('#kMsg');
  if (form) {
    var temat = new URLSearchParams(location.search).get('temat');
    if (temat && form.elements.temat.querySelector('option[value="' + temat + '"]')) form.elements.temat.value = temat;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      msg.className = ''; msg.textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) { msg.className = 'err'; msg.textContent = 'Podaj poprawny adres e-mail.'; f.email.focus(); return; }
      if (!f.zgodaKontakt.checked) { msg.className = 'err'; msg.textContent = 'Zaznacz zgodę na kontakt.'; return; }
      var btn = $('button[type=submit]', form); btn.disabled = true;
      var tematTxt = f.temat.options[f.temat.selectedIndex].text;
      gWyslij(
        { typ: 'kontakt', temat: f.temat.value, imie: f.imie.value, firma: f.firma.value, email: f.email.value, telefon: f.telefon.value,
          wiadomosc: f.wiadomosc.value, www: f.www.value, zgodaKontakt: f.zgodaKontakt.checked, zgodaMarketing: f.zgodaMarketing.checked, zrodlo: location.href },
        'Zapytanie ze strony: ' + tematTxt,
        'Temat: ' + tematTxt + '\nImię i nazwisko: ' + f.imie.value + '\nFirma: ' + f.firma.value + '\nE-mail: ' + f.email.value + '\nTelefon: ' + f.telefon.value + '\n\n' + f.wiadomosc.value +
          '\n\nZgoda na kontakt: tak' + (f.zgodaMarketing.checked ? '\nZgoda na informacje o ofercie: tak' : '')
      ).then(function (x) { podziekuj(form, x, 'Potwierdzenie jest w Twojej skrzynce. Odezwę się w ciągu jednego dnia roboczego.'); }).catch(function (err) { msg.className = 'err'; msg.textContent = err.message; btn.disabled = false; });
    });
  }
})();
