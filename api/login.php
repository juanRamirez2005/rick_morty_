<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

bootstrap();
requireMethod('POST');

$body = jsonInput();
$username = trim($body['username'] ?? '');
$password = $body['password'] ?? '';

if ($username === '' || $password === '') {
    jsonError('Usuario y contraseña son obligatorios');
}

$db = getDB();
$stmt = $db->prepare('SELECT id, username, password_hash FROM dbo.Usuarios WHERE username = ?');
$stmt->execute([$username]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    jsonError('Usuario o contraseña incorrectos', 401);
}

$_SESSION['user_id'] = (int) $user['id'];
$_SESSION['username'] = $user['username'];

jsonOk(['user' => ['id' => (int) $user['id'], 'username' => $user['username']]]);
