(function () {
  'use strict';
  var stan = { sektor: null, wielkosc: null, dostawca: null };

  function wynik(s) {
    if (s.sektor && s.sektor !== 'inny' && (s.wielkosc === 'srednia' || s.wielkosc === 'duza')) {
      return { tytul: s.wielkosc === 'duza' ? 'Prawdopodobnie jesteś podmiotem kluczowym lub ważnym' : 'Prawdopodobnie jesteś podmiotem ważnym', tekst: 'Masz czas do 3 kwietnia 2027 r. na wdrożenie obowiązków. Jeśli firmy nie ma jeszcze w Wykazie KSC, zacznij od sprawdzenia wpisu.' };
    }
    if (s.dostawca === 'tak') return { tytul: 'Ustawa może Cię nie obejmować wprost, ale klienci tak', tekst: 'Firmy objęte NIS2 muszą dbać o bezpieczeństwo łańcucha dostaw, więc będą wymagać zabezpieczeń od dostawców.' };
    return { tytul: 'Raczej poza zakresem ustawy', tekst: 'Niektóre podmioty są objęte niezależnie od wielkości, więc warto to potwierdzić. Podstawowe zabezpieczenia (MFA, backup, EDR) i tak się opłacają.' };
  }

  function odswiez() {
    document.querySelectorAll('[data-pole]').forEach(function (grp) {
      grp.querySelectorAll('button').forEach(function (b) {
        var on = stan[grp.dataset.pole] === b.dataset.v;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
    var gotowe = stan.sektor && stan.wielkosc && stan.dostawca;
    document.getElementById('wynik').hidden = !gotowe;
    document.getElementById('form').hidden = !gotowe;
    if (gotowe) {
      var w = wynik(stan);
      document.getElementById('wTytul').textContent = w.tytul;
      document.getElementById('wTekst').textContent = w.tekst;
    }
  }

  document.querySelectorAll('[data-pole] button').forEach(function (b) {
    b.addEventListener('click', function () { stan[b.parentElement.dataset.pole] = b.dataset.v; odswiez(); });
  });

  var form = document.getElementById('form');
  var msg = document.getElementById('msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.className = ''; msg.textContent = '';
    var f = form.elements;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) { msg.className = 'err'; msg.textContent = 'Podaj poprawny adres e-mail.'; f.email.focus(); return; }
    if (!f.zgodaKontakt.checked) { msg.className = 'err'; msg.textContent = 'Zaznacz zgodę na przesłanie wyniku.'; return; }
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    var dane = { imie: f.imie.value, firma: f.firma.value, email: f.email.value, telefon: f.telefon.value, www: f.www.value,
      sektor: stan.sektor, wielkosc: stan.wielkosc, dostawca: stan.dostawca, zgodaKontakt: f.zgodaKontakt.checked, zgodaMarketing: f.zgodaMarketing.checked, zrodlo: location.href };
    var w = wynik(stan);
    var wysylka = window.gWyslij
      ? window.gWyslij(dane, 'Test NIS2 – proszę o wynik i pierwsze kroki', 'Wynik testu: ' + w.tytul + '\n\nSektor: ' + stan.sektor + '\nWielkość: ' + stan.wielkosc + '\nDostawca dla firm z NIS2: ' + stan.dostawca +
          '\n\nImię: ' + f.imie.value + '\nFirma: ' + f.firma.value + '\nE-mail: ' + f.email.value + '\nTelefon: ' + f.telefon.value + '\n\nZgoda na kontakt: tak' + (f.zgodaMarketing.checked ? '\nZgoda na informacje o ofercie: tak' : ''))
      : fetch('api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) })
          .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.blad || 'Błąd'); return j; }); });
    wysylka.then(function (x) {
        var h = document.createElement('h3'), p = document.createElement('p');
        p.className = 'sub';
        if (x && x.mailto) { h.textContent = 'Otwieram Twój program pocztowy.'; p.textContent = 'Wiadomość z wynikiem jest gotowa, wystarczy ją wysłać. Odpiszę z listą pierwszych kroków.'; }
        else { h.textContent = 'Dziękuję!'; p.textContent = 'Wynik i link do umówienia bezpłatnej rozmowy są już w Twojej skrzynce. Sprawdź też folder spam.'; }
        form.innerHTML = ''; form.appendChild(h); form.appendChild(p);
      })
      .catch(function (err) { msg.className = 'err'; msg.textContent = err.message; btn.disabled = false; });
  });
})();
