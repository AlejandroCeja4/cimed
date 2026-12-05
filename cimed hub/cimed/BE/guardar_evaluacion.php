<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

require_once __DIR__ . '/connection.php';

try {
    // Crear tablas si no existen (SQLite)
    $db->exec("
        CREATE TABLE IF NOT EXISTS evaluaciones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_caso INTEGER NOT NULL,
            subgrupo TEXT NOT NULL,
            equipo TEXT NOT NULL,
            nota_final REAL NOT NULL DEFAULT 0.00,
            debriefing INTEGER NOT NULL DEFAULT 0,
            fortalezas TEXT DEFAULT NULL,
            debilidades TEXT DEFAULT NULL,
            puntajes_rubrica TEXT DEFAULT NULL,
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE IF NOT EXISTS integrantes_evaluacion (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_evaluacion INTEGER NOT NULL,
            nombre_alumno TEXT NOT NULL,
            FOREIGN KEY (id_evaluacion) REFERENCES evaluaciones(id) ON DELETE CASCADE
        )
    ");

    $rawInput = file_get_contents('php://input');
    $data = json_decode($rawInput, true);

    if (!$data) {
        echo json_encode(['success' => false, 'message' => 'datos invalidos']);
        exit;
    }

    $id = (isset($data['id']) && is_numeric($data['id']) && (int)$data['id'] < 1000000000) ? (int)$data['id'] : 0;
    $id_caso = isset($data['caseId']) && is_numeric($data['caseId']) ? (int)$data['caseId'] : 1;
    $subgrupo = isset($data['subgroup']) ? trim($data['subgroup']) : 'N/A';
    $equipo = isset($data['team']) ? trim($data['team']) : 'N/A';
    $nota_final = isset($data['total']) ? (float)$data['total'] : 0.00;
    $debriefing = !empty($data['debriefing']) ? 1 : 0;
    $fortalezas = isset($data['strengths']) ? trim($data['strengths']) : '';
    $debilidades = isset($data['weaknesses']) ? trim($data['weaknesses']) : '';
    $puntajes_rubrica = isset($data['scores'])
        ? (is_array($data['scores']) ? json_encode($data['scores'], JSON_UNESCAPED_UNICODE) : (string)$data['scores'])
        : '{}';
    $students = isset($data['students']) && is_array($data['students']) ? $data['students'] : [];

    $evalExists = false;
    if ($id > 0) {
        $chk = $db->prepare("SELECT id FROM evaluaciones WHERE id = ?");
        $chk->execute([$id]);
        if ($chk->fetch()) {
            $evalExists = true;
        }
    }

    $db->beginTransaction();

    if ($evalExists) {
        $stmt = $db->prepare("
            UPDATE evaluaciones
            SET id_caso = ?, subgrupo = ?, equipo = ?, nota_final = ?, debriefing = ?, fortalezas = ?, debilidades = ?, puntajes_rubrica = ?
            WHERE id = ?
        ");
        $stmt->execute([$id_caso, $subgrupo, $equipo, $nota_final, $debriefing, $fortalezas, $debilidades, $puntajes_rubrica, $id]);
        $evalId = $id;

        $del = $db->prepare("DELETE FROM integrantes_evaluacion WHERE id_evaluacion = ?");
        $del->execute([$evalId]);
    } else {
        $stmt = $db->prepare("
            INSERT INTO evaluaciones (id_caso, subgrupo, equipo, nota_final, debriefing, fortalezas, debilidades, puntajes_rubrica, fecha_creacion)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ");
        $stmt->execute([$id_caso, $subgrupo, $equipo, $nota_final, $debriefing, $fortalezas, $debilidades, $puntajes_rubrica]);
        $evalId = (int)$db->lastInsertId();
    }

    if ($evalId && count($students) > 0) {
        $insStu = $db->prepare("INSERT INTO integrantes_evaluacion (id_evaluacion, nombre_alumno) VALUES (?, ?)");
        foreach ($students as $stuName) {
            $cleanName = trim((string)$stuName);
            if ($cleanName !== '') {
                $insStu->execute([$evalId, $cleanName]);
            }
        }
    }

    $db->commit();

    echo json_encode([
        'success' => true,
        'id' => $evalId,
        'message' => 'Evaluacion guardada correctamente'
    ]);
} catch (Exception $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
exit;
