-- ============================================================
-- 02. Crear tablas de la aplicación
-- ============================================================

USE RickMortyApp;
GO

-- ---------- Tabla Usuarios ----------
IF OBJECT_ID('dbo.Usuarios', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuarios (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        username        NVARCHAR(50)  NOT NULL UNIQUE,
        password_hash   NVARCHAR(255) NOT NULL,
        fecha_creacion  DATETIME      NOT NULL DEFAULT GETDATE()
    );
    PRINT 'Tabla Usuarios creada.';
END
GO

-- ---------- Tabla PersonajesFavoritos ----------
IF OBJECT_ID('dbo.PersonajesFavoritos', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PersonajesFavoritos (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id      INT           NOT NULL,
        personaje_id    INT           NOT NULL,
        nombre          NVARCHAR(100) NOT NULL,
        imagen          NVARCHAR(500),
        especie         NVARCHAR(50),
        estado          NVARCHAR(20),
        genero          NVARCHAR(20),
        origen          NVARCHAR(150),
        ubicacion       NVARCHAR(150),
        fecha_agregado  DATETIME      NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Favoritos_Usuario
            FOREIGN KEY (usuario_id) REFERENCES dbo.Usuarios(id) ON DELETE CASCADE,
        CONSTRAINT UQ_Favorito_Usuario_Personaje
            UNIQUE (usuario_id, personaje_id)
    );
    PRINT 'Tabla PersonajesFavoritos creada.';
END
GO

-- ---------- Tabla EstadisticasAhorcado ----------
IF OBJECT_ID('dbo.EstadisticasAhorcado', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.EstadisticasAhorcado (
        id                  INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id          INT       NOT NULL UNIQUE,
        victorias           INT       NOT NULL DEFAULT 0,
        derrotas            INT       NOT NULL DEFAULT 0,
        racha_actual        INT       NOT NULL DEFAULT 0,
        racha_maxima        INT       NOT NULL DEFAULT 0,
        fecha_actualizacion DATETIME  NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Stats_Usuario
            FOREIGN KEY (usuario_id) REFERENCES dbo.Usuarios(id) ON DELETE CASCADE
    );
    PRINT 'Tabla EstadisticasAhorcado creada.';
END
GO

PRINT '=== Estructura creada correctamente ===';
GO
