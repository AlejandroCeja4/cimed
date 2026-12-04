<?php
session_start();
if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true) {
    header('Location: dashboard.php');
    exit;
}
$mode = isset($_GET['mode']) ? $_GET['mode'] : 'student';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CIMED 2.0</title>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Poppins', sans-serif;
            background: #0a0a0f;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
        }
        .access-container {
            background: #141428;
            padding: 48px 40px;
            border-radius: 20px;
            width: 100%;
            max-width: 420px;
            box-shadow: 0 8px 40px rgba(0, 0, 0, 0.4);
        }
        .access-brand {
            text-align: center;
            margin-bottom: 32px;
        }
        .access-brand h1 {
            font-size: 2.4rem;
            font-weight: 700;
            color: #fff;
        }
        .access-brand h1 span {
            color: #4a6aff;
        }
        .access-brand p {
            color: #8888aa;
            font-size: 0.9rem;
            margin-top: 8px;
        }
        .form-group {
            margin-bottom: 20px;
        }
        .form-label {
            display: block;
            font-size: 0.85rem;
            font-weight: 500;
            color: #aaa;
            margin-bottom: 8px;
        }
        .form-input {
            width: 100%;
            padding: 14px 16px;
            background: #0a0a0f;
            border: 1.5px solid #2a2a4a;
            border-radius: 10px;
            color: #fff;
            font-size: 1rem;
            font-family: 'Poppins', sans-serif;
            outline: none;
            transition: border-color 0.2s;
        }
        .form-input:focus {
            border-color: #4a6aff;
        }
        .form-input::placeholder {
            color: #555;
        }
        .btn-primary {
            width: 100%;
            padding: 16px;
            background: #4a6aff;
            color: #fff;
            border: none;
            border-radius: 10px;
            font-size: 1rem;
            font-weight: 600;
            font-family: 'Poppins', sans-serif;
            cursor: pointer;
            transition: background 0.2s, transform 0.15s;
            text-decoration: none;
            display: block;
            text-align: center;
        }
        .btn-primary:hover {
            background: #3a5aef;
            transform: translateY(-1px);
        }
        .btn-primary:disabled {
            background: #555;
            cursor: not-allowed;
            transform: none;
        }
        .btn-link {
            display: block;
            text-align: center;
            margin-top: 20px;
            color: #8888aa;
            text-decoration: none;
            font-size: 0.9rem;
            transition: color 0.2s;
        }
        .btn-link:hover {
            color: #4a6aff;
        }
        .error-msg {
            background: rgba(220, 53, 69, 0.15);
            color: #ff6b6b;
            padding: 12px 14px;
            border-radius: 10px;
            font-size: 0.85rem;
            margin-bottom: 20px;
            display: none;
            border: 1px solid rgba(220, 53, 69, 0.3);
        }
        .view { display: none; }
        .view.active { display: block; }

        .password-wrapper {
            position: relative;
            display: flex;
            align-items: center;
        }
        .password-wrapper .form-input {
            padding-right: 70px;
        }
        .btn-toggle-pass {
            position: absolute;
            right: 12px;
            background: none;
            border: none;
            color: #4a6aff;
            font-size: 0.8rem;
            font-weight: 500;
            cursor: pointer;
            font-family: 'Poppins', sans-serif;
        }
        .btn-toggle-pass:hover {
            color: #3a5aef;
        }
    </style>
</head>
<body>
    <div class="access-container">
        <!-- Vista Estudiante -->
        <div class="view <?php echo $mode === 'student' ? 'active' : ''; ?>" id="studentView">
            <div class="access-brand">
                <h1>CI<span>MED</span></h1>
                <p>Acceso al Simulador Clínico</p>
            </div>

            <div class="error-msg" id="studentError"></div>

            <form id="studentForm">
                <div class="form-group">
                    <label class="form-label">Clave de Acceso del Caso</label>
                    <input type="text" id="accessKey" class="form-input" placeholder="Ingresa la clave del caso" required />
                </div>

                <button type="submit" class="btn-primary" id="btnStudentAccess">Acceder al Simulador</button>
            </form>

            <a href="index.php?mode=admin" class="btn-link">Acceso de Administrador</a>
        </div>

        <!-- Vista Admin -->
        <div class="view <?php echo $mode === 'admin' ? 'active' : ''; ?>" id="adminView">
            <div class="access-brand">
                <h1>CI<span>MED</span></h1>
                <p>Panel de Administración</p>
            </div>

            <div class="error-msg" id="adminError"></div>

            <form id="adminForm">
                <div class="form-group">
                    <label class="form-label">Correo electrónico</label>
                    <input type="email" id="correo" class="form-input" placeholder="correo@ejemplo.com" required />
                </div>

                <div class="form-group">
                    <label class="form-label">Contraseña</label>
                    <div class="password-wrapper">
                        <input type="password" id="contrasena" class="form-input" placeholder="Ingresa tu contraseña" required />
                        <button type="button" class="btn-toggle-pass" id="togglePass">Mostrar</button>
                    </div>
                </div>

                <button type="submit" class="btn-primary" id="btnAdminLogin">Iniciar Sesión</button>
            </form>

            <a href="index.php" class="btn-link">← Acceso de Estudiante</a>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script>
        $(document).ready(function () {
            // Toggle password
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

            // Student form
            $('#studentForm').on('submit', function (e) {
                e.preventDefault();
                var clave = $('#accessKey').val().trim();
                var $btn = $('#btnStudentAccess');
                var $error = $('#studentError');

                if (!clave) {
                    $error.text('Ingresa una clave de acceso').show();
                    return;
                }

                $btn.prop('disabled', true).text('Verificando...');
                $error.hide();

                $.ajax({
                    url: 'BE/acceso.php',
                    method: 'POST',
                    data: { clave: clave },
                    dataType: 'json',
                    success: function (res) {
                        if (res.success) {
                            window.location.href = 'simulador.php';
                        } else {
                            $error.text(res.message || 'Clave inválida').show();
                            $btn.prop('disabled', false).text('Acceder al Simulador');
                        }
                    },
                    error: function () {
                        $error.text('Error de conexión').show();
                        $btn.prop('disabled', false).text('Acceder al Simulador');
                    }
                });
            });

            // Admin form
            $('#adminForm').on('submit', function (e) {
                e.preventDefault();
                var correo = $('#correo').val().trim();
                var contrasena = $('#contrasena').val();
                var $btn = $('#btnAdminLogin');
                var $error = $('#adminError');

                $error.hide();
                $btn.prop('disabled', true).text('Cargando...');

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
                            $btn.prop('disabled', false).text('Iniciar Sesión');
                        }
                    },
                    error: function () {
                        $error.text('Error de conexión').show();
                        $btn.prop('disabled', false).text('Iniciar Sesión');
                    }
                });
            });
        });
    </script>
</body>
</html>
