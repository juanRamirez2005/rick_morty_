# Rick and Morty App

App web con login, favoritos y juego del ahorcado, conectada a la API pública de Rick y Morty. Persistencia en SQL Server vía backend PHP.

## Estructura

```
aplicacion_dinamica/
├── index.html          # App principal (requiere sesión)
├── login.html          # Login + register
├── styles.css / login.css
├── script.js / login.js
├── api/                # Backend PHP
│   ├── config.php      # Credenciales de SQL Server
│   ├── db.php          # Conexión PDO
│   ├── helpers.php     # CORS, sesiones, JSON helpers
│   ├── register.php
│   ├── login.php
│   ├── logout.php
│   ├── me.php
│   ├── favorites.php
│   └── hangman.php
└── database/           # Scripts SQL
    ├── 01_create_database.sql
    ├── 02_create_tables.sql
    └── 03_queries.sql
```

## Requisitos

- **SQL Server** (Express o superior) escuchando en el puerto **1433** (por defecto).
- **PHP 7.4+** con las extensiones `pdo_sqlsrv` y `sqlsrv` habilitadas.
- **Microsoft ODBC Driver 17/18 for SQL Server** instalado.

### Verificar PHP

```powershell
php -m | findstr sqlsrv
```

Deberías ver `pdo_sqlsrv` y `sqlsrv`. Si no están, descarga los DLLs desde [github.com/microsoft/msphpsql](https://github.com/microsoft/msphpsql/releases), cópialos a `ext/` de tu PHP y añade en `php.ini`:

```ini
extension=php_sqlsrv_82_ts_x64.dll
extension=php_pdo_sqlsrv_82_ts_x64.dll
```

(El nombre exacto del DLL depende de tu versión de PHP).

## Setup paso a paso

### 1. Crear la base de datos

Abre SSMS y ejecuta en orden:

```
database/01_create_database.sql
database/02_create_tables.sql
```

### 2. Configurar conexión PHP

Edita `api/config.php` con tus credenciales:

```php
'db_host' => 'localhost',
'db_port' => 1433,
'db_name' => 'RickMortyApp',
'db_user' => 'sa',
'db_pass' => 'TuPassword',
```

> Si prefieres Autenticación de Windows, deja `db_user` y `db_pass` vacíos. El usuario bajo el que corre PHP debe tener permisos en SQL Server.

### 3. Levantar el servidor PHP

Desde la carpeta `aplicacion_dinamica/`:

```powershell
php -S localhost:8000
```

Abre [http://localhost:8000/login.html](http://localhost:8000/login.html).

## Flujo de la app

1. `login.html` — crea cuenta o inicia sesión. Al éxito, redirige a `index.html`.
2. `index.html` — verifica sesión vía `GET /api/me.php`. Si no hay sesión, vuelve al login.
3. **Tab Todos** — lista personajes desde `rickandmortyapi.com`.
4. **Tab Favoritos** — `GET /api/favorites.php` carga, ⭐ usa `POST`/`DELETE`.
5. **Tab Ahorcado** — adivina el nombre de un personaje de la API. Las stats se sincronizan con `GET`/`POST /api/hangman.php`.
6. **Cerrar sesión** — `GET /api/logout.php` borra la sesión y vuelve al login.

## Endpoints del backend

| Método | Endpoint                  | Descripción                          |
|--------|---------------------------|--------------------------------------|
| POST   | `api/register.php`        | Registrar usuario nuevo              |
| POST   | `api/login.php`           | Iniciar sesión                       |
| GET    | `api/logout.php`          | Cerrar sesión                        |
| GET    | `api/me.php`              | Datos del usuario logueado           |
| GET    | `api/favorites.php`       | Listar favoritos                     |
| POST   | `api/favorites.php`       | Agregar favorito                     |
| DELETE | `api/favorites.php?id=N`  | Quitar favorito                      |
| GET    | `api/hangman.php`         | Obtener stats del ahorcado           |
| POST   | `api/hangman.php`         | `action`: `win` / `lose` / `break_streak` / `reset` |

Todas las respuestas son JSON con `{ ok: true, ... }` o `{ ok: false, error: "..." }`.

## Seguridad

- Contraseñas hasheadas con `password_hash()` (bcrypt).
- Cookies de sesión `HttpOnly`, `SameSite=Lax`.
- Todas las queries usan sentencias preparadas (no hay concatenación SQL).
- Autenticación obligatoria en endpoints de datos (`favorites`, `hangman`).
