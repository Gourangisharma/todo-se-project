<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/jwt.php';

header('Content-Type: application/json');

$token = get_bearer_token();
$userPayload = verify_jwt($token);

if (!$userPayload) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}
$pdo = getDbConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;
$input = json_decode(file_get_contents('php://input'), true);

try {
    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT id, text, completed, created_at FROM tasks ORDER BY id');
        $tasks = $stmt->fetchAll();
        echo json_encode(array_map(function ($task) {
            return [
                'id' => (int) $task['id'],
                'text' => $task['text'],
                'completed' => (bool) $task['completed'],
                'createdAt' => $task['created_at'],
            ];
        }, $tasks));
        exit;
    }

    if ($method === 'POST') {
        $text = isset($input['text']) ? trim($input['text']) : '';
        if ($text === '') {
            http_response_code(400);
            echo json_encode(['error' => 'Task text is required']);
            exit;
        }

        $stmt = $pdo->prepare('INSERT INTO tasks (text, completed, created_at) VALUES (:text, 0, NOW())');
        $stmt->execute(['text' => $text]);
        $id = (int) $pdo->lastInsertId();

        echo json_encode([
            'id' => $id,
            'text' => $text,
            'completed' => false,
            'createdAt' => date('Y-m-d H:i:s'),
        ]);
        exit;
    }

    if ($id === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Task id is required']);
        exit;
    }

    if ($method === 'PATCH') {
        if (!isset($input['completed']) || !is_bool($input['completed'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Completed state must be boolean']);
            exit;
        }

        $stmt = $pdo->prepare('UPDATE tasks SET completed = :completed WHERE id = :id');
        $stmt->execute(['completed' => $input['completed'] ? 1 : 0, 'id' => $id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Task not found']);
            exit;
        }

        echo json_encode(['id' => $id, 'completed' => $input['completed']]);
        exit;
    }

    if ($method === 'DELETE') {
        $stmt = $pdo->prepare('DELETE FROM tasks WHERE id = :id');
        $stmt->execute(['id' => $id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Task not found']);
            exit;
        }

        http_response_code(204);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error', 'details' => $e->getMessage()]);
}
