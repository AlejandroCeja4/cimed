<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

require_once __DIR__ . '/connection.php';

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$id = 0;
if ($data && isset($data['id'])) {
    $id = (int)$data['id'];
} else if (isset($_POST['id'])) {
    $id = (int)$_POST['id'];
} else if (isset($_GET['id'])) {
    $id = (int)$_GET['id'];
}

if ($id > 0) {
    try {
        $stmtStu = $db->prepare("DELETE FROM integrantes_evaluacion WHERE id_evaluacion = ?");
        $stmtStu->execute([$id]);

        $stmt = $db->prepare("DELETE FROM evaluaciones WHERE id = ?");
        $stmt->execute([$id]);

        echo json_encode(['success' => true, 'message' => 'Evaluacion eliminada correctamente']);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'ID no proporcionado']);
}
exit;
