<?php
session_start();
if (!isset($_SESSION['caso_acceso_id'])) {
    header('Location: index.php');
    exit;
}
$casoId = $_SESSION['caso_acceso_id'];
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0 - Simulación</title>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet"/>
    <link href="css/panel_medico.css" rel="stylesheet"/>
</head>
<body>
    <div class="app-layout">
        <aside class="side-panel" id="sidePanel">
            <div class="side-panel-header">
                <h2 class="side-brand">CI<span class="brand-accent">MED</span></h2>
            </div>
            <nav class="side-nav">
                <a href="#" class="side-nav-item active" data-view="caso">
                    <span class="nav-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="14,2 14,8 20,8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
                    <span>Caso Clínico</span>
                </a>
                <a href="#" class="side-nav-item" data-view="monitor">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="#" class="side-nav-item" data-view="estudios">
                    <span class="nav-icon"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M21 15L16 10L5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                    <span>Estudios</span>
                </a>
                <a href="#" class="side-nav-item" data-view="maniobras">
                    <span class="nav-icon"><svg viewBox="0 0 24 24" fill="none"><polygon points="5,3 19,12 5,21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></span>
                    <span>Maniobras</span>
                </a>
                <a href="#" class="side-nav-item" data-view="cuestionario">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 6H13M5 9H13M5 12H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Cuestionario</span>
                </a>
                <a href="#" class="side-nav-item" data-view="datos">
                    <span class="nav-icon"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
                    <span>Datos del Paciente</span>
                </a>
                <a href="index.php" class="side-nav-item side-nav-logout">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M7 2H4C3.45 2 3 2.45 3 3V15C3 15.55 3.45 16 4 16H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 6L15 9L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Salir</span>
                </a>
            </nav>
        </aside>

        <main class="main-content">
            <div class="view-container" id="viewCaso" style="display:block;">
                <div class="view-header">
                    <h2>Caso Clínico</h2>
                </div>
                <div class="view-content" id="casoContent">
                    <div class="loading-state">Cargando caso...</div>
                </div>
            </div>

            <div class="view-container" id="viewMonitor" style="display:none;">
                <div class="monitor-wrapper" id="monitorWrapper">
                    <div class="no-case-screen" id="noCaseScreen" style="display:none;">
                        <div class="no-case-icon">
                            <svg width="80" height="80" viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="0.8" fill="none" opacity="0.3"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" opacity="0.3"/></svg>
                        </div>
                        <div class="no-case-text">Ningún caso activo</div>
                    </div>

                    <div class="monitor-screen" id="monitorScreen">
                        <div class="monitor-topbar">
                            <div class="monitor-patient-info">
                                <span class="monitor-patient-name" id="monitorPatientName">--</span>
                                <span class="monitor-case-name" id="monitorCaseName">--</span>
                                <span class="monitor-motivo" id="monitorMotivo">--</span>
                            </div>
                            <div class="monitor-controls">
                                <button class="btn-sound-toggle" id="btnSoundToggle" title="Sonido">
                                    <svg id="soundIconOn" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M11 5L6 9H2V15H6L11 19V5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.07 4.93C20.9447 6.80528 21.9979 9.34836 21.9979 12C21.9979 14.6516 20.9447 17.1947 19.07 19.07" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                    <svg id="soundIconOff" width="18" height="18" viewBox="0 0 24 24" fill="none" style="display:none"><path d="M11 5L6 9H2V15H6L11 19V5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                                </button>
                                <button class="btn-data-toggle" id="btnDataToggle" title="Datos del Paciente">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="14,2 14,8 20,8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><polyline points="10,9 9,9 8,9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                                </button>
                            </div>
                        </div>

                        <div class="monitor-grid">
                            <div class="waveform-section">
                                <div class="waveform-row">
                                    <div class="waveform-container">
                                        <div class="waveform-label ecg-label">ECG</div>
                                        <canvas id="ecgCanvas" class="waveform-canvas"></canvas>
                                        <div class="waveform-value ecg-value">
                                            <span class="value-number" id="valFC">--</span>
                                            <span class="value-unit">bpm</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="waveform-row">
                                    <div class="waveform-container">
                                        <div class="waveform-label spo2-label">SPO2</div>
                                        <canvas id="spo2Canvas" class="waveform-canvas"></canvas>
                                        <div class="waveform-value spo2-value">
                                            <span class="value-number" id="valSAT">--</span>
                                            <span class="value-unit">%</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="waveform-row">
                                    <div class="waveform-container">
                                        <div class="waveform-label resp-label">RESP</div>
                                        <canvas id="respCanvas" class="waveform-canvas"></canvas>
                                        <div class="waveform-value resp-value">
                                            <span class="value-number" id="valFR">--</span>
                                            <span class="value-unit">rpm</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="waveform-row">
                                    <div class="waveform-container">
                                        <div class="waveform-label pleth-label">PLETH</div>
                                        <canvas id="plethCanvas" class="waveform-canvas"></canvas>
                                    </div>
                                </div>
                            </div>

                            <div class="vitals-section">
                                <div class="vital-card vital-ta">
                                    <div class="vital-label">NIBP</div>
                                    <div class="vital-main-value" id="valTA">--/--</div>
                                    <div class="vital-unit">mmHg</div>
                                    <div class="vital-mean" id="valTAMean">MAP: --</div>
                                </div>
                                <div class="vital-card vital-temp">
                                    <div class="vital-label">TEMP</div>
                                    <div class="vital-main-value" id="valTemp">--</div>
                                    <div class="vital-unit">°C</div>
                                </div>
                                <div class="vital-card vital-glucosa">
                                    <div class="vital-label">GLUC</div>
                                    <div class="vital-main-value" id="valGlucosa">--</div>
                                    <div class="vital-unit">mg/dL</div>
                                </div>
                                <div class="vital-card vital-ritmo">
                                    <div class="vital-label">RITMO</div>
                                    <div class="vital-main-value ritmo-value" id="valRitmo">--</div>
                                </div>
                                <div class="semaforo-container">
                                    <div class="semaforo-title">ESTADO GENERAL</div>
                                    <div class="semaforo" id="semaforo">
                                        <div class="semaforo-light semaforo-red" id="semRed"></div>
                                        <div class="semaforo-light semaforo-yellow" id="semYellow"></div>
                                        <div class="semaforo-light semaforo-green" id="semGreen"></div>
                                    </div>
                                    <div class="semaforo-status" id="semaforoStatus">--</div>
                                    <div class="semaforo-detail" id="semaforoDetail"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="data-panel" id="dataPanel">
                        <div class="data-panel-header">
                            <h3>Datos del Paciente</h3>
                            <button class="btn-close-datapanel" id="btnCloseDataPanel">&times;</button>
                        </div>
                        <div class="data-panel-content" id="dataPanelContent">
                            <div class="data-group">
                                <div class="data-group-title">Información Personal</div>
                                <div class="data-row"><span class="data-label">Nombre</span><span class="data-value" id="dpNombre">--</span></div>
                                <div class="data-row"><span class="data-label">Sexo</span><span class="data-value" id="dpSexo">--</span></div>
                                <div class="data-row"><span class="data-label">Edad</span><span class="data-value" id="dpEdad">--</span></div>
                                <div class="data-row"><span class="data-label">Estatura</span><span class="data-value" id="dpAltura">--</span></div>
                                <div class="data-row"><span class="data-label">Peso</span><span class="data-value" id="dpPeso">--</span></div>
                                <div class="data-row"><span class="data-label">IMC</span><span class="data-value" id="dpIMC">--</span></div>
                            </div>
                            <div class="data-group">
                                <div class="data-group-title">Consulta</div>
                                <div class="data-row full"><span class="data-label">Motivo</span><span class="data-value" id="dpMotivo">--</span></div>
                                <div class="data-row full"><span class="data-label">Descripción</span><span class="data-value" id="dpDescripcion">--</span></div>
                            </div>
                            <div class="data-group">
                                <div class="data-group-title">Padecimientos</div>
                                <div class="data-value" id="dpPadecimientos">--</div>
                            </div>
                            <div class="data-group">
                                <div class="data-group-title">Antecedentes</div>
                                <div class="data-value" id="dpAntecedentes">--</div>
                            </div>
                            <div class="data-group">
                                <div class="data-group-title">Contacto</div>
                                <div class="data-row"><span class="data-label">Teléfono</span><span class="data-value" id="dpTel">--</span></div>
                                <div class="data-row"><span class="data-label">Correo</span><span class="data-value" id="dpCorreo">--</span></div>
                                <div class="data-row"><span class="data-label">Emergencia</span><span class="data-value" id="dpEmerg">--</span></div>
                            </div>
                            <div class="data-group">
                                <div class="data-group-title">Notas Clínicas</div>
                                <div class="data-value" id="dpNotas">--</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="view-container" id="viewEstudios" style="display:none;">
                <div class="view-header">
                    <h2>Estudios Médicos</h2>
                </div>
                <div class="view-content" id="estudiosContent">
                    <div class="loading-state">Cargando estudios...</div>
                </div>
            </div>

            <div class="view-container" id="viewManiobras" style="display:none;">
                <div class="view-header">
                    <h2>Maniobras</h2>
                </div>
                <div class="view-content" id="maniobrasContent">
                    <div class="loading-state">Cargando maniobras...</div>
                </div>
            </div>

            <div class="view-container" id="viewCuestionario" style="display:none;">
                <div class="view-header">
                    <h2>Cuestionario</h2>
                </div>
                <div class="view-content" id="cuestionarioContent">
                    <div class="loading-state">Cargando cuestionario...</div>
                </div>
            </div>

            <div class="view-container" id="viewDatos" style="display:none;">
                <div class="view-header">
                    <h2>Datos del Paciente</h2>
                </div>
                <div class="view-content" id="datosContent">
                    <div class="loading-state">Cargando datos...</div>
                </div>
            </div>
        </main>
    </div>

    <!-- Modal para zoom de imagen -->
    <div class="image-zoom-modal" id="imageZoomModal" style="display:none;">
        <div class="image-zoom-overlay" id="imageZoomOverlay"></div>
        <div class="image-zoom-container">
            <button class="image-zoom-close" id="imageZoomClose">&times;</button>
            <div class="image-zoom-controls">
                <button class="zoom-btn" id="zoomIn" title="Acercar">+</button>
                <button class="zoom-btn" id="zoomOut" title="Alejar">−</button>
                <button class="zoom-btn" id="zoomReset" title="Restablecer">⟲</button>
            </div>
            <div class="image-zoom-wrapper" id="imageZoomWrapper">
                <img src="" alt="" id="imageZoomImg" />
            </div>
            <div class="image-zoom-name" id="imageZoomName"></div>
        </div>
    </div>

    <script>var casoIdInicial = <?php echo $casoId; ?>;</script>
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="js/simulador.js"></script>
</body>
</html>
