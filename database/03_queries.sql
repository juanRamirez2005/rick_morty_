-- ============================================================
-- 03. Queries que ejecuta el backend PHP
-- (referencia para inspección manual; el backend usa las
--  mismas sentencias con parámetros preparados)
-- ============================================================

USE RickMortyApp;
GO

-- ===== USUARIOS =====

-- Registrar usuario nuevo
-- INSERT INTO dbo.Usuarios (username, password_hash) VALUES (?, ?);

-- Verificar si un username ya existe
-- SELECT id FROM dbo.Usuarios WHERE username = ?;

-- Login: obtener hash de un usuario
-- SELECT id, username, password_hash FROM dbo.Usuarios WHERE username = ?;

-- Inicializar stats al registrar
-- INSERT INTO dbo.EstadisticasAhorcado (usuario_id) VALUES (?);


-- ===== FAVORITOS =====

-- Listar favoritos de un usuario
-- SELECT id, personaje_id, nombre, imagen, especie, estado,
--        genero, origen, ubicacion, fecha_agregado
-- FROM dbo.PersonajesFavoritos
-- WHERE usuario_id = ?
-- ORDER BY fecha_agregado DESC;

-- Agregar favorito
-- INSERT INTO dbo.PersonajesFavoritos
--     (usuario_id, personaje_id, nombre, imagen, especie, estado, genero, origen, ubicacion)
-- VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);

-- Quitar favorito
-- DELETE FROM dbo.PersonajesFavoritos
-- WHERE usuario_id = ? AND personaje_id = ?;

-- Verificar si un personaje ya es favorito
-- SELECT id FROM dbo.PersonajesFavoritos
-- WHERE usuario_id = ? AND personaje_id = ?;


-- ===== AHORCADO =====

-- Obtener estadísticas
-- SELECT victorias, derrotas, racha_actual, racha_maxima
-- FROM dbo.EstadisticasAhorcado
-- WHERE usuario_id = ?;

-- Registrar victoria
-- UPDATE dbo.EstadisticasAhorcado
-- SET victorias = victorias + 1,
--     racha_actual = racha_actual + 1,
--     racha_maxima = CASE WHEN racha_actual + 1 > racha_maxima
--                         THEN racha_actual + 1 ELSE racha_maxima END,
--     fecha_actualizacion = GETDATE()
-- WHERE usuario_id = ?;

-- Registrar derrota
-- UPDATE dbo.EstadisticasAhorcado
-- SET derrotas = derrotas + 1,
--     racha_actual = 0,
--     fecha_actualizacion = GETDATE()
-- WHERE usuario_id = ?;

-- Reiniciar racha (al salir de un juego en progreso)
-- UPDATE dbo.EstadisticasAhorcado
-- SET racha_actual = 0, fecha_actualizacion = GETDATE()
-- WHERE usuario_id = ?;


-- ===== Inspección manual =====
SELECT * FROM dbo.Usuarios;
SELECT * FROM dbo.PersonajesFavoritos;
SELECT * FROM dbo.EstadisticasAhorcado;
GO
