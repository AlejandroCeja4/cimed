<?php
session_start();
if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    if (!isset($_SESSION['caso_acceso_id'])) {
        header('Location: index.php');
        exit;
    }
}
$caseId = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$caseId && isset($_SESSION['caso_acceso_id'])) {
    $caseId = $_SESSION['caso_acceso_id'];
}

if (!$caseId) {
    header('Location: acceso.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0 - Detalle del Caso</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    <link href="css/detalle.css" rel="stylesheet"/>
</head>
<body>
    <div class="app-layout">
        <!-- Side Panel -->
        <aside class="side-panel" id="sidePanel">
            <div class="side-panel-header">
                <h2 class="side-brand">CI<span class="brand-accent">MED</span></h2>
            </div>
            <nav class="side-nav">
                <?php if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true): ?>
                <a href="dashboard.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></span>
                    <span>Directorio</span>
                </a>
                <a href="#" class="side-nav-item active">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M10 1L13 4L4.5 12.5H1.5V9.5L10 1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/></svg></span>
                    <span>Detalle del Caso</span>
                </a>
                <a href="panel_medico.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="cuestionario.php?id=<?php echo $caseId; ?>" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 6H13M5 9H13M5 12H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cuestionario</span>
                </a>
                <a href="BE/logout.php" class="side-nav-item side-nav-logout">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M7 2H4C3.45 2 3 2.45 3 3V15C3 15.55 3.45 16 4 16H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 6L15 9L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cerrar Sesión</span>
                </a>
                <?php else: ?>
                <a href="simulador.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></span>
                    <span>Simulador</span>
                </a>
                <a href="sim_caso.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M10 1L13 4L4.5 12.5H1.5V9.5L10 1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/></svg></span>
                    <span>Caso Clínico</span>
                </a>
                <a href="panel_medico.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="sim_cuestionario.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 6H13M5 9H13M5 12H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cuestionario</span>
                </a>
                <a href="index.php" class="side-nav-item side-nav-logout">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M7 2H4C3.45 2 3 2.45 3 3V15C3 15.55 3.45 16 4 16H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 6L15 9L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Salir</span>
                </a>
                <?php endif; ?>
            </nav>
        </aside>

        <!-- Main Content -->
        <main class="main-content">
            <header class="top-bar">
                <button class="btn-open-panel" id="btnOpenPanel"><svg width="20" height="16" viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></button>
                <div class="breadcrumb-bar">
                    <?php if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true): ?>
                    <a href="dashboard.php" class="breadcrumb-link">Directorio</a>
                    <span class="breadcrumb-sep">/</span>
                    <span class="breadcrumb-current" id="caseTitleBar">Cargando...</span>
                    <?php else: ?>
                    <a href="simulador.php" class="breadcrumb-link">Simulador</a>
                    <span class="breadcrumb-sep">/</span>
                    <span class="breadcrumb-current" id="caseTitleBar">Cargando...</span>
                    <?php endif; ?>
                </div>
                <div class="top-actions">
                    <?php if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true): ?>
                    <a href="cuestionario.php?id=<?php echo $caseId; ?>" class="btn-action btn-quiz">Ir al Cuestionario</a>
                    <?php else: ?>
                    <a href="sim_cuestionario.php" class="btn-action btn-quiz">Ir al Cuestionario</a>
                    <?php endif; ?>
                </div>
            </header>

            <div class="content-area detalle-content" id="detalleContent">
                <!-- Se llena dinámicamente -->
                <div class="loading-state">Cargando caso...</div>
            </div>
        </main>
    </div>

    <!-- Modal: Editar Paciente -->
    <div class="modal-overlay" id="modalPaciente">
        <div class="modal-box modal-box-lg">
            <div class="modal-header">
                <h3>Datos del Paciente</h3>
                <button class="modal-close" id="modalPacienteClose">&times;</button>
            </div>
            <div class="modal-body">
                <h4 class="section-subtitle">Datos del Caso</h4>
                <div class="form-group">
                    <label class="form-label-custom">Motivo de consulta</label>
                    <input type="text" id="pMotivoConsulta" class="form-control-custom" placeholder="Motivo de consulta" />
                </div>

                <h4 class="section-subtitle">Datos Personales</h4>
                <div class="row">
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Nombre</label>
                            <input type="text" id="pNombre" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Sexo</label>
                            <select id="pSexo" class="form-control-custom">
                                <option value="">Seleccionar</option>
                                <option value="Hombre">Hombre</option>
                                <option value="Mujer">Mujer</option>
                                <option value="Otro">Otro</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Edad</label>
                            <input type="number" id="pEdad" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Peso (kg)</label>
                            <input type="number" step="0.1" id="pPeso" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Estatura</label>
                            <input type="number" step="0.01" id="pAltura" class="form-control-custom" placeholder="1.52 o 152" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">IMC</label>
                            <input type="text" id="pIMC" class="form-control-custom" readonly />
                        </div>
                    </div>
                </div>

                <h4 class="section-subtitle">Padecimientos</h4>
                <div class="form-group">
                    <label class="form-label-custom">Padecimientos</label>
                    <div class="padecimiento-input-row">
                        <input type="text" id="pPadecimientoInput" class="form-control-custom" placeholder="Escribir padecimiento..." />
                        <button type="button" class="btn-add-padecimiento" id="btnAddPadecimientoDetalle">
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1V13M1 7H13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                            A&ntilde;adir
                        </button>
                    </div>
                    <div class="padecimientos-list" id="padecimientosListDetalle"></div>
                </div>

                <h4 class="section-subtitle">Antecedentes</h4>
                <div class="form-group">
                    <label class="form-label-custom">Antecedentes personales</label>
                    <textarea id="pEnfermedades" class="form-control-custom" rows="2"></textarea>
                </div>

                <h4 class="section-subtitle">Datos de Contacto</h4>
                <div class="row">
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Tel&eacute;fono del paciente</label>
                            <input type="tel" id="pTel" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Correo del paciente</label>
                            <input type="email" id="pCorreo" class="form-control-custom" />
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Contacto de emergencia (nombre)</label>
                            <input type="text" id="pEmergNombre" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="form-group">
                            <label class="form-label-custom">Contacto de emergencia (tel&eacute;fono)</label>
                            <input type="tel" id="pEmergTel" class="form-control-custom" />
                        </div>
                    </div>
                </div>

                <h4 class="section-subtitle">Signos Vitales</h4>
                <div class="row">
                    <div class="col-md-4">
                        <div class="form-group">
                            <label class="form-label-custom">FR (rpm)</label>
                            <input type="number" id="sFR" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="form-group">
                            <label class="form-label-custom">FC (lpm)</label>
                            <input type="number" id="sFC" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="form-group">
                            <label class="form-label-custom">TA (mmHg)</label>
                            <input type="text" id="sTA" class="form-control-custom" placeholder="120/80" />
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Temperatura (&deg;C)</label>
                            <input type="number" step="0.1" id="sTemp" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">SatO2 (%)</label>
                            <input type="number" id="sSAT" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Glucosa (mg/dL)</label>
                            <input type="number" id="sGlucosa" class="form-control-custom" />
                        </div>
                    </div>
                    <div class="col-md-3">
                        <div class="form-group">
                            <label class="form-label-custom">Ritmo card&iacute;aco</label>
                            <select id="sRitmo" class="form-control-custom">
                                <option value="sinusal_normal">Sinusal normal</option>
                                <option value="taquicardia_sinusal">Taquicardia sinusal</option>
                                <option value="bradicardia_sinusal">Bradicardia sinusal</option>
                                <option value="taquicardia_supraventricular">Taquicardia supraventricular</option>
                                <option value="fibrilacion_auricular">Fibrilaci&oacute;n auricular</option>
                                <option value="flutter_auricular">Flutter auricular</option>
                                <option value="taquicardia_ventricular">Taquicardia ventricular</option>
                                <option value="fibrilacion_ventricular">Fibrilaci&oacute;n ventricular</option>
                                <option value="asistole">Asistole</option>
                                <option value="disociacion_av">Disociaci&oacute;n AV</option>
                                <option value="extrasistoles">Extras&iacute;stoles</option>
                                <option value="st_elevacion">Elevaci&oacute;n del ST</option>
                                <option value="st_depresion">Depresi&oacute;n del ST</option>
                                <option value="bloqueo_rama_izq">Bloqueo de rama izquierda</option>
                                <option value="bloqueo_rama_der">Bloqueo de rama derecha</option>
                            </select>
                        </div>
                    </div>
                </div>

                <h4 class="section-subtitle">Notas Cl&iacute;nicas</h4>
                <div class="form-group">
                    <label class="form-label-custom">Notas cl&iacute;nicas del doctor</label>
                    <textarea id="pNotasClinicas" class="form-control-custom" rows="4"></textarea>
                </div>

                <div id="pacienteFeedback"></div>
            </div>
            <div class="modal-footer">
                <button class="btn-modal btn-cancel" id="modalPacienteCancel">Cancelar</button>
                <button class="btn-modal btn-save" id="modalPacienteSave">Guardar</button>
            </div>
        </div>
    </div>

    <script>var caseId = <?php echo $caseId; ?>;</script>
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="js/detalle.js"></script>
</body>
</html>
