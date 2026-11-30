<?php
// API Szprychy: cennik w formacie JSON
//   GET  api.php          → wszystkie usługi (200)
//   GET  api.php?max=100  → usługi do 100 zł (200)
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

// ===== Każda inna metoda (POST, PUT, DELETE…) =====
header('Allow: GET');
odpowiedz(405, ['blad' => 'Metoda niedozwolona.']);
