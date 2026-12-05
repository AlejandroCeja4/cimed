// ═══════════════════════════════════════════════════════
//  CIMED VSM Monitor — Motor de ondas, audio y tiempo real
// ═══════════════════════════════════════════════════════
(function () {
    let caseId = 0;
    let ecgVitals = { FC: 75, FR: 16, CO2: 38, TA: '120/80', Temperatura: 37.0, SAT: 98, ritmo: 'sinusal' };
    let isMonitorTabActive = false;
    let connectionSeconds = 0;
    let connectionTimerInterval = null;
    let wasCardiacArrest = false;
    let channels = [];
    let monitorStarted = false;
    let pollInterval = null;
    let initialized = false;

    function normalizeRhythm(r) {
        const val = String(r || 'sinusal').toLowerCase().trim();
        if (val === 'asistolia' || val === 'asistole' || val === 'asystole') return 'asistole';
        if (val === 'fv' || val === 'fibrilacion_ventricular') return 'fv';
        if (val === 'taquicardia' || val === 'taquicardia_sinusal' || val === 'taquicardia_ventricular') return 'taquicardia';
        if (val === 'st_elevacion' || val === 'elevacion_st') return 'st_elevacion';
        if (val === 'st_depresion' || val === 'depresion_st') return 'st_depresion';
        return 'sinusal';
    }

    function parseTA(taStr) {
        const parts = String(taStr ?? '120/80').split('/');
        const rawSis = parseInt(parts[0]);
        const rawDia = parseInt(parts[1]);
        return {
            sys: !isNaN(rawSis) ? rawSis : 120,
            dia: !isNaN(rawDia) ? rawDia : 80
        };
    }

    function isCardiacArrest() {
        const rhythm = normalizeRhythm(ecgVitals.ritmo);
        const fc = ecgVitals.FC ?? 0;
        const { sys } = parseTA(ecgVitals.TA);
        return rhythm === 'asistole' || rhythm === 'fv' || fc <= 0 || sys <= 0;
    }

    class WaveformChannel {
        constructor(canvas, type, color) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.type = type;
            this.color = color;
            this.width = 0;
            this.height = canvas.height || 100;
            this.data = null;
            this.writePos = 0;
            this.phase = Math.random();
            this.speed = 2;
            this._raf = null;
        }

        resize(w, h) {
            this.width = Math.max(w, 50);
            this.height = Math.max(h || this.canvas.parentElement?.clientHeight || 95, 45);
            this.canvas.width = this.width;
            this.canvas.height = this.height;
            this.data = new Float32Array(this.width).fill(this.height / 2);
            this.writePos = 0;
        }

        flattenBuffer() {
            if (!this.data) return;
            this.data.fill(this.height / 2);
        }

        _ecgSample(t) {
            const rhythm = normalizeRhythm(ecgVitals.ritmo);
            const fc = ecgVitals.FC ?? 0;
            const { sys } = parseTA(ecgVitals.TA);

            if (rhythm === 'asistole' || (fc <= 0 && rhythm !== 'fv') || (sys <= 0 && rhythm !== 'fv')) {
                return 0.5;
            }

            if (rhythm === 'fv') {
                const nowSec = Date.now() / 1000;
                const env = 0.70 + 0.30 * Math.abs(Math.sin(nowSec * 0.05 * Math.PI));
                return 0.5 + (Math.sin(nowSec * 7.3) * 0.30
                            + Math.sin(nowSec * 13.9) * 0.22
                            + Math.sin(nowSec * 21.5) * 0.14
                            + Math.sin(nowSec * 37.1) * 0.08
                            + (Math.random() - 0.5) * 0.12) * env;
            }

            const g = (c, a, s) => a * Math.exp(-Math.pow((t - c) / s, 2));

            if (rhythm === 'st_elevacion') {
                return g(0.18, 0.20, 0.042)
                    + g(0.42, -0.08, 0.012)
                    + g(0.47, 1.00, 0.013)
                    + g(0.52, -0.12, 0.011)
                    + g(0.63, 0.55, 0.075)
                    + g(0.78, 0.50, 0.055);
            }

            if (rhythm === 'st_depresion') {
                return g(0.18, 0.20, 0.042)
                    + g(0.42, -0.10, 0.013)
                    + g(0.47, 1.00, 0.013)
                    + g(0.52, -0.28, 0.013)
                    + g(0.61, -0.28, 0.055)
                    + g(0.75, -0.18, 0.048);
            }

            if (rhythm === 'taquicardia') {
                return g(0.28, 0.30, 0.060)
                    + g(0.42, 0.95, 0.050)
                    + g(0.56, -0.50, 0.060)
                    + g(0.73, -0.30, 0.060);
            }

            return g(0.20, 0.22, 0.045)
                + g(0.43, -0.18, 0.014)
                + g(0.48, 1.00, 0.014)
                + g(0.53, -0.32, 0.014)
                + g(0.70, 0.34, 0.050);
        }

        _spo2Sample(t) {
            if (isCardiacArrest() || (ecgVitals.SAT ?? 0) <= 0) {
                return 0.5;
            }
            if (t < 0.28) {
                return Math.sin((t / 0.28) * (Math.PI / 2));
            } else if (t < 0.52) {
                const p = (t - 0.28) / 0.24;
                return 1.0 - p * 0.65;
            } else if (t < 0.72) {
                const p = (t - 0.52) / 0.20;
                return 0.35 + Math.sin(p * Math.PI) * 0.16 - p * 0.15;
            } else {
                const p = (t - 0.72) / 0.28;
                return Math.max(0, 0.20 * (1 - p));
            }
        }

        _co2Sample(t) {
            const fr = ecgVitals.FR ?? 0;
            const co2 = ecgVitals.CO2 ?? 38;
            if (fr <= 0 || co2 <= 0 || isCardiacArrest()) return 0;
            const scale = Math.min(1.0, Math.max(0.15, co2 / 45));
            if (t < 0.07) return 0;
            if (t < 0.17) return ((t - 0.07) / 0.10) * scale;
            if (t < 0.58) return (1.0 - (t - 0.17) / 0.41 * 0.07) * scale;
            if (t < 0.66) return Math.max(0, 0.93 - (t - 0.58) / 0.08 * 0.93) * scale;
            return 0;
        }

        _respSample(t) {
            const fr = ecgVitals.FR ?? 0;
            if (fr <= 0 || isCardiacArrest()) return 0.5;
            const wave = Math.sin(t * 2 * Math.PI - Math.PI / 2) * 0.5 + 0.5;
            return Math.pow(wave, 1.35);
        }

        sample(t) {
            switch (this.type) {
                case 'ecg': return this._ecgSample(t);
                case 'spo2': return this._spo2Sample(t);
                case 'co2': return this._co2Sample(t);
                case 'resp': return this._respSample(t);
                default: return 0.5;
            }
        }

        pixelsPerCycle() {
            const fc = Math.max(ecgVitals.FC || 0, 1);
            const fr = Math.max(ecgVitals.FR || 0, 1);
            switch (this.type) {
                case 'ecg':
                case 'spo2':
                    return (120 * 60) / fc;
                case 'co2':
                case 'resp':
                    return (95 * 60) / fr;
                default:
                    return 100;
            }
        }

        isChannelFlat() {
            const rhythm = normalizeRhythm(ecgVitals.ritmo);
            const arrest = isCardiacArrest();
            if (this.type === 'ecg') return arrest && rhythm !== 'fv';
            if (this.type === 'spo2') return arrest || (ecgVitals.SAT ?? 0) <= 0;
            if (this.type === 'co2') return arrest || (ecgVitals.FR ?? 0) <= 0 || (ecgVitals.CO2 ?? 38) <= 0;
            if (this.type === 'resp') return arrest || (ecgVitals.FR ?? 0) <= 0;
            return false;
        }

        update() {
            if (!this.data || !this.width) return;

            this.phase += this.speed / this.pixelsPerCycle();
            if (this.phase >= 1) this.phase -= 1;

            const val = this.sample(this.phase);
            const cx = this.height / 2;
            const amp = this.height * 0.36;
            const rhythm = normalizeRhythm(ecgVitals.ritmo);
            const arrest = isCardiacArrest();
            const isFV = (this.type === 'ecg' && rhythm === 'fv');

            if (this.type === 'co2') {
                if ((ecgVitals.FR ?? 0) <= 0 || (ecgVitals.CO2 ?? 38) <= 0 || arrest) {
                    this.data[this.writePos] = cx;
                } else {
                    this.data[this.writePos] = (this.height - 12) - val * (this.height - 26);
                }
            } else if (this.type === 'resp') {
                if ((ecgVitals.FR ?? 0) <= 0 || arrest) {
                    this.data[this.writePos] = cx;
                } else {
                    this.data[this.writePos] = (this.height - 14) - val * (this.height - 28);
                }
            } else if (this.type === 'spo2') {
                if (arrest || (ecgVitals.SAT ?? 0) <= 0) {
                    this.data[this.writePos] = cx;
                } else {
                    this.data[this.writePos] = (this.height - 16) - val * (this.height - 30);
                }
            } else if (isFV) {
                this.data[this.writePos] = cx - (val - 0.5) * amp * 2.3;
            } else if (arrest) {
                this.data[this.writePos] = cx;
            } else {
                this.data[this.writePos] = (cx + amp * 0.35) - val * amp * 1.15;
            }
            this.writePos = (this.writePos + 1) % this.width;
        }

        draw() {
            const ctx = this.ctx;
            if (!this.width || !this.height) return;

            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, this.width, this.height);

            const flat = this.isChannelFlat();

            ctx.strokeStyle = this.color;
            ctx.lineWidth = 1.8;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.beginPath();

            if (flat) {
                ctx.moveTo(0, this.height / 2);
                ctx.lineTo(this.width, this.height / 2);
                ctx.stroke();
                return;
            }

            for (let i = 0; i < this.width; i++) {
                const y = this.data[i];
                if (i === 0) ctx.moveTo(i, y);
                else ctx.lineTo(i, y);
            }
            ctx.stroke();

            const xW = (this.writePos === 0 ? this.width - 1 : this.writePos - 1);
            ctx.fillStyle = '#000000';
            ctx.fillRect(xW, 0, 18, this.height);
        }

        tick() {
            this.update();
            this.draw();
            this._raf = requestAnimationFrame(() => this.tick());
        }

        start() {
            if (!this._raf) {
                this._raf = requestAnimationFrame(() => this.tick());
            }
        }

        stop() {
            if (this._raf) {
                cancelAnimationFrame(this._raf);
                this._raf = null;
            }
        }
    }

    function getVitalClass(type, value) {
        if (type === 'fc') {
            if (value < 40 || value > 150) return 'critical';
            if (value < 60 || value > 100) return 'warning';
            return 'normal';
        }
        if (type === 'fr') {
            if (value < 8 || value > 30) return 'critical';
            if (value < 12 || value > 20) return 'warning';
            return 'normal';
        }
        if (type === 'sat') {
            if (value < 90) return 'critical';
            if (value < 95) return 'warning';
            return 'normal';
        }
        if (type === 'temp') {
            if (value < 35 || value > 39) return 'critical';
            if (value < 36.0 || value > 37.5) return 'warning';
            return 'normal';
        }
        if (type === 'ta') {
            if (value <= 60 || value >= 180) return 'critical';
            if (value < 90 || value >= 130) return 'warning';
            return 'normal';
        }
        if (type === 'co2') {
            if (value < 25 || value > 55) return 'critical';
            if (value < 35 || value > 45) return 'warning';
            return 'normal';
        }
        return 'normal';
    }

    function setVitalCard(cardId, displayId, value, displayText, type) {
        const card = document.getElementById(cardId);
        const disp = document.getElementById(displayId);
        if (!card || !disp) return;
        const cls = getVitalClass(type, value);
        const base = card.dataset.baseClass || card.className.split(' ')[0];
        card.dataset.baseClass = base;
        card.className = base + (cls !== 'normal' ? ' mv-' + cls : '');
        disp.textContent = displayText;
    }

    function updateMonitorTopbar(paciente) {
        if (!paciente) return;
        const _set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

        const edad = parseInt(paciente.edad);
        let category = 'Adult';
        if (!isNaN(edad)) {
            if (edad < 1) category = 'Neonate';
            else if (edad < 15) category = 'Pediatric';
        }

        const sexoStr = String(paciente.sexo || '').trim();
        const sexoShort = /^m(ujer|f)/i.test(sexoStr) || /^f/i.test(sexoStr) ? 'F'
                        : (/^h(ombre)|^m(asc)/i.test(sexoStr) ? 'M' : '');
        const edadInfo = !isNaN(edad) ? `${edad}a${sexoShort ? ' • ' + sexoShort : ''}` : '';

        _set('vsm-top-patient-name', paciente.nombre || category);
        _set('vsm-top-bed', caseId ? `ICU ${caseId}` : 'ICU 1');
        _set('vsm-top-category', edadInfo ? `${category} (${edadInfo})` : category);
        _set('vsm-top-profile', paciente.peso ? `${category} (${paciente.peso} kg)` : category);
    }

    function renderMonitorValues() {
        const _set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

        const fc = ecgVitals.FC ?? 0;
        const fr = ecgVitals.FR ?? 0;
        const co2 = ecgVitals.CO2 ?? 38;
        const sat = ecgVitals.SAT ?? 0;
        const temp = ecgVitals.Temperatura ?? 37.0;
        const { sys, dia } = parseTA(ecgVitals.TA);
        const arrest = isCardiacArrest();

        const map = (sys <= 0 && dia <= 0) ? 0 : Math.round(dia + (sys - dia) / 3);
        const etco2 = (fr <= 0 || co2 <= 0 || arrest) ? 0 : co2;
        const pulseVal = arrest ? 0 : fc;

        setVitalCard('card-fc', 'vi-fc', fc, arrest ? 0 : fc, 'fc');
        setVitalCard('card-sat', 'vi-sat', sat, (arrest || sat <= 0) ? 0 : sat, 'sat');
        setVitalCard('card-co2', 'vi-etco2', etco2, etco2, 'co2');
        setVitalCard('card-fr', 'vi-fr', fr, (arrest || fr <= 0) ? 0 : fr, 'fr');
        setVitalCard('card-temp', 'vi-temp', temp, temp.toFixed(1), 'temp');

        _set('vi-ta', `${sys}/${dia}`);
        _set('vi-map', `(${map})`);
        _set('vi-pulse', pulseVal);

        const histEl = document.getElementById('vi-nbp-history');
        if (histEl && histEl.firstElementChild) {
            const spans = histEl.firstElementChild.querySelectorAll('span');
            if (spans.length === 2) {
                spans[1].textContent = `${sys}/${dia} (${map})`;
            }
        }
    }

    function updateVitalsUI(signos) {
        if (signos) {
            const rawFc = parseInt(signos.FC);
            const rawFr = parseInt(signos.FR);
            const rawCo2 = parseInt(signos.CO2);
            const rawSat = parseInt(signos.SAT);
            const rawTemp = parseFloat(signos.Temperatura);

            const fc = !isNaN(rawFc) ? rawFc : 0;
            const fr = !isNaN(rawFr) ? rawFr : 0;
            const co2 = !isNaN(rawCo2) ? rawCo2 : 38;
            const sat = !isNaN(rawSat) ? rawSat : 0;
            const temp = !isNaN(rawTemp) ? rawTemp : 37.0;
            const ta = (signos.TA !== null && signos.TA !== undefined && signos.TA !== '') ? String(signos.TA) : '0/0';
            const ritmo = normalizeRhythm(signos.ritmo);

            ecgVitals = { FC: fc, FR: fr, CO2: co2, TA: ta, Temperatura: temp, SAT: sat, ritmo: ritmo };

            const arrestNow = isCardiacArrest();
            if (arrestNow && !wasCardiacArrest) {
                channels.forEach(ch => ch.flattenBuffer());
            }
            wasCardiacArrest = arrestNow;
        }

        renderMonitorValues();
        if (monitorAudio) {
            monitorAudio.onVitalsUpdated();
        }
    }

    function startMonitorClock() {
        if (connectionTimerInterval) return;
        const clockEl = document.getElementById('vi-clock');
        connectionTimerInterval = setInterval(() => {
            connectionSeconds++;
            const mins = Math.floor(connectionSeconds / 60);
            const secs = connectionSeconds % 60;
            if (clockEl) {
                clockEl.textContent = `${mins}:${secs < 10 ? '0' + secs : secs}`;
            }
        }, 1000);
    }

    function resizeMonitorChannels() {
        channels.forEach(ch => {
            const parent = ch.canvas.parentElement;
            if (!parent) return;
            const rect = parent.getBoundingClientRect();
            const w = Math.max(Math.floor(rect.width), 50);
            const h = Math.max(Math.floor(rect.height), 45);
            ch.resize(w, h);
            if (!monitorStarted) ch.start();
        });
        monitorStarted = true;
    }

    // ── Audio Engine (WebAudio) ──
    let monitorAudio = null;
    (function initBeep() {
        let audioCtx = null;
        let beepInterval = null;
        let muted = false;
        let lastStatus = 'normal';
        let lastFc = 75;
        let flatlineOsc = null;
        let flatlineGain = null;

        function getAudioCtx() {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            return audioCtx;
        }

        function getStatus() {
            const fc = ecgVitals.FC ?? 0;
            const sat = ecgVitals.SAT ?? 0;
            const { sys } = parseTA(ecgVitals.TA);
            const fr = ecgVitals.FR ?? 0;

            if (fc < 40 || fc > 150 || sat < 90 || sys <= 60 || sys >= 180 || fr < 8 || fr > 30)
                return 'critical';
            if (fc < 60 || fc > 100 || sat < 95 || sys < 90 || sys >= 130 || fr < 12 || fr > 20)
                return 'warning';
            return 'normal';
        }

        function getPitchFreq() {
            const sat = ecgVitals.SAT ?? 98;
            return Math.max(380, Math.min(900, 400 + (sat - 70) * 15));
        }

        function getBeepConfig(status) {
            const baseFreq = getPitchFreq();
            switch (status) {
                case 'critical':
                    return { freq1: baseFreq * 1.25, freq2: baseFreq * 0.75, volume: 0.28, duration: 0.12, dual: true };
                case 'warning':
                    return { freq1: baseFreq * 1.15, freq2: null, volume: 0.20, duration: 0.10, dual: false };
                default:
                    return { freq1: baseFreq, freq2: null, volume: 0.14, duration: 0.08, dual: false };
            }
        }

        function startFlatline() {
            if (!isMonitorTabActive || muted) return;
            if (flatlineOsc) return;
            try {
                const ctx = getAudioCtx();
                if (ctx.state === 'suspended') ctx.resume();
                flatlineOsc = ctx.createOscillator();
                flatlineGain = ctx.createGain();
                flatlineOsc.connect(flatlineGain);
                flatlineGain.connect(ctx.destination);
                flatlineOsc.type = 'sine';
                flatlineOsc.frequency.setValueAtTime(820, ctx.currentTime);
                flatlineGain.gain.setValueAtTime(0.001, ctx.currentTime);
                flatlineGain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.04);
                flatlineOsc.start();
            } catch (e) {}
        }

        function stopFlatline() {
            if (flatlineOsc) {
                try {
                    const ctx = getAudioCtx();
                    flatlineGain.gain.setValueAtTime(flatlineGain.gain.value, ctx.currentTime);
                    flatlineGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
                    const osc = flatlineOsc;
                    setTimeout(() => { try { osc.stop(); } catch (e) {} }, 50);
                } catch (e) {}
                flatlineOsc = null;
                flatlineGain = null;
            }
        }

        function stopBeeps() {
            if (beepInterval) {
                clearInterval(beepInterval);
                beepInterval = null;
            }
        }

        function playBeep() {
            if (!isMonitorTabActive) {
                stopBeeps();
                stopFlatline();
                return;
            }
            if (isCardiacArrest()) {
                stopBeeps();
                startFlatline();
                return;
            }
            stopFlatline();
            if (muted) return;
            try {
                const ctx = getAudioCtx();
                if (ctx.state === 'suspended') ctx.resume();
                const status = getStatus();
                const cfg = getBeepConfig(status);

                function tone(freq, delayMs) {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.connect(gain);
                    gain.connect(ctx.destination);

                    const t0 = ctx.currentTime + delayMs / 1000;
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t0);

                    gain.gain.setValueAtTime(0.001, t0);
                    gain.gain.exponentialRampToValueAtTime(cfg.volume, t0 + 0.005);
                    gain.gain.exponentialRampToValueAtTime(0.001, t0 + cfg.duration);

                    osc.start(t0);
                    osc.stop(t0 + cfg.duration + 0.01);
                }

                tone(cfg.freq1, 0);
                if (cfg.dual) tone(cfg.freq2, 140);
            } catch (e) {}
        }

        function getMsPerBeat() {
            const fc = Math.max(ecgVitals.FC || 0, 1);
            const status = getStatus();
            if (status === 'critical') return Math.min(Math.round(60000 / fc), 400);
            return Math.round(60000 / fc);
        }

        function scheduleBeeps() {
            if (!isMonitorTabActive) {
                stopBeeps();
                stopFlatline();
                return;
            }
            if (isCardiacArrest()) {
                stopBeeps();
                startFlatline();
                return;
            }
            stopFlatline();
            if (beepInterval) clearInterval(beepInterval);
            lastFc = ecgVitals.FC || 75;
            playBeep();
            beepInterval = setInterval(playBeep, getMsPerBeat());
        }

        function evaluateAudioStateImmediate() {
            if (!isMonitorTabActive) {
                stopBeeps();
                stopFlatline();
                return;
            }
            if (isCardiacArrest()) {
                stopBeeps();
                if (!muted) startFlatline();
                else stopFlatline();
            } else {
                stopFlatline();
                const status = getStatus();
                const currentFc = ecgVitals.FC || 75;
                if (status !== lastStatus || Math.abs(currentFc - lastFc) >= 3 || !beepInterval) {
                    lastStatus = status;
                    lastFc = currentFc;
                    scheduleBeeps();
                }
            }
        }

        setInterval(evaluateAudioStateImmediate, 500);

        monitorAudio = {
            onConnectStateChange(active) {
                if (active) {
                    try {
                        const ctx = getAudioCtx();
                        if (ctx && ctx.state === 'suspended') ctx.resume();
                    } catch (e) {}
                    evaluateAudioStateImmediate();
                } else {
                    stopBeeps();
                    stopFlatline();
                }
            },
            onVitalsUpdated() {
                evaluateAudioStateImmediate();
            },
            bindMuteButton() {
                const btn = document.getElementById('btn-mute');
                const alarmStateEl = document.getElementById('vsm-top-alarm-state');
                if (btn && !btn.dataset.vsmBound) {
                    btn.dataset.vsmBound = '1';
                    btn.addEventListener('click', () => {
                        muted = !muted;
                        btn.classList.toggle('is-muted', muted);
                        if (alarmStateEl) {
                            alarmStateEl.textContent = muted ? 'Silenced' : 'On';
                        }
                        if (!muted && audioCtx?.state === 'suspended') {
                            audioCtx.resume();
                        }
                        if (!isMonitorTabActive) return;
                        if (isCardiacArrest()) {
                            if (muted) stopFlatline();
                            else startFlatline();
                        }
                    });
                }
            },
            unlockAudio() {
                try {
                    const ctx = getAudioCtx();
                    if (ctx && ctx.state === 'suspended') ctx.resume();
                } catch (e) {}
            }
        };
    })();

    // ── Sincronización en tiempo real entre pestañas + Polling 1s ──
    function handleLiveBroadcast(payload) {
        if (!payload || !payload.signos) return;
        if (payload.casoId && caseId && parseInt(payload.casoId) !== caseId) {
            return;
        }
        updateVitalsUI(payload.signos);
    }

    if (typeof BroadcastChannel !== 'undefined') {
        try {
            const liveChannel = new BroadcastChannel('cimed_live_vitals');
            liveChannel.onmessage = (ev) => handleLiveBroadcast(ev.data);
        } catch (e) {}
    }

    window.addEventListener('storage', (ev) => {
        if (ev.key === 'cimed_live_vitals' && ev.newValue) {
            try { handleLiveBroadcast(JSON.parse(ev.newValue)); } catch (e) {}
        }
    });

    function fetchCaseFromBackend(onNoCase) {
        if (!caseId && caseId !== 0) return;
        fetch(`BE/panel_medico.php?caso_id=${caseId}&_t=${Date.now()}`, { cache: 'no-store' })
            .then(r => r.json())
            .then(data => {
                if (data && data.success) {
                    if (data.caso && data.caso.id) {
                        caseId = parseInt(data.caso.id);
                    }
                    if (data.paciente) updateMonitorTopbar(data.paciente);
                    if (data.signos) updateVitalsUI(data.signos);
                } else if (typeof onNoCase === 'function') {
                    onNoCase();
                }
            })
            .catch(() => {});
    }

    function initChannels() {
        if (channels.length > 0) return;
        const channelDefs = [
            { id: 'canvas-ecg', type: 'ecg', color: '#25e500' },
            { id: 'canvas-spo2', type: 'spo2', color: '#1ec8ff' },
            { id: 'canvas-co2', type: 'co2', color: '#ffee00' },
            { id: 'canvas-resp', type: 'resp', color: '#cceeff' }
        ];
        channelDefs.forEach(cfg => {
            const canvas = document.getElementById(cfg.id);
            if (!canvas) return;
            channels.push(new WaveformChannel(canvas, cfg.type, cfg.color));
        });
    }

    window.VSMMonitor = {
        init(options = {}) {
            caseId = parseInt(options.casoId) || 0;
            initChannels();
            if (monitorAudio) monitorAudio.bindMuteButton();

            if (!initialized) {
                initialized = true;
                window.addEventListener('resize', () => {
                    if (isMonitorTabActive) resizeMonitorChannels();
                });
                document.addEventListener('click', () => {
                    if (monitorAudio) monitorAudio.unlockAudio();
                });
            }

            if (options.autoActivate) {
                this.setActive(true);
            }

            if (options.poll !== false) {
                fetchCaseFromBackend(options.onNoCase);
                if (pollInterval) clearInterval(pollInterval);
                pollInterval = setInterval(() => fetchCaseFromBackend(), 1000);
            }
        },
        setActive(active) {
            isMonitorTabActive = !!active;
            if (isMonitorTabActive) {
                startMonitorClock();
                if (monitorAudio) monitorAudio.onConnectStateChange(true);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        resizeMonitorChannels();
                    });
                });
            } else {
                if (monitorAudio) monitorAudio.onConnectStateChange(false);
            }
        },
        updateData(paciente, signos, newCaseId) {
            if (newCaseId) caseId = parseInt(newCaseId);
            if (paciente) updateMonitorTopbar(paciente);
            if (signos) updateVitalsUI(signos);
        },
        resize() {
            resizeMonitorChannels();
        }
    };
})();
