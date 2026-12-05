<?php
session_start();
include 'connection.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    exit;
}

$correo = trim($_POST['correo'] ?? '');
$contrasena = $_POST['contrasena'] ?? '';

if (empty($correo) || empty($contrasena)) {
    echo json_encode(['success' => false, 'message' => 'Todos los campos son requeridos']);
    exit;
}

$hashedCorreo = hash('sha256', $correo);

$stmt = $db->prepare("SELECT id, correo, contrasena, es_admin, superadmin FROM usuarios WHERE correo = ?");
$stmt->execute([$hashedCorreo]);
$user = $stmt->fetch();

if ($user && password_verify($contrasena, $user['contrasena'])) {
    $_SESSION['loggedin'] = true;
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['correo'] = $correo;
    $_SESSION['es_admin'] = $user['es_admin'];
    $_SESSION['superadmin'] = $user['superadmin'];
    echo json_encode(['success' => true, 'message' => 'Inicio de sesión exitoso']);
} else {
    echo json_encode(['success' => false, 'message' => 'Credenciales incorrectas']);
}
?>
