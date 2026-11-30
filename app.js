// ===== Menu na telefonie =====
const przycisk = document.querySelector('.menu-toggle');
const menu = document.querySelector('.menu');

przycisk.addEventListener('click', function () {
  const otwarte = menu.classList.toggle('menu--open');
  przycisk.setAttribute('aria-expanded', otwarte);
});

// ===== Ciemny motyw =====
const motyw = document.querySelector('.theme-toggle');

function ustawMotyw(ciemny) {
  document.body.classList.toggle('dark', ciemny);
  motyw.setAttribute('aria-pressed', ciemny);
  motyw.textContent = ciemny ? '☀️' : '🌙';
}

// Po wejściu na stronę: przywróć zapamiętany wybór
let zapisany = null;
try {
  zapisany = localStorage.getItem('motyw');
} catch (e) {}
ustawMotyw(zapisany === 'ciemny');

motyw.addEventListener('click', function () {
  const ciemny = !document.body.classList.contains('dark');
  ustawMotyw(ciemny);
  try {
    localStorage.setItem('motyw', ciemny ? 'ciemny' : 'jasny');
  } catch (e) {}
});

// ===== Kalkulator wyceny =====
const opcje = document.querySelectorAll('.wycena input[type="checkbox"]');
const suma = document.querySelector('.wycena__suma');
const info = document.querySelector('.wycena__info');

function przelicz() {
  let razem = 0;
  let ile = 0;

  opcje.forEach(function (opcja) {
    if (opcja.checked) {
      razem = razem + Number(opcja.value);
      ile = ile + 1;
    }
  });

  let rabat = 0;
  if (ile >= 3) {
    rabat = Math.round(razem * 0.1);
  }

  suma.textContent = (razem - rabat) + ' zł';

  if (ile === 0) {
    info.textContent = 'Wybierz usługi z listy';
  } else if (rabat > 0) {
    info.textContent = 'Usług: ' + ile + ', w tym rabat −' + rabat + ' zł';
  } else {
    info.textContent = 'Usług: ' + ile + '. Dobierz jeszcze ' + (3 - ile) + ', a dostaniesz rabat';
  }
}

opcje.forEach(function (opcja) {
  opcja.addEventListener('change', przelicz);
});

// ===== Godziny otwarcia: czy teraz otwarte? =====
const godzinyOtwarcia = {
  0: null,      // niedziela: zamknięte
  1: [9, 18],   // poniedziałek
  2: [9, 18],
  3: [9, 18],
  4: [9, 18],
  5: [9, 18],   // piątek
  6: [9, 14]    // sobota
};

const status = document.querySelector('.status');
const teraz = new Date();
const dzien = teraz.getDay();                               // 0 = niedziela, 6 = sobota
const godzina = teraz.getHours() + teraz.getMinutes() / 60; // np. 14:30 → 14.5
const dzisiaj = godzinyOtwarcia[dzien];

if (dzisiaj && godzina >= dzisiaj[0] && godzina < dzisiaj[1]) {
  status.textContent = '🟢 Teraz otwarte, do ' + dzisiaj[1] + ':00';
  status.classList.add('status--otwarte');
} else {
  status.textContent = '🔴 Teraz zamknięte';
  status.classList.add('status--zamkniete');
}

// Podświetl wiersz z dzisiejszym dniem
document.querySelectorAll('.godziny li').forEach(function (wiersz) {
  const dni = wiersz.dataset.dni.split(',');
  if (dni.includes(String(dzien))) {
    wiersz.classList.add('dzis');
  }
});

// ===== Liczniki w panelu: nabijają się od zera =====
const bezAnimacji = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('.licznik').forEach(function (licznik) {
  const cel = Number(licznik.dataset.cel);
  const miejsca = Number(licznik.dataset.miejsca || 0);
  const koncowka = licznik.dataset.koncowka || '';
  const czasTrwania = 1500; // milisekundy
  let start = null;

  function pokaz(wartosc) {
    licznik.textContent = wartosc.toFixed(miejsca).replace('.', ',') + koncowka;
  }

  function klatka(czas) {
    if (start === null) {
      start = czas;
    }
    const postep = Math.min((czas - start) / czasTrwania, 1); // od 0 do 1
    pokaz(cel * postep);
    if (postep < 1) {
      requestAnimationFrame(klatka);
    }
  }

  if (bezAnimacji) {
    pokaz(cel);
  } else {
    requestAnimationFrame(klatka);
  }
});

// ===== Sekcje wjeżdżają, gdy do nich przewiniesz =====
const sekcje = document.querySelectorAll('main section:not(.hero)');

const obserwator = new IntersectionObserver(function (wpisy) {
  wpisy.forEach(function (wpis) {
    if (wpis.isIntersecting) {
      wpis.target.classList.add('widoczne');
      obserwator.unobserve(wpis.target); // wystarczy raz
    }
  });
}, { threshold: 0.15 });

if (!bezAnimacji) {
  sekcje.forEach(function (sekcja) {
    sekcja.classList.add('ukryte');
    obserwator.observe(sekcja);
  });
}

// ===== Lab 4: cennik z API (fetch) =====
// Działa tylko w index.php, bo tylko tam jest <p id="status">.
// Na GitHub Pages (index.html) nie ma PHP, więc ten kod się nie uruchamia.
const statusInfo = document.querySelector('#status');
const cialoTabeli = document.querySelector('.price-table tbody');

// Rysuje wiersze tabeli z tablicy usług
function pokazTabele(uslugi) {
  cialoTabeli.replaceChildren();   // usuń stare wiersze

  if (uslugi.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 2;
    td.textContent = 'Brak usług w tej cenie.';
    tr.append(td);
    cialoTabeli.append(tr);
    return;
  }

  uslugi.forEach(function (usluga) {
    const tr = document.createElement('tr');

    const nazwa = document.createElement('td');
    nazwa.textContent = usluga.nazwa;          // textContent, nie innerHTML: ochrona przed XSS

    const cena = document.createElement('td');
    cena.className = 'num';
    cena.textContent = usluga.cena + ' zł';

    tr.append(nazwa, cena);
    cialoTabeli.append(tr);
  });
}

// Pobiera usługi z api.php i rysuje tabelę
async function wczytajUslugi() {
  statusInfo.textContent = 'Wczytuję cennik…';
  try {
    const odpowiedz = await fetch('api.php');                          // 1. wyślij i poczekaj
    if (!odpowiedz.ok) throw new Error('HTTP ' + odpowiedz.status);    // 2. ok = kody 200–299
    const uslugi = await odpowiedz.json();                             // 3. JSON → tablica
    pokazTabele(uslugi);                                               // 4. narysuj
    statusInfo.textContent = 'Cennik na żywo z API · usług: ' + uslugi.length;
  } catch (blad) {
    statusInfo.textContent = 'Nie udało się wczytać cennika.';
  }
}

if (statusInfo) {
  wczytajUslugi();
}
