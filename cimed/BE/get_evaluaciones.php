<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode([]);
    exit;
}

require_once __DIR__ . '/connection.php';

$id_caso = isset($_GET['id_caso']) && is_numeric($_GET['id_caso']) ? (int)$_GET['id_caso'] : 0;

try {
    // Verificar si existe la tabla en SQLite
    $chk = $db->query("SELECT name FROM sqlite_master WHERE type='table' AND name='evaluaciones'");
    if (!$chk || !$chk->fetch()) {
        echo json_encode([]);
        exit;
    }

    if ($id_caso > 0) {
        $stmt = $db->prepare("SELECT e.*, c.nombre AS nombre_caso FROM evaluaciones e LEFT JOIN casos c ON e.id_caso = c.id WHERE e.id_caso = ? ORDER BY e.id DESC");
        $stmt->execute([$id_caso]);
    } else {
        $stmt = $db->prepare("SELECT e.*, c.nombre AS nombre_caso FROM evaluaciones e LEFT JOIN casos c ON e.id_caso = c.id ORDER BY e.id DESC");
        $stmt->execute();
    }

    $rows = $stmt->fetchAll();
    $evaluations = [];

    $stuStmt = $db->prepare("SELECT nombre_alumno FROM integrantes_evaluacion WHERE id_evaluacion = ? ORDER BY id ASC");

    foreach ($rows as $row) {
        $evalId = (int)$row['id'];
        $stuStmt->execute([$evalId]);
        $stuRows = $stuStmt->fetchAll();
        $students = [];
        foreach ($stuRows as $stuRow) {
            $students[] = $stuRow['nombre_alumno'];
        }

        $scores = json_decode($row['puntajes_rubrica'] ?? '{}', true);
        if (!is_array($scores)) {
            $scores = [];
        }

        $evaluations[] = [
            'id' => (string)$evalId,
            'caseId' => (string)$row['id_caso'],
            'caseName' => $row['nombre_caso'] ?? 'Caso Clinico',
            'date' => $row['fecha_creacion'] ? date('d/m/Y', strtotime($row['fecha_creacion'])) : date('d/m/Y'),
            'subgroup' => $row['subgrupo'],
            'team' => $row['equipo'],
            'students' => $students,
            'scores' => $scores,
            'total' => (float)$row['nota_final'],
            'strengths' => $row['fortalezas'] ?? '',
            'weaknesses' => $row['debilidades'] ?? '',
            'debriefing' => (bool)$row['debriefing']
        ];
    }

    echo json_encode($evaluations, JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode([]);
}
exit;
