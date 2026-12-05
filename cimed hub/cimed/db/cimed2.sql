-- Schema SQLite para CIMED 2.0
-- Este archivo se usa como referencia. La base de datos se crea automáticamente via setup.php

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    correo TEXT NOT NULL UNIQUE,
    contrasena TEXT NOT NULL,
    reset_token TEXT DEFAULT '',
    es_admin INTEGER NOT NULL DEFAULT 0,
    superadmin INTEGER NOT NULL DEFAULT 0,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS carpetas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    id_padre INTEGER,
    id_usuario_creador INTEGER,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_padre) REFERENCES carpetas(id) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario_creador) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS casos (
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
);

CREATE TABLE IF NOT EXISTS pacientes (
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
);

CREATE TABLE IF NOT EXISTS signos_pacientes (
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
);

CREATE TABLE IF NOT EXISTS archivos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    ruta TEXT NOT NULL,
    id_caso INTEGER NOT NULL,
    FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    ruta TEXT NOT NULL,
    id_caso INTEGER NOT NULL,
    FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS preguntas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    texto_pregunta TEXT NOT NULL,
    feedback TEXT,
    id_caso INTEGER,
    FOREIGN KEY (id_caso) REFERENCES casos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS incisos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    id_pregunta INTEGER,
    texto TEXT,
    correcto INTEGER,
    FOREIGN KEY (id_pregunta) REFERENCES preguntas(id) ON DELETE CASCADE
);
