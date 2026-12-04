<?php
include 'connection.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    if (!isset($_SESSION['caso_acceso_id'])) {
        echo json_encode(['success' => false, 'message' => 'No autorizado']);
        exit;
    }
}

$userId = $_SESSION['user_id'] ?? null;
$casoAccesoId = $_SESSION['caso_acceso_id'] ?? null;
$data = json_decode(file_get_contents("php://input"), true);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!$userId) {
        echo json_encode(['success' => true, 'carpetas' => [], 'casos' => [], 'breadcrumb' => [], 'current_parent' => null]);
        exit;
    }

    $parentId = isset($_GET['parent_id']) && $_GET['parent_id'] !== '' ? intval($_GET['parent_id']) : null;

    $carpetas = [];
    $casos = [];

    if ($parentId !== null) {
        $stmt = $db->prepare("SELECT id, nombre, descripcion, strftime('%d/%m/%Y', fecha_creacion) as fecha FROM carpetas WHERE id_padre = ? AND id_usuario_creador = ? ORDER BY nombre ASC");
        $stmt->execute([$parentId, $userId]);
    } else {
        $stmt = $db->prepare("SELECT id, nombre, descripcion, strftime('%d/%m/%Y', fecha_creacion) as fecha FROM carpetas WHERE id_padre IS NULL AND id_usuario_creador = ? ORDER BY nombre ASC");
        $stmt->execute([$userId]);
    }
    $carpetas = $stmt->fetchAll();

    if ($parentId !== null) {
        $stmt = $db->prepare("SELECT id, nombre, clave_acceso, descripcion, visibilidad, strftime('%d/%m/%Y', fecha_actualizacion) as fecha FROM casos WHERE id_carpeta = ? AND id_usuario_creador = ? ORDER BY nombre ASC");
        $stmt->execute([$parentId, $userId]);
    } else {
        $stmt = $db->prepare("SELECT id, nombre, clave_acceso, descripcion, visibilidad, strftime('%d/%m/%Y', fecha_actualizacion) as fecha FROM casos WHERE id_carpeta IS NULL AND id_usuario_creador = ? ORDER BY nombre ASC");
        $stmt->execute([$userId]);
    }
    $casos = $stmt->fetchAll();

    $breadcrumb = [];
    if ($parentId !== null) {
        $currentId = $parentId;
        $path = [];
        while ($currentId !== null) {
            $stmt = $db->prepare("SELECT id, nombre, id_padre FROM carpetas WHERE id = ?");
            $stmt->execute([$currentId]);
            $folder = $stmt->fetch();
            if ($folder) {
                array_unshift($path, ['id' => $folder['id'], 'nombre' => $folder['nombre']]);
                $currentId = $folder['id_padre'];
            } else {
                break;
            }
        }
        $breadcrumb = $path;
    }

    echo json_encode(['success' => true, 'carpetas' => $carpetas, 'casos' => $casos, 'breadcrumb' => $breadcrumb, 'current_parent' => $parentId]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para crear carpetas']);
        exit;
    }

    $nombre = trim($data['nombre'] ?? '');
    $descripcion = trim($data['descripcion'] ?? '');
    $idPadre = isset($data['id_padre']) && $data['id_padre'] !== '' ? intval($data['id_padre']) : null;

    if (empty($nombre)) {
        echo json_encode(['success' => false, 'message' => 'El nombre es requerido']);
        exit;
    }

    $stmt = $db->prepare("INSERT INTO carpetas (nombre, descripcion, id_padre, id_usuario_creador) VALUES (?, ?, ?, ?)");
    $stmt->execute([$nombre, $descripcion, $idPadre, $userId]);

    echo json_encode(['success' => true, 'id' => $db->lastInsertId(), 'message' => 'Carpeta creada']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para editar carpetas']);
        exit;
    }

    $id = intval($data['id'] ?? 0);
    $nombre = trim($data['nombre'] ?? '');
    $descripcion = trim($data['descripcion'] ?? '');

    if (empty($nombre) || $id <= 0) {
        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }

    $stmt = $db->prepare("UPDATE carpetas SET nombre = ?, descripcion = ? WHERE id = ? AND id_usuario_creador = ?");
    $stmt->execute([$nombre, $descripcion, $id, $userId]);

    echo json_encode(['success' => true, 'message' => 'Carpeta actualizada']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para eliminar carpetas']);
        exit;
    }

    $id = intval($_GET['id'] ?? 0);
    if ($id <= 0) {
        echo json_encode(['success' => false, 'message' => 'ID inválido']);
        exit;
    }

    $stmt = $db->prepare("DELETE FROM carpetas WHERE id = ? AND id_usuario_creador = ?");
    $stmt->execute([$id, $userId]);

    echo json_encode(['success' => true, 'message' => 'Carpeta eliminada']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Método no permitido']);
?>
