-- ============================================================
-- 01. Crear la base de datos RickMortyApp
-- Ejecutar conectado a la instancia (local) como administrador.
-- ============================================================

USE master;
GO

IF DB_ID('RickMortyApp') IS NULL
BEGIN
    CREATE DATABASE RickMortyApp;
    PRINT 'Base de datos RickMortyApp creada correctamente.';
END
ELSE
BEGIN
    PRINT 'La base de datos RickMortyApp ya existe.';
END
GO
