<?php
require_once __DIR__ . '/db.php';

try {
    $pdo = getDbConnection();
    echo json_encode(['status' => 'Database connected', 'db' => DB_NAME]);
} catch (Exception $e) {
    echo json_encode(['error' => 'DB connection failed', 'details' => $e->getMessage()]);
}
