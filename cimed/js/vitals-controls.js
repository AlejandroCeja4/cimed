// ═══════════════════════════════════════════════════════
//  Controles de Signos Vitales en Tiempo Real (CIMED)
// ═══════════════════════════════════════════════════════
(function () {
    const RHYTHM_PRESETS = {
        sinusal:      { FC: 72,  CO2: 38, FR: 16, TA_sis: 120, TA_dia: 80,  label: 'Ritmo Sinusal',            color: '#198754' },
        taquicardia:  { FC: 150, CO2: 36, FR: 20, TA_sis: 130, TA_dia: 85,  label: 'Taquicardia',              color: '#fd7e14' },
        asistole:     { FC: 0,   CO2: 0,  FR: 0,  TA_sis: 0,   TA_dia: 0,   label: 'Asistole',                 color: '#dc3545' },
        fv:           { FC: 0,   CO2: 0,  FR: 0,  TA_sis: 0,   TA_dia: 0,   label: 'Fibrilación Ventricular',  color: '#dc3545' },
        st_depresion: { FC: 72,  CO2: 38, FR: 18, TA_sis: 140, TA_dia: 90,  label: 'ST Depresión',             color: '#e65100' },
        st_elevacion: { FC: 90,  CO2: 35, FR: 22, TA_sis: 160, TA_dia: 100, label: 'ST Elevación',             color: '#c62828' },
    };

    const liveVitalsChannel = (typeof BroadcastChannel !== 'undefined')
        ? new BroadcastChannel('cimed_live_vitals')
        : null;

    let activeCaseId = 0;
    let currentRhythm = 'sinusal';
    let saveTimeout = null;
    let bound = false;

    function normalizeRhythm(r) {
        const val = String(r || 'sinusal').toLowerCase().trim();
        if (val === 'asistolia' || val === 'asistole' || val === 'asystole') return 'asistole';
        if (val === 'fv' || val === 'fibrilacion_ventricular') return 'fv';
        if (val === 'taquicardia' || val === 'taquicardia_sinusal' || val === 'taquicardia_ventricular') return 'taquicardia';
        if (val === 'st_elevacion' || val === 'elevacion_st') return 'st_elevacion';
        if (val === 'st_depresion' || val === 'depresion_st') return 'st_depresion';
        return 'sinusal';
    }

    function updateVitalBadge(badgeId, value, type) {
        const badge = document.getElementById(badgeId);
        if (!badge) return;
        badge.classList.remove('normal', 'warning', 'critical');
        let cls = 'normal';
        if (type === 'fr') {
            if (value < 8 || value > 30) cls = 'critical';
            else if (value < 12 || value > 20) cls = 'warning';
        } else if (type === 'fc') {
            if (value < 40 || value > 150) cls = 'critical';
            else if (value < 60 || value > 100) cls = 'warning';
        } else if (type === 'temp') {
            if (value < 35 || value > 39) cls = 'critical';
            else if (value < 36.1 || value > 37.2) cls = 'warning';
        } else if (type === 'sat') {
            if (value < 90) cls = 'critical';
            else if (value < 95) cls = 'warning';
        } else if (type === 'ta') {
            if (value <= 60 || value >= 180) cls = 'critical';
            else if (value < 90 || value >= 130) cls = 'warning';
        } else if (type === 'co2') {
            if (value < 25 || value > 55) cls = 'critical';
            else if (value < 35 || value > 45) cls = 'warning';
        }
        badge.classList.add(cls);
    }

    function highlightRhythmButton(rhythm) {
        document.querySelectorAll('.btn-rhythm-admin').forEach(b => {
            b.style.opacity = '0.45';
            b.style.fontWeight = '500';
            b.style.transform = 'scale(1)';
            b.style.boxShadow = 'none';
        });
        const activeBtn = document.getElementById('adm-rhythm-' + rhythm);
        if (activeBtn) {
            activeBtn.style.opacity = '1';
            activeBtn.style.fontWeight = '700';
            activeBtn.style.transform = 'scale(1.04)';
            if (RHYTHM_PRESETS[rhythm]) {
                activeBtn.style.boxShadow = `0 0 8px ${RHYTHM_PRESETS[rhythm].color}66`;
            }
        }
    }

    function getVitals() {
        const fcEl = document.getElementById('patientFc');
        const satEl = document.getElementById('patientSat');
        const co2El = document.getElementById('patientCo2');
        const frEl = document.getElementById('patientFr');
        const taSisEl = document.getElementById('patientTaSis');
        const taDiaEl = document.getElementById('patientTaDia');
        const tempEl = document.getElementById('patientTemp');

        const fc = fcEl ? parseInt(fcEl.value) : 75;
        const sat = satEl ? parseInt(satEl.value) : 98;
        const co2 = co2El ? parseInt(co2El.value) : 38;
        const fr = frEl ? parseInt(frEl.value) : 16;
        const taSis = taSisEl ? parseInt(taSisEl.value) : 120;
        const taDia = taDiaEl ? parseInt(taDiaEl.value) : 80;
        const temp = tempEl ? parseFloat(tempEl.value) : 37.0;

        return {
            FR: isNaN(fr) ? 16 : fr,
            FC: isNaN(fc) ? 75 : fc,
            CO2: isNaN(co2) ? 38 : co2,
            TA: `${isNaN(taSis) ? 120 : taSis}/${isNaN(taDia) ? 80 : taDia}`,
            Temperatura: isNaN(temp) ? 37.0 : temp,
            SAT: isNaN(sat) ? 98 : sat,
            ritmo: currentRhythm || 'sinusal'
        };
    }

    function refreshDisplaysFromSliders() {
        const v = getVitals();
        const taParts = v.TA.split('/');
        const taSis = parseInt(taParts[0]) || 0;
        const taDia = parseInt(taParts[1]) || 0;

        const _set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        _set('fc-display', v.FC);
        _set('sat-display', v.SAT);
        _set('co2-display', v.CO2);
        _set('fr-display', v.FR);
        _set('ta-sis-display', taSis);
        _set('ta-dia-display', taDia);
        _set('temp-display', parseFloat(v.Temperatura).toFixed(1));

        const taHidden = document.getElementById('patientTa');
        if (taHidden) taHidden.value = v.TA;

        updateVitalBadge('fc-badge', v.FC, 'fc');
        updateVitalBadge('sat-badge', v.SAT, 'sat');
        updateVitalBadge('co2-badge', v.CO2, 'co2');
        updateVitalBadge('fr-badge', v.FR, 'fr');
        updateVitalBadge('ta-badge', taSis, 'ta');
        updateVitalBadge('temp-badge', v.Temperatura, 'temp');

        return v;
    }

    function broadcastLiveVitals(casoId, v) {
        const payload = {
            casoId: parseInt(casoId),
            signos: v,
            ts: Date.now()
        };
        try {
            if (liveVitalsChannel) liveVitalsChannel.postMessage(payload);
        } catch (e) {}
        try {
            localStorage.setItem('cimed_live_vitals', JSON.stringify(payload));
        } catch (e) {}
        if (window.VSMMonitor) {
            window.VSMMonitor.updateData(null, v, casoId);
        }
    }

    function saveVitalSigns(casoId, v) {
        if (!casoId || casoId <= 0) return;
        broadcastLiveVitals(casoId, v);

        const status = document.getElementById('realtime-status');
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(async () => {
            if (status) {
                status.className = 'realtime-status saving';
                status.innerHTML = '<i class="bi bi-arrow-repeat me-1"></i> Guardando signos vitales…';
            }
            try {
                const res = await fetch('BE/update_signos_vitales.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        casoId: parseInt(casoId),
                        FR: v.FR,
                        FC: v.FC,
                        CO2: v.CO2,
                        TA: v.TA,
                        Temperatura: v.Temperatura,
                        SAT: v.SAT,
                        ritmo: v.ritmo
                    })
                });
                const data = await res.json();
                if (status) {
                    if (data.success) {
                        status.className = 'realtime-status saved';
                        status.innerHTML = '<i class="bi bi-check-circle-fill me-1"></i> Guardado en tiempo real';
                    } else {
                        status.className = 'realtime-status error';
                        status.innerHTML = '<i class="bi bi-x-circle me-1"></i> ' + (data.message || 'Error al guardar');
                    }
                }
            } catch (e) {
                if (status) {
                    status.className = 'realtime-status error';
                    status.innerHTML = '<i class="bi bi-x-circle me-1"></i> Error de red';
                }
            }
        }, 300);
    }

    function onSliderInput() {
        const v = refreshDisplaysFromSliders();
        if (activeCaseId > 0) {
            saveVitalSigns(activeCaseId, v);
        }
    }

    function applyRhythm(rhythm) {
        const norm = normalizeRhythm(rhythm);
        currentRhythm = norm;
        const preset = RHYTHM_PRESETS[norm];
        if (!preset) return;

        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        };

        setVal('patientFc', preset.FC);
        setVal('patientCo2', preset.CO2);
        setVal('patientFr', preset.FR);
        setVal('patientTaSis', preset.TA_sis);
        setVal('patientTaDia', preset.TA_dia);

        highlightRhythmButton(norm);
        const v = refreshDisplaysFromSliders();

        const fb = document.getElementById('rhythm-feedback');
        if (fb) {
            fb.innerHTML = `<i class="bi bi-check-circle-fill me-1" style="color:${preset.color}"></i>
                Ritmo aplicado: <strong style="color:${preset.color}">${preset.label}</strong>`;
        }

        if (activeCaseId > 0) {
            saveVitalSigns(activeCaseId, v);
        }
    }

    function bindEvents() {
        if (bound) return;
        bound = true;

        ['patientFc', 'patientSat', 'patientCo2', 'patientFr', 'patientTaSis', 'patientTaDia', 'patientTemp'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', onSliderInput);
        });

        document.querySelectorAll('.btn-rhythm-admin').forEach(btn => {
            btn.addEventListener('click', () => {
                const r = btn.getAttribute('data-rhythm');
                if (r) applyRhythm(r);
            });
        });
    }

    function loadVitals(signos, casoId) {
        bindEvents();
        activeCaseId = parseInt(casoId) || 0;

        const s = signos || {};
        const rawFr = parseInt(s.FR);
        const rawFc = parseInt(s.FC);
        const rawCo2 = parseInt(s.CO2);
        const rawSat = parseInt(s.SAT);
        const rawTemp = parseFloat(s.Temperatura);

        const fr = !isNaN(rawFr) ? rawFr : 16;
        const fc = !isNaN(rawFc) ? rawFc : 75;
        const co2 = !isNaN(rawCo2) ? rawCo2 : 38;
        const sat = !isNaN(rawSat) ? rawSat : 98;
        const temp = !isNaN(rawTemp) ? rawTemp : 37.0;
        const ta = (s.TA !== null && s.TA !== undefined && s.TA !== '') ? String(s.TA) : '120/80';

        const taParts = ta.split('/');
        const rawSis = parseInt(taParts[0]);
        const rawDia = parseInt(taParts[1]);
        const taSis = !isNaN(rawSis) ? rawSis : 120;
        const taDia = !isNaN(rawDia) ? rawDia : 80;

        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        setVal('patientFr', fr);
        setVal('patientFc', fc);
        setVal('patientCo2', co2);
        setVal('patientSat', sat);
        setVal('patientTemp', temp);
        setVal('patientTaSis', taSis);
        setVal('patientTaDia', taDia);
        setVal('patientTa', `${taSis}/${taDia}`);

        currentRhythm = normalizeRhythm(s.ritmo);
        highlightRhythmButton(currentRhythm);
        refreshDisplaysFromSliders();

        const fb = document.getElementById('rhythm-feedback');
        if (fb) fb.innerHTML = '';

        const status = document.getElementById('realtime-status');
        if (status) {
            status.className = 'realtime-status';
            status.innerHTML = activeCaseId > 0
                ? '<i class="bi bi-circle-fill me-1" style="color:#198754;font-size:0.6rem;"></i> Mueve un slider para guardar en tiempo real'
                : '<i class="bi bi-circle-fill me-1" style="color:#ccc;font-size:0.6rem;"></i> Los signos se guardarán al crear el caso';
        }
    }

    function resetDefaults() {
        loadVitals({ FR: 16, FC: 75, CO2: 38, SAT: 98, Temperatura: 37.0, TA: '120/80', ritmo: 'sinusal' }, 0);
    }

    document.addEventListener('DOMContentLoaded', bindEvents);

    window.VitalsControls = {
        init: bindEvents,
        setCaseId(id) { activeCaseId = parseInt(id) || 0; },
        loadVitals,
        resetDefaults,
        getVitals,
        applyRhythm
    };
})();
