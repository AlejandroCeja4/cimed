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

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para editar pacientes']);
        exit;
    }

    $caseId = intval($data['caso_id'] ?? 0);
    $paciente = $data['paciente'] ?? null;
    $signos = $data['signos'] ?? null;
    $motivoConsulta = trim($data['motivo_consulta'] ?? '');

    if ($caseId <= 0 || !$paciente) {
        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }

    try {
        $db->beginTransaction();

        if ($motivoConsulta !== '') {
            $stmt = $db->prepare("UPDATE casos SET motivo_consulta = ?, fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = ?");
            $stmt->execute([$motivoConsulta, $caseId]);
        }

        $stmt = $db->prepare("DELETE FROM signos_pacientes WHERE id_paciente IN (SELECT id FROM pacientes WHERE id_caso = ?)");
        $stmt->execute([$caseId]);

        $stmt = $db->prepare("DELETE FROM pacientes WHERE id_caso = ?");
        $stmt->execute([$caseId]);

        $nombre = trim($paciente['nombre'] ?? '');
        $sexo = trim($paciente['sexo'] ?? '');
        $edad = intval($paciente['edad'] ?? 0);
        $peso = floatval($paciente['peso'] ?? 0);
        $altura = floatval($paciente['altura'] ?? 0);
        $padecimiento = trim($paciente['padecimiento'] ?? '');
        $enfermedades = trim($paciente['enfermedades'] ?? '');
        $telefono = trim($paciente['telefono'] ?? '');
        $correoPaciente = trim($paciente['correo_paciente'] ?? '');
        $emergNombre = trim($paciente['contacto_emergencia_nombre'] ?? '');
        $emergTel = trim($paciente['contacto_emergencia_telefono'] ?? '');

        $stmt = $db->prepare("INSERT INTO pacientes (nombre, sexo, edad, peso, altura, padecimiento, enfermedades, telefono, correo_paciente, contacto_emergencia_nombre, contacto_emergencia_telefono, id_caso) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$nombre, $sexo, $edad, $peso, $altura, $padecimiento, $enfermedades, $telefono, $correoPaciente, $emergNombre, $emergTel, $caseId]);
        $pacienteId = $db->lastInsertId();

        if ($signos) {
            try {
                $colsSignos = $db->query("PRAGMA table_info(signos_pacientes)")->fetchAll(PDO::FETCH_ASSOC);
                if (!in_array('CO2', array_column($colsSignos, 'name'))) {
                    $db->exec("ALTER TABLE signos_pacientes ADD COLUMN CO2 INTEGER DEFAULT 38");
                }
            } catch (Exception $e) {}

            $fr = intval($signos['FR'] ?? 0);
            $fc = intval($signos['FC'] ?? 0);
            $co2 = isset($signos['CO2']) ? intval($signos['CO2']) : 38;
            $ta = trim($signos['TA'] ?? '');
            $temp = floatval($signos['Temperatura'] ?? 0);
            $sat = intval($signos['SAT'] ?? 0);
            $glucosa = intval($signos['glucosa'] ?? 0);
            $ritmo = trim($signos['ritmo'] ?? 'sinusal');

            $stmt = $db->prepare("INSERT INTO signos_pacientes (FR, FC, CO2, TA, Temperatura, SAT, glucosa, ritmo, id_paciente) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$fr, $fc, $co2, $ta, $temp, $sat, $glucosa, $ritmo, $pacienteId]);
        }

        $db->commit();
        echo json_encode(['success' => true, 'message' => 'Paciente guardado', 'paciente_id' => $pacienteId]);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Método no permitido']);
?>
