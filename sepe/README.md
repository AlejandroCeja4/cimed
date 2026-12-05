# SEPE - Sistema de Predicción de Enfermedades

SEPE es un sistema web que permite analizar la relación entre los síntomas de un paciente y diferentes enfermedades, tomando en cuenta su edad y sexo.

El sistema compara los síntomas seleccionados con los registros de la base de datos y genera una lista de enfermedades ordenadas según su puntuación de coincidencia.

## Funcionalidades

- Evaluación de síntomas según la edad y sexo del paciente.
- Búsqueda y selección de síntomas por categorías.
- Consulta de 40 patologías y 111 síntomas.
- Cálculo de puntuaciones mediante pesos y factores de ajuste.
- Justificación individual de hasta cinco patologías mejor puntuadas, con síntomas coincidentes, pesos y ajustes del perfil.
- Alertas ante síntomas que pueden requerir atención médica urgente.
- Consulta de referencias médicas.
- Impresión y exportación de resultados a PDF desde el navegador.

## Tecnologías utilizadas

- HTML
- CSS
- JavaScript
- PHP
- MySQL

## Instalación

1. Descargar o clonar el repositorio.
2. Colocar la carpeta del proyecto dentro de `htdocs` de XAMPP.
3. Iniciar Apache y MySQL.
4. Importar `sepe.sql` desde phpMyAdmin para una instalación nueva.
5. Si es necesario, copiar `config.local.example.php` como `config.local.php` y configurar las credenciales de la base de datos.
6. Abrir `http://localhost/SEPE/` (si la carpeta se llama SEPE).

Si ya existe una instalación, respaldar la base de datos y utilizar `actualizar_bd.sql` en lugar de `sepe.sql`. El archivo `sepe.sql` elimina las tablas existentes del sistema.

## Desarrolladoras

- América Yamileth Martínez López
- Dariana Agúndez Castillo

Ingeniería en Software y Tecnologías Emergentes  
Facultad de Ciencias de la Ingeniería y Tecnología (FCITEC)  
Universidad Autónoma de Baja California (UABC)

---

SEPE no sustituye una consulta médica. Las puntuaciones y los factores utilizados son experimentales, no están validados clínicamente y no representan probabilidades de padecer una enfermedad.
