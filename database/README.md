# Base de datos — RickMortyApp

Scripts SQL para SQL Server.

## Orden de ejecución

1. `01_create_database.sql` — crea la base de datos `RickMortyApp`.
2. `02_create_tables.sql` — crea las tres tablas:
   - **Usuarios** — credenciales (usuario, hash de contraseña).
   - **PersonajesFavoritos** — favoritos por usuario (FK a Usuarios, cascade delete).
   - **EstadisticasAhorcado** — victorias, derrotas, racha actual y racha máxima por usuario.
3. `03_queries.sql` — referencia de las queries que ejecuta el backend (todas parametrizadas en PHP).

## Cómo ejecutar

Desde SQL Server Management Studio (SSMS), conéctate a `(local)` y abre/ejecuta cada `.sql` en orden.

O desde línea de comandos con `sqlcmd`:

```powershell
sqlcmd -S localhost -E -i 01_create_database.sql
sqlcmd -S localhost -E -i 02_create_tables.sql
```

`-E` usa Autenticación de Windows. Para SQL Auth: `sqlcmd -S localhost -U sa -P TuPassword -i ...`

## Modelo de datos

```
Usuarios (1) ────< PersonajesFavoritos
   │
   └────── (1:1) EstadisticasAhorcado
```

- Al registrar un usuario, el backend inserta también una fila en `EstadisticasAhorcado` con todo en cero.
- `PersonajesFavoritos` tiene `UNIQUE (usuario_id, personaje_id)` para evitar duplicados.
- `ON DELETE CASCADE` en ambas relaciones: al borrar un usuario se borran sus favoritos y stats.
