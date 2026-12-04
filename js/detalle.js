$(document).ready(function () {
    var padecimientosListDetalle = [];

    $('#btnOpenPanel').on('click', function () {
        $('#sidePanel').toggleClass('visible');
    });

    function loadDetalle() {
        var $content = $('#detalleContent');
        $content.html('<div class="loading-state">Cargando caso...</div>');

        $.ajax({
            url: 'BE/casos.php',
            method: 'GET',
            data: { id: caseId },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    renderDetalle(res.caso, res.paciente, res.signos, res.archivos, res.videos, res.preguntas);
                } else {
                    $content.html('<div class="empty-state"><div class="empty-state-text">Caso no encontrado</div></div>');
                }
            },
            error: function () {
                $content.html('<div class="empty-state"><div class="empty-state-text">Error de conexi&oacute;n</div></div>');
            }
        });
    }

    function parsePadecimientos(val) {
        if (!val) return [];
        try {
            var parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
        return val.trim() ? [val.trim()] : [];
    }

    function renderPadecimientosListDetalle() {
        var $list = $('#padecimientosListDetalle');
        $list.empty();
        for (var i = 0; i < padecimientosListDetalle.length; i++) {
            var $chip = $('<span class="padecimiento-chip"></span>');
            $chip.text(padecimientosListDetalle[i]);
            var $remove = $('<button type="button" class="padecimiento-remove">&times;</button>');
            $remove.data('pad-idx', i);
            $chip.append($remove);
            $list.append($chip);
        }
        $('.padecimiento-remove').off('click').on('click', function () {
            var idx = $(this).data('pad-idx');
            padecimientosListDetalle.splice(idx, 1);
            renderPadecimientosListDetalle();
        });
    }

    $('#btnAddPadecimientoDetalle').on('click', function () {
        var val = $('#pPadecimientoInput').val().trim();
        if (val) {
            padecimientosListDetalle.push(val);
            $('#pPadecimientoInput').val('');
            renderPadecimientosListDetalle();
            $('#pPadecimientoInput').focus();
        }
    });

    $('#pPadecimientoInput').on('keypress', function (e) {
        if (e.which === 13) {
            e.preventDefault();
            $('#btnAddPadecimientoDetalle').click();
        }
    });

    function renderDetalle(caso, paciente, signos, archivos, videos, preguntas) {
        $('#caseTitleBar').text(caso.nombre);
        var $content = $('#detalleContent');
        var html = '';

        // Info del caso
        html += '<div class="detalle-section">';
        html += '<div class="detalle-section-title">Informaci&oacute;n del Caso</div>';
        html += '<div class="detalle-grid">';
        html += '<div class="detalle-item"><div class="detalle-label">Nombre</div><div class="detalle-value">' + escapeHtml(caso.nombre) + '</div></div>';
        html += '<div class="detalle-item"><div class="detalle-label">Motivo de Consulta</div><div class="detalle-value">' + escapeHtml(caso.motivo_consulta) + '</div></div>';
        html += '<div class="detalle-item" style="grid-column:1/-1;"><div class="detalle-label">Descripci&oacute;n</div><div class="detalle-value">' + escapeHtml(caso.descripcion) + '</div></div>';
        if (caso.notas_clinicas) {
            html += '<div class="detalle-item" style="grid-column:1/-1;"><div class="detalle-label">Notas Cl&iacute;nicas</div><div class="detalle-value">' + escapeHtml(caso.notas_clinicas) + '</div></div>';
        }
        html += '<div class="detalle-item"><div class="detalle-label">&Uacute;ltima Actualizaci&oacute;n</div><div class="detalle-value">' + caso.fecha + '</div></div>';
        html += '<div class="detalle-item"><div class="detalle-label">Visibilidad</div><div class="detalle-value">' + (caso.visibilidad == 1 ? 'Visible' : 'Oculto') + '</div></div>';
        html += '</div></div>';

        // Paciente
        html += '<div class="detalle-section">';
        html += '<div class="detalle-section-title">Datos del Paciente <button class="btn-edit-section" id="btnEditPaciente">Editar</button></div>';
        if (paciente) {
            html += '<div class="detalle-grid">';
            html += '<div class="detalle-item"><div class="detalle-label">Nombre</div><div class="detalle-value">' + escapeHtml(paciente.nombre) + '</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Sexo</div><div class="detalle-value">' + escapeHtml(paciente.sexo) + '</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Edad</div><div class="detalle-value">' + paciente.edad + ' a&ntilde;os</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Peso</div><div class="detalle-value">' + paciente.peso + ' kg</div></div>';
            html += '<div class="detalle-item"><div class="detalle-label">Estatura</div><div class="detalle-value">' + paciente.altura + (paciente.altura < 3 ? ' m' : ' cm') + '</div></div>';
            if (paciente.peso > 0 && paciente.altura > 0) {
                var alturaM = paciente.altura < 3 ? paciente.altura : paciente.altura / 100;
                var imc = (paciente.peso / (alturaM * alturaM)).toFixed(2);
                html += '<div class="detalle-item"><div class="detalle-label">IMC</div><div class="detalle-value">' + imc + '</div></div>';
            }
            html += '</div>';

            // Padecimientos
            var padecs = parsePadecimientos(paciente.padecimiento || '');
            if (padecs.length > 0) {
                html += '<div style="margin-top:12px;"><div class="detalle-label" style="margin-bottom:6px;">PADECIMIENTOS</div>';
                html += '<div class="padecimientos-display">';
                for (var i = 0; i < padecs.length; i++) {
                    html += '<span class="padecimiento-tag">' + escapeHtml(padecs[i]) + '</span>';
                }
                html += '</div></div>';
            }

            if (paciente.enfermedades) {
                html += '<div class="detalle-grid" style="margin-top:12px;"><div class="detalle-item" style="grid-column:1/-1;"><div class="detalle-label">Antecedentes Personales</div><div class="detalle-value">' + escapeHtml(paciente.enfermedades) + '</div></div></div>';
            }

            // Contacto
            if (paciente.telefono || paciente.correo_paciente || paciente.contacto_emergencia_nombre) {
                html += '<div class="detalle-grid" style="margin-top:12px;padding-top:12px;border-top:1px solid #f0f0f0;">';
                html += '<div class="detalle-item" style="grid-column:1/-1;"><div class="detalle-label" style="color:#2f50ff;font-size:0.82rem;margin-bottom:4px;">CONTACTO</div></div>';
                if (paciente.telefono) {
                    html += '<div class="detalle-item"><div class="detalle-label">Tel&eacute;fono</div><div class="detalle-value">' + escapeHtml(paciente.telefono) + '</div></div>';
                }
                if (paciente.correo_paciente) {
                    html += '<div class="detalle-item"><div class="detalle-label">Correo</div><div class="detalle-value">' + escapeHtml(paciente.correo_paciente) + '</div></div>';
                }
                if (paciente.contacto_emergencia_nombre) {
                    html += '<div class="detalle-item"><div class="detalle-label">Emergencia</div><div class="detalle-value">' + escapeHtml(paciente.contacto_emergencia_nombre) + (paciente.contacto_emergencia_telefono ? ' - ' + escapeHtml(paciente.contacto_emergencia_telefono) : '') + '</div></div>';
                }
                html += '</div>';
            }
        } else {
            html += '<div style="color:#aaa;text-align:center;padding:20px;">Sin datos del paciente</div>';
        }
        html += '</div>';

        // Signos vitales
        if (signos) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Signos Vitales</div>';
            html += '<div class="signos-grid">';
            html += '<div class="signo-card"><div class="signo-label">FR</div><div class="signo-value">' + (signos.FR || '--') + '</div><div class="signo-unit">rpm</div></div>';
            html += '<div class="signo-card"><div class="signo-label">FC</div><div class="signo-value">' + (signos.FC || '--') + '</div><div class="signo-unit">lpm</div></div>';
            html += '<div class="signo-card"><div class="signo-label">TA</div><div class="signo-value">' + (signos.TA || '--') + '</div><div class="signo-unit">mmHg</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Temp</div><div class="signo-value">' + (signos.Temperatura || '--') + '</div><div class="signo-unit">&deg;C</div></div>';
            html += '<div class="signo-card"><div class="signo-label">SatO2</div><div class="signo-value">' + (signos.SAT || '--') + '</div><div class="signo-unit">%</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Glucosa</div><div class="signo-value">' + (signos.glucosa || '--') + '</div><div class="signo-unit">mg/dL</div></div>';
            html += '<div class="signo-card"><div class="signo-label">Ritmo</div><div class="signo-value" style="font-size:0.8rem;">' + capitalize(signos.ritmo || 'sinusal_normal') + '</div><div class="signo-unit">&nbsp;</div></div>';
            html += '</div></div>';
        }

        // Archivos
        if (archivos && archivos.length > 0) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Estudios</div>';
            html += '<div class="archivos-list">';
            for (var i = 0; i < archivos.length; i++) {
                html += '<div class="archivo-item">';
                html += '<span class="archivo-nombre">' + escapeHtml(archivos[i].nombre) + '</span>';
                html += '<a href="' + archivos[i].ruta + '" target="_blank" class="archivo-btn">Ver</a>';
                html += '</div>';
            }
            html += '</div></div>';
        }

        // Videos
        if (videos && videos.length > 0) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Videos</div>';
            html += '<div class="videos-list">';
            for (var i = 0; i < videos.length; i++) {
                html += '<div class="video-item">';
                html += '<div class="video-nombre">' + escapeHtml(videos[i].nombre) + '</div>';
                html += '<video controls src="' + videos[i].ruta + '"></video>';
                html += '</div>';
            }
            html += '</div></div>';
        }

        // Cuestionario
        if (preguntas && preguntas.length > 0) {
            html += '<div class="detalle-section">';
            html += '<div class="detalle-section-title">Cuestionario (' + preguntas.length + ' pregunta(s))</div>';
            for (var i = 0; i < preguntas.length; i++) {
                html += '<div style="padding:8px 0;border-bottom:1px solid #f0f0f0;">';
                html += '<div style="font-weight:500;font-size:0.9rem;">' + (i + 1) + '. ' + escapeHtml(preguntas[i].texto_pregunta) + '</div>';
                html += '<div style="font-size:0.8rem;color:#888;margin-top:2px;">' + preguntas[i].incisos.length + ' opciones</div>';
                html += '</div>';
            }
            html += '</div>';
        }

        $content.html(html);

        // Edit paciente
        $('#btnEditPaciente').on('click', function () {
            openPacienteModal(paciente, signos, caso.notas_clinicas || '', caso.motivo_consulta || '');
        });
    }

    function openPacienteModal(paciente, signos, notasClinicas, motivoConsulta) {
        $('#pMotivoConsulta').val(motivoConsulta || '');

        if (paciente) {
            $('#pNombre').val(paciente.nombre || '');
            $('#pSexo').val(paciente.sexo || '');
            $('#pEdad').val(paciente.edad || '');
            $('#pPeso').val(paciente.peso || '');
            $('#pAltura').val(paciente.altura || '');
            $('#pEnfermedades').val(paciente.enfermedades || '');
            $('#pTel').val(paciente.telefono || '');
            $('#pCorreo').val(paciente.correo_paciente || '');
            $('#pEmergNombre').val(paciente.contacto_emergencia_nombre || '');
            $('#pEmergTel').val(paciente.contacto_emergencia_telefono || '');
            padecimientosListDetalle = parsePadecimientos(paciente.padecimiento || '');
            renderPadecimientosListDetalle();
            calcularIMCDetalle();
        } else {
            $('#pNombre').val('');
            $('#pSexo').val('');
            $('#pEdad').val('');
            $('#pPeso').val('');
            $('#pAltura').val('');
            $('#pPadecimientoInput').val('');
            $('#pEnfermedades').val('');
            $('#pTel').val('');
            $('#pCorreo').val('');
            $('#pEmergNombre').val('');
            $('#pEmergTel').val('');
            $('#pIMC').val('');
            padecimientosListDetalle = [];
            renderPadecimientosListDetalle();
        }

        if (signos) {
            $('#sFR').val(signos.FR || '');
            $('#sFC').val(signos.FC || '');
            $('#sTA').val(signos.TA || '');
            $('#sTemp').val(signos.Temperatura || '');
            $('#sSAT').val(signos.SAT || '');
            $('#sGlucosa').val(signos.glucosa || '');
            $('#sRitmo').val(signos.ritmo || 'sinusal_normal');
        } else {
            $('#sFR').val('');
            $('#sFC').val('');
            $('#sTA').val('');
            $('#sTemp').val('');
            $('#sSAT').val('');
            $('#sGlucosa').val('');
            $('#sRitmo').val('sinusal_normal');
        }

        $('#pNotasClinicas').val(notasClinicas || '');
        $('#pacienteFeedback').html('');
        $('#modalPaciente').addClass('active');
    }

    function calcularIMCDetalle() {
        var peso = parseFloat($('#pPeso').val()) || 0;
        var alturaVal = parseFloat($('#pAltura').val()) || 0;
        if (peso > 0 && alturaVal > 0) {
            var alturaM = alturaVal < 3 ? alturaVal : alturaVal / 100;
            var imc = (peso / (alturaM * alturaM)).toFixed(2);
            $('#pIMC').val(imc);
        } else {
            $('#pIMC').val('');
        }
    }

    $('#pPeso, #pAltura').on('input', calcularIMCDetalle);

    $('#modalPacienteClose, #modalPacienteCancel').on('click', function () {
        $('#modalPaciente').removeClass('active');
    });

    $('#modalPacienteSave').on('click', function () {
        var payload = {
            caso_id: caseId,
            motivo_consulta: $('#pMotivoConsulta').val().trim(),
            paciente: {
                nombre: $('#pNombre').val().trim(),
                sexo: $('#pSexo').val(),
                edad: parseInt($('#pEdad').val()) || 0,
                peso: parseFloat($('#pPeso').val()) || 0,
                altura: parseFloat($('#pAltura').val()) || 0,
                padecimiento: JSON.stringify(padecimientosListDetalle),
                enfermedades: $('#pEnfermedades').val().trim(),
                telefono: $('#pTel').val().trim(),
                correo_paciente: $('#pCorreo').val().trim(),
                contacto_emergencia_nombre: $('#pEmergNombre').val().trim(),
                contacto_emergencia_telefono: $('#pEmergTel').val().trim()
            },
            signos: {
                FR: parseInt($('#sFR').val()) || 0,
                FC: parseInt($('#sFC').val()) || 0,
                TA: $('#sTA').val().trim(),
                Temperatura: parseFloat($('#sTemp').val()) || 0,
                SAT: parseInt($('#sSAT').val()) || 0,
                glucosa: parseInt($('#sGlucosa').val()) || 0,
                ritmo: $('#sRitmo').val()
            }
        };

        if (!payload.paciente.nombre) {
            $('#pacienteFeedback').html('<div style="color:#dc3545;font-size:0.85rem;">El nombre es requerido</div>');
            return;
        }

        $.ajax({
            url: 'BE/paciente.php',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(payload),
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    $('#modalPaciente').removeClass('active');
                    loadDetalle();
                } else {
                    $('#pacienteFeedback').html('<div style="color:#dc3545;font-size:0.85rem;">' + res.message + '</div>');
                }
            },
            error: function () {
                $('#pacienteFeedback').html('<div style="color:#dc3545;font-size:0.85rem;">Error de conexi&oacute;n</div>');
            }
        });
    });

    $('#modalPaciente').on('click', function (e) {
        if (e.target === this) $(this).removeClass('active');
    });

    function escapeHtml(text) {
        if (!text) return '';
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    function capitalize(str) {
        if (!str) return '';
        return str.replace(/_/g, ' ').replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    }

    loadDetalle();
});
