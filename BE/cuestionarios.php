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
    if (isset($_GET['all']) && $_GET['all'] == '1') {
        if ($userId) {
            $stmt = $db->prepare("SELECT cq.id, cq.nombre, cq.id_caso_link, c.nombre as caso_nombre, COUNT(p.id) as num_preguntas FROM cuestionarios cq LEFT JOIN casos c ON cq.id_caso_link = c.id LEFT JOIN preguntas p ON p.id_cuestionario = cq.id WHERE cq.id_usuario_creador = ? GROUP BY cq.id ORDER BY cq.fecha_creacion DESC");
            $stmt->execute([$userId]);
        } else {
            $stmt = $db->prepare("SELECT cq.id, cq.nombre, cq.id_caso_link, c.nombre as caso_nombre, COUNT(p.id) as num_preguntas FROM cuestionarios cq LEFT JOIN casos c ON cq.id_caso_link = c.id LEFT JOIN preguntas p ON p.id_cuestionario = cq.id WHERE cq.id_caso_link = ? GROUP BY cq.id ORDER BY cq.fecha_creacion DESC");
            $stmt->execute([$casoAccesoId]);
        }
        $cuestionarios = $stmt->fetchAll();
        echo json_encode(['success' => true, 'cuestionarios' => $cuestionarios]);
        exit;
    }

    if (isset($_GET['casos_list']) && $_GET['casos_list'] == '1') {
        if ($userId) {
            $stmt = $db->prepare("SELECT id, nombre FROM casos WHERE id_usuario_creador = ? ORDER BY nombre ASC");
            $stmt->execute([$userId]);
        } else {
            $stmt = $db->prepare("SELECT id, nombre FROM casos WHERE id = ?");
            $stmt->execute([$casoAccesoId]);
        }
        $casos = $stmt->fetchAll();
        echo json_encode(['success' => true, 'casos' => $casos]);
        exit;
    }

    if (isset($_GET['caso_id']) && $_GET['caso_id'] > 0) {
        $caseId = intval($_GET['caso_id']);
        $stmt = $db->prepare("SELECT id, nombre, id_caso_link FROM cuestionarios WHERE id_caso_link = ? AND id_usuario_creador = ? LIMIT 1");
        $stmt->execute([$caseId, $userId]);
        $cq = $stmt->fetch();

        if (!$cq) {
            echo json_encode(['success' => true, 'cuestionario' => null]);
            exit;
        }

        $preguntas = [];
        $stmt = $db->prepare("SELECT id, texto_pregunta, feedback FROM preguntas WHERE id_cuestionario = ? ORDER BY id ASC");
        $stmt->execute([$cq['id']]);
        $pregs = $stmt->fetchAll();
        foreach ($pregs as $row) {
            $stmt2 = $db->prepare("SELECT id, texto, correcto FROM incisos WHERE id_pregunta = ? ORDER BY id ASC");
            $stmt2->execute([$row['id']]);
            $row['incisos'] = $stmt2->fetchAll();
            $preguntas[] = $row;
        }

        $cq['preguntas'] = $preguntas;
        echo json_encode(['success' => true, 'cuestionario' => $cq]);
        exit;
    }

    $cqId = isset($_GET['id']) ? intval($_GET['id']) : 0;

    if ($cqId > 0) {
        if ($userId) {
            $stmt = $db->prepare("SELECT id, nombre, id_caso_link FROM cuestionarios WHERE id = ? AND id_usuario_creador = ?");
            $stmt->execute([$cqId, $userId]);
        } else {
            $stmt = $db->prepare("SELECT id, nombre, id_caso_link FROM cuestionarios WHERE id = ?");
            $stmt->execute([$cqId]);
        }
        $cq = $stmt->fetch();

        if (!$cq) {
            echo json_encode(['success' => false, 'message' => 'Cuestionario no encontrado']);
            exit;
        }

        $preguntas = [];
        $stmt = $db->prepare("SELECT id, texto_pregunta, feedback FROM preguntas WHERE id_cuestionario = ? ORDER BY id ASC");
        $stmt->execute([$cqId]);
        $pregs = $stmt->fetchAll();
        foreach ($pregs as $row) {
            $stmt2 = $db->prepare("SELECT id, texto, correcto FROM incisos WHERE id_pregunta = ? ORDER BY id ASC");
            $stmt2->execute([$row['id']]);
            $row['incisos'] = $stmt2->fetchAll();
            $preguntas[] = $row;
        }

        $cq['preguntas'] = $preguntas;
        echo json_encode(['success' => true, 'cuestionario' => $cq]);
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Parametro requerido']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para editar']);
        exit;
    }

    $cqId = intval($data['id'] ?? 0);
    $nombre = trim($data['nombre'] ?? '');
    $idCasoLink = isset($data['id_caso_link']) && $data['id_caso_link'] !== '' ? intval($data['id_caso_link']) : null;
    $preguntasData = $data['preguntas'] ?? [];

    if (empty($nombre)) {
        echo json_encode(['success' => false, 'message' => 'El nombre es requerido']);
        exit;
    }

    try {
        $db->beginTransaction();

        if ($cqId > 0) {
            $stmt = $db->prepare("UPDATE cuestionarios SET nombre = ?, id_caso_link = ? WHERE id = ? AND id_usuario_creador = ?");
            $stmt->execute([$nombre, $idCasoLink, $cqId, $userId]);
        } else {
            $stmt = $db->prepare("INSERT INTO cuestionarios (nombre, id_caso_link, id_usuario_creador) VALUES (?, ?, ?)");
            $stmt->execute([$nombre, $idCasoLink, $userId]);
            $cqId = $db->lastInsertId();
        }

        $stmt = $db->prepare("DELETE FROM preguntas WHERE id_cuestionario = ?");
        $stmt->execute([$cqId]);

        foreach ($preguntasData as $preg) {
            $texto = trim($preg['texto'] ?? '');
            $feedback = trim($preg['feedback'] ?? '');
            if (empty($texto)) continue;

            $stmt = $db->prepare("INSERT INTO preguntas (texto_pregunta, feedback, id_cuestionario) VALUES (?, ?, ?)");
            $stmt->execute([$texto, $feedback, $cqId]);
            $pregId = $db->lastInsertId();

            foreach ($preg['incisos'] ?? [] as $inc) {
                $incTexto = trim($inc['texto'] ?? '');
                $correcto = !empty($inc['correcto']) ? 1 : 0;
                $stmt = $db->prepare("INSERT INTO incisos (id_pregunta, texto, correcto) VALUES (?, ?, ?)");
                $stmt->execute([$pregId, $incTexto, $correcto]);
            }
        }

        $db->commit();
        echo json_encode(['success' => true, 'message' => 'Cuestionario guardado', 'id' => $cqId]);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para eliminar']);
        exit;
    }

    $cqId = intval($_GET['id'] ?? 0);
    if ($cqId <= 0) {
        echo json_encode(['success' => false, 'message' => 'ID inválido']);
        exit;
    }

    try {
        $db->beginTransaction();
        $stmt = $db->prepare("DELETE FROM preguntas WHERE id_cuestionario = ?");
        $stmt->execute([$cqId]);
        $stmt = $db->prepare("DELETE FROM cuestionarios WHERE id = ? AND id_usuario_creador = ?");
        $stmt->execute([$cqId, $userId]);
        $db->commit();
        echo json_encode(['success' => true, 'message' => 'Cuestionario eliminado']);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Metodo no permitido']);
?>
