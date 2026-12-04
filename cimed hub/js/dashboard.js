$(document).ready(function () {
    var currentParentId = null;
    var editingFolderId = null;
    var editingCaseId = null;
    var deleteTarget = null;
    var currentView = 'dashboard';
    var padecimientosList = [];
    var estudiosList = [];
    var maniobrasList = [];

    var ICON_EDIT = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M10 1L13 4L4.5 12.5H1.5V9.5L10 1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    var ICON_DELETE = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

    $('#btnOpenPanel').on('click', function () {
        $('#sidePanel').toggleClass('visible');
    });

    $('#btnBack').on('click', function () {
        var $items = $('#breadcrumbBar').find('.breadcrumb-item[data-id]');
        if ($items.length > 1) {
            var parentId = $items.eq($items.length - 2).data('id');
            loadContent(parentId === '' ? null : parseInt(parentId));
        } else {
            loadContent(null);
        }
    });

    $('.side-nav-item[data-view]').on('click', function (e) {
        e.preventDefault();
        var view = $(this).data('view');
        if (view === currentView) return;

        currentView = view;
        $('.side-nav-item').removeClass('active');
        $(this).addClass('active');

        if (view === 'dashboard') {
            loadContent(currentParentId);
            $('#btnCreateFolder').show();
            $('#btnCreateCase').show();
            $('#btnCreateCq').hide();
        } else if (view === 'cuestionarios') {
            $.ajax({
                url: 'BE/casos.php',
                method: 'GET',
                data: { activo: 1 },
                dataType: 'json',
                success: function (res) {
                    if (res.success && res.caso && res.caso.id) {
                        $.ajax({
                            url: 'BE/cuestionarios.php',
                            method: 'GET',
                            data: { caso_id: res.caso.id },
                            dataType: 'json',
                            success: function (cqRes) {
                                if (cqRes.success && cqRes.cuestionario && cqRes.cuestionario.id) {
                                    window.location.href = 'cuestionario.php?id=' + cqRes.cuestionario.id + '&mode=contestar';
                                } else {
                                    loadCuestionariosList();
                                }
                            },
                            error: function () {
                                loadCuestionariosList();
                            }
                        });
                    } else {
                        loadCuestionariosList();
                    }
                },
                error: function () {
                    loadCuestionariosList();
                }
            });
            $('#btnCreateFolder').hide();
            $('#btnCreateCase').hide();
            $('#btnCreateCq').show();
        } else if (view === 'panel_medico') {
            window.location.href = 'panel_medico.php';
        }
    });

    function loadContent(parentId) {
        currentParentId = parentId;
        var $content = $('#contentArea');
        $content.html('<div class="loading-state">Cargando...</div>');

        if (parentId !== null) {
            $('#btnBack').show();
        } else {
            $('#btnBack').hide();
        }

        $.ajax({
            url: 'BE/carpetas.php',
            method: 'GET',
            data: { parent_id: parentId },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    renderContent(res.carpetas, res.casos, res.breadcrumb);
                } else {
                    $content.html('<div class="empty-state"><div class="empty-state-text">Error al cargar</div></div>');
                }
            },
            error: function () {
                $content.html('<div class="empty-state"><div class="empty-state-text">Error de conexi&oacute;n</div></div>');
            }
        });
    }

    function loadCuestionariosList() {
        var $content = $('#contentArea');
        $content.html('<div class="loading-state">Cargando cuestionarios...</div>');
        $('#btnBack').hide();

        $.ajax({
            url: 'BE/cuestionarios.php',
            method: 'GET',
            data: { all: 1 },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    renderCuestionariosList(res.cuestionarios || []);
                } else {
                    $content.html('<div class="empty-state"><div class="empty-state-text">Error al cargar</div></div>');
                }
            },
            error: function () {
                $content.html('<div class="empty-state"><div class="empty-state-text">Error de conexi&oacute;n</div></div>');
            }
        });
    }

    function renderCuestionariosList(cuestionarios) {
        var $content = $('#contentArea');
        var $bc = $('#breadcrumbBar');
        $bc.html('<span class="breadcrumb-item">Cuestionarios</span>');

        var html = '<div class="section-header">Cuestionarios</div>';

        if (!cuestionarios || cuestionarios.length === 0) {
            html += '<div class="empty-state"><div class="empty-state-text">No hay cuestionarios. Crea el primero.</div></div>';
            $content.html(html);
            return;
        }

        html += '<div class="questionnaire-list">';
        for (var i = 0; i < cuestionarios.length; i++) {
            var c = cuestionarios[i];
            html += '<div class="questionnaire-item">';
            html += '<div class="questionnaire-info">';
            html += '<div class="questionnaire-name">' + escapeHtml(c.nombre) + '</div>';
            html += '<div class="questionnaire-meta">' + (c.num_preguntas || 0) + ' pregunta(s)';
            if (c.caso_nombre) {
                html += ' &mdash; <span class="badge-linked">Caso: ' + escapeHtml(c.caso_nombre) + '</span>';
            } else {
                html += ' &mdash; <span class="badge-unlinked">Sin caso vinculado</span>';
            }
            html += '</div>';
            html += '</div>';
            html += '<div class="questionnaire-actions">';
            html += '<a href="cuestionario.php?id=' + c.id + '" class="btn-action btn-save-quiz" style="text-decoration:none;font-size:0.78rem;padding:5px 12px;">Abrir</a>';
            html += '<button class="btn-icon btn-icon-delete" data-delete-cuestionario="' + c.id + '" title="Eliminar">' + ICON_DELETE + '</button>';
            html += '</div>';
            html += '</div>';
        }
        html += '</div>';
        $content.html(html);

        $('[data-delete-cuestionario]').on('click', function () {
            var cqId = $(this).data('delete-cuestionario');
            if (confirm('¿Eliminar este cuestionario?')) {
                $.ajax({
                    url: 'BE/cuestionarios.php?id=' + cqId,
                    method: 'DELETE',
                    dataType: 'json',
                    success: function (res) {
                        if (res.success) {
                            loadCuestionariosList();
                        }
                    }
                });
            }
        });
    }

    function renderContent(carpetas, casos, breadcrumb) {
        var $content = $('#contentArea');
        var html = '';

        var $bc = $('#breadcrumbBar');
        $bc.html('<span class="breadcrumb-item" data-id="">Inicio</span>');
        if (breadcrumb && breadcrumb.length > 0) {
            for (var i = 0; i < breadcrumb.length; i++) {
                $bc.append('<span class="breadcrumb-sep">/</span>');
                if (i === breadcrumb.length - 1) {
                    $bc.append('<span class="breadcrumb-item">' + escapeHtml(breadcrumb[i].nombre) + '</span>');
                } else {
                    $bc.append('<span class="breadcrumb-item" data-id="' + breadcrumb[i].id + '">' + escapeHtml(breadcrumb[i].nombre) + '</span>');
                }
            }
        }

        $bc.find('.breadcrumb-item[data-id]').on('click', function () {
            var id = $(this).data('id');
            loadContent(id === '' ? null : parseInt(id));
        });

        if (carpetas.length === 0 && casos.length === 0) {
            html = '<div class="empty-state"><div class="empty-state-text">No hay elementos. Crea una carpeta o un caso.</div></div>';
            $content.html(html);
            return;
        }

        if (carpetas.length > 0) {
            html += '<div class="section-header">Carpetas</div>';
            html += '<div class="dashboard-grid">';
            for (var i = 0; i < carpetas.length; i++) {
                var f = carpetas[i];
                html += '<div class="folder-card" data-folder-id="' + f.id + '">';
                html += '<div class="folder-info">';
                html += '<div class="folder-name">' + escapeHtml(f.nombre) + '</div>';
                if (f.descripcion) html += '<div class="folder-desc">' + escapeHtml(f.descripcion) + '</div>';
                html += '<div class="folder-date">' + f.fecha + '</div>';
                html += '</div>';
                html += '<div class="folder-actions">';
                html += '<button class="btn-icon btn-icon-edit" data-edit-folder="' + f.id + '" data-name="' + escapeHtml(f.nombre) + '" data-desc="' + escapeHtml(f.descripcion || '') + '" title="Editar">' + ICON_EDIT + '</button>';
                html += '<button class="btn-icon btn-icon-delete" data-delete-folder="' + f.id + '" title="Eliminar">' + ICON_DELETE + '</button>';
                html += '</div></div>';
            }
            html += '</div>';
        }

        if (casos.length > 0) {
            if (carpetas.length > 0) html += '<div style="margin-top:24px;"></div>';
            html += '<div class="section-header">Casos</div>';
            html += '<div class="dashboard-grid">';
            for (var i = 0; i < casos.length; i++) {
                var c = casos[i];
                var isActive = c.visibilidad == 1;
                html += '<div class="case-card' + (isActive ? ' case-card-active' : '') + '">';
                html += '<div class="case-name">' + escapeHtml(c.nombre) + '</div>';
                html += '<div class="case-desc">' + escapeHtml(c.descripcion) + '</div>';
                html += '<div class="case-date">' + c.fecha + '</div>';
                html += '<div class="case-key-badge">Clave: <strong>' + escapeHtml(c.clave_acceso || 'N/A') + '</strong></div>';
                html += '<div class="case-status-badge ' + (isActive ? 'badge-active' : 'badge-inactive') + '">' + (isActive ? 'Activo' : 'Inactivo') + '</div>';
                html += '<div class="case-actions">';
                html += '<a href="detalle.php?id=' + c.id + '" class="btn-case-detail">Ver Detalle</a>';
                html += '<button class="btn-case-toggle" data-toggle-case="' + c.id + '" data-active="' + (isActive ? '1' : '0') + '" title="' + (isActive ? 'Desactivar' : 'Activar') + ' caso">' + (isActive ? 'Desactivar' : 'Activar') + '</button>';
                html += '<button class="btn-icon btn-icon-edit" data-edit-case="' + c.id + '" title="Editar" style="margin-left:auto;">' + ICON_EDIT + '</button>';
                html += '<button class="btn-icon btn-icon-delete" data-delete-case="' + c.id + '" title="Eliminar">' + ICON_DELETE + '</button>';
                html += '</div></div>';
            }
            html += '</div>';
        }

        $content.html(html);

        $('.folder-card').on('click', function (e) {
            if ($(e.target).closest('.btn-icon').length) return;
            var folderId = $(this).data('folder-id');
            loadContent(folderId);
        });

        $('[data-edit-folder]').on('click', function (e) {
            e.stopPropagation();
            editingFolderId = $(this).data('edit-folder');
            $('#modalFolderTitle').text('Editar Carpeta');
            $('#folderName').val($(this).data('name'));
            $('#folderDesc').val($(this).data('desc'));
            $('#folderFeedback').html('');
            $('#modalFolder').addClass('active');
        });

        $('[data-delete-folder]').on('click', function (e) {
            e.stopPropagation();
            deleteTarget = { type: 'folder', id: $(this).data('delete-folder') };
            $('#deleteMessage').text('¿Estás seguro de que deseas eliminar esta carpeta y todo su contenido?');
            $('#modalDelete').addClass('active');
        });

        $('[data-edit-case]').on('click', function (e) {
            e.stopPropagation();
            editingCaseId = $(this).data('edit-case');
            loadCaseForEditing(editingCaseId);
        });

        $('[data-delete-case]').on('click', function (e) {
            e.stopPropagation();
            deleteTarget = { type: 'case', id: $(this).data('delete-case') };
            $('#deleteMessage').text('¿Estás seguro de que deseas eliminar este caso?');
            $('#modalDelete').addClass('active');
        });

        $('[data-toggle-case]').on('click', function (e) {
            e.stopPropagation();
            var $btn = $(this);
            var caseId = $btn.data('toggle-case');
            var currentlyActive = $btn.data('active') === '1';
            var newVisibility = currentlyActive ? 0 : 1;

            $btn.prop('disabled', true).text('...');

            $.ajax({
                url: 'BE/casos.php',
                method: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ id: caseId, visibilidad: newVisibility, _method: 'PATCH' }),
                dataType: 'json',
                success: function (res) {
                    $btn.prop('disabled', false);
                    if (res.success) {
                        if (newVisibility === 1) {
                            window.location.href = 'panel_medico.php?caso_id=' + caseId;
                        } else {
                            loadContent(currentParentId);
                        }
                    } else {
                        loadContent(currentParentId);
                    }
                },
                error: function () {
                    $btn.prop('disabled', false);
                    loadContent(currentParentId);
                }
            });
        });
    }

    function loadCaseForEditing(caseId) {
        $.ajax({
            url: 'BE/casos.php',
            method: 'GET',
            data: { id: caseId },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    populateCaseModal(res.caso, res.paciente, res.signos, res.archivos, res.videos);
                }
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

    function renderPadecimientosList() {
        var $list = $('#padecimientosList');
        $list.empty();
        for (var i = 0; i < padecimientosList.length; i++) {
            var $chip = $('<span class="padecimiento-chip"></span>');
            $chip.text(padecimientosList[i]);
            var $remove = $('<button type="button" class="padecimiento-remove">&times;</button>');
            $remove.data('pad-idx', i);
            $chip.append($remove);
            $list.append($chip);
        }
        $('.padecimiento-remove').off('click').on('click', function () {
            var idx = $(this).data('pad-idx');
            padecimientosList.splice(idx, 1);
            renderPadecimientosList();
        });
    }

    $('#btnAddPadecimiento').on('click', function () {
        var val = $('#casePacPadecimientoInput').val().trim();
        if (val) {
            padecimientosList.push(val);
            $('#casePacPadecimientoInput').val('');
            renderPadecimientosList();
            $('#casePacPadecimientoInput').focus();
        }
    });

    $('#casePacPadecimientoInput').on('keypress', function (e) {
        if (e.which === 13) {
            e.preventDefault();
            $('#btnAddPadecimiento').click();
        }
    });

    function populateCaseModal(caso, paciente, signos, archivos, videos) {
        $('#modalCaseTitle').text('Editar Caso');
        $('#caseName').val(caso.nombre || '');
        $('#caseClave').val(caso.clave_acceso || '');
        $('#caseMotivo').val(caso.motivo_consulta || '');
        $('#caseDesc').val(caso.descripcion || '');

        if (paciente) {
            $('#casePacNombre').val(paciente.nombre || '');
            $('#casePacSexo').val(paciente.sexo || '');
            $('#casePacEdad').val(paciente.edad || '');
            $('#casePacPeso').val(paciente.peso || '');
            $('#casePacAltura').val(paciente.altura || '');
            $('#casePacEnfermedades').val(paciente.enfermedades || '');
            $('#casePacTel').val(paciente.telefono || '');
            $('#casePacCorreo').val(paciente.correo_paciente || '');
            $('#casePacEmergNombre').val(paciente.contacto_emergencia_nombre || '');
            $('#casePacEmergTel').val(paciente.contacto_emergencia_telefono || '');
            padecimientosList = parsePadecimientos(paciente.padecimiento || '');
            renderPadecimientosList();
            calcularIMC();
        } else {
            clearCasePatientFields();
        }

        if (signos) {
            $('#caseSFR').val(signos.FR || '');
            $('#caseSFC').val(signos.FC || '');
            $('#caseSTA').val(signos.TA || '');
            $('#caseSTemp').val(signos.Temperatura || '');
            $('#caseSSAT').val(signos.SAT || '');
            $('#caseSGlucosa').val(signos.glucosa || '');
            $('#caseSRitmo').val(signos.ritmo || 'sinusal_normal');
        } else {
            $('#caseSFR').val('');
            $('#caseSFC').val('');
            $('#caseSTA').val('');
            $('#caseSTemp').val('');
            $('#caseSSAT').val('');
            $('#caseSGlucosa').val('');
            $('#caseSRitmo').val('sinusal_normal');
        }

        $('#caseNotasClinicas').val(caso.notas_clinicas || '');

        // Cargar estudios y maniobras
        estudiosList = archivos || [];
        renderEstudiosList();
        maniobrasList = videos || [];
        renderManiobrasList();

        $('#caseFeedback').html('');
        $('#modalCase').addClass('active');
    }

    function clearCasePatientFields() {
        $('#casePacNombre').val('');
        $('#casePacSexo').val('');
        $('#casePacEdad').val('');
        $('#casePacPeso').val('');
        $('#casePacAltura').val('');
        $('#casePacIMC').val('');
        padecimientosList = [];
        renderPadecimientosList();
        $('#casePacEnfermedades').val('');
        $('#casePacTel').val('');
        $('#casePacCorreo').val('');
        $('#casePacEmergNombre').val('');
        $('#casePacEmergTel').val('');
        estudiosList = [];
        renderEstudiosList();
        maniobrasList = [];
        renderManiobrasList();
    }

    function calcularIMC() {
        var peso = parseFloat($('#casePacPeso').val()) || 0;
        var alturaVal = parseFloat($('#casePacAltura').val()) || 0;
        if (peso > 0 && alturaVal > 0) {
            var alturaM = alturaVal < 3 ? alturaVal : alturaVal / 100;
            var imc = (peso / (alturaM * alturaM)).toFixed(2);
            $('#casePacIMC').val(imc);
        } else {
            $('#casePacIMC').val('');
        }
    }

    $('#casePacPeso, #casePacAltura').on('input', calcularIMC);

    // Manejo de archivos de estudios
    $('#caseEstudioFile').on('change', function (e) {
        var files = e.target.files;
        var $btn = $(this);
        $btn.prop('disabled', true);

        var uploadCount = 0;
        for (var i = 0; i < files.length; i++) {
            var formData = new FormData();
            formData.append('file', files[i]);
            formData.append('tipo', 'estudio');

            $.ajax({
                url: 'BE/upload.php',
                method: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                dataType: 'json',
                success: function (res) {
                    if (res.success) {
                        estudiosList.push({
                            nombre: res.nombre,
                            ruta: res.ruta
                        });
                        renderEstudiosList();
                    }
                    uploadCount++;
                    if (uploadCount === files.length) {
                        $btn.prop('disabled', false);
                    }
                },
                error: function () {
                    uploadCount++;
                    if (uploadCount === files.length) {
                        $btn.prop('disabled', false);
                    }
                }
            });
        }
        $(this).val('');
    });

    function renderEstudiosList() {
        var $list = $('#estudiosList');
        $list.empty();
        for (var i = 0; i < estudiosList.length; i++) {
            var $item = $('<div class="archivo-item"></div>');
            $item.html('<span class="archivo-nombre">' + escapeHtml(estudiosList[i].nombre) + '</span><button class="btn-icon btn-icon-delete" data-remove-estudio="' + i + '">' + ICON_DELETE + '</button>');
            $list.append($item);
        }
        $('[data-remove-estudio]').on('click', function () {
            var idx = $(this).data('remove-estudio');
            estudiosList.splice(idx, 1);
            renderEstudiosList();
        });
    }

    // Manejo de videos de maniobras
    $('#caseManiobraFile').on('change', function (e) {
        var files = e.target.files;
        var $btn = $(this);
        $btn.prop('disabled', true);

        var uploadCount = 0;
        for (var i = 0; i < files.length; i++) {
            var formData = new FormData();
            formData.append('file', files[i]);
            formData.append('tipo', 'maniobra');

            $.ajax({
                url: 'BE/upload.php',
                method: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                dataType: 'json',
                success: function (res) {
                    if (res.success) {
                        maniobrasList.push({
                            nombre: res.nombre,
                            ruta: res.ruta
                        });
                        renderManiobrasList();
                    }
                    uploadCount++;
                    if (uploadCount === files.length) {
                        $btn.prop('disabled', false);
                    }
                },
                error: function () {
                    uploadCount++;
                    if (uploadCount === files.length) {
                        $btn.prop('disabled', false);
                    }
                }
            });
        }
        $(this).val('');
    });

    function renderManiobrasList() {
        var $list = $('#maniobrasList');
        $list.empty();
        for (var i = 0; i < maniobrasList.length; i++) {
            var $item = $('<div class="video-item"></div>');
            $item.html('<span class="video-nombre">' + escapeHtml(maniobrasList[i].nombre) + '</span><button class="btn-icon btn-icon-delete" data-remove-maniobra="' + i + '">' + ICON_DELETE + '</button>');
            $list.append($item);
        }
        $('[data-remove-maniobra]').on('click', function () {
            var idx = $(this).data('remove-maniobra');
            maniobrasList.splice(idx, 1);
            renderManiobrasList();
        });
    }

    $('#btnCreateFolder').on('click', function () {
        editingFolderId = null;
        $('#modalFolderTitle').text('Nueva Carpeta');
        $('#folderName').val('');
        $('#folderDesc').val('');
        $('#folderFeedback').html('');
        $('#modalFolder').addClass('active');
    });

    $('#btnCreateCase').on('click', function () {
        editingCaseId = null;
        $('#modalCaseTitle').text('Nuevo Caso');
        $('#caseName').val('');
        $('#caseClave').val('');
        $('#caseMotivo').val('');
        $('#caseDesc').val('');
        clearCasePatientFields();
        $('#caseSFR').val('');
        $('#caseSFC').val('');
        $('#caseSTA').val('');
        $('#caseSTemp').val('');
        $('#caseSSAT').val('');
        $('#caseSGlucosa').val('');
        $('#caseSRitmo').val('sinusal_normal');
        $('#caseNotasClinicas').val('');
        $('#caseFeedback').html('');
        $('#modalCase').addClass('active');
    });

    $('#btnCreateCq').on('click', function () {
        window.location.href = 'cuestionario.php';
    });

    $('#modalFolderSave').on('click', function () {
        var nombre = $('#folderName').val().trim();
        var descripcion = $('#folderDesc').val().trim();
        var $feedback = $('#folderFeedback');

        if (!nombre) {
            $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">El nombre es requerido</div>');
            return;
        }

        var payload = { nombre: nombre, descripcion: descripcion };
        var method = 'POST';
        var url = 'BE/carpetas.php';

        if (editingFolderId) {
            method = 'PUT';
            payload.id = editingFolderId;
        } else {
            payload.id_padre = currentParentId;
        }

        $.ajax({
            url: url,
            method: method,
            contentType: 'application/json',
            data: JSON.stringify(payload),
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    $('#modalFolder').removeClass('active');
                    loadContent(currentParentId);
                } else {
                    $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">' + res.message + '</div>');
                }
            },
            error: function () {
                $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">Error de conexi&oacute;n</div>');
            }
        });
    });

    $('#modalCaseSave').on('click', function () {
        var nombre = $('#caseName').val().trim();
        var clave = $('#caseClave').val().trim();
        var motivo = $('#caseMotivo').val().trim();
        var descripcion = $('#caseDesc').val().trim();
        var $feedback = $('#caseFeedback');

        if (!nombre || !descripcion) {
            $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">Nombre y descripción son requeridos</div>');
            return;
        }

        if (!clave) {
            $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">La clave de acceso es requerida</div>');
            return;
        }

        var payload = {
            nombre: nombre,
            clave_acceso: clave,
            motivo_consulta: motivo,
            descripcion: descripcion,
            notas_clinicas: $('#caseNotasClinicas').val().trim(),
            estudios: estudiosList,
            maniobras: maniobrasList,
            paciente: {
                nombre: $('#casePacNombre').val().trim(),
                sexo: $('#casePacSexo').val(),
                edad: parseInt($('#casePacEdad').val()) || 0,
                peso: parseFloat($('#casePacPeso').val()) || 0,
                altura: parseFloat($('#casePacAltura').val()) || 0,
                padecimiento: JSON.stringify(padecimientosList),
                enfermedades: $('#casePacEnfermedades').val().trim(),
                telefono: $('#casePacTel').val().trim(),
                correo_paciente: $('#casePacCorreo').val().trim(),
                contacto_emergencia_nombre: $('#casePacEmergNombre').val().trim(),
                contacto_emergencia_telefono: $('#casePacEmergTel').val().trim()
            },
            signos: {
                FR: parseInt($('#caseSFR').val()) || 0,
                FC: parseInt($('#caseSFC').val()) || 0,
                TA: $('#caseSTA').val().trim(),
                Temperatura: parseFloat($('#caseSTemp').val()) || 0,
                SAT: parseInt($('#caseSSAT').val()) || 0,
                glucosa: parseInt($('#caseSGlucosa').val()) || 0,
                ritmo: $('#caseSRitmo').val()
            }
        };

        var method = 'POST';
        var url = 'BE/casos.php';

        if (editingCaseId) {
            method = 'PUT';
            payload.id = editingCaseId;
        } else {
            payload.id_carpeta = currentParentId;
        }

        $.ajax({
            url: url,
            method: method,
            contentType: 'application/json',
            data: JSON.stringify(payload),
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    $('#modalCase').removeClass('active');
                    loadContent(currentParentId);
                } else {
                    $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">' + res.message + '</div>');
                }
            },
            error: function () {
                $feedback.html('<div style="color:#dc3545;font-size:0.85rem;margin-top:8px;">Error de conexi&oacute;n</div>');
            }
        });
    });

    $('#modalDeleteConfirm').on('click', function () {
        if (!deleteTarget) return;

        var url = '';
        if (deleteTarget.type === 'folder') {
            url = 'BE/carpetas.php?id=' + deleteTarget.id;
        } else {
            url = 'BE/casos.php?id=' + deleteTarget.id;
        }

        $.ajax({
            url: url,
            method: 'DELETE',
            dataType: 'json',
            success: function (res) {
                $('#modalDelete').removeClass('active');
                if (res.success) {
                    loadContent(currentParentId);
                }
            }
        });
    });

    $('.modal-close, .btn-cancel').on('click', function () {
        $(this).closest('.modal-overlay').removeClass('active');
    });

    $('#modalFolderCancel').on('click', function () {
        $('#modalFolder').removeClass('active');
    });

    $('#modalCaseCancel').on('click', function () {
        $('#modalCase').removeClass('active');
    });

    $('#modalDeleteCancel').on('click', function () {
        $('#modalDelete').removeClass('active');
    });

    $('.modal-overlay').on('click', function (e) {
        if (e.target === this) {
            $(this).removeClass('active');
        }
    });

    function escapeHtml(text) {
        if (!text) return '';
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    loadContent(null);
});
