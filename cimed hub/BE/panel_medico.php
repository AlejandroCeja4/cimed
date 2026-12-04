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

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['caso_id'])) {
        $caseId = intval($_GET['caso_id']);

        if ($userId) {
            $stmt = $db->prepare("SELECT id, nombre, descripcion, motivo_consulta, notas_clinicas, visibilidad, strftime('%d/%m/%Y %H:%M', fecha_actualizacion) as fecha FROM casos WHERE id = ? AND id_usuario_creador = ? AND visibilidad = 1");
            $stmt->execute([$caseId, $userId]);
        } else if ($casoAccesoId) {
            $stmt = $db->prepare("SELECT id, nombre, descripcion, motivo_consulta, notas_clinicas, visibilidad, strftime('%d/%m/%Y %H:%M', fecha_actualizacion) as fecha FROM casos WHERE id = ? AND id = ?");
            $stmt->execute([$caseId, $casoAccesoId]);
        } else {
            echo json_encode(['success' => false, 'message' => 'No autorizado']);
            exit;
        }

        $caso = $stmt->fetch();

        if (!$caso) {
            echo json_encode(['success' => false, 'message' => 'Caso no encontrado']);
            exit;
        }

        $stmt = $db->prepare("SELECT * FROM pacientes WHERE id_caso = ?");
        $stmt->execute([$caseId]);
        $paciente = $stmt->fetch();

        $signos = null;
        if ($paciente) {
            $stmt = $db->prepare("SELECT * FROM signos_pacientes WHERE id_paciente = ?");
            $stmt->execute([$paciente['id']]);
            $signos = $stmt->fetch();
        }

        $stmt = $db->prepare("SELECT id, nombre, ruta FROM archivos WHERE id_caso = ?");
        $stmt->execute([$caseId]);
        $archivos = $stmt->fetchAll();

        $stmt = $db->prepare("SELECT id, nombre, ruta FROM videos WHERE id_caso = ?");
        $stmt->execute([$caseId]);
        $videos = $stmt->fetchAll();

        $preguntas = [];
        $cqId = null;
        $cqNombre = null;

        $stmt = $db->prepare("SELECT id, nombre FROM cuestionarios WHERE id_caso_link = ? LIMIT 1");
        $stmt->execute([$caseId]);
        $cq = $stmt->fetch();

        if ($cq) {
            $cqId = $cq['id'];
            $cqNombre = $cq['nombre'];

            $stmt = $db->prepare("SELECT id, texto_pregunta, feedback FROM preguntas WHERE id_cuestionario = ? ORDER BY id ASC");
            $stmt->execute([$cqId]);
            $pregs = $stmt->fetchAll();
            foreach ($pregs as $row) {
                $stmt2 = $db->prepare("SELECT id, texto, correcto FROM incisos WHERE id_pregunta = ? ORDER BY id ASC");
                $stmt2->execute([$row['id']]);
                $row['incisos'] = $stmt2->fetchAll();
                $preguntas[] = $row;
            }
        }

        echo json_encode([
            'success' => true,
            'caso' => $caso,
            'paciente' => $paciente,
            'signos' => $signos,
            'archivos' => $archivos,
            'videos' => $videos,
            'preguntas' => $preguntas,
            'cq_id' => $cqId,
            'cq_nombre' => $cqNombre
        ]);
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Parametro requerido']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Metodo no permitido']);
?>
