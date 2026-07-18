<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/jwt.php';

header('Content-Type: application/json');
$action = $_GET['action'] ?? '';

try {
    $pdo = getDbConnection();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'DB error']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    if ($action === 'login') {
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';

        $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password'])) {
            $payload = [
                'user_id' => $user['id'],
                'username' => $user['username'],
                'exp' => time() + (60 * 60 * 24) // 1 day expiration
            ];
            $token = generate_jwt($payload);
            echo json_encode(['success' => true, 'token' => $token, 'username' => $user['username']]);
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Invalid username or password']);
        }
        exit;
    }
    
    if ($action === 'signup') {
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';
        
        if(empty($username) || empty($password)){
            http_response_code(400);
            echo json_encode(['error' => 'Username and password are required']);
            exit;
        }

        $stmt = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ?');
        $stmt->execute([$username]);
        if ($stmt->fetchColumn() > 0) {
            http_response_code(409);
            echo json_encode(['error' => 'Username already exists']);
            exit;
        }

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        $insert = $pdo->prepare('INSERT INTO users (username, password, created_at) VALUES (?, ?, NOW())');
        $insert->execute([$username, $hashedPassword]);
        
        $userId = $pdo->lastInsertId();
        
        $payload = [
            'user_id' => $userId,
            'username' => $username,
            'exp' => time() + (60 * 60 * 24) // 1 day
        ];
        $token = generate_jwt($payload);
        echo json_encode(['success' => true, 'token' => $token, 'username' => $username]);
        exit;
    }
}

if ($action === 'check') {
    $token = get_bearer_token();
    $decoded = verify_jwt($token);
    
    if ($decoded) {
        echo json_encode(['success' => true, 'username' => $decoded['username']]);
    } else {
        http_response_code(401);
        echo json_encode(['error' => 'Token invalid or expired']);
    }
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Not found']);
