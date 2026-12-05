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

// Asegurar columna CO2 en signos_pacientes (SQLite)
try {
    $colsSignos = $db->query("PRAGMA table_info(signos_pacientes)")->fetchAll(PDO::FETCH_ASSOC);
    $colNamesSignos = array_column($colsSignos, 'name');
    if (!in_array('CO2', $colNamesSignos)) {
        $db->exec("ALTER TABLE signos_pacientes ADD COLUMN CO2 INTEGER DEFAULT 38");
    }
} catch (Exception $e) {}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['activo']) && $_GET['activo'] == '1') {
        if ($userId) {
            $stmt = $db->prepare("SELECT id, nombre FROM casos WHERE id_usuario_creador = ? AND visibilidad = 1 LIMIT 1");
            $stmt->execute([$userId]);
        } else if ($casoAccesoId) {
            $stmt = $db->prepare("SELECT id, nombre FROM casos WHERE id = ? AND visibilidad = 1 LIMIT 1");
            $stmt->execute([$casoAccesoId]);
        } else {
            echo json_encode(['success' => false, 'message' => 'No autorizado']);
            exit;
        }
        $caso = $stmt->fetch();
        echo json_encode(['success' => true, 'caso' => $caso]);
        exit;
    }

    $caseId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    if ($caseId <= 0) {
        echo json_encode(['success' => false, 'message' => 'ID inválido']);
        exit;
    }

    if ($userId) {
        $stmt = $db->prepare("SELECT id, nombre, clave_acceso, descripcion, motivo_consulta, notas_clinicas, visibilidad, id_carpeta, strftime('%d/%m/%Y', fecha_actualizacion) as fecha FROM casos WHERE id = ? AND id_usuario_creador = ?");
        $stmt->execute([$caseId, $userId]);
    } else if ($casoAccesoId) {
        $stmt = $db->prepare("SELECT id, nombre, clave_acceso, descripcion, motivo_consulta, notas_clinicas, visibilidad, id_carpeta, strftime('%d/%m/%Y', fecha_actualizacion) as fecha FROM casos WHERE id = ? AND id = ?");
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
    $stmt = $db->prepare("SELECT id, texto_pregunta, feedback FROM preguntas WHERE id_caso = ?");
    $stmt->execute([$caseId]);
    $pregs = $stmt->fetchAll();
    foreach ($pregs as $row) {
        $stmt2 = $db->prepare("SELECT id, texto, correcto FROM incisos WHERE id_pregunta = ?");
        $stmt2->execute([$row['id']]);
        $row['incisos'] = $stmt2->fetchAll();
        $preguntas[] = $row;
    }

    echo json_encode([
        'success' => true,
        'caso' => $caso,
        'paciente' => $paciente,
        'signos' => $signos,
        'archivos' => $archivos,
        'videos' => $videos,
        'preguntas' => $preguntas
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para crear casos']);
        exit;
    }

    $rawBody = file_get_contents("php://input");
    $data = json_decode($rawBody, true);

    if ($data && isset($data['_method']) && strtoupper($data['_method']) === 'PATCH') {
        if (!$userId) {
            echo json_encode(['success' => false, 'message' => 'No autorizado']);
            exit;
        }

        $id = intval($data['id'] ?? 0);
        $visibilidad = isset($data['visibilidad']) ? intval($data['visibilidad']) : null;

        if ($id <= 0) {
            echo json_encode(['success' => false, 'message' => 'ID inválido']);
            exit;
        }

        if ($visibilidad !== null) {
            if ($visibilidad === 1) {
                $stmt = $db->prepare("UPDATE casos SET visibilidad = 0, fecha_actualizacion = CURRENT_TIMESTAMP WHERE id_usuario_creador = ?");
                $stmt->execute([$userId]);
            }
            $stmt = $db->prepare("UPDATE casos SET visibilidad = ?, fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = ? AND id_usuario_creador = ?");
            $stmt->execute([$visibilidad, $id, $userId]);
            echo json_encode(['success' => true, 'message' => $visibilidad === 1 ? 'Caso activado' : 'Caso desactivado']);
            exit;
        }

        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }

    if (!$data) {
        echo json_encode(['success' => false, 'message' => 'Datos no válidos']);
        exit;
    }

    $nombre = trim($data['nombre'] ?? '');
    $claveAcceso = trim($data['clave_acceso'] ?? '');
    $descripcion = trim($data['descripcion'] ?? '');
    $motivoConsulta = trim($data['motivo_consulta'] ?? '');
    $notasClinicas = trim($data['notas_clinicas'] ?? '');
    $idCarpeta = isset($data['id_carpeta']) && $data['id_carpeta'] !== '' ? intval($data['id_carpeta']) : null;

    if (empty($nombre) || empty($descripcion)) {
        echo json_encode(['success' => false, 'message' => 'Nombre y descripción son requeridos']);
        exit;
    }

    if (empty($claveAcceso)) {
        echo json_encode(['success' => false, 'message' => 'La clave de acceso es requerida']);
        exit;
    }

    try {
        $db->beginTransaction();

        $stmt = $db->prepare("INSERT INTO casos (nombre, clave_acceso, descripcion, motivo_consulta, notas_clinicas, id_carpeta, id_usuario_creador, visibilidad) VALUES (?, ?, ?, ?, ?, ?, ?, 0)");
        $stmt->execute([$nombre, $claveAcceso, $descripcion, $motivoConsulta, $notasClinicas, $idCarpeta, $userId]);
        $caseId = $db->lastInsertId();

        $paciente = $data['paciente'] ?? null;
        if ($paciente && !empty(trim($paciente['nombre'] ?? ''))) {
            $pNombre = trim($paciente['nombre']);
            $pSexo = trim($paciente['sexo'] ?? '');
            $pEdad = intval($paciente['edad'] ?? 0);
            $pPeso = floatval($paciente['peso'] ?? 0);
            $pAltura = floatval($paciente['altura'] ?? 0);
            $pPadecimiento = trim($paciente['padecimiento'] ?? '');
            $pEnfermedades = trim($paciente['enfermedades'] ?? '');
            $pTel = trim($paciente['telefono'] ?? '');
            $pCorreo = trim($paciente['correo_paciente'] ?? '');
            $pEmergNombre = trim($paciente['contacto_emergencia_nombre'] ?? '');
            $pEmergTel = trim($paciente['contacto_emergencia_telefono'] ?? '');

            $stmt = $db->prepare("INSERT INTO pacientes (nombre, sexo, edad, peso, altura, padecimiento, enfermedades, telefono, correo_paciente, contacto_emergencia_nombre, contacto_emergencia_telefono, id_caso) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$pNombre, $pSexo, $pEdad, $pPeso, $pAltura, $pPadecimiento, $pEnfermedades, $pTel, $pCorreo, $pEmergNombre, $pEmergTel, $caseId]);
            $pacienteId = $db->lastInsertId();

            $signos = $data['signos'] ?? null;
            if ($signos) {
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
        }

        // Guardar estudios
        $estudios = $data['estudios'] ?? [];
        $stmt = $db->prepare("DELETE FROM archivos WHERE id_caso = ?");
        $stmt->execute([$caseId]);
        foreach ($estudios as $estudio) {
            $stmt = $db->prepare("INSERT INTO archivos (nombre, ruta, id_caso) VALUES (?, ?, ?)");
            $stmt->execute([$estudio['nombre'], $estudio['ruta'], $caseId]);
        }

        // Guardar maniobras
        $maniobras = $data['maniobras'] ?? [];
        $stmt = $db->prepare("DELETE FROM videos WHERE id_caso = ?");
        $stmt->execute([$caseId]);
        foreach ($maniobras as $maniobra) {
            $stmt = $db->prepare("INSERT INTO videos (nombre, ruta, id_caso) VALUES (?, ?, ?)");
            $stmt->execute([$maniobra['nombre'], $maniobra['ruta'], $caseId]);
        }

        $db->commit();
        echo json_encode(['success' => true, 'id' => $caseId, 'message' => 'Caso creado']);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para editar casos']);
        exit;
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $id = intval($data['id'] ?? 0);
    $nombre = trim($data['nombre'] ?? '');
    $claveAcceso = trim($data['clave_acceso'] ?? '');
    $descripcion = trim($data['descripcion'] ?? '');
    $motivoConsulta = trim($data['motivo_consulta'] ?? '');
    $notasClinicas = trim($data['notas_clinicas'] ?? '');

    if ($id <= 0 || empty($nombre)) {
        echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
        exit;
    }

    try {
        $db->beginTransaction();

        $stmt = $db->prepare("UPDATE casos SET nombre = ?, clave_acceso = ?, descripcion = ?, motivo_consulta = ?, notas_clinicas = ? WHERE id = ? AND id_usuario_creador = ?");
        $stmt->execute([$nombre, $claveAcceso, $descripcion, $motivoConsulta, $notasClinicas, $id, $userId]);

        $paciente = $data['paciente'] ?? null;
        if ($paciente && !empty(trim($paciente['nombre'] ?? ''))) {
            $stmt = $db->prepare("DELETE FROM signos_pacientes WHERE id_paciente IN (SELECT id FROM pacientes WHERE id_caso = ?)");
            $stmt->execute([$id]);

            $stmt = $db->prepare("DELETE FROM pacientes WHERE id_caso = ?");
            $stmt->execute([$id]);

            $pNombre = trim($paciente['nombre']);
            $pSexo = trim($paciente['sexo'] ?? '');
            $pEdad = intval($paciente['edad'] ?? 0);
            $pPeso = floatval($paciente['peso'] ?? 0);
            $pAltura = floatval($paciente['altura'] ?? 0);
            $pPadecimiento = trim($paciente['padecimiento'] ?? '');
            $pEnfermedades = trim($paciente['enfermedades'] ?? '');
            $pTel = trim($paciente['telefono'] ?? '');
            $pCorreo = trim($paciente['correo_paciente'] ?? '');
            $pEmergNombre = trim($paciente['contacto_emergencia_nombre'] ?? '');
            $pEmergTel = trim($paciente['contacto_emergencia_telefono'] ?? '');

            $stmt = $db->prepare("INSERT INTO pacientes (nombre, sexo, edad, peso, altura, padecimiento, enfermedades, telefono, correo_paciente, contacto_emergencia_nombre, contacto_emergencia_telefono, id_caso) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$pNombre, $pSexo, $pEdad, $pPeso, $pAltura, $pPadecimiento, $pEnfermedades, $pTel, $pCorreo, $pEmergNombre, $pEmergTel, $id]);
            $pacienteId = $db->lastInsertId();

            $signos = $data['signos'] ?? null;
            if ($signos) {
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
        }

        // Guardar estudios
        $estudios = $data['estudios'] ?? [];
        $stmt = $db->prepare("DELETE FROM archivos WHERE id_caso = ?");
        $stmt->execute([$id]);
        foreach ($estudios as $estudio) {
            $stmt = $db->prepare("INSERT INTO archivos (nombre, ruta, id_caso) VALUES (?, ?, ?)");
            $stmt->execute([$estudio['nombre'], $estudio['ruta'], $id]);
        }

        // Guardar maniobras
        $maniobras = $data['maniobras'] ?? [];
        $stmt = $db->prepare("DELETE FROM videos WHERE id_caso = ?");
        $stmt->execute([$id]);
        foreach ($maniobras as $maniobra) {
            $stmt = $db->prepare("INSERT INTO videos (nombre, ruta, id_caso) VALUES (?, ?, ?)");
            $stmt->execute([$maniobra['nombre'], $maniobra['ruta'], $id]);
        }

        $db->commit();
        echo json_encode(['success' => true, 'message' => 'Caso actualizado']);
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (!$userId) {
        echo json_encode(['success' => false, 'message' => 'No autorizado para eliminar casos']);
        exit;
    }

    $id = intval($_GET['id'] ?? 0);
    if ($id <= 0) {
        echo json_encode(['success' => false, 'message' => 'ID inválido']);
        exit;
    }

    $stmt = $db->prepare("DELETE FROM casos WHERE id = ? AND id_usuario_creador = ?");
    $stmt->execute([$id, $userId]);

    echo json_encode(['success' => true, 'message' => 'Caso eliminado']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Método no permitido']);
?>
