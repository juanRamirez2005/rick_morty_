<?php
// ============================================================
// Conexión PDO a SQL Server (driver sqlsrv) + Logger de
// interacciones con la base de datos.
//
// Cada operación (prepare/execute, exec, query, transacciones
// y errores de conexión) se registra en:
//     api/logs/db_interactions.txt
// ============================================================

// ------------------------------------------------------------
// Logger
// ------------------------------------------------------------
function db_log(string $event, string $sql = '', $params = null, $result = null, ?string $error = null): void
{
    $logDir  = __DIR__ . '/logs';
    $logFile = $logDir . '/db_interactions.txt';

    if (!is_dir($logDir)) {
        @mkdir($logDir, 0777, true);
    }

    $now = (new DateTime('now'))->format('Y-m-d H:i:s.v');

    $userId   = $_SESSION['user_id']   ?? null;
    $username = $_SESSION['username']  ?? null;
    $method   = $_SERVER['REQUEST_METHOD'] ?? 'CLI';
    $uri      = $_SERVER['REQUEST_URI']    ?? '';
    $ip       = $_SERVER['REMOTE_ADDR']    ?? '';

    $sqlClean = preg_replace('/\s+/', ' ', trim($sql));

    if (is_array($params)) {
        $paramsRendered = json_encode(
            db_mask_params($params),
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );
    } elseif ($params === null) {
        $paramsRendered = '(sin parámetros)';
    } else {
        $paramsRendered = (string) $params;
    }

    if (is_array($result)) {
        $resultRendered = json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    } elseif (is_bool($result)) {
        $resultRendered = $result ? 'true' : 'false';
    } elseif ($result === null) {
        $resultRendered = '-';
    } else {
        $resultRendered = (string) $result;
    }

    $lines = [];
    $lines[] = '================================================================';
    $lines[] = "[{$now}] {$event}";
    $lines[] = "Petición : {$method} {$uri}  (IP: {$ip})";
    $lines[] = 'Sesión   : ' . ($userId ? "user_id={$userId} username={$username}" : 'no autenticado');
    if ($sqlClean !== '') {
        $lines[] = "SQL      : {$sqlClean}";
    }
    $lines[] = "Params   : {$paramsRendered}";
    $lines[] = "Result   : {$resultRendered}";
    if ($error !== null) {
        $lines[] = "Error    : {$error}";
    }

    @file_put_contents($logFile, implode(PHP_EOL, $lines) . PHP_EOL, FILE_APPEND | LOCK_EX);
}

function db_mask_params(array $params): array
{
    $masked = [];
    foreach ($params as $k => $v) {
        if (is_string($k) && stripos($k, 'pass') !== false) {
            $masked[$k] = '***';
        } else {
            $masked[$k] = $v;
        }
    }
    return $masked;
}

// ------------------------------------------------------------
// PDOStatement con logging automático en execute()
// ------------------------------------------------------------
class LoggedPDOStatement extends PDOStatement
{
    protected function __construct() {}

    public function execute($params = null): bool
    {
        $error = null;
        $ok = false;
        $rowCount = null;
        try {
            $ok = parent::execute($params);
            $rowCount = $this->rowCount();
        } catch (Throwable $e) {
            $error = $e->getMessage();
            db_log(
                'STATEMENT EXECUTE (excepción)',
                $this->queryString,
                $params,
                false,
                $error
            );
            throw $e;
        }

        db_log(
            'STATEMENT EXECUTE',
            $this->queryString,
            $params,
            ['ok' => $ok, 'filas_afectadas' => $rowCount]
        );

        return $ok;
    }
}

// ------------------------------------------------------------
// PDO con logging automático
// ------------------------------------------------------------
class LoggedPDO extends PDO
{
    public function __construct($dsn, $user = null, $pass = null, $options = null)
    {
        parent::__construct($dsn, $user, $pass, $options);
        $this->setAttribute(PDO::ATTR_STATEMENT_CLASS, [LoggedPDOStatement::class, []]);
        db_log('CONEXIÓN ABIERTA', $dsn, ['user' => $user ?: '(integrada)'], true);
    }

    public function exec($statement): int|false
    {
        $result = parent::exec($statement);
        db_log('EXEC', $statement, null, ['filas_afectadas' => $result]);
        return $result;
    }

    public function query(string $query, ?int $fetchMode = null, ...$fetchModeArgs): PDOStatement|false
    {
        $result = ($fetchMode === null)
            ? parent::query($query)
            : parent::query($query, $fetchMode, ...$fetchModeArgs);
        db_log('QUERY', $query, null, $result !== false ? 'ok' : 'false');
        return $result;
    }

    public function beginTransaction(): bool
    {
        $r = parent::beginTransaction();
        db_log('BEGIN TRANSACTION', '', null, $r);
        return $r;
    }

    public function commit(): bool
    {
        $r = parent::commit();
        db_log('COMMIT', '', null, $r);
        return $r;
    }

    public function rollBack(): bool
    {
        $r = parent::rollBack();
        db_log('ROLLBACK', '', null, $r);
        return $r;
    }
}

// ------------------------------------------------------------
// Fábrica de conexión
// ------------------------------------------------------------
function getDB(): PDO
{
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $cfg = require __DIR__ . '/config.php';

    $dsn = sprintf(
        'sqlsrv:Server=%s,%d;Database=%s;TrustServerCertificate=true;Encrypt=true',
        $cfg['db_host'],
        $cfg['db_port'],
        $cfg['db_name']
    );

    try {
        if (!empty($cfg['db_user'])) {
            $pdo = new LoggedPDO($dsn, $cfg['db_user'], $cfg['db_pass']);
        } else {
            // Windows Authentication (autenticación integrada)
            $pdo = new LoggedPDO($dsn);
        }
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        return $pdo;
    } catch (PDOException $e) {
        db_log('CONEXIÓN FALLIDA', $dsn, null, false, $e->getMessage());
        http_response_code(500);
        echo json_encode([
            'ok' => false,
            'error' => 'Error de conexión a la base de datos',
            'detail' => $e->getMessage()
        ]);
        exit;
    }
}
