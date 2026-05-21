<?php
// ============================================================
// Helpers compartidos: CORS, sesiones, respuestas JSON
// ============================================================

function bootstrap(): void
{
    $cfg = require __DIR__ . '/config.php';

    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: ' . $cfg['cors_origin']);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function jsonInput(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function jsonOk(array $data = []): void
{
    echo json_encode(array_merge(['ok' => true], $data));
    exit;
}

function jsonError(string $msg, int $status = 400, array $extra = []): void
{
    http_response_code($status);
    echo json_encode(array_merge(['ok' => false, 'error' => $msg], $extra));
    exit;
}

function requireAuth(): int
{
    if (empty($_SESSION['user_id'])) {
        jsonError('No autenticado', 401);
    }
    return (int) $_SESSION['user_id'];
}

function requireMethod(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== strtoupper($method)) {
        jsonError('Método no permitido', 405);
    }
}
