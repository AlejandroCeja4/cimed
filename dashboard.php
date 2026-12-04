<?php
session_start();
if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    header('Location: index.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0 - Panel de Administración</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    <link href="css/dashboard.css" rel="stylesheet"/>
</head>
<body>
    <div class="app-layout">
        <!-- Side Panel -->
        <aside class="side-panel" id="sidePanel">
            <div class="side-panel-header">
                <h2 class="side-brand">CI<span class="brand-accent">MED</span></h2>
            </div>
            <nav class="side-nav">
                <a href="#" class="side-nav-item active" data-view="dashboard">
                    <span class="nav-icon"><svg viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></span>
                    <span>Directorio</span>
                </a>
                <a href="#" class="side-nav-item" data-view="panel_medico">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="#" class="side-nav-item" data-view="cuestionarios">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 6H13M5 9H13M5 12H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cuestionarios</span>
                </a>
                <a href="BE/logout.php" class="side-nav-item side-nav-logout">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M7 2H4C3.45 2 3 2.45 3 3V15C3 15.55 3.45 16 4 16H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 6L15 9L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cerrar Sesión</span>
                </a>
            </nav>
            <div class="side-panel-footer">
                <span class="user-email" id="userEmail"><?php echo htmlspecialchars($_SESSION['correo']); ?></span>
            </div>
        </aside>

        <!-- Main Content -->
        <main class="main-content">
            <!-- Top Bar -->
            <header class="top-bar">
                <button class="btn-open-panel" id="btnOpenPanel"><svg width="20" height="16" viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></button>
                <button class="btn-back" id="btnBack" style="display:none;">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M11 4L6 9L11 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    <span>Regresar</span>
                </button>
                <div class="breadcrumb-bar" id="breadcrumbBar">
                    <span class="breadcrumb-item" data-id="">Inicio</span>
                </div>
                <div class="top-actions">
                    <button class="btn-action btn-create-folder" id="btnCreateFolder">Nueva Carpeta</button>
                    <button class="btn-action btn-create-case" id="btnCreateCase">Nuevo Caso</button>
                    <button class="btn-action btn-create-cq" id="btnCreateCq" style="display:none;">Nuevo Cuestionario</button>
                </div>
            </header>

            <!-- Content Area -->
            <div class="content-area" id="contentArea">
                <!-- Se llena dinámicamente -->
            </div>
        </main>
    </div>

    <!-- Modal: Crear/Editar Carpeta -->
    <div class="modal-overlay" id="modalFolder">
        <div class="modal-box">
            <div class="modal-header">
                <h3 id="modalFolderTitle">Nueva Carpeta</h3>
                <button class="modal-close" id="modalFolderClose">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label class="form-label-custom">Nombre</label>
                    <input type="text" id="folderName" class="form-control-custom" placeholder="Nombre de la carpeta" />
                </div>
                <div class="form-group">
                    <label class="form-label-custom">Descripción (opcional)</label>
                    <textarea id="folderDesc" class="form-control-custom" rows="3" placeholder="Descripción breve"></textarea>
                </div>
                <div id="folderFeedback"></div>
            </div>
            <div class="modal-footer">
                <button class="btn-modal btn-cancel" id="modalFolderCancel">Cancelar</button>
                <button class="btn-modal btn-save" id="modalFolderSave">Guardar</button>
            </div>
        </div>
    </div>

    <!-- Modal: Crear/Editar Caso -->
    <div class="modal-overlay" id="modalCase">
        <div class="modal-box modal-box-xl">
            <div class="modal-header">
                <h3 id="modalCaseTitle">Nuevo Caso</h3>
                <button class="modal-close" id="modalCaseClose">&times;</button>
            </div>
            <div class="modal-body">

                <!-- Sección: Datos del caso -->
                <div class="case-section">
                    <h4 class="case-section-title">Datos del Caso</h4>
                    <div class="form-group">
                        <label class="form-label-custom">Nombre del caso</label>
                        <input type="text" id="caseName" class="form-control-custom" placeholder="Nombre del caso clínico" />
                    </div>
                    <div class="form-group">
                        <label class="form-label-custom">Clave de Acceso</label>
                        <input type="text" id="caseClave" class="form-control-custom" placeholder="Clave para que el usuario acceda al simulador" />
                    </div>
                    <div class="form-group">
                        <label class="form-label-custom">Motivo de consulta</label>
                        <input type="text" id="caseMotivo" class="form-control-custom" placeholder="Motivo de consulta" />
                    </div>
                    <div class="form-group">
                        <label class="form-label-custom">Descripción</label>
                        <textarea id="caseDesc" class="form-control-custom" rows="3" placeholder="Descripción del caso"></textarea>
                    </div>
                </div>

                <!-- Sección: Datos del paciente -->
                <div class="case-section">
                    <h4 class="case-section-title">Datos del Paciente</h4>
                    <div class="form-row">
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Nombre del paciente</label>
                                <input type="text" id="casePacNombre" class="form-control-custom" placeholder="Nombre completo" />
                            </div>
                        </div>
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Sexo</label>
                                <select id="casePacSexo" class="form-control-custom">
                                    <option value="">Seleccionar</option>
                                    <option value="Hombre">Hombre</option>
                                    <option value="Mujer">Mujer</option>
                                    <option value="Otro">Otro</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">Edad (años)</label>
                                <input type="number" id="casePacEdad" class="form-control-custom" placeholder="0" />
                            </div>
                        </div>
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">Peso (kg)</label>
                                <input type="number" step="0.1" id="casePacPeso" class="form-control-custom" placeholder="0.0" />
                            </div>
                        </div>
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">Estatura</label>
                                <input type="number" step="0.01" id="casePacAltura" class="form-control-custom" placeholder="1.52 o 152" />
                            </div>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">IMC</label>
                                <input type="text" id="casePacIMC" class="form-control-custom" readonly placeholder="Auto" />
                            </div>
                        </div>
                    </div>

                    <!-- Padecimientos (lista dinámica) -->
                    <div class="form-group">
                        <label class="form-label-custom">Padecimientos</label>
                        <div class="padecimiento-input-row">
                            <input type="text" id="casePacPadecimientoInput" class="form-control-custom padecimiento-input" placeholder="Escribir padecimiento..." />
                            <button type="button" class="btn-add-padecimiento" id="btnAddPadecimiento">
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1V13M1 7H13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                                Añadir
                            </button>
                        </div>
                        <div class="padecimientos-list" id="padecimientosList"></div>
                    </div>

                    <div class="form-group">
                        <label class="form-label-custom">Antecedentes personales</label>
                        <textarea id="casePacEnfermedades" class="form-control-custom" rows="2" placeholder="Antecedentes patológicos personales, alergias, cirugías, etc."></textarea>
                    </div>
                </div>

                <!-- Sección: Datos de contacto -->
                <div class="case-section">
                    <h4 class="case-section-title">Datos de Contacto del Paciente</h4>
                    <div class="form-row">
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Teléfono del paciente</label>
                                <input type="tel" id="casePacTel" class="form-control-custom" placeholder="Teléfono" />
                            </div>
                        </div>
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Correo del paciente</label>
                                <input type="email" id="casePacCorreo" class="form-control-custom" placeholder="correo@ejemplo.com" />
                            </div>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Contacto de emergencia (nombre)</label>
                                <input type="text" id="casePacEmergNombre" class="form-control-custom" placeholder="Nombre del contacto" />
                            </div>
                        </div>
                        <div class="form-col form-col-6">
                            <div class="form-group">
                                <label class="form-label-custom">Contacto de emergencia (teléfono)</label>
                                <input type="tel" id="casePacEmergTel" class="form-control-custom" placeholder="Teléfono" />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Sección: Signos Vitales -->
                <div class="case-section">
                    <h4 class="case-section-title">Signos Vitales</h4>
                    <div class="form-row">
                        <div class="form-col form-col-3">
                            <div class="form-group">
                                <label class="form-label-custom">FR (rpm)</label>
                                <input type="number" id="caseSFR" class="form-control-custom" placeholder="16" />
                            </div>
                        </div>
                        <div class="form-col form-col-3">
                            <div class="form-group">
                                <label class="form-label-custom">FC (lpm)</label>
                                <input type="number" id="caseSFC" class="form-control-custom" placeholder="72" />
                            </div>
                        </div>
                        <div class="form-col form-col-3">
                            <div class="form-group">
                                <label class="form-label-custom">TA (mmHg)</label>
                                <input type="text" id="caseSTA" class="form-control-custom" placeholder="120/80" />
                            </div>
                        </div>
                        <div class="form-col form-col-3">
                            <div class="form-group">
                                <label class="form-label-custom">Temp (°C)</label>
                                <input type="number" step="0.1" id="caseSTemp" class="form-control-custom" placeholder="36.5" />
                            </div>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">SatO2 (%)</label>
                                <input type="number" id="caseSSAT" class="form-control-custom" placeholder="98" />
                            </div>
                        </div>
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">Glucosa (mg/dL)</label>
                                <input type="number" id="caseSGlucosa" class="form-control-custom" placeholder="100" />
                            </div>
                        </div>
                        <div class="form-col form-col-4">
                            <div class="form-group">
                                <label class="form-label-custom">Ritmo cardíaco</label>
                                <select id="caseSRitmo" class="form-control-custom">
                                    <option value="sinusal_normal">Sinusal normal</option>
                                    <option value="taquicardia_sinusal">Taquicardia sinusal</option>
                                    <option value="bradicardia_sinusal">Bradicardia sinusal</option>
                                    <option value="taquicardia_supraventricular">Taquicardia supraventricular</option>
                                    <option value="fibrilacion_auricular">Fibrilación auricular</option>
                                    <option value="flutter_auricular">Flutter auricular</option>
                                    <option value="taquicardia_ventricular">Taquicardia ventricular</option>
                                    <option value="fibrilacion_ventricular">Fibrilación ventricular</option>
                                    <option value="asistole">Asistole</option>
                                    <option value="disociacion_av">Disociación AV</option>
                                    <option value="extrasistoles">Extrasístoles</option>
                                    <option value="st_elevacion">Elevación del ST</option>
                                    <option value="st_depresion">Depresión del ST</option>
                                    <option value="bloqueo_rama_izq">Bloqueo de rama izquierda</option>
                                    <option value="bloqueo_rama_der">Bloqueo de rama derecha</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Sección: Notas clínicas -->
                <div class="case-section">
                    <h4 class="case-section-title">Notas Clínicas del Doctor</h4>
                    <div class="form-group">
                        <label class="form-label-custom">Notas clínicas</label>
                        <textarea id="caseNotasClinicas" class="form-control-custom" rows="4" placeholder="Exploración física, hallazgos, impresión diagnóstica, plan, etc."></textarea>
                    </div>
                </div>

                <!-- Sección: Estudios Médicos (Imágenes) -->
                <div class="case-section">
                    <h4 class="case-section-title">Estudios Médicos (Imágenes)</h4>
                    <div class="form-group">
                        <label class="form-label-custom">Agregar imagen de estudio</label>
                        <input type="file" id="caseEstudioFile" class="form-control-custom" accept="image/*" multiple />
                        <div class="archivos-list" id="estudiosList"></div>
                    </div>
                </div>

                <!-- Sección: Maniobras (Videos) -->
                <div class="case-section">
                    <h4 class="case-section-title">Maniobras (Videos)</h4>
                    <div class="form-group">
                        <label class="form-label-custom">Agregar video de maniobra</label>
                        <input type="file" id="caseManiobraFile" class="form-control-custom" accept="video/*" multiple />
                        <div class="videos-list" id="maniobrasList"></div>
                    </div>
                </div>

                <div id="caseFeedback"></div>
            </div>
            <div class="modal-footer">
                <button class="btn-modal btn-cancel" id="modalCaseCancel">Cancelar</button>
                <button class="btn-modal btn-save" id="modalCaseSave">Guardar</button>
            </div>
        </div>
    </div>

    <!-- Modal: Confirmar Eliminación -->
    <div class="modal-overlay" id="modalDelete">
        <div class="modal-box modal-box-sm">
            <div class="modal-header">
                <h3>Confirmar Eliminación</h3>
                <button class="modal-close" id="modalDeleteClose">&times;</button>
            </div>
            <div class="modal-body">
                <p id="deleteMessage">¿Estás seguro de que deseas eliminar este elemento?</p>
            </div>
            <div class="modal-footer">
                <button class="btn-modal btn-cancel" id="modalDeleteCancel">Cancelar</button>
                <button class="btn-modal btn-danger" id="modalDeleteConfirm">Eliminar</button>
            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="js/dashboard.js"></script>
</body>
</html>
