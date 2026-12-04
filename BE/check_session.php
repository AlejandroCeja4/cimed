<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

echo json_encode([
    'success' => true,
    'user' => [
        'correo' => $_SESSION['correo'],
        'es_admin' => $_SESSION['es_admin'],
        'superadmin' => $_SESSION['superadmin']
    ]
]);
?>
