<?php
session_start();
if (!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) {
    if (!isset($_SESSION['caso_acceso_id'])) {
        header('Location: index.php');
        exit;
    }
}
$cqId = isset($_GET['id']) ? intval($_GET['id']) : 0;
$cqMode = isset($_GET['mode']) ? $_GET['mode'] : 'editar';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0 - Cuestionario</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    <link href="css/cuestionario.css" rel="stylesheet"/>
</head>
<body>
    <div class="app-layout">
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
                <a href="panel_medico.php" class="side-nav-item">
                    <span class="nav-icon"><svg viewBox="0 0 20 20" fill="none"><rect x="1" y="3" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5 10H8M10 8V12M13 9H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>
                    <span>Panel Médico</span>
                </a>
                <a href="#" class="side-nav-item active">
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

        <main class="main-content">
            <header class="top-bar">
                <button class="btn-open-panel" id="btnOpenPanel"><svg width="20" height="16" viewBox="0 0 20 16" fill="none"><rect y="0" width="20" height="2" rx="1" fill="currentColor"/><rect y="7" width="20" height="2" rx="1" fill="currentColor"/><rect y="14" width="20" height="2" rx="1" fill="currentColor"/></svg></button>
                <div class="breadcrumb-bar">
                    <?php if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true): ?>
                    <a href="dashboard.php" class="breadcrumb-link">Directorio</a>
                    <span class="breadcrumb-sep">/</span>
                    <a href="detalle.php?id=<?php echo $caseId; ?>" class="breadcrumb-link">Caso</a>
                    <span class="breadcrumb-sep">/</span>
                    <?php else: ?>
                    <a href="simulador.php" class="breadcrumb-link">Simulador</a>
                    <span class="breadcrumb-sep">/</span>
                    <?php endif; ?>
                    <span class="breadcrumb-current">Cuestionario</span>
                </div>
                <div class="top-actions">
                    <?php if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true): ?>
                    <button class="btn-action btn-take-quiz" id="btnTakeQuiz" style="display:none;">Contestar</button>
                    <button class="btn-action btn-add-question" id="btnAddQuestion">+ Pregunta</button>
                    <button class="btn-action btn-save-quiz" id="btnSaveQuiz">Guardar</button>
                    <?php endif; ?>
                </div>
            </header>

            <div class="content-area cuestionario-content" id="cuestionarioContent">
                <div class="cq-editor-header">
                    <div class="cq-name-group">
                        <label class="cq-name-label">Nombre del Cuestionario</label>
                        <input type="text" id="cqName" class="cq-name-input" placeholder="Nombre del cuestionario..." />
                    </div>
                    <div class="cq-link-group">
                        <label class="cq-link-label">Vincular a caso (opcional)</label>
                        <select id="cqCaseLink" class="cq-link-select">
                            <option value="">-- Sin vincular --</option>
                        </select>
                    </div>
                </div>
                <div class="cq-questions-area" id="cqQuestionsArea">
                    <div class="empty-quiz">
                        <div style="font-size:1rem;color:#aaa;">No hay preguntas. Agrega la primera con el botón "+ Pregunta".</div>
                    </div>
                </div>
                <div class="cq-quiz-area" id="cqQuizArea" style="display:none;"></div>
                <div class="cq-results-area" id="cqResultsArea" style="display:none;"></div>
            </div>
        </main>
    </div>

    <div class="modal-overlay" id="modalDeletePregunta">
        <div class="modal-box modal-box-sm">
            <div class="modal-header">
                <h3>Eliminar Pregunta</h3>
                <button class="modal-close" id="modalDeletePreguntaClose">&times;</button>
            </div>
            <div class="modal-body">
                <p>¿Estás seguro de que deseas eliminar esta pregunta?</p>
            </div>
            <div class="modal-footer">
                <button class="btn-modal btn-cancel" id="modalDeletePreguntaCancel">Cancelar</button>
                <button class="btn-modal btn-danger" id="modalDeletePreguntaConfirm">Eliminar</button>
            </div>
        </div>
    </div>

    <script>var cqId = <?php echo $cqId; ?>;</script>
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="js/cuestionario.js"></script>
</body>
</html>
