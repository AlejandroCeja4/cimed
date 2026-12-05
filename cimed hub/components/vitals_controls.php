<!-- ── Signos vitales con sliders (ordenados igual que el Monitor) ── -->
<div class="vitals-sliders-section">
    <h6 class="vitals-section-heading">
        <i class="bi bi-activity me-1"></i> Signos Vitales (actualizan en tiempo real)
    </h6>

    <!-- 1. FC (HR / Pulse — 1º en el Monitor) -->
    <div class="vital-slider-row">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-heart-pulse me-1" style="color:#198754"></i>
                1. Frecuencia Cardíaca <small class="vital-sub-lbl">(HR / Pulse)</small>
            </label>
            <span class="vital-badge normal" id="fc-badge">
                <span id="fc-display">75</span> bpm
            </span>
        </div>
        <input type="range" class="vital-range" id="patientFc" min="0" max="250" step="1" value="75">
        <div class="vital-range-limits">
            <span>0</span><span class="vital-normal-txt">Normal: 60–100</span><span>250</span>
        </div>
    </div>

    <!-- 2. SAT (SpO2 / Pleth — 2º en el Monitor) -->
    <div class="vital-slider-row">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-moisture me-1" style="color:#0dcaf0"></i>
                2. Saturación de Oxígeno <small class="vital-sub-lbl">(SpO₂ / Pleth)</small>
            </label>
            <span class="vital-badge normal" id="sat-badge">
                <span id="sat-display">98</span> %
            </span>
        </div>
        <input type="range" class="vital-range" id="patientSat" min="0" max="100" step="1" value="98">
        <div class="vital-range-limits">
            <span>0%</span><span class="vital-normal-txt">Normal: 95–100%</span><span>100%</span>
        </div>
    </div>

    <!-- 3. CO2 (Capnografía — 3º en el Monitor) -->
    <div class="vital-slider-row">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-cloud-haze2 me-1" style="color:#d4a017"></i>
                3. Capnografía <small class="vital-sub-lbl">(CO₂ / Capno)</small>
            </label>
            <span class="vital-badge normal" id="co2-badge">
                <span id="co2-display">38</span> mmHg
            </span>
        </div>
        <input type="range" class="vital-range" id="patientCo2" min="0" max="100" step="1" value="38">
        <div class="vital-range-limits">
            <span>0</span><span class="vital-normal-txt">Normal: 35–45 mmHg</span><span>100</span>
        </div>
    </div>

    <!-- 4. FR (RR / Resp — 4º en el Monitor) -->
    <div class="vital-slider-row">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-lungs me-1" style="color:#17a2b8"></i>
                4. Frecuencia Respiratoria <small class="vital-sub-lbl">(RR / Resp)</small>
            </label>
            <span class="vital-badge normal" id="fr-badge">
                <span id="fr-display">16</span> rpm
            </span>
        </div>
        <input type="range" class="vital-range" id="patientFr" min="0" max="60" step="1" value="16">
        <div class="vital-range-limits">
            <span>0</span><span class="vital-normal-txt">Normal: 12–20</span><span>60</span>
        </div>
    </div>

    <!-- 5. TA (NBP — Barra inferior morada en el Monitor) -->
    <div class="vital-slider-row">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-droplet-half me-1" style="color:#6f42c1"></i>
                5. Tensión Arterial <small class="vital-sub-lbl">(NBP)</small>
            </label>
            <span class="vital-badge normal" id="ta-badge">
                <span id="ta-sis-display">120</span>/<span id="ta-dia-display">80</span> mmHg
            </span>
        </div>
        <div class="vital-ta-row">
            <small class="vital-ta-sub">Sistólica</small>
            <input type="range" class="vital-range" id="patientTaSis" min="0" max="220" step="1" value="120">
        </div>
        <div class="vital-ta-row">
            <small class="vital-ta-sub">Diastólica</small>
            <input type="range" class="vital-range" id="patientTaDia" min="0" max="140" step="1" value="80">
        </div>
        <input type="hidden" id="patientTa" value="120/80">
        <div class="vital-range-limits">
            <span>0/0 (Paro)</span><span class="vital-normal-txt">Normal: &lt;120/80</span><span>220/140</span>
        </div>
    </div>

    <!-- 6. Temperatura (Temp — Columna derecha en el Monitor) -->
    <div class="vital-slider-row" style="margin-bottom:6px;">
        <div class="vital-slider-top">
            <label class="vital-slider-label">
                <i class="bi bi-thermometer-half me-1" style="color:#20c997"></i>
                6. Temperatura <small class="vital-sub-lbl">(Temp °C)</small>
            </label>
            <span class="vital-badge normal" id="temp-badge">
                <span id="temp-display">37.0</span> °C
            </span>
        </div>
        <input type="range" class="vital-range" id="patientTemp" min="34" max="43" step="0.1" value="37.0">
        <div class="vital-range-limits">
            <span>34°C</span><span class="vital-normal-txt">Normal: 36.1–37.2</span><span>43°C</span>
        </div>
    </div>

    <!-- Indicador de estado en tiempo real -->
    <div id="realtime-status" class="realtime-status">
        <i class="bi bi-circle-fill me-1" style="color:#ccc;font-size:0.6rem;"></i>
        Mueve un slider para guardar en tiempo real
    </div>
</div>

<!-- ── Ritmos cardíacos ── -->
<div class="rhythm-presets-section">
    <h6 class="rhythm-section-heading">
        <i class="bi bi-activity me-1"></i> Ritmos Cardíacos
    </h6>
    <div class="rhythm-btn-group" id="rhythm-btn-group">
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-sinusal" data-rhythm="sinusal"
            style="background:#e8f5e9;color:#198754;border-color:#198754;">
            ♡ Ritmo Sinusal
        </button>
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-taquicardia" data-rhythm="taquicardia"
            style="background:#fff8e1;color:#fd7e14;border-color:#fd7e14;">
            ⚡ Taquicardia
        </button>
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-asistole" data-rhythm="asistole"
            style="background:#fdecea;color:#dc3545;border-color:#dc3545;">
            ✕ Asistole
        </button>
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-fv" data-rhythm="fv"
            style="background:#fdecea;color:#dc3545;border-color:#dc3545;">
            〜 Fibrilación Ventricular
        </button>
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-st_depresion" data-rhythm="st_depresion"
            style="background:#fff3e0;color:#e65100;border-color:#e65100;">
            ↓ ST Depresión
        </button>
        <button type="button" class="btn-rhythm-admin" id="adm-rhythm-st_elevacion" data-rhythm="st_elevacion"
            style="background:#ffebee;color:#c62828;border-color:#c62828;">
            ↑ ST Elevación
        </button>
    </div>
    <div id="rhythm-feedback" class="rhythm-feedback"></div>
</div>
