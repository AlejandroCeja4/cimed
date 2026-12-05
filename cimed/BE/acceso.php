<?php
include 'connection.php';
session_start();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $clave = trim($_POST['clave'] ?? '');

    if (empty($clave)) {
        echo json_encode(['success' => false, 'message' => 'Clave requerida']);
        exit;
    }

    $stmt = $db->prepare("SELECT id, nombre FROM casos WHERE clave_acceso = ? LIMIT 1");
    $stmt->execute([$clave]);
    $caso = $stmt->fetch();

    if ($caso) {
        $_SESSION['caso_acceso_id'] = $caso['id'];
        $_SESSION['caso_acceso_nombre'] = $caso['nombre'];
        echo json_encode(['success' => true, 'caso_id' => $caso['id']]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Clave inválida o caso no encontrado']);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Método no permitido']);
?>
