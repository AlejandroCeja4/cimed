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
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons/font/bootstrap-icons.css" rel="stylesheet" />
    <link href="css/panel_medico.css" rel="stylesheet"/>
    <link href="css/vsm-monitor.css?v=<?= time() ?>" rel="stylesheet"/>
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

            <div class="view-container" id="viewMonitor" style="display:none;padding:0;background:#000;height:100vh;">
                <?php include __DIR__ . '/components/vsm_monitor.php'; ?>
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
    <script src="js/vsm-monitor.js?v=<?= time() ?>"></script>
    <script src="js/simulador.js?v=<?= time() ?>"></script>
</body>
</html>
