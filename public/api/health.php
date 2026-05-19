<?php
require __DIR__ . '/bootstrap.php';

try {
  $pdo = get_pdo();

  $tables = [];
  $stmt = $pdo->query("SHOW TABLES");
  foreach ($stmt->fetchAll(PDO::FETCH_NUM) as $row) {
    $tables[] = $row[0];
  }

  $counts = [];
  $knownTables = ['users', 'clients', 'employees', 'projects', 'invoices', 'cash_transactions', 'inventory'];
  foreach ($knownTables as $table) {
    if (in_array($table, $tables, true)) {
      $counts[$table] = (int)$pdo->query("SELECT COUNT(*) FROM `{$table}`")->fetchColumn();
    }
  }

  api_response([
    'ok' => true,
    'message' => 'Koneksi MySQL berhasil',
    'php' => PHP_VERSION,
    'driver' => 'mysql',
    'tables' => $tables,
    'counts' => $counts,
  ]);
} catch (Throwable $e) {
  api_response([
    'ok' => false,
    'message' => 'Koneksi MySQL gagal',
    'error' => $e->getMessage(),
  ], 500);
}
