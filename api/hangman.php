<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

bootstrap();
$userId = requireAuth();
$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

function getStats(PDO $db, int $userId): array
{
    $stmt = $db->prepare(
        'SELECT victorias, derrotas, racha_actual, racha_maxima
         FROM dbo.EstadisticasAhorcado WHERE usuario_id = ?'
    );
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        $db->prepare('INSERT INTO dbo.EstadisticasAhorcado (usuario_id) VALUES (?)')->execute([$userId]);
        return ['wins' => 0, 'losses' => 0, 'streak' => 0, 'maxStreak' => 0];
    }
    return [
        'wins' => (int) $row['victorias'],
        'losses' => (int) $row['derrotas'],
        'streak' => (int) $row['racha_actual'],
        'maxStreak' => (int) $row['racha_maxima'],
    ];
}

if ($method === 'GET') {
    jsonOk(['stats' => getStats($db, $userId)]);
}

if ($method === 'POST') {
    $body = jsonInput();
    $action = $body['action'] ?? '';

    if ($action === 'win') {
        $sql = 'UPDATE dbo.EstadisticasAhorcado
                SET victorias = victorias + 1,
                    racha_actual = racha_actual + 1,
                    racha_maxima = CASE WHEN racha_actual + 1 > racha_maxima
                                        THEN racha_actual + 1 ELSE racha_maxima END,
                    fecha_actualizacion = GETDATE()
                WHERE usuario_id = ?';
    } elseif ($action === 'lose') {
        $sql = 'UPDATE dbo.EstadisticasAhorcado
                SET derrotas = derrotas + 1,
                    racha_actual = 0,
                    fecha_actualizacion = GETDATE()
                WHERE usuario_id = ?';
    } elseif ($action === 'break_streak') {
        $sql = 'UPDATE dbo.EstadisticasAhorcado
                SET racha_actual = 0, fecha_actualizacion = GETDATE()
                WHERE usuario_id = ?';
    } elseif ($action === 'reset') {
        $sql = 'UPDATE dbo.EstadisticasAhorcado
                SET victorias = 0, derrotas = 0, racha_actual = 0, racha_maxima = 0,
                    fecha_actualizacion = GETDATE()
                WHERE usuario_id = ?';
    } else {
        jsonError('Acción no válida (usa: win, lose, break_streak, reset)');
    }

    // Asegurar que la fila exista
    getStats($db, $userId);
    $db->prepare($sql)->execute([$userId]);

    jsonOk(['stats' => getStats($db, $userId)]);
}

jsonError('Método no permitido', 405);
