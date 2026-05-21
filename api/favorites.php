<?php
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

bootstrap();
$userId = requireAuth();
$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $db->prepare(
        'SELECT personaje_id AS id, nombre AS name, imagen AS image,
                especie AS species, estado AS status, genero AS gender,
                origen AS origin_name, ubicacion AS location_name,
                fecha_agregado
         FROM dbo.PersonajesFavoritos
         WHERE usuario_id = ?
         ORDER BY fecha_agregado DESC'
    );
    $stmt->execute([$userId]);
    $rows = $stmt->fetchAll();

    $favorites = array_map(function ($r) {
        return [
            'id' => (int) $r['id'],
            'name' => $r['name'],
            'image' => $r['image'],
            'species' => $r['species'],
            'status' => $r['status'],
            'gender' => $r['gender'],
            'origin' => ['name' => $r['origin_name']],
            'location' => ['name' => $r['location_name']],
            'episode' => [],
        ];
    }, $rows);

    jsonOk(['favorites' => $favorites]);
}

if ($method === 'POST') {
    $body = jsonInput();
    $charId = (int) ($body['id'] ?? 0);
    if ($charId <= 0) jsonError('ID de personaje inválido');

    $stmt = $db->prepare('SELECT id FROM dbo.PersonajesFavoritos WHERE usuario_id = ? AND personaje_id = ?');
    $stmt->execute([$userId, $charId]);
    if ($stmt->fetch()) {
        jsonOk(['message' => 'Ya estaba en favoritos']);
    }

    $stmt = $db->prepare(
        'INSERT INTO dbo.PersonajesFavoritos
            (usuario_id, personaje_id, nombre, imagen, especie, estado, genero, origen, ubicacion)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $userId,
        $charId,
        $body['name'] ?? '',
        $body['image'] ?? '',
        $body['species'] ?? '',
        $body['status'] ?? '',
        $body['gender'] ?? '',
        $body['origin']['name'] ?? ($body['origin_name'] ?? ''),
        $body['location']['name'] ?? ($body['location_name'] ?? ''),
    ]);
    jsonOk();
}

if ($method === 'DELETE') {
    $charId = (int) ($_GET['id'] ?? 0);
    if ($charId <= 0) jsonError('ID de personaje inválido');

    $stmt = $db->prepare('DELETE FROM dbo.PersonajesFavoritos WHERE usuario_id = ? AND personaje_id = ?');
    $stmt->execute([$userId, $charId]);
    jsonOk();
}

jsonError('Método no permitido', 405);
