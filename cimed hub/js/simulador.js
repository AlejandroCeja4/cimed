$(document).ready(function () {
    var currentCaseId = casoIdInicial || null;
    var currentSignos = null;
    var currentPaciente = null;
    var currentCaso = null;
    var currentPreguntas = [];
    var currentCqId = null;
    var currentCqNombre = null;
    var currentArchivos = [];
    var currentVideos = [];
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

    // Navegación entre vistas
    $('.side-nav-item[data-view]').on('click', function (e) {
        e.preventDefault();
        var view = $(this).data('view');
        $('.side-nav-item').removeClass('active');
        $(this).addClass('active');
        $('.view-container').hide();
        $('#view' + view.charAt(0).toUpperCase() + view.slice(1)).show();

        if (view === 'monitor') {
            setTimeout(resizeCanvases, 100);
        }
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
                    currentArchivos = res.archivos || [];
                    currentVideos = res.videos || [];
                    
                    console.log('Datos del caso:', currentCaso);
                    console.log('Datos del paciente:', currentPaciente);
                    console.log('Signos vitales:', currentSignos);
                    
                    renderCasoView();
                    renderMonitorView();
                    renderEstudiosView();
                    renderManiobrasView();
                    renderCuestionarioView();
                    renderDatosView();
                    startAnimation();
                }
            }
        });
    }

    function renderCasoView() {
        var html = '';

        // Información del Caso
        html += '<div class="detalle-section">';
        html += '<div class="detalle-section-title">Información del Caso</div>';
        html += '<div class="detalle-grid">';
        html += '<div class="detalle-item"><div class="detalle-label">Nombre</div><div class="detalle-value">' + escapeHtml(currentCaso.nombre) + '</div></div>';
        html += '<div class="detalle-item"><div class="detalle-label">Motivo de Consulta</div><div class="detalle-value">' + escapeHtml(currentCaso.motivo_consulta || '--') + '</div></div>';
        html += '<div class="detalle-item" style="grid-column:1/-1;"><div class="detalle-label">Descripción</div><div class="detalle-value">' + escapeHtml(currentCaso.descripcion || '--') + '</div></div>';
        html += '</div></div>';

        // Notas Clínicas del Doctor
        if (currentCaso.notas_clinicas) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Notas Clínicas del Doctor</div>';
            html += '<div class="detalle-value" style="line-height:1.6; white-space: pre-wrap;">' + escapeHtml(currentCaso.notas_clinicas) + '</div>';
            html += '</div>';
        }

        // Datos del Paciente
        if (currentPaciente) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Datos del Paciente</div>';
            html += '<div class="detalle-grid">';
            html += '<div class="detalle-item"><div class="detalle-label">Nombre</div><div class="detalle-value">' + escapeHtml(currentPaciente.nombre) + '</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Sexo</div><div class="detalle-value">' + escapeHtml(currentPaciente.sexo || '--') + '</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Edad</div><div class="detalle-value">' + (currentPaciente.edad || '--') + ' años</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Peso</div><div class="detalle-value">' + (currentPaciente.peso || '--') + ' kg</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Estatura</div><div class="detalle-value">' + (currentPaciente.altura || '--') + (currentPaciente.altura < 3 ? ' m' : ' cm') + '</div></div>';
            if (currentPaciente.peso > 0 && currentPaciente.altura > 0) {
                var alturaM = currentPaciente.altura < 3 ? currentPaciente.altura : currentPaciente.altura / 100;
                var imc = (currentPaciente.peso / (alturaM * alturaM)).toFixed(2);
                html += '<div class="detalle-item"><div class="detalle-label">IMC</div><div class="detalle-value">' + imc + '</div></div>';
            }
            html += '</div></div>';

            // Padecimientos
            if (currentPaciente.padecimiento) {
                try {
                    var padecs = JSON.parse(currentPaciente.padecimiento);
                    if (padecs.length > 0) {
                        html += '<div class="detalle-section">';
                        html += '<div class="detalle-section-title">Padecimientos</div>';
                        html += '<div class="padecimientos-display">';
                        for (var i = 0; i < padecs.length; i++) {
                            html += '<span class="padecimiento-tag">' + escapeHtml(padecs[i]) + '</span>';
                        }
                        html += '</div></div>';
                    }
                } catch (e) {
                    // Si no es JSON válido, mostrar como texto
                    if (currentPaciente.padecimiento.trim()) {
                        html += '<div class="detalle-section">';
                        html += '<div class="detalle-section-title">Padecimientos</div>';
                        html += '<div class="detalle-value" style="line-height:1.6;">' + escapeHtml(currentPaciente.padecimiento) + '</div>';
                        html += '</div>';
                    }
                }
            }

            // Antecedentes Personales
            if (currentPaciente.enfermedades) {
                html += '<div class="detalle-section">';
                html += '<div class="detalle-section-title">Antecedentes Personales</div>';
                html += '<div class="detalle-value" style="line-height:1.6; white-space: pre-wrap;">' + escapeHtml(currentPaciente.enfermedades) + '</div>';
                html += '</div>';
            }

            // Contacto
            if (currentPaciente.telefono || currentPaciente.correo_paciente || currentPaciente.contacto_emergencia_nombre) {
                html += '<div class="detalle-section">';
                html += '<div class="detalle-section-title">Contacto</div>';
                html += '<div class="detalle-grid">';
                if (currentPaciente.telefono) {
                    html += '<div class="detalle-item"><div class="detalle-label">Teléfono</div><div class="detalle-value">' + escapeHtml(currentPaciente.telefono) + '</div></div>';
                }
                if (currentPaciente.correo_paciente) {
                    html += '<div class="detalle-item"><div class="detalle-label">Correo</div><div class="detalle-value">' + escapeHtml(currentPaciente.correo_paciente) + '</div></div>';
                }
                if (currentPaciente.contacto_emergencia_nombre) {
                    var emerg = currentPaciente.contacto_emergencia_nombre;
                    if (currentPaciente.contacto_emergencia_telefono) {
                        emerg += ' - ' + currentPaciente.contacto_emergencia_telefono;
                    }
                    html += '<div class="detalle-item"><div class="detalle-label">Emergencia</div><div class="detalle-value">' + escapeHtml(emerg) + '</div></div>';
                }
                html += '</div></div>';
            }
        }

        // Signos Vitales
        if (currentSignos) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Signos Vitales</div>';
            html += '<div class="signos-grid">';
            html += '<div class="signo-card"><div class="signo-label">FR</div><div class="signo-value">' + (currentSignos.FR || '--') + '</div><div class="signo-unit">rpm</div></div>';
            html += '<div class="signo-card"><div class="signo-label">FC</div><div class="signo-value">' + (currentSignos.FC || '--') + '</div><div class="signo-unit">lpm</div></div>';
            html += '<div class="signo-card"><div class="signo-label">TA</div><div class="signo-value">' + (currentSignos.TA || '--') + '</div><div class="signo-unit">mmHg</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Temp</div><div class="signo-value">' + (currentSignos.Temperatura || '--') + '</div><div class="signo-unit">°C</div></div>';
            html += '<div class="signo-card"><div class="signo-label">SatO2</div><div class="signo-value">' + (currentSignos.SAT || '--') + '</div><div class="signo-unit">%</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Glucosa</div><div class="signo-value">' + (currentSignos.glucosa || '--') + '</div><div class="signo-unit">mg/dL</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Ritmo</div><div class="signo-value" style="font-size:0.8rem;">' + capitalize(currentSignos.ritmo || 'sinusal_normal') + '</div><div class="signo-unit">&nbsp;</div></div>';
            html += '</div></div>';
        }

        $('#casoContent').html(html);
    }

    function renderMonitorView() {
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
    }

    function renderEstudiosView() {
        var $content = $('#estudiosContent');

        if (currentArchivos.length === 0) {
            $content.html('<div class="empty-quiz"><div style="font-size:1rem;color:#aaa;">No hay estudios médicos disponibles para este caso</div></div>');
            return;
        }

        var html = '<div class="estudios-grid">';
        for (var i = 0; i < currentArchivos.length; i++) {
            var archivo = currentArchivos[i];
            html += '<div class="estudio-card" data-img-idx="' + i + '">';
            html += '<img src="' + escapeHtml(archivo.ruta) + '" alt="' + escapeHtml(archivo.nombre) + '" class="estudio-img" />';
            html += '<div class="estudio-nombre">' + escapeHtml(archivo.nombre) + '</div>';
            html += '</div>';
        }
        html += '</div>';

        $content.html(html);

        $('.estudio-card').on('click', function () {
            var idx = parseInt($(this).data('img-idx'));
            openImageZoom(currentArchivos[idx].ruta, currentArchivos[idx].nombre);
        });
    }

    // Zoom de imagen
    var zoomLevel = 1;
    var panX = 0;
    var panY = 0;
    var isDragging = false;
    var dragStartX = 0;
    var dragStartY = 0;

    function openImageZoom(src, name) {
        var $modal = $('#imageZoomModal');
        var $img = $('#imageZoomImg');
        $img.attr('src', src).attr('alt', name);
        $('#imageZoomName').text(name);
        zoomLevel = 1;
        panX = 0;
        panY = 0;
        applyZoomTransform();
        $modal.show();
    }

    function closeImageZoom() {
        $('#imageZoomModal').hide();
        zoomLevel = 1;
        panX = 0;
        panY = 0;
    }

    function applyZoomTransform() {
        var $img = $('#imageZoomImg');
        $img.css('transform', 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoomLevel + ')');
    }

    $('#imageZoomClose').on('click', closeImageZoom);
    $('#imageZoomOverlay').on('click', closeImageZoom);

    $('#zoomIn').on('click', function () {
        zoomLevel = Math.min(zoomLevel + 0.25, 5);
        applyZoomTransform();
    });

    $('#zoomOut').on('click', function () {
        zoomLevel = Math.max(zoomLevel - 0.25, 0.25);
        if (zoomLevel <= 1) { panX = 0; panY = 0; }
        applyZoomTransform();
    });

    $('#zoomReset').on('click', function () {
        zoomLevel = 1;
        panX = 0;
        panY = 0;
        applyZoomTransform();
    });

    $('#imageZoomWrapper').on('mousedown', function (e) {
        if (zoomLevel > 1) {
            isDragging = true;
            dragStartX = e.clientX - panX;
            dragStartY = e.clientY - panY;
            e.preventDefault();
        }
    });

    $(document).on('mousemove', function (e) {
        if (isDragging) {
            panX = e.clientX - dragStartX;
            panY = e.clientY - dragStartY;
            applyZoomTransform();
        }
    });

    $(document).on('mouseup', function () {
        isDragging = false;
    });

    $('#imageZoomWrapper').on('wheel', function (e) {
        e.preventDefault();
        if (e.originalEvent.deltaY < 0) {
            zoomLevel = Math.min(zoomLevel + 0.1, 5);
        } else {
            zoomLevel = Math.max(zoomLevel - 0.1, 0.25);
            if (zoomLevel <= 1) { panX = 0; panY = 0; }
        }
        applyZoomTransform();
    });

    $(document).on('keydown', function (e) {
        if ($('#imageZoomModal').is(':visible')) {
            if (e.key === 'Escape') closeImageZoom();
            if (e.key === '+' || e.key === '=') { zoomLevel = Math.min(zoomLevel + 0.25, 5); applyZoomTransform(); }
            if (e.key === '-') { zoomLevel = Math.max(zoomLevel - 0.25, 0.25); if (zoomLevel <= 1) { panX = 0; panY = 0; } applyZoomTransform(); }
        }
    });

    function renderManiobrasView() {
        var $content = $('#maniobrasContent');

        if (currentVideos.length === 0) {
            $content.html('<div class="empty-quiz"><div style="font-size:1rem;color:#aaa;">No hay maniobras disponibles para este caso</div></div>');
            return;
        }

        var html = '<div class="maniobras-list">';
        for (var i = 0; i < currentVideos.length; i++) {
            var video = currentVideos[i];
            html += '<div class="maniobra-card">';
            html += '<video controls class="maniobra-video"><source src="' + escapeHtml(video.ruta) + '" type="video/mp4"></video>';
            html += '<div class="maniobra-nombre">' + escapeHtml(video.nombre) + '</div>';
            html += '</div>';
        }
        html += '</div>';

        $content.html(html);
    }

    function renderCuestionarioView() {
        var $content = $('#cuestionarioContent');

        if (currentPreguntas.length === 0) {
            $content.html('<div class="empty-quiz"><div style="font-size:1rem;color:#aaa;">No hay cuestionario disponible para este caso</div></div>');
            return;
        }

        var html = '<div class="quiz-header"><h2>' + escapeHtml(currentCqNombre || 'Cuestionario') + '</h2></div>';
        html += '<div class="cq-questions-list">';
        for (var i = 0; i < currentPreguntas.length; i++) {
            var p = currentPreguntas[i];
            html += '<div class="pregunta-card quiz-pregunta" data-idx="' + i + '">';
            html += '<div class="pregunta-header">';
            html += '<div class="pregunta-numero">' + (i + 1) + '</div>';
            html += '<div class="pregunta-texto-display">' + escapeHtml(p.texto_pregunta) + '</div>';
            html += '</div>';

            html += '<div class="incisos-container">';
            for (var j = 0; j < p.incisos.length; j++) {
                var inc = p.incisos[j];
                html += '<div class="inciso-row quiz-inciso-row">';
                html += '<input type="radio" class="inciso-radio quiz-answer" name="answer_' + i + '" data-idx="' + i + '" data-inc-idx="' + j + '" title="Seleccionar respuesta">';
                html += '<span class="inciso-text-display">' + String.fromCharCode(65 + j) + ') ' + escapeHtml(inc.texto) + '</span>';
                html += '</div>';
            }
            html += '</div>';
            html += '</div>';
        }
        html += '</div>';
        html += '<div class="quiz-submit-row"><button class="btn-action btn-save-quiz" id="btnSubmitQuiz" style="font-size:1rem;padding:12px 32px;">Enviar Respuestas</button></div>';

        $content.html(html);

        var userAnswers = {};
        $('.quiz-answer').off('change').on('change', function () {
            var idx = parseInt($(this).data('idx'));
            var incIdx = parseInt($(this).data('inc-idx'));
            userAnswers[idx] = incIdx;
        });

        $('#btnSubmitQuiz').off('click').on('click', function () {
            calculateScore(userAnswers);
        });
    }

    function calculateScore(userAnswers) {
        var total = currentPreguntas.length;
        var correct = 0;
        var results = [];

        for (var i = 0; i < currentPreguntas.length; i++) {
            var p = currentPreguntas[i];
            var userAnswer = userAnswers[i];
            var correctIdx = -1;
            for (var j = 0; j < p.incisos.length; j++) {
                if (p.incisos[j].correcto) {
                    correctIdx = j;
                    break;
                }
            }
            var isCorrect = (userAnswer === correctIdx);
            if (isCorrect) correct++;
            results.push({
                pregunta: p.texto_pregunta,
                userAnswer: userAnswer !== undefined ? p.incisos[userAnswer] : null,
                correctAnswer: p.incisos[correctIdx],
                isCorrect: isCorrect,
                feedback: p.feedback
            });
        }

        var percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
        showResults(correct, total, percentage, results);
    }

    function showResults(correct, total, percentage, results) {
        var $content = $('#cuestionarioContent');

        var grade = '';
        var gradeColor = '';
        if (percentage >= 90) { grade = 'EXCELENTE'; gradeColor = '#00ff41'; }
        else if (percentage >= 70) { grade = 'BUENO'; gradeColor = '#4a6aff'; }
        else if (percentage >= 60) { grade = 'REGULAR'; gradeColor = '#ff9800'; }
        else { grade = 'REPROBADO'; gradeColor = '#ff4444'; }

        var html = '<div class="results-header">';
        html += '<h2>Resultados</h2>';
        html += '<div class="results-score" style="color:' + gradeColor + '">';
        html += '<div class="results-grade">' + grade + '</div>';
        html += '<div class="results-fraction">' + correct + ' / ' + total + ' correctas</div>';
        html += '<div class="results-percentage">' + percentage + '%</div>';
        html += '</div></div>';

        html += '<div class="cq-questions-list">';
        for (var i = 0; i < results.length; i++) {
            var r = results[i];
            html += '<div class="pregunta-card result-card ' + (r.isCorrect ? 'result-correct' : 'result-wrong') + '">';
            html += '<div class="pregunta-header">';
            html += '<div class="pregunta-numero ' + (r.isCorrect ? 'num-correct' : 'num-wrong') + '">' + (r.isCorrect ? '✓' : '✗') + '</div>';
            html += '<div class="pregunta-texto-display">' + (i + 1) + '. ' + escapeHtml(r.pregunta) + '</div>';
            html += '</div>';

            if (r.userAnswer) {
                html += '<div class="result-answer ' + (r.isCorrect ? 'answer-correct' : 'answer-wrong') + '">';
                html += 'Tu respuesta: ' + escapeHtml(r.userAnswer.texto);
                html += '</div>';
            } else {
                html += '<div class="result-answer answer-wrong">Sin responder</div>';
            }

            if (!r.isCorrect && r.correctAnswer) {
                html += '<div class="result-answer answer-correct">Respuesta correcta: ' + escapeHtml(r.correctAnswer.texto) + '</div>';
            }

            if (r.feedback) {
                html += '<div class="result-feedback">' + escapeHtml(r.feedback) + '</div>';
            }
            html += '</div>';
        }
        html += '</div>';

        html += '<div class="quiz-submit-row"><button class="btn-action btn-save-quiz" id="btnRetryQuiz" style="font-size:0.9rem;padding:10px 24px;">Reintentar</button></div>';

        $content.html(html);

        $('#btnRetryQuiz').off('click').on('click', function () {
            renderCuestionarioView();
        });
    }

    function renderDatosView() {
        var html = '';

        // Información Personal
        html += '<div class="data-section">';
        html += '<div class="data-section-title">Información Personal</div>';
        if (currentPaciente) {
            html += '<div class="data-row"><span class="data-label">Nombre</span><span class="data-value">' + escapeHtml(currentPaciente.nombre) + '</span></div>';
            html += '<div class="data-row"><span class="data-label">Sexo</span><span class="data-value">' + escapeHtml(currentPaciente.sexo || '--') + '</span></div>';
            html += '<div class="data-row"><span class="data-label">Edad</span><span class="data-value">' + (currentPaciente.edad || '--') + ' años</span></div>';
            html += '<div class="data-row"><span class="data-label">Estatura</span><span class="data-value">' + (currentPaciente.altura || '--') + (currentPaciente.altura < 3 ? ' m' : ' cm') + '</span></div>';
            html += '<div class="data-row"><span class="data-label">Peso</span><span class="data-value">' + (currentPaciente.peso || '--') + ' kg</span></div>';
            if (currentPaciente.peso > 0 && currentPaciente.altura > 0) {
                var alturaM = currentPaciente.altura < 3 ? currentPaciente.altura : currentPaciente.altura / 100;
                var imc = (currentPaciente.peso / (alturaM * alturaM)).toFixed(2);
                html += '<div class="data-row"><span class="data-label">IMC</span><span class="data-value">' + imc + '</span></div>';
            }
        } else {
            html += '<div class="data-row"><span class="data-value">Sin datos del paciente</span></div>';
        }
        html += '</div>';

        // Consulta
        html += '<div class="data-section">';
        html += '<div class="data-section-title">Consulta</div>';
        if (currentCaso) {
            html += '<div class="data-row"><span class="data-label">Motivo</span><span class="data-value">' + escapeHtml(currentCaso.motivo_consulta || '--') + '</span></div>';
            html += '<div class="data-row"><span class="data-label">Descripción</span><span class="data-value">' + escapeHtml(currentCaso.descripcion || '--') + '</span></div>';
        }
        html += '</div>';

        // Padecimientos
        if (currentPaciente && currentPaciente.padecimiento) {
            try {
                var padecs = JSON.parse(currentPaciente.padecimiento);
                if (padecs.length > 0) {
                    html += '<div class="data-section">';
                    html += '<div class="data-section-title">Padecimientos</div>';
                    html += '<div class="data-value" style="padding:8px 0;">' + padecs.join(', ') + '</div>';
                    html += '</div>';
                }
            } catch (e) {}
        }

        // Antecedentes
        if (currentPaciente && currentPaciente.enfermedades) {
            html += '<div class="data-section">';
            html += '<div class="data-section-title">Antecedentes Personales</div>';
            html += '<div class="data-value" style="padding:8px 0;line-height:1.5;">' + escapeHtml(currentPaciente.enfermedades) + '</div>';
            html += '</div>';
        }

        // Contacto
        if (currentPaciente && (currentPaciente.telefono || currentPaciente.correo_paciente || currentPaciente.contacto_emergencia_nombre)) {
            html += '<div class="data-section">';
            html += '<div class="data-section-title">Contacto</div>';
            if (currentPaciente.telefono) {
                html += '<div class="data-row"><span class="data-label">Teléfono</span><span class="data-value">' + escapeHtml(currentPaciente.telefono) + '</span></div>';
            }
            if (currentPaciente.correo_paciente) {
                html += '<div class="data-row"><span class="data-label">Correo</span><span class="data-value">' + escapeHtml(currentPaciente.correo_paciente) + '</span></div>';
            }
            if (currentPaciente.contacto_emergencia_nombre) {
                var emerg = currentPaciente.contacto_emergencia_nombre;
                if (currentPaciente.contacto_emergencia_telefono) {
                    emerg += ' - ' + currentPaciente.contacto_emergencia_telefono;
                }
                html += '<div class="data-row"><span class="data-label">Emergencia</span><span class="data-value">' + escapeHtml(emerg) + '</span></div>';
            }
            html += '</div>';
        }

        // Notas Clínicas
        if (currentCaso && currentCaso.notas_clinicas) {
            html += '<div class="data-section">';
            html += '<div class="data-section-title">Notas Clínicas</div>';
            html += '<div class="data-value" style="padding:8px 0;line-height:1.5;">' + escapeHtml(currentCaso.notas_clinicas) + '</div>';
            html += '</div>';
        }

        $('#datosContent').html(html);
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
        if (currentCaseId && $('#viewMonitor').is(':visible')) resizeCanvases();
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

    function escapeHtml(text) {
        if (!text) return '';
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    function capitalize(str) {
        if (!str) return '';
        return str.replace(/_/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    }

    if (currentCaseId && currentCaseId > 0) {
        loadCaseData(currentCaseId);
    }
});
