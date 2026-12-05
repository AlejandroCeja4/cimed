document.addEventListener('DOMContentLoaded', function () {
    var noCaseScreen = document.getElementById('noCaseScreen');
    var vsmContainer = document.getElementById('vsmPanelContainer');
    var drawer = document.getElementById('vsmControlsDrawer');
    var btnToggle = document.getElementById('btnToggleVitalsDrawer');
    var btnClose = document.getElementById('btnCloseVitalsDrawer');
    var resolvedCaseId = typeof casoIdInicial !== 'undefined' ? casoIdInicial : 0;

    if (window.VSMMonitor) {
        window.VSMMonitor.init({
            casoId: resolvedCaseId,
            autoActivate: true,
            poll: true,
            onNoCase: function () {
                if (vsmContainer) vsmContainer.style.display = 'none';
                if (noCaseScreen) noCaseScreen.style.display = 'flex';
                window.VSMMonitor.setActive(false);
            }
        });
    }

    if (typeof isAdminMonitor !== 'undefined' && isAdminMonitor && drawer && window.VitalsControls) {
        // Precargar sliders con los signos actuales del caso
        fetch('BE/panel_medico.php?caso_id=' + resolvedCaseId + '&_t=' + Date.now(), { cache: 'no-store' })
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data && data.success && data.caso) {
                    resolvedCaseId = parseInt(data.caso.id) || resolvedCaseId;
                    window.VitalsControls.loadVitals(data.signos || {}, resolvedCaseId);
                }
            })
            .catch(function () {});

        if (btnToggle) {
            btnToggle.addEventListener('click', function (e) {
                e.preventDefault();
                drawer.classList.toggle('open');
            });
        }
        if (btnClose) {
            btnClose.addEventListener('click', function () {
                drawer.classList.remove('open');
            });
        }
    }
});
