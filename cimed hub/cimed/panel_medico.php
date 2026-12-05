<?php
session_start();
$isAdmin = isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true;
if (!$isAdmin) {
    if (!isset($_SESSION['caso_acceso_id'])) {
        header('Location: index.php');
        exit;
    }
}
$casoId = isset($_GET['caso_id']) ? intval($_GET['caso_id']) : 0;

if (!$casoId && isset($_SESSION['caso_acceso_id'])) {
    $casoId = intval($_SESSION['caso_acceso_id']);
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0 - Panel Médico</title>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet"/>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons/font/bootstrap-icons.css" rel="stylesheet"/>
    <link href="css/panel_medico.css" rel="stylesheet"/>
    <link href="css/vsm-monitor.css?v=<?= time() ?>" rel="stylesheet"/>
    <?php if ($isAdmin): ?>
    <link href="css/vitals-controls.css?v=<?= time() ?>" rel="stylesheet"/>
    <?php endif; ?>
</head>
<body>
    <div class="app-layout">
        <aside class="side-panel" id="sidePanel">
            <div class="side-panel-header">
                <h2 class="side-brand">CI<span class="brand-accent">MED</span></h2>
            </div>
            <nav class="side-nav">
                <?php if ($isAdmin): ?>
                <a href="dashboard.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></span>
                    <span>Directorio</span>
                </a>
                <a href="#" class="side-nav-item active">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="#" class="side-nav-item" id="btnToggleVitalsDrawer" style="color:#2f50ff;font-weight:600;">
                    <span class="nav-icon"><i class="bi bi-sliders"></i></span>
                    <span>Controlar Signos</span>
                </a>
                <a href="cuestionario.php" class="side-nav-item">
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
                <a href="#" class="side-nav-item active">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="index.php" class="side-nav-item side-nav-logout">
                    <span class="nav-icon"><svg viewBox="0 0 18 18" fill="none"><path d="M7 2H4C3.45 2 3 2.45 3 3V15C3 15.55 3.45 16 4 16H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 6L15 9L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Salir</span>
                </a>
                <?php endif; ?>
            </nav>
        </aside>

        <main class="main-content" style="padding:0;background:#000;height:100vh;overflow:hidden;">
            <div class="no-case-screen" id="noCaseScreen" style="display:none;height:100vh;background:#0b1117;color:#fff;">
                <div class="no-case-icon">
                    <svg width="80" height="80" viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="0.8" fill="none" opacity="0.3"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" opacity="0.3"/></svg>
                </div>
                <div class="no-case-text">Ningún caso activo</div>
                <div class="no-case-subtext">Activa un caso desde el Directorio para iniciar el monitoreo</div>
                <a href="dashboard.php" class="btn-back-dashboard">Ir al Directorio</a>
            </div>

            <div id="vsmPanelContainer" style="width:100%;height:100vh;display:flex;flex-direction:column;">
                <?php include __DIR__ . '/components/vsm_monitor.php'; ?>
            </div>
        </main>
    </div>

    <?php if ($isAdmin): ?>
    <!-- Panel deslizable de Control de Signos en Tiempo Real (solo Admin) -->
    <div class="vsm-controls-drawer" id="vsmControlsDrawer">
        <div class="vsm-drawer-header">
            <h4><i class="bi bi-sliders"></i> Control de Signos en Vivo</h4>
            <button type="button" class="vsm-drawer-close" id="btnCloseVitalsDrawer" title="Cerrar">&times;</button>
        </div>
        <div class="vsm-drawer-body">
            <?php include __DIR__ . '/components/vitals_controls.php'; ?>
        </div>
    </div>
    <?php endif; ?>

    <script>
        var casoIdInicial = <?php echo $casoId; ?>;
        var isAdminMonitor = <?php echo $isAdmin ? 'true' : 'false'; ?>;
    </script>
    <script src="js/vsm-monitor.js?v=<?= time() ?>"></script>
    <?php if ($isAdmin): ?>
    <script src="js/vitals-controls.js?v=<?= time() ?>"></script>
    <?php endif; ?>
    <script src="js/panel_medico.js?v=<?= time() ?>"></script>
</body>
</html>
