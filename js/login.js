$(document).ready(function () {
    $('#togglePass').on('click', function () {
        var input = $('#contrasena');
        if (input.attr('type') === 'password') {
            input.attr('type', 'text');
            $(this).text('Ocultar');
        } else {
            input.attr('type', 'password');
            $(this).text('Mostrar');
        }
    });

    $('#loginForm').on('submit', function (e) {
        e.preventDefault();

        var correo = $('#correo').val().trim();
        var contrasena = $('#contrasena').val();
        var $btn = $('#btnLogin');
        var $error = $('#loginError');

        $error.hide();
        $btn.prop('disabled', true);
        $btn.find('.btn-text').hide();
        $btn.find('.btn-loading').show();

        $.ajax({
            url: 'BE/login.php',
            method: 'POST',
            data: { correo: correo, contrasena: contrasena },
            dataType: 'json',
            success: function (res) {
                if (res.success) {
                    window.location.href = 'dashboard.php';
                } else {
                    $error.text(res.message || 'Error al iniciar sesión').show();
                    $btn.prop('disabled', false);
                    $btn.find('.btn-text').show();
                    $btn.find('.btn-loading').hide();
                }
            },
            error: function () {
                $error.text('Error de conexión. Intenta de nuevo.').show();
                $btn.prop('disabled', false);
                $btn.find('.btn-text').show();
                $btn.find('.btn-loading').hide();
            }
        });
    });
});
