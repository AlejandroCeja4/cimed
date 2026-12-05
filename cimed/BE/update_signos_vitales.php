<?php
include 'connection.php';
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

if (!$data || !isset($data['casoId'])) {
    echo json_encode(['success' => false, 'message' => 'ID de caso requerido']);
    exit;
}

$casoId = intval($data['casoId']);
$fr     = isset($data['FR']) ? intval($data['FR']) : 16;
$fc     = isset($data['FC']) ? intval($data['FC']) : 75;
$co2    = isset($data['CO2']) ? intval($data['CO2']) : 38;
$ta     = isset($data['TA']) ? trim($data['TA']) : '120/80';
$temp   = isset($data['Temperatura']) ? floatval($data['Temperatura']) : 37.0;
$sat    = isset($data['SAT']) ? intval($data['SAT']) : 98;
$ritmo  = isset($data['ritmo']) ? trim($data['ritmo']) : 'sinusal';

try {
    // Asegurar columna CO2 en signos_pacientes (SQLite)
    $cols = $db->query("PRAGMA table_info(signos_pacientes)")->fetchAll(PDO::FETCH_ASSOC);
    $colNames = array_column($cols, 'name');
    if (!in_array('CO2', $colNames)) {
        $db->exec("ALTER TABLE signos_pacientes ADD COLUMN CO2 INTEGER DEFAULT 38");
    }

    // Buscar paciente del caso
    $stmtPac = $db->prepare("SELECT id FROM pacientes WHERE id_caso = ? LIMIT 1");
    $stmtPac->execute([$casoId]);
    $pac = $stmtPac->fetch();

    if (!$pac) {
        echo json_encode(['success' => false, 'message' => 'No se encontró paciente para este caso']);
        exit;
    }

    $pacienteId = intval($pac['id']);

    // Buscar fila existente de signos_pacientes
    $stmtSig = $db->prepare("SELECT id FROM signos_pacientes WHERE id_paciente = ? LIMIT 1");
    $stmtSig->execute([$pacienteId]);
    $sig = $stmtSig->fetch();

    if ($sig) {
        $stmtUpd = $db->prepare(
            "UPDATE signos_pacientes
             SET FR = ?, FC = ?, CO2 = ?, TA = ?, Temperatura = ?, SAT = ?, ritmo = ?
             WHERE id = ?"
        );
        $stmtUpd->execute([$fr, $fc, $co2, $ta, $temp, $sat, $ritmo, intval($sig['id'])]);
    } else {
        $stmtIns = $db->prepare(
            "INSERT INTO signos_pacientes (FR, FC, CO2, TA, Temperatura, SAT, ritmo, id_paciente)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $stmtIns->execute([$fr, $fc, $co2, $ta, $temp, $sat, $ritmo, $pacienteId]);
    }

    $stmtFecha = $db->prepare("UPDATE casos SET fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = ?");
    $stmtFecha->execute([$casoId]);

    echo json_encode(['success' => true, 'message' => 'Signos vitales actualizados']);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
