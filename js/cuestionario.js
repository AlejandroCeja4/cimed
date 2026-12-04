$(document).ready(function () {
    var preguntas = [];
    var deletePreguntaIdx = null;
    var cqNombre = '';
    var cqCaseLink = '';
    var quizMode = false;
    var userAnswers = {};
    var cqMode = '<?php echo $cqMode; ?>';
    var isAdmin = <?php echo (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true) ? 'true' : 'false'; ?>;

    $('#btnOpenPanel').on('click', function () {
        $('#sidePanel').toggleClass('visible');
    });

    if (!isAdmin) {
        cqMode = 'contestar';
    }

    if (cqMode === 'contestar' || !isAdmin) {
        $('#cqName').prop('readonly', true);
        $('#cqCaseLink').prop('disabled', true);
        $('.cq-editor-header').hide();
        $('#btnAddQuestion').hide();
        $('#btnSaveQuiz').hide();
        $('#btnTakeQuiz').show().text('Contestar');
    }

    function loadCasesForLink() {
        $.ajax({
            url: 'BE/cuestionarios.php',
            method: 'GET',
            data: { casos_list: 1 },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    var $sel = $('#cqCaseLink');
                    for (var i = 0; i < res.casos.length; i++) {
                        $sel.append('<option value="' + res.casos[i].id + '">' + escapeHtml(res.casos[i].nombre) + '</option>');
                    }
                    if (cqCaseLink) {
                        $sel.val(cqCaseLink);
                    }
                }
            }
        });
    }

    function loadCuestionario() {
        var $area = $('#cqQuestionsArea');

        if (cqId > 0) {
            $area.html('<div class="loading-state">Cargando cuestionario...</div>');

            $.ajax({
                url: 'BE/cuestionarios.php',
                method: 'GET',
                data: { id: cqId },
                dataType: 'json',
                success: function (res) {
                    if (res.success) {
                        cqNombre = res.cuestionario.nombre || '';
                        cqCaseLink = res.cuestionario.id_caso_link || '';
                        preguntas = res.cuestionario.preguntas || [];
                        $('#cqName').val(cqNombre);
                        $('#breadcrumbTitle').text(cqNombre || 'Editar Cuestionario');
                        loadCasesForLink();
                        renderPreguntas();
                        if (preguntas.length > 0) {
                            $('#btnTakeQuiz').show();
                            if (cqMode === 'contestar' || !isAdmin) {
                                setTimeout(function () {
                                    renderQuizMode();
                                }, 100);
                            }
                        }
                    } else {
                        $area.html('<div class="empty-quiz"><div style="color:#c62828;">Error al cargar</div></div>');
                    }
                },
                error: function () {
                    $area.html('<div class="empty-quiz"><div style="color:#c62828;">Error de conexion</div></div>');
                }
            });
        } else {
            loadCasesForLink();
            renderPreguntas();
        }
    }

    function renderPreguntas() {
        var $area = $('#cqQuestionsArea');
        $('#cqQuizArea').hide();
        $('#cqResultsArea').hide();
        quizMode = false;
        $('#btnTakeQuiz').text('Contestar');

        if (preguntas.length === 0) {
            $area.html('<div class="empty-quiz"><div style="font-size:1rem;color:#aaa;">No hay preguntas. Agrega la primera con el boton "+ Pregunta".</div></div>');
            $('#btnTakeQuiz').hide();
            bindPreguntaEvents();
            return;
        }

        var html = '<div class="cq-questions-list">';
        for (var i = 0; i < preguntas.length; i++) {
            var p = preguntas[i];
            html += '<div class="pregunta-card" data-idx="' + i + '">';
            html += '<div class="pregunta-header">';
            html += '<div class="pregunta-numero">' + (i + 1) + '</div>';
            html += '<textarea class="pregunta-texto-input" data-idx="' + i + '" placeholder="Escribe la pregunta...">' + escapeHtml(p.texto_pregunta) + '</textarea>';
            html += '<button class="btn-remove-pregunta" data-remove-pregunta="' + i + '" title="Eliminar pregunta">&times;</button>';
            html += '</div>';

            html += '<div class="pregunta-feedback-label">Feedback / Explicacion (opcional)</div>';
            html += '<textarea class="pregunta-feedback" data-idx="' + i + '" placeholder="Explicacion de la respuesta...">' + escapeHtml(p.feedback || '') + '</textarea>';

            html += '<div class="incisos-container">';
            for (var j = 0; j < p.incisos.length; j++) {
                var inc = p.incisos[j];
                html += '<div class="inciso-row">';
                html += '<input type="radio" class="inciso-radio" name="correct_' + i + '" data-idx="' + i + '" data-inc-idx="' + j + '"' + (inc.correcto ? ' checked' : '') + ' title="Respuesta correcta">';
                html += '<input type="text" class="inciso-input" data-idx="' + i + '" data-inc-idx="' + j + '" value="' + escapeHtml(inc.texto) + '" placeholder="Opcion ' + (j + 1) + '">';
                html += '<button class="btn-remove-inciso" data-remove-inciso="' + i + '" data-inc-idx="' + j + '">&times;</button>';
                html += '</div>';
            }
            html += '</div>';

            html += '<button class="btn-add-inciso" data-add-inciso="' + i + '">+ Agregar opcion</button>';
            html += '</div>';
        }
        html += '</div>';

        $area.html(html);
        $area.show();
        bindPreguntaEvents();
    }

    function renderQuizMode() {
        var $area = $('#cqQuizArea');
        $('#cqQuestionsArea').hide();
        $('#cqResultsArea').hide();
        quizMode = true;
        userAnswers = {};
        $('#btnTakeQuiz').text('← Editor');

        var html = '<div class="quiz-header"><h2>' + escapeHtml(cqNombre || 'Cuestionario') + '</h2></div>';
        html += '<div class="cq-questions-list">';
        for (var i = 0; i < preguntas.length; i++) {
            var p = preguntas[i];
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

        $area.html(html);
        $area.show();

        $('.quiz-answer').on('change', function () {
            var idx = parseInt($(this).data('idx'));
            var incIdx = parseInt($(this).data('inc-idx'));
            userAnswers[idx] = incIdx;
        });

        $('#btnSubmitQuiz').on('click', function () {
            calculateScore();
        });
    }

    function calculateScore() {
        var total = preguntas.length;
        var correct = 0;
        var results = [];

        for (var i = 0; i < preguntas.length; i++) {
            var p = preguntas[i];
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
        var $area = $('#cqResultsArea');
        $('#cqQuizArea').hide();

        var grade = '';
        var gradeColor = '';
        if (percentage >= 90) { grade = 'EXCELENTE'; gradeColor = '#4caf50'; }
        else if (percentage >= 70) { grade = 'BUENO'; gradeColor = '#2196f3'; }
        else if (percentage >= 60) { grade = 'REGULAR'; gradeColor = '#ff9800'; }
        else { grade = 'REPROBADO'; gradeColor = '#f44336'; }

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

        html += '<div class="quiz-submit-row">';
        html += '<button class="btn-action btn-save-quiz" id="btnRetryQuiz" style="font-size:0.9rem;padding:10px 24px;margin-right:8px;">Reintentar</button>';
        if (isAdmin) {
            html += '<button class="btn-action btn-add-question" id="btnBackToEditor" style="font-size:0.9rem;padding:10px 24px;">← Volver al Editor</button>';
        } else {
            html += '<a href="simulador.php" class="btn-action btn-add-question" style="font-size:0.9rem;padding:10px 24px;text-decoration:none;">← Volver al Simulador</a>';
        }
        html += '</div>';

        $area.html(html);
        $area.show();

        $('#btnRetryQuiz').on('click', function () {
            renderQuizMode();
        });

        if (isAdmin) {
            $('#btnBackToEditor').on('click', function () {
                renderPreguntas();
            });
        }
    }

    function bindPreguntaEvents() {
        $('#btnAddQuestion').off('click').on('click', function () {
            if (quizMode) { renderPreguntas(); return; }
            preguntas.push({
                texto_pregunta: '',
                feedback: '',
                incisos: [{ texto: '', correcto: true }, { texto: '', correcto: false }]
            });
            renderPreguntas();
        });

        $('#btnTakeQuiz').off('click').on('click', function () {
            if (quizMode) {
                renderPreguntas();
            } else {
                if (preguntas.length === 0) return;
                renderQuizMode();
            }
        });

        $('[data-remove-pregunta]').off('click').on('click', function () {
            deletePreguntaIdx = parseInt($(this).data('remove-pregunta'));
            $('#modalDeletePregunta').addClass('active');
        });

        $('#modalDeletePreguntaConfirm').off('click').on('click', function () {
            if (deletePreguntaIdx !== null) {
                preguntas.splice(deletePreguntaIdx, 1);
                deletePreguntaIdx = null;
                $('#modalDeletePregunta').removeClass('active');
                renderPreguntas();
            }
        });

        $('#modalDeletePreguntaCancel, #modalDeletePreguntaClose').off('click').on('click', function () {
            $('#modalDeletePregunta').removeClass('active');
        });

        $('#modalDeletePregunta').off('click').on('click', function (e) {
            if (e.target === this) $(this).removeClass('active');
        });

        $('[data-add-inciso]').off('click').on('click', function () {
            var idx = parseInt($(this).data('add-inciso'));
            preguntas[idx].incisos.push({ texto: '', correcto: false });
            renderPreguntas();
        });

        $('[data-remove-inciso]').off('click').on('click', function () {
            var idx = parseInt($(this).data('remove-inciso'));
            var incIdx = parseInt($(this).data('inc-idx'));
            preguntas[idx].incisos.splice(incIdx, 1);
            renderPreguntas();
        });

        $('.pregunta-texto-input').off('input').on('input', function () {
            var idx = parseInt($(this).data('idx'));
            preguntas[idx].texto_pregunta = $(this).val();
        });

        $('.pregunta-feedback').off('input').on('input', function () {
            var idx = parseInt($(this).data('idx'));
            preguntas[idx].feedback = $(this).val();
        });

        $('.inciso-input').off('input').on('input', function () {
            var idx = parseInt($(this).data('idx'));
            var incIdx = parseInt($(this).data('inc-idx'));
            preguntas[idx].incisos[incIdx].texto = $(this).val();
        });

        $('.inciso-radio').off('change').on('change', function () {
            var idx = parseInt($(this).data('idx'));
            var incIdx = parseInt($(this).data('inc-idx'));
            for (var j = 0; j < preguntas[idx].incisos.length; j++) {
                preguntas[idx].incisos[j].correcto = (j === incIdx);
            }
        });
    }

    $('#btnSaveQuiz').on('click', function () {
        var nombre = $('#cqName').val().trim();
        if (!nombre) {
            showToast('El nombre del cuestionario es requerido', 'error');
            return;
        }

        var payload = {
            nombre: nombre,
            id_caso_link: $('#cqCaseLink').val() || null,
            preguntas: preguntas.map(function (p) {
                return {
                    texto: p.texto_pregunta,
                    feedback: p.feedback,
                    incisos: p.incisos
                };
            })
        };

        if (cqId > 0) {
            payload.id = cqId;
        }

        $.ajax({
            url: 'BE/cuestionarios.php',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(payload),
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    if (cqId === 0 && res.id) {
                        cqId = res.id;
                        window.history.replaceState({}, '', 'cuestionario.php?id=' + cqId);
                    }
                    showToast('Cuestionario guardado exitosamente', 'success');
                    $('#breadcrumbTitle').text(nombre);
                    if (preguntas.length > 0) {
                        $('#btnTakeQuiz').show();
                    }
                } else {
                    showToast(res.message || 'Error al guardar', 'error');
                }
            },
            error: function () {
                showToast('Error de conexion', 'error');
            }
        });
    });

    function showToast(msg, type) {
        var $toast = $('<div class="toast-msg ' + type + '">' + msg + '</div>');
        $('body').append($toast);
        setTimeout(function () {
            $toast.fadeOut(300, function () { $(this).remove(); });
        }, 3000);
    }

    function escapeHtml(text) {
        if (!text) return '';
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    loadCuestionario();
});
