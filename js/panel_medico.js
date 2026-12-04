$(document).ready(function () {
    var currentCaseId = casoIdInicial || null;
    var currentSignos = null;
    var currentPaciente = null;
    var currentCaso = null;
    var currentPreguntas = [];
    var currentCqId = null;
    var currentCqNombre = null;
    var animFrameId = null;
    var dataPanelOpen = false;
    var soundEnabled = true;
    var audioCtx = null;
    var monitorInterval = null;
    var alarmTimeout = null;
    var alarmActive = false;

    var ecgPhase = 0;
    var spo2Phase = 0;
    var respPhase = 0;
    var plethPhase = 0;

    var ecgBuffer = [];
    var spo2Buffer = [];
    var respBuffer = [];
    var plethBuffer = [];
    var BUFFER_SIZE = 500;

    $('#btnOpenPanel').on('click', function () {
        $('#sidePanel').toggleClass('visible');
    });

    $('#btnDataToggle').on('click', function () {
        dataPanelOpen = !dataPanelOpen;
        $('#dataPanel').toggleClass('open', dataPanelOpen);
    });

    $('#btnCloseDataPanel').on('click', function () {
        dataPanelOpen = false;
        $('#dataPanel').removeClass('open');
    });

    $('#btnSoundToggle').on('click', function () {
        soundEnabled = !soundEnabled;
        $(this).toggleClass('muted', !soundEnabled);
        $('#soundIconOn').toggle(soundEnabled);
        $('#soundIconOff').toggle(!soundEnabled);
        if (!soundEnabled) {
            stopAllSounds();
        } else {
            if (currentSignos && currentCaseId) {
                var fc = parseInt(currentSignos.FC) || 72;
                startMonitorBeep(fc);
            }
        }
    });

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTone(freq, duration, vol, type) {
        if (!audioCtx || !soundEnabled) return;
        try {
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.value = freq;
            osc.type = type || 'sine';
            gain.gain.setValueAtTime(vol, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {}
    }

    function playMonitorBeep() {
        if (!audioCtx || !soundEnabled) return;
        try {
            var t = audioCtx.currentTime;
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'square';
            osc.frequency.setValueAtTime(900, t);
            gain.gain.setValueAtTime(0.08, t);
            gain.gain.setValueAtTime(0.08, t + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
            osc.start(t);
            osc.stop(t + 0.06);
        } catch (e) {}
    }

    function playAlarmBurst() {
        if (!audioCtx || !soundEnabled) return;
        try {
            var t = audioCtx.currentTime;
            for (var i = 0; i < 5; i++) {
                var osc = audioCtx.createOscillator();
                var gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.type = 'square';
                osc.frequency.setValueAtTime(660, t + i * 0.1);
                gain.gain.setValueAtTime(0.12, t + i * 0.1);
                gain.gain.setValueAtTime(0.12, t + i * 0.1 + 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.08);
                osc.start(t + i * 0.1);
                osc.stop(t + i * 0.1 + 0.08);
            }
        } catch (e) {}
    }

    function startMonitorBeep(fc) {
        stopMonitorBeep();
        if (!soundEnabled) return;
        initAudio();
        var interval = Math.max(250, 60000 / (fc || 72));
        playMonitorBeep();
        monitorInterval = setInterval(playMonitorBeep, interval);
    }

    function stopMonitorBeep() {
        if (monitorInterval) {
            clearInterval(monitorInterval);
            monitorInterval = null;
        }
    }

    function startAlarm() {
        if (alarmActive) return;
        alarmActive = true;
        if (!soundEnabled) return;
        initAudio();
        function burst() {
            if (!alarmActive) return;
            playAlarmBurst();
            alarmTimeout = setTimeout(burst, 800);
        }
        burst();
    }

    function stopAlarm() {
        alarmActive = false;
        if (alarmTimeout) {
            clearTimeout(alarmTimeout);
            alarmTimeout = null;
        }
    }

    function stopAllSounds() {
        stopMonitorBeep();
        stopAlarm();
    }

    $(document).on('click', function () {
        initAudio();
    });

    function loadCaseData(caseId) {
        $.ajax({
            url: 'BE/panel_medico.php',
            method: 'GET',
            data: { caso_id: caseId },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    currentCaseId = caseId;
                    currentCaso = res.caso;
                    currentPaciente = res.paciente;
                    currentSignos = res.signos;
                    currentPreguntas = res.preguntas || [];
                    currentCqId = res.cq_id || null;
                    currentCqNombre = res.cq_nombre || null;
                    updateMonitorDisplay();
                    startAnimation();
                } else {
                    showNoCase();
                }
            },
            error: function () {
                showNoCase();
            }
        });
    }

    function showNoCase() {
        stopAnimation();
        stopAllSounds();
        $('#monitorScreen').hide();
        $('#noCaseScreen').show();
    }

    function updateMonitorDisplay() {
        $('#noCaseScreen').hide();
        $('#monitorScreen').show();

        if (currentPaciente) {
            $('#monitorPatientName').text(currentPaciente.nombre || 'Sin nombre');
        } else {
            $('#monitorPatientName').text('Sin paciente');
        }

        if (currentCaso) {
            $('#monitorCaseName').text(currentCaso.nombre || '');
            $('#monitorMotivo').text(currentCaso.motivo_consulta || '');
        }

        if (currentSignos) {
            $('#valFC').text(currentSignos.FC || '--');
            $('#valSAT').text(currentSignos.SAT || '--');
            $('#valFR').text(currentSignos.FR || '--');

            var ta = currentSignos.TA || '--';
            $('#valTA').text(ta);

            var taParts = ta.split('/');
            if (taParts.length === 2) {
                var sys = parseInt(taParts[0]) || 0;
                var dia = parseInt(taParts[1]) || 0;
                var map = Math.round(dia + (sys - dia) / 3);
                $('#valTAMean').text('MAP: ' + map);
            } else {
                $('#valTAMean').text('MAP: --');
            }

            $('#valTemp').text(currentSignos.Temperatura || '--');
            $('#valGlucosa').text(currentSignos.glucosa || '--');
            $('#valRitmo').text(capitalize(currentSignos.ritmo || 'sinusal_normal').replace(/_/g, ' '));

            var fc = parseInt(currentSignos.FC) || 72;
            startMonitorBeep(fc);
        }

        updateSemaforo();
        updateDataPanel();
        updateCuestionario();
    }

    function updateSemaforo() {
        if (!currentSignos) {
            setSemaforo('gray', 'Sin datos', 'No hay signos vitales registrados');
            stopAlarm();
            return;
        }

        var s = currentSignos;
        var issues = [];
        var criticalIssues = [];

        var fc = parseInt(s.FC) || 0;
        if (fc > 0) {
            if (fc < 50 || fc > 120) { criticalIssues.push('FC ' + fc + ' bpm'); }
            else if (fc < 60 || fc > 100) { issues.push('FC ' + fc + ' bpm'); }
        }

        var fr = parseInt(s.FR) || 0;
        if (fr > 0) {
            if (fr < 8 || fr > 25) { criticalIssues.push('FR ' + fr + ' rpm'); }
            else if (fr < 12 || fr > 20) { issues.push('FR ' + fr + ' rpm'); }
        }

        var ta = s.TA || '';
        var taParts = ta.split('/');
        if (taParts.length === 2) {
            var sys = parseInt(taParts[0]) || 0;
            var dia = parseInt(taParts[1]) || 0;
            if (sys >= 140 || dia >= 90 || sys < 90) { criticalIssues.push('TA ' + ta); }
            else if (sys >= 120 || dia >= 80) { issues.push('TA ' + ta); }
        }

        var temp = parseFloat(s.Temperatura) || 0;
        if (temp > 0) {
            if (temp < 35.5 || temp > 38.0) { criticalIssues.push('Temp ' + temp + '°C'); }
            else if (temp < 36.1 || temp > 37.2) { issues.push('Temp ' + temp + '°C'); }
        }

        var sat = parseInt(s.SAT) || 0;
        if (sat > 0) {
            if (sat < 90) { criticalIssues.push('SatO2 ' + sat + '%'); }
            else if (sat < 95) { issues.push('SatO2 ' + sat + '%'); }
        }

        var glucosa = parseInt(s.glucosa) || 0;
        if (glucosa > 0) {
            if (glucosa < 60 || glucosa > 125) { criticalIssues.push('Glucosa ' + glucosa + ' mg/dL'); }
            else if (glucosa < 70 || glucosa > 100) { issues.push('Glucosa ' + glucosa + ' mg/dL'); }
        }

        if (criticalIssues.length > 0) {
            setSemaforo('red', 'CRITICO', criticalIssues.join(' | '));
            startAlarm();
        } else if (issues.length > 0) {
            setSemaforo('yellow', 'PRECAUCION', issues.join(' | '));
            stopAlarm();
        } else {
            setSemaforo('green', 'OPTIMO', 'Signos dentro de rangos normales');
            stopAlarm();
        }
    }

    function setSemaforo(color, status, detail) {
        $('#semRed').removeClass('active');
        $('#semYellow').removeClass('active');
        $('#semGreen').removeClass('active');

        if (color === 'red') $('#semRed').addClass('active');
        else if (color === 'yellow') $('#semYellow').addClass('active');
        else if (color === 'green') $('#semGreen').addClass('active');

        $('#semaforoStatus').text(status).css('color', color === 'red' ? '#f44336' : color === 'yellow' ? '#ffeb3b' : '#4caf50');
        $('#semaforoDetail').text(detail);
    }

    function updateDataPanel() {
        if (currentPaciente) {
            $('#dpNombre').text(currentPaciente.nombre || '--');
            $('#dpSexo').text(currentPaciente.sexo || '--');
            $('#dpEdad').text((currentPaciente.edad || '--') + (currentPaciente.edad ? ' anos' : ''));
            $('#dpAltura').text((currentPaciente.altura || '--') + (currentPaciente.altura ? (currentPaciente.altura < 3 ? ' m' : ' cm') : ''));
            $('#dpPeso').text((currentPaciente.peso || '--') + (currentPaciente.peso ? ' kg' : ''));

            if (currentPaciente.peso > 0 && currentPaciente.altura > 0) {
                var alturaM = currentPaciente.altura < 3 ? currentPaciente.altura : currentPaciente.altura / 100;
                var imc = (currentPaciente.peso / (alturaM * alturaM)).toFixed(2);
                $('#dpIMC').text(imc);
            } else {
                $('#dpIMC').text('--');
            }

            var padecs = parsePadecimientos(currentPaciente.padecimiento || '');
            $('#dpPadecimientos').text(padecs.length > 0 ? padecs.join(', ') : '--');
            $('#dpAntecedentes').text(currentPaciente.enfermedades || '--');
            $('#dpTel').text(currentPaciente.telefono || '--');
            $('#dpCorreo').text(currentPaciente.correo_paciente || '--');

            var emerg = currentPaciente.contacto_emergencia_nombre || '';
            if (emerg && currentPaciente.contacto_emergencia_telefono) {
                emerg += ' - ' + currentPaciente.contacto_emergencia_telefono;
            }
            $('#dpEmerg').text(emerg || '--');
        } else {
            $('#dpNombre').text('--');
            $('#dpSexo').text('--');
            $('#dpEdad').text('--');
            $('#dpAltura').text('--');
            $('#dpPeso').text('--');
            $('#dpIMC').text('--');
            $('#dpPadecimientos').text('--');
            $('#dpAntecedentes').text('--');
            $('#dpTel').text('--');
            $('#dpCorreo').text('--');
            $('#dpEmerg').text('--');
        }

        if (currentCaso) {
            $('#dpMotivo').text(currentCaso.motivo_consulta || '--');
            $('#dpDescripcion').text(currentCaso.descripcion || '--');
            $('#dpNotas').text(currentCaso.notas_clinicas || '--');
        } else {
            $('#dpMotivo').text('--');
            $('#dpDescripcion').text('--');
            $('#dpNotas').text('--');
        }
    }

    function updateCuestionario() {
        if (currentPreguntas.length > 0 && currentCqId) {
            $('#cuestionarioSection').show();
            $('#cuestionarioTitle').text(currentCqNombre || 'Cuestionario');
            $('#btnIrCuestionario').attr('href', 'cuestionario.php?id=' + currentCqId);

            var html = '';
            for (var i = 0; i < currentPreguntas.length; i++) {
                var p = currentPreguntas[i];
                html += '<div class="cuestionario-item">';
                html += '<div class="cuestionario-item-text">' + (i + 1) + '. ' + escapeHtml(p.texto_pregunta) + '</div>';
                html += '<div class="cuestionario-item-options">';
                for (var j = 0; j < p.incisos.length; j++) {
                    var inc = p.incisos[j];
                    html += '<div class="cuestionario-item-option' + (inc.correcto ? ' correct' : '') + '">' + String.fromCharCode(65 + j) + ') ' + escapeHtml(inc.texto) + (inc.correcto ? ' \u2713' : '') + '</div>';
                }
                html += '</div>';
                if (p.feedback) {
                    html += '<div style="font-size:0.65rem;color:#555;margin-top:3px;font-style:italic;">' + escapeHtml(p.feedback) + '</div>';
                }
                html += '</div>';
            }
            $('#cuestionarioList').html(html);
        } else {
            $('#cuestionarioSection').hide();
        }
    }

    function startAnimation() {
        stopAnimation();
        ecgBuffer = [];
        spo2Buffer = [];
        respBuffer = [];
        plethBuffer = [];
        ecgPhase = 0;
        spo2Phase = 0;
        respPhase = 0;
        plethPhase = 0;

        resizeCanvases();
        animFrameId = requestAnimationFrame(drawWaveforms);
    }

    function stopAnimation() {
        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }
    }

    function resizeCanvases() {
        var canvases = ['ecgCanvas', 'spo2Canvas', 'respCanvas', 'plethCanvas'];
        for (var i = 0; i < canvases.length; i++) {
            var canvas = document.getElementById(canvases[i]);
            if (canvas) {
                var rect = canvas.parentElement.getBoundingClientRect();
                canvas.width = rect.width;
                canvas.height = rect.height;
            }
        }
    }

    $(window).on('resize', function () {
        if (currentCaseId) resizeCanvases();
    });

    function generateECGPoint(phase, fc) {
        var freq = (fc || 72) / 60;
        var t = phase * freq * 0.05;
        var cycle = t % 1;
        var val = 0;
        if (cycle < 0.1) val = 0.1 * Math.sin(cycle * Math.PI / 0.1);
        else if (cycle < 0.15) val = 0;
        else if (cycle < 0.18) val = 0.15 * Math.sin((cycle - 0.15) * Math.PI / 0.03);
        else if (cycle < 0.22) val = -0.1 * Math.sin((cycle - 0.18) * Math.PI / 0.04);
        else if (cycle < 0.28) val = 1.0 * Math.exp(-Math.pow((cycle - 0.24) / 0.02, 2));
        else if (cycle < 0.32) val = -0.15 * Math.sin((cycle - 0.28) * Math.PI / 0.04);
        else if (cycle < 0.4) val = 0;
        else if (cycle < 0.55) val = 0.2 * Math.sin((cycle - 0.4) * Math.PI / 0.15);
        else val = 0;
        val += (Math.random() - 0.5) * 0.03;
        return val;
    }

    function generatePlethPoint(phase, fc) {
        var freq = (fc || 72) / 60;
        var t = phase * freq * 0.05;
        var cycle = t % 1;
        var val = 0;
        if (cycle < 0.3) val = Math.sin(cycle * Math.PI / 0.3);
        else if (cycle < 0.45) val = 0.3 * Math.sin((cycle - 0.3) * Math.PI / 0.15);
        else val = 0;
        val += (Math.random() - 0.5) * 0.02;
        return val;
    }

    function generateRespPoint(phase, fr) {
        var freq = (fr || 16) / 60;
        var t = phase * freq * 0.02;
        var val = Math.sin(t * Math.PI * 2) * 0.8;
        val += (Math.random() - 0.5) * 0.05;
        return val;
    }

    function generateSpo2Point(phase, fc) {
        var freq = (fc || 72) / 60;
        var t = phase * freq * 0.05;
        var cycle = t % 1;
        var val = 0;
        if (cycle < 0.25) val = Math.pow(Math.sin(cycle * Math.PI / 0.25), 0.7);
        else if (cycle < 0.4) val = 0.25 * Math.sin((cycle - 0.25) * Math.PI / 0.15);
        else val = 0;
        val += (Math.random() - 0.5) * 0.02;
        return val;
    }

    function drawWaveforms() {
        if (!currentSignos || !currentCaseId) return;

        var fc = parseInt(currentSignos.FC) || 72;
        var fr = parseInt(currentSignos.FR) || 16;

        ecgPhase++;
        spo2Phase++;
        respPhase++;
        plethPhase++;

        ecgBuffer.push(generateECGPoint(ecgPhase, fc));
        spo2Buffer.push(generateSpo2Point(spo2Phase, fc));
        respBuffer.push(generateRespPoint(respPhase, fr));
        plethBuffer.push(generatePlethPoint(plethPhase, fc));

        if (ecgBuffer.length > BUFFER_SIZE) ecgBuffer.shift();
        if (spo2Buffer.length > BUFFER_SIZE) spo2Buffer.shift();
        if (respBuffer.length > BUFFER_SIZE) respBuffer.shift();
        if (plethBuffer.length > BUFFER_SIZE) plethBuffer.shift();

        drawCanvas('ecgCanvas', ecgBuffer, '#00ff41', 1.2);
        drawCanvas('spo2Canvas', spo2Buffer, '#00e5ff', 1.0);
        drawCanvas('respCanvas', respBuffer, '#ffeb3b', 0.8);
        drawCanvas('plethCanvas', plethBuffer, '#00e5ff', 1.0);

        animFrameId = requestAnimationFrame(drawWaveforms);
    }

    function drawCanvas(canvasId, buffer, color, amplitude) {
        var canvas = document.getElementById(canvasId);
        if (!canvas || buffer.length < 2) return;

        var ctx = canvas.getContext('2d');
        var w = canvas.width;
        var h = canvas.height;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = '#0d0d0d';
        ctx.lineWidth = 0.5;
        var gridSize = 20;
        for (var x = 0; x < w; x += gridSize) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (var y = 0; y < h; y += gridSize) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = color;
        ctx.shadowBlur = 4;
        ctx.beginPath();

        var midY = h / 2;
        var scale = (h / 2 - 10) * amplitude;
        var step = w / BUFFER_SIZE;

        for (var i = 0; i < buffer.length; i++) {
            var x = i * step;
            var y = midY - buffer[i] * scale;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    function parsePadecimientos(val) {
        if (!val) return [];
        try {
            var parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
        return val.trim() ? [val.trim()] : [];
    }

    function capitalize(str) {
        if (!str) return '';
        return str.replace(/_/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    }

    function escapeHtml(text) {
        if (!text) return '';
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    if (currentCaseId && currentCaseId > 0) {
        loadCaseData(currentCaseId);
    } else {
        showNoCase();
    }
});
