<?php
include 'connection.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$userId = $_SESSION['user_id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!isset($_FILES['file'])) {
        echo json_encode(['success' => false, 'message' => 'No se recibió archivo']);
        exit;
    }

    $file = $_FILES['file'];
    $tipo = $_POST['tipo'] ?? 'estudio'; // 'estudio' o 'maniobra'

    if ($file['error'] !== UPLOAD_ERR_OK) {
        echo json_encode(['success' => false, 'message' => 'Error al subir archivo']);
        exit;
    }

    $uploadDir = __DIR__ . '/../uploads/' . ($tipo === 'maniobra' ? 'maniobras' : 'estudios') . '/';
    
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $fileName = uniqid() . '_' . basename($file['name']);
    $filePath = $uploadDir . $fileName;
    $relativePath = 'uploads/' . ($tipo === 'maniobra' ? 'maniobras' : 'estudios') . '/' . $fileName;

    if (move_uploaded_file($file['tmp_name'], $filePath)) {
        echo json_encode([
            'success' => true,
            'nombre' => $file['name'],
            'ruta' => $relativePath
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error al mover archivo']);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Método no permitido']);
?>
