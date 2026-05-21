<?php
require_once __DIR__ . '/helpers.php';
bootstrap();

if (empty($_SESSION['user_id'])) {
    jsonError('No autenticado', 401);
}

jsonOk([
    'user' => [
        'id' => (int) $_SESSION['user_id'],
        'username' => $_SESSION['username'] ?? ''
    ]
]);
