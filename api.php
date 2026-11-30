<?php
// API Szprychy: cennik w formacie JSON
//   GET  api.php          → wszystkie usługi (200)
//   GET  api.php?max=100  → usługi do 100 zł (200)
//   POST api.php          → nowa usługa z panelu (201), tylko po zalogowaniu
require 'baza.php';

header('Content-Type: application/json; charset=utf-8');   // to jest JSON, nie HTML

// Wysyła kod statusu i dane jako JSON, potem kończy skrypt
function odpowiedz(int $kod, array $dane): void
{
    http_response_code($kod);
    echo json_encode($dane, JSON_UNESCAPED_UNICODE);   // "dętki", nie "dętki"
    exit;
}

$metoda = $_SERVER['REQUEST_METHOD'];

// ===== GET: odczyt cennika =====
if ($metoda === 'GET') {
    $max = (int) ($_GET['max'] ?? 0);

    if ($max > 0) {
        $z = $pdo->prepare('SELECT id, nazwa, cena, popularnosc FROM uslugi WHERE cena <= :max ORDER BY cena');
        $z->execute(['max' => $max]);
        $uslugi = $z->fetchAll();
    } else {
        $uslugi = $pdo->query('SELECT id, nazwa, cena, popularnosc FROM uslugi ORDER BY cena')->fetchAll();
    }

    odpowiedz(200, $uslugi);
}

// ===== POST: dodanie usługi z panelu =====
if ($metoda === 'POST') {
    session_start();

    // 1. Tylko zalogowany admin
    if (empty($_SESSION['uzytkownik'])) {
        odpowiedz(401, ['blad' => 'Zaloguj się, żeby dodawać usługi.']);
    }

    // 2. Tylko JSON (formularz z obcej strony nie ustawi tego nagłówka)
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        odpowiedz(415, ['blad' => 'Wyślij dane jako JSON.']);
    }

    // 3. JSON nie trafia do $_POST, czytamy surową treść żądania
    $dane = json_decode(file_get_contents('php://input'), true);
    if (!is_array($dane)) {
        odpowiedz(400, ['blad' => 'Nieprawidłowy JSON.']);
    }

    // 4. Walidacja: serwer sprawdza zawsze, nawet gdy sprawdził już JS
    $nazwa = is_string($dane['nazwa'] ?? null) ? trim($dane['nazwa']) : '';
    $cena = is_numeric($dane['cena'] ?? null) ? (int) $dane['cena'] : 0;

    if (!preg_match('/^.{1,100}$/u', $nazwa) || $cena <= 0) {
        odpowiedz(400, ['blad' => 'Podaj nazwę (do 100 znaków) i cenę większą od zera.']);
    }

    // 5. Zapis i odpowiedź 201 z nową usługą
    $z = $pdo->prepare('INSERT INTO uslugi (nazwa, cena) VALUES (:nazwa, :cena)');
    $z->execute(['nazwa' => $nazwa, 'cena' => $cena]);

    odpowiedz(201, [
        'id'          => (int) $pdo->lastInsertId(),
        'nazwa'       => $nazwa,
        'cena'        => $cena,
        'popularnosc' => 0,
    ]);
}

// ===== Każda inna metoda (PUT, DELETE…) =====
header('Allow: GET, POST');
odpowiedz(405, ['blad' => 'Metoda niedozwolona.']);
