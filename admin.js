// ===== Panel: dodawanie usługi przez API, bez przeładowania =====
// Bez JavaScriptu formularz dalej działa po staremu (zwykły POST do admin.php).
const formularz = document.querySelector('#form-dodaj');
const lista = document.querySelector('#lista-uslug');
const licznik = document.querySelector('#licznik-uslug');
const komunikat = document.querySelector('#komunikat');

// Pokazuje zielony albo czerwony komunikat Bootstrapa
function pokazKomunikat(tekst, rodzaj) {
  const ramka = document.createElement('div');
  ramka.className = 'alert alert-' + rodzaj;   // 'success' albo 'danger'
  ramka.setAttribute('role', 'status');
  ramka.textContent = tekst;
  komunikat.replaceChildren(ramka);
}

// Dopisuje nowy wiersz do tabeli. Tylko textContent, żadnego innerHTML.
function dopiszWiersz(usluga) {
  const tr = document.createElement('tr');

  const nazwa = document.createElement('td');
  nazwa.textContent = usluga.nazwa;

  const cena = document.createElement('td');
  cena.className = 'text-end';
  cena.textContent = usluga.cena + ' zł';

  const akcje = document.createElement('td');
  akcje.className = 'text-end';

  const edytuj = document.createElement('a');
  edytuj.className = 'btn btn-sm btn-outline-primary';
  edytuj.href = 'edytuj.php?id=' + usluga.id;
  edytuj.textContent = 'Edytuj';

  // Formularz "Usuń" taki sam jak w PHP, z tym samym tokenem CSRF
  const usun = document.createElement('form');
  usun.method = 'post';
  usun.className = 'd-inline ms-1';
  usun.addEventListener('submit', function (zdarzenie) {
    if (!confirm('Usunąć tę usługę?')) zdarzenie.preventDefault();
  });
  [['csrf', formularz.csrf.value], ['akcja', 'usun'], ['id', usluga.id]].forEach(function ([nazwaPola, wartosc]) {
    const pole = document.createElement('input');
    pole.type = 'hidden';
    pole.name = nazwaPola;
    pole.value = wartosc;
    usun.append(pole);
  });
  const przycisk = document.createElement('button');
  przycisk.className = 'btn btn-sm btn-outline-danger';
  przycisk.textContent = 'Usuń';
  usun.append(przycisk);

  akcje.append(edytuj, usun);
  tr.append(nazwa, cena, akcje);
  lista.append(tr);
  licznik.textContent = lista.children.length;
}

if (formularz) {
  formularz.addEventListener('submit', async function (zdarzenie) {
    zdarzenie.preventDefault();   // zatrzymaj zwykłe wysłanie i przeładowanie

    const nazwa = formularz.nazwa.value.trim();
    const cena = Number(formularz.cena.value);

    try {
      const odpowiedz = await fetch('api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nazwa, cena }),
      });
      const dane = await odpowiedz.json();

      if (odpowiedz.status === 201) {
        dopiszWiersz(dane);
        formularz.reset();
        formularz.nazwa.focus();
        pokazKomunikat('Usługa dodana: ' + dane.nazwa, 'success');
      } else if (odpowiedz.status === 401) {
        pokazKomunikat('Sesja wygasła. Zaloguj się ponownie.', 'danger');
      } else {
        pokazKomunikat(dane.blad || 'Błąd ' + odpowiedz.status, 'danger');
      }
    } catch (blad) {
      pokazKomunikat('Brak połączenia z serwerem. Spróbuj jeszcze raz.', 'danger');
    }
  });
}
