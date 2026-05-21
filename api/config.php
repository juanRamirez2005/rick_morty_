<?php
// ============================================================
// Configuración de conexión a SQL Server
// Ajusta los valores según tu entorno local.
// Puerto por defecto de SQL Server: 1433
// ============================================================

return [
    'db_host' => 'localhost',
    'db_port' => 1433,
    'db_name' => 'RickMortyApp',

    // SQL Server Authentication
    // Si usas Windows Auth, deja db_user/db_pass vacíos y el driver
    // intentará autenticación integrada (requiere que el proceso de
    // PHP corra bajo una cuenta de Windows con acceso a SQL Server).
    'db_user' => 'dba.eam',
    'db_pass' => '1234',

    // CORS: orígenes permitidos para llamadas desde el frontend
    'cors_origin' => '*',
];
