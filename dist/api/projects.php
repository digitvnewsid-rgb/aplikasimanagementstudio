<?php
require __DIR__ . '/bootstrap.php';

try {
  $pdo = get_pdo();

  $sql = "
    SELECT 
      p.id, p.code, p.name, p.value, p.estimated_cost, p.status, p.start_date, p.end_date, p.description,
      c.id AS client_id, c.name AS client_name,
      COALESCE((SELECT SUM(qty * rate) 
                FROM project_assignments pa 
                JOIN employees e ON e.id = pa.employee_id 
                WHERE pa.project_id = p.id AND e.type = 'freelance'), 0) AS freelance_cost,
      COALESCE((SELECT SUM(amount) FROM project_expenses pe WHERE pe.project_id = p.id), 0) AS manual_cost
    FROM projects p
    LEFT JOIN clients c ON c.id = p.client_id
    ORDER BY p.created_at DESC
  ";

  $rows = $pdo->query($sql)->fetchAll();

  api_response([
    'ok' => true,
    'data' => array_map(function ($row) {
      $row['actual_cost'] = (float)$row['freelance_cost'] + (float)$row['manual_cost'];
      $row['actual_margin'] = (float)$row['value'] - $row['actual_cost'];
      return $row;
    }, $rows),
  ]);
} catch (Throwable $e) {
  api_response([
    'ok' => false,
    'message' => 'Gagal mengambil data proyek',
    'error' => $e->getMessage(),
  ], 500);
}
