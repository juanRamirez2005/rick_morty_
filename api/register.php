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
if (strlen($username) < 3 || strlen($username) > 50) {
    jsonError('El usuario debe tener entre 3 y 50 caracteres');
}
if (strlen($password) < 4) {
    jsonError('La contraseña debe tener al menos 4 caracteres');
}

$db = getDB();

// ¿Ya existe?
$stmt = $db->prepare('SELECT id FROM dbo.Usuarios WHERE username = ?');
$stmt->execute([$username]);
if ($stmt->fetch()) {
    jsonError('El nombre de usuario ya está registrado', 409);
}

$hash = password_hash($password, PASSWORD_DEFAULT);

try {
    $db->beginTransaction();

    $stmt = $db->prepare('INSERT INTO dbo.Usuarios (username, password_hash) OUTPUT INSERTED.id VALUES (?, ?)');
    $stmt->execute([$username, $hash]);
    $userId = (int) $stmt->fetchColumn();

    $stmt = $db->prepare('INSERT INTO dbo.EstadisticasAhorcado (usuario_id) VALUES (?)');
    $stmt->execute([$userId]);

    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    jsonError('No se pudo registrar el usuario', 500, ['detail' => $e->getMessage()]);
}

$_SESSION['user_id'] = $userId;
$_SESSION['username'] = $username;

jsonOk(['user' => ['id' => $userId, 'username' => $username]]);
