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

  // nagłówek etapami: 1) animuje się grafika, zatrzymuje się, 2) animuje się logo, 3) wszystko zamiera
  var film = $('.heroVid'), logo = $('.logoVid');
  if (film) {
    var etap = 0, naEkranie = true;
    var zamroz = function () {
      etap = 2; film.pause();
      if (logo) {
        logo.pause(); logo.poster = 'static/img/logo-anim-koniec.jpg'; logo.classList.add('jest');
        try { if (logo.duration) logo.currentTime = logo.duration; } catch (e) {}
      }
    };
    var graj = function (v) { var p = v.play(); if (p && p.catch) p.catch(zamroz); };
    var biezacy = function () { return etap === 0 ? film : etap === 1 ? logo : null; };
    if (reduced) zamroz();
    else {
      film.addEventListener('ended', function () {
        if (!logo) { etap = 2; return; }
        etap = 1; logo.classList.add('jest');
        if (naEkranie) graj(logo);
      });
      if (logo) logo.addEventListener('ended', function () {
        etap = 2; film.classList.add('zamr'); logo.classList.add('zamr');
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          naEkranie = e[0].isIntersecting; var v = biezacy();
          if (!v) return;
          if (naEkranie) graj(v); else v.pause();
        }).observe($('.hero'));
      } else graj(film);
    }
  }

  // filmy w banerach: ciągła pętla, zatrzymana poza ekranem i przy ograniczonym ruchu
  // też animowany znak w nagłówku (.brandVid): pauza poza ekranem i przy ograniczonym ruchu (zostaje statyczny plakat)
  $$('.banVid, .herbVid, .brandVid').forEach(function (v) {
    if (reduced) { v.removeAttribute('autoplay'); v.pause(); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    }).observe(v);
  });

  // animowane napisy: każdy nagłówek z data-fx dostaje własne wejście, gdy pojawi się na ekranie
  if (!reduced) {
    var CALE = { skan: 1, podkresl: 1, ostrosc: 1, blask: 1 }, SLOWA = { slowa: 1 };
    var ZNAKI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$<>/';
    $$('[data-fx]').forEach(function (el) {
      var fx = el.getAttribute('data-fx'), txt = el.textContent;
      if (el.tagName !== 'SPAN') el.setAttribute('aria-label', txt);
      var box = document.createElement('span'); box.className = 'fxIn'; box.setAttribute('aria-hidden', 'true');
      if (CALE[fx]) { box.textContent = txt; el.classList.add('fxCaly'); }
      else {
        var n = 0;
        txt.split(' ').forEach(function (slowo, k) {
          if (k) box.appendChild(document.createTextNode(' '));
          var w = document.createElement('span'); w.className = 'w';
          (SLOWA[fx] ? [slowo] : Array.from(slowo)).forEach(function (ch) {
            var z = document.createElement('span'); z.className = 'z'; z.textContent = ch; z.setAttribute('data-c', ch);
            z.style.setProperty('--i', SLOWA[fx] ? k : n++);
            z.style.setProperty('--r', Math.random().toFixed(3));
            w.appendChild(z);
          });
          box.appendChild(w);
        });
      }
      el.textContent = ''; el.appendChild(box);
      if (fx === 'pisanie') { var kur = document.createElement('span'); kur.className = 'kursor'; kur.setAttribute('aria-hidden', 'true'); el.appendChild(kur); }
      el.classList.add('fx', 'fx-' + fx);
    });
    var szyfruj = function (el) {
      var zs = $$('.z', el), t0 = performance.now();
      zs.forEach(function (z) { z.style.width = z.getBoundingClientRect().width + 'px'; z.style.textAlign = 'center'; z.classList.add('x'); });
      (function krok(t) {
        var dt = t - t0, zostalo = 0;
        zs.forEach(function (z, i) {
          if (!z.classList.contains('x')) return;
          if (dt > 300 + i * 45) { z.textContent = z.getAttribute('data-c'); z.classList.remove('x'); z.style.width = ''; z.style.textAlign = ''; }
          else { zostalo++; if (Math.random() < 0.45) z.textContent = ZNAKI.charAt(Math.floor(Math.random() * ZNAKI.length)); }
        });
        if (zostalo) requestAnimationFrame(krok);
      })(t0);
    };
    var odpal = function (el) {
      setTimeout(function () {
        el.classList.add('gra');
        if (el.classList.contains('fx-szyfr')) szyfruj(el);
      }, +(el.getAttribute('data-opoz') || 0));
    };
    var fxy = $$('.fx');
    if ('IntersectionObserver' in window) {
      var fxObs = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { fxObs.unobserve(e.target); odpal(e.target); } });
      }, { threshold: 0.35 });
      fxy.forEach(function (el) { fxObs.observe(el); });
    } else fxy.forEach(odpal);
  }

  // demo procesu: kometa przelatuje przez kolejne etapy, zegar liczy czas procesu
  var box = $('#demoBox');
  if (box) {
    var btn = $('#demoStart'), kroki = $$('#demo .krok'), info = $('#demoInfo'), zeg = $('#demoClock'), tor = $('.tor', box), scena = $('.flowStage', box);
    var czasy = kroki.map(function (k) { var p = $('.t', k).textContent.split(':'); return +p[0] * 60 + +p[1]; });
    var KONIEC = czasy[czasy.length - 1], TRWA = 7000, raf = 0, pozycje = [0, 1], widac = false, petla = 0, pis = [];
    var opisy = kroki.map(function (k) { return $('.d', k).textContent; });
    function pisz(n) {
      var el = $('.d', kroki[n]), txt = opisy[n], i = 0;
      el.textContent = '';
      pis[n] = setInterval(function () {
        i += 2; el.textContent = txt.slice(0, i);
        if (i >= txt.length) { clearInterval(pis[n]); kroki[n].classList.add('pisane'); }
      }, 28);
    }
    var zegTxt = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); };
    var ease = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    function uloz() {
      var b = scena.getBoundingClientRect();
      var c = kroki.map(function (k) { var r = $('.node', k).getBoundingClientRect(); return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top }; });
      var a = c[0], z = c[c.length - 1], poziomo = Math.abs(z.x - a.x) >= Math.abs(z.y - a.y);
      tor.classList.toggle('h', poziomo); tor.classList.toggle('v', !poziomo);
      tor.style.left = (poziomo ? a.x : a.x - 3) + 'px';
      tor.style.top = (poziomo ? a.y - 3 : a.y) + 'px';
      tor.style.width = (poziomo ? z.x - a.x : 6) + 'px';
      tor.style.height = (poziomo ? 6 : z.y - a.y) + 'px';
      var dl = poziomo ? z.x - a.x : z.y - a.y;
      pozycje = c.map(function (p) { return dl ? (poziomo ? p.x - a.x : p.y - a.y) / dl : 0; });
    }
    function ustaw(s) {
      var i = 0; while (i < czasy.length - 2 && s > czasy[i + 1]) i++;
      var f = (s - czasy[i]) / (czasy[i + 1] - czasy[i]);
      tor.style.setProperty('--p', pozycje[i] + (pozycje[i + 1] - pozycje[i]) * ease(Math.max(0, Math.min(1, f))));
      zeg.textContent = zegTxt(s);
      kroki.forEach(function (k, n) {
        if (s >= czasy[n] && !k.classList.contains('akt')) {
          k.classList.add('akt');
          if (!reduced) pisz(n);
          info.textContent = 'Etap ' + (n + 1) + ' z ' + kroki.length + ': ' + $('strong', k).textContent + '.';
        }
      });
    }
    function koniec() {
      kroki[kroki.length - 1].classList.add('fin');
      tor.classList.remove('lot');
      info.textContent = 'Efekt: gotowa oferta wysłana w ok. 30 sekund (czas zależy od szybkości API łączonych systemów).';
      if (!reduced) petla = setTimeout(function () { if (widac) start(); else box.dataset.czeka = '1'; }, 3500);
    }
    function start() {
      cancelAnimationFrame(raf); clearTimeout(petla); delete box.dataset.czeka; uloz();
      pis.forEach(clearInterval);
      kroki.forEach(function (k, n) { k.classList.remove('akt', 'fin', 'pisane'); $('.d', k).textContent = opisy[n]; });
      tor.style.setProperty('--p', 0);
      if (reduced) { ustaw(KONIEC); koniec(); return; }
      tor.classList.add('lot');
      var t0 = performance.now();
      (function klatka(t) {
        var s = Math.min(KONIEC, (t - t0) / TRWA * KONIEC);
        ustaw(s);
        if (s < KONIEC) raf = requestAnimationFrame(klatka); else koniec();
      })(t0);
    }
    btn.addEventListener('click', start);
    uloz();
    window.addEventListener('resize', uloz);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(uloz);
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (e) {
        widac = e[0].isIntersecting;
        if (widac && (!box.dataset.start || box.dataset.czeka)) { box.dataset.start = '1'; start(); }
      }, { threshold: 0.45 });
      obs.observe(box);
    } else start();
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
