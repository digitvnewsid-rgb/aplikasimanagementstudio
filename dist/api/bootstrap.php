<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

function api_response($data, int $status = 200): void {
  http_response_code($status);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  exit;
}

function get_pdo(): PDO {
  $config = require __DIR__ . '/config.php';

  $host = $config['db_host'] ?? 'localhost';
  $db   = $config['db_name'] ?? '';
  $user = $config['db_user'] ?? '';
  $pass = $config['db_pass'] ?? '';
  $charset = $config['db_charset'] ?? 'utf8mb4';

  if (!$db || !$user) {
    throw new Exception('Config database belum diisi di public/api/config.php');
  }

  $dsn = "mysql:host={$host};dbname={$db};charset={$charset}";

  return new PDO($dsn, $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
  ]);
}
