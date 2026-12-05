<?php
$dbPath = __DIR__ . '/db/cimed2.db';

if (file_exists($dbPath)) {
    echo "La base de datos ya existe. Ejecutando migraciones...\n";

    try {
        $db = new PDO('sqlite:' . $dbPath);
        $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $db->exec('PRAGMA foreign_keys=ON');

        // Migracion: agregar columnas nuevas a pacientes si no existen
        $cols = $db->query("PRAGMA table_info(pacientes)")->fetchAll(PDO::FETCH_ASSOC);
        $colNames = array_column($cols, 'name');

        $newPacienteCols = [
            'padecimiento' => 'TEXT',
            'telefono' => 'TEXT',
            'correo_paciente' => 'TEXT',
            'contacto_emergencia_nombre' => 'TEXT',
            'contacto_emergencia_telefono' => 'TEXT'
        ];

        foreach ($newPacienteCols as $col => $type) {
            if (!in_array($col, $colNames)) {
                $db->exec("ALTER TABLE pacientes ADD COLUMN $col $type");
                echo "  Columna agregada a pacientes: $col\n";
            }
        }

        // Migracion: agregar columnas nuevas a signos_pacientes
        $colsSignos = $db->query("PRAGMA table_info(signos_pacientes)")->fetchAll(PDO::FETCH_ASSOC);
        $colNamesSignos = array_column($colsSignos, 'name');

        $newSignosCols = [
            'glucosa' => 'INTEGER',
            'CO2' => 'INTEGER DEFAULT 38',
        ];

        foreach ($newSignosCols as $col => $type) {
            if (!in_array($col, $colNamesSignos)) {
                $db->exec("ALTER TABLE signos_pacientes ADD COLUMN $col $type");
                echo "  Columna agregada a signos_pacientes: $col\n";
            }
        }

        // Migracion: agregar notas_clinicas a casos
        $colsCasos = $db->query("PRAGMA table_info(casos)")->fetchAll(PDO::FETCH_ASSOC);
        $colNamesCasos = array_column($colsCasos, 'name');

        if (!in_array('notas_clinicas', $colNamesCasos)) {
            $db->exec("ALTER TABLE casos ADD COLUMN notas_clinicas TEXT");
            echo "  Columna agregada a casos: notas_clinicas\n";
        }

        // Migracion: crear tabla cuestionarios
        $tables = $db->query("SELECT name FROM sqlite_master WHERE type='table'")->fetchAll(PDO::FETCH_ASSOC);
        $tableNames = array_column($tables, 'name');

        if (!in_array('cuestionarios', $tableNames)) {
            $db->exec("
                CREATE TABLE cuestionarios (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nombre TEXT NOT NULL,
                    id_caso_link INTEGER,
                    id_usuario_creador INTEGER,
                    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (id_caso_link) REFERENCES casos(id) ON DELETE SET NULL,
                    FOREIGN KEY (id_usuario_creador) REFERENCES usuarios(id) ON DELETE SET NULL
                )
            ");
            echo "  Tabla creada: cuestionarios\n";
        }

        // Migracion: agregar id_cuestionario a preguntas
        $colsPregs = $db->query("PRAGMA table_info(preguntas)")->fetchAll(PDO::FETCH_ASSOC);
        $colNamesPregs = array_column($colsPregs, 'name');

        if (!in_array('id_cuestionario', $colNamesPregs)) {
            $db->exec("ALTER TABLE preguntas ADD COLUMN id_cuestionario INTEGER");
            echo "  Columna agregada a preguntas: id_cuestionario\n";
        }

        // Migracion: agregar clave_acceso a casos
        $colsCasos2 = $db->query("PRAGMA table_info(casos)")->fetchAll(PDO::FETCH_ASSOC);
        $colNamesCasos2 = array_column($colsCasos2, 'name');

        if (!in_array('clave_acceso', $colNamesCasos2)) {
            $db->exec("ALTER TABLE casos ADD COLUMN clave_acceso TEXT");
            echo "  Columna agregada a casos: clave_acceso\n";
        }

        // Migracion: crear tablas de evaluaciones si no existen
        if (!in_array('evaluaciones', $tableNames)) {
            $db->exec("
                CREATE TABLE evaluaciones (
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
            echo "  Tabla creada: evaluaciones\n";
        }

        if (!in_array('integrantes_evaluacion', $tableNames)) {
            $db->exec("
                CREATE TABLE integrantes_evaluacion (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    id_evaluacion INTEGER NOT NULL,
                    nombre_alumno TEXT NOT NULL,
                    FOREIGN KEY (id_evaluacion) REFERENCES evaluaciones(id) ON DELETE CASCADE
                )
            ");
            echo "  Tabla creada: integrantes_evaluacion\n";
        }

        echo "Migraciones completadas.\n";
        exit;
    } catch (PDOException $e) {
        echo "Error en migracion: " . $e->getMessage() . "\n";
        exit;
    }
}

try {
    $db = new PDO('sqlite:' . $dbPath);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec('PRAGMA foreign_keys=ON');

    $db->exec("
        CREATE TABLE usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            correo TEXT NOT NULL UNIQUE,
            contrasena TEXT NOT NULL,
            reset_token TEXT DEFAULT '',
            es_admin INTEGER NOT NULL DEFAULT 0,
            superadmin INTEGER NOT NULL DEFAULT 0,
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ");

    $db->exec("
        CREATE TABLE carpetas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            descripcion TEXT,
            id_padre INTEGER,
            id_usuario_creador INTEGER,
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_padre) REFERENCES carpetas(id) ON DELETE CASCADE,
            FOREIGN KEY (id_usuario_creador) REFERENCES usuarios(id) ON DELETE SET NULL
        )
    ");

    $db->exec("
        CREATE TABLE casos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            descripcion TEXT NOT NULL,
            motivo_consulta TEXT NOT NULL,
            notas_clinicas TEXT,
            visibilidad INTEGER NOT NULL DEFAULT 0,
            id_carpeta INTEGER,
            id_usuario_creador INTEGER,
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_carpeta) REFERENCES carpetas(id) ON DELETE SET NULL,
            FOREIGN KEY (id_usuario_creador) REFERENCES usuarios(id) ON DELETE SET NULL
        )
    ");

    $db->exec("
        CREATE TABLE pacientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            sexo TEXT NOT NULL,
            edad INTEGER NOT NULL,
            peso REAL NOT NULL,
            altura REAL NOT NULL,
            padecimiento TEXT,
            enfermedades TEXT,
            telefono TEXT,
            correo_paciente TEXT,
            contacto_emergencia_nombre TEXT,
            contacto_emergencia_telefono TEXT,
            id_caso INTEGER,
            FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE signos_pacientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            FR INTEGER,
            FC INTEGER,
            TA TEXT,
            Temperatura REAL,
            SAT INTEGER,
            glucosa INTEGER,
            ritmo TEXT DEFAULT 'sinusal_normal',
            id_paciente INTEGER,
            FOREIGN KEY (id_paciente) REFERENCES pacientes(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE archivos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            ruta TEXT NOT NULL,
            id_caso INTEGER NOT NULL,
            FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE videos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            ruta TEXT NOT NULL,
            id_caso INTEGER NOT NULL,
            FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE preguntas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            texto_pregunta TEXT NOT NULL,
            feedback TEXT,
            id_caso INTEGER,
            FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
        )
    ");

    $db->exec("
        CREATE TABLE incisos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_pregunta INTEGER,
            texto TEXT,
            correcto INTEGER,
            FOREIGN KEY (id_pregunta) REFERENCES preguntas(id) ON DELETE CASCADE
        )
    ");

    // Crear usuario admin: admin@cimed.com / admin123
    $hashedCorreo = hash('sha256', 'admin@cimed.com');
    $hashedPass = password_hash('admin123', PASSWORD_DEFAULT);
    $stmt = $db->prepare("INSERT INTO usuarios (correo, contrasena, es_admin, superadmin) VALUES (?, ?, 1, 1)");
    $stmt->execute([$hashedCorreo, $hashedPass]);

    echo "Base de datos creada exitosamente.\n";
    echo "Usuario admin: admin@cimed.com\n";
    echo "Contrasena: admin123\n";
    echo "Archivo: " . realpath($dbPath) . "\n";

} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
