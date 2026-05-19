// ==UserScript==
// @name         Auto Encuesta Docente - SII TecNM
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Llena automaticamente la evaluacion docente del SII TecNM. Detecta cualquier cantidad de maestros y avanza pregunta por pregunta hasta terminar.
// @author       neri
// @match        http://sii.cdjuarez.tecnm.mx/*encuesta*
// @match        https://sii.cdjuarez.tecnm.mx/*encuesta*
// @match        http://*.tecnm.mx/*encuesta*
// @match        https://*.tecnm.mx/*encuesta*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // ============================================================
    // CONFIGURACION
    // ============================================================
    var DELAY_ANTES_DE_AVANZAR = 800; // ms de espera antes de dar clic en siguiente
    var DEBUG = true;

    function log(msg) {
        if (DEBUG) console.log('[Auto Encuesta] ' + msg);
    }

    // ============================================================
    // FUNCIONES AUXILIARES
    // ============================================================
    function guardarEstado(activo, calif) {
        sessionStorage.setItem('autoEncuestaActivo', activo ? '1' : '0');
        if (calif !== undefined && calif !== null) {
            sessionStorage.setItem('autoEncuestaCalif', calif);
        }
    }

    function obtenerEstado() {
        return {
            activo: sessionStorage.getItem('autoEncuestaActivo') === '1',
            calif: sessionStorage.getItem('autoEncuestaCalif') || '5'
        };
    }

    function detenerAuto() {
        guardarEstado(false);
        log('Modo automatico detenido.');
    }

    function llenarPregunta(calif) {
        var radios = document.querySelectorAll('input[type="radio"]');
        if (radios.length === 0) {
            log('No se encontraron radio buttons. Probablemente la encuesta termino.');
            return { llenadas: 0, total: 0, hayRadios: false };
        }

        var groups = {};
        radios.forEach(function(r) {
            if (!groups[r.name]) groups[r.name] = [];
            groups[r.name].push(r);
        });

        var count = 0;
        for (var name in groups) {
            var group = groups[name];
            var encontrado = false;
            for (var i = 0; i < group.length; i++) {
                if (group[i].value === calif) {
                    group[i].checked = true;
                    encontrado = true;
                    count++;
                    break;
                }
            }
            if (!encontrado && group.length > 0) {
                group[group.length - 1].checked = true;
                count++;
            }
        }

        return { llenadas: count, total: Object.keys(groups).length, hayRadios: true };
    }

    function obtenerNumeroPregunta() {
        var h4 = document.querySelector('h4');
        if (h4) {
            var m = h4.textContent.match(/(\d+)/);
            if (m) return parseInt(m[1], 10);
        }
        var preguntaAct = document.querySelector('input[name="pregunta_act"]');
        if (preguntaAct) return parseInt(preguntaAct.value, 10);
        return null;
    }

    function clicSiguientePregunta() {
        // Buscar el boton "Siguiente Pregunta" de varias formas
        var btn = document.querySelector('input[type="button"][value*="Siguiente"]') ||
                  document.querySelector('button[value*="Siguiente"]') ||
                  document.querySelector('input[type="button"][onclick*="verificar"]') ||
                  document.querySelector('input[type="button"][onclick*="encuesta"]');

        if (btn) {
            log('Dando clic en: ' + btn.value);
            btn.click();
            return true;
        }

        // Si no hay boton visible, intentar hacer submit al formulario
        var form = document.getElementById('cuestionario');
        if (form) {
            log('No encontre boton, intentando submit del formulario...');
            form.method = 'POST';
            form.action = 'encuesta01.php';
            form.submit();
            return true;
        }

        return false;
    }

    function estaEncuestaTerminada() {
        // Si no hay radio buttons ni formulario de encuesta, probablemente ya termino
        var form = document.getElementById('cuestionario');
        var radios = document.querySelectorAll('input[type="radio"]');
        if (!form && radios.length === 0) return true;

        // Si aparece algun mensaje de gracias o confirmacion
        var bodyText = document.body.innerText || document.body.textContent;
        if (/gracias|finalizado|concluido|terminado|encuesta completada/i.test(bodyText)) {
            return true;
        }

        return false;
    }

    // ============================================================
    // MODO AUTOMATICO
    // ============================================================
    function ejecutarPasoAutomatico(estado) {
        var calif = estado.calif;
        var numPreg = obtenerNumeroPregunta();

        log('Ejecutando paso automatico. Pregunta: ' + numPreg + ', Calificacion: ' + calif);

        if (estaEncuestaTerminada()) {
            alert('[FIN] ¡Encuesta finalizada!\n\nSe han respondido todas las preguntas automaticamente.');
            detenerAuto();
            actualizarPanel();
            return;
        }

        var resultado = llenarPregunta(calif);

        if (!resultado.hayRadios) {
            log('No hay radio buttons. Terminando...');
            alert('[FIN] ¡Encuesta finalizada!\n\nNo hay mas preguntas por responder.');
            detenerAuto();
            actualizarPanel();
            return;
        }

        log('Pregunta ' + numPreg + ': ' + resultado.llenadas + '/' + resultado.total + ' respuestas marcadas.');

        // Esperar un momento y avanzar
        setTimeout(function() {
            var avanzo = clicSiguientePregunta();
            if (!avanzo) {
                log('No se pudo avanzar a la siguiente pregunta. Puede ser la ultima.');
                // Si no hay boton de siguiente y ya llenamos, probablemente terminamos
                setTimeout(function() {
                    if (estaEncuestaTerminada() || document.querySelectorAll('input[type="radio"]').length === 0) {
                        alert('[FIN] ¡Encuesta completada exitosamente!');
                        detenerAuto();
                    }
                    actualizarPanel();
                }, 1500);
            }
            // Si avanzo, la pagina se recargara y el script se ejecutara de nuevo
        }, DELAY_ANTES_DE_AVANZAR);
    }

    // ============================================================
    // PANEL DE CONTROL
    // ============================================================
    function crearPanel() {
        var panelExistente = document.getElementById('autoEncuestaPanel');
        if (panelExistente) panelExistente.remove();

        var estado = obtenerEstado();
        var numPreg = obtenerNumeroPregunta();

        var panel = document.createElement('div');
        panel.id = 'autoEncuestaPanel';
        panel.innerHTML = `
            <div id="autoPanelInner" style="
                position: fixed;
                top: 10px;
                right: 10px;
                z-index: 99999;
                background: #014E82;
                color: white;
                padding: 15px;
                border-radius: 8px;
                box-shadow: 0 4px 15px rgba(0,0,0,0.3);
                font-family: Arial, sans-serif;
                min-width: 230px;
                max-width: 290px;
                transition: opacity 0.3s;
            ">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <h3 style="margin:0;font-size:16px;">[AUTO] Auto Encuesta</h3>
                    <span id="autoPregNum" style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:10px;font-size:12px;">Preg: ${numPreg || '?'}</span>
                </div>

                <div style="margin-bottom: 10px;">
                    <label style="display: block; margin-bottom: 3px; font-size: 13px;">Calificacion:</label>
                    <select id="autoCalif" style="
                        width: 100%;
                        padding: 6px;
                        border-radius: 3px;
                        border: none;
                        font-size: 13px;
                        color: #333;
                    " ${estado.activo ? 'disabled' : ''}>
                        <option value="5" ${estado.calif === '5' ? 'selected' : ''}>5 - Totalmente de acuerdo</option>
                        <option value="4" ${estado.calif === '4' ? 'selected' : ''}>4 - De acuerdo</option>
                        <option value="3" ${estado.calif === '3' ? 'selected' : ''}>3 - Indiferente</option>
                        <option value="2" ${estado.calif === '2' ? 'selected' : ''}>2 - En desacuerdo</option>
                        <option value="1" ${estado.calif === '1' ? 'selected' : ''}>1 - Altamente en desacuerdo</option>
                    </select>
                </div>

                <div id="modoManual" style="display: ${estado.activo ? 'none' : 'block'};">
                    <button id="btnLlenarSolo" style="
                        width: 100%;
                        padding: 8px;
                        background: #17a2b8;
                        color: white;
                        border: none;
                        border-radius: 3px;
                        cursor: pointer;
                        font-weight: bold;
                        font-size: 13px;
                        margin-bottom: 5px;
                    ">[Manual] Llenar Solo Esta Pregunta</button>

                    <button id="btnIniciarAuto" style="
                        width: 100%;
                        padding: 10px;
                        background: #28a745;
                        color: white;
                        border: none;
                        border-radius: 3px;
                        cursor: pointer;
                        font-weight: bold;
                        font-size: 14px;
                        margin-bottom: 5px;
                        animation: pulse 2s infinite;
                    ">[GO] INICIAR AUTOMATICO (Todas)</button>
                </div>

                <div id="modoAuto" style="display: ${estado.activo ? 'block' : 'none'};">
                    <div style="
                        background: rgba(255,255,255,0.15);
                        padding: 8px;
                        border-radius: 4px;
                        text-align: center;
                        margin-bottom: 8px;
                        font-size: 13px;
                    ">
                        >> Modo automatico activo...<br>
                        <span style="font-size:11px;opacity:0.8;">Llenando y avanzando solo</span>
                    </div>
                    <button id="btnDetener" style="
                        width: 100%;
                        padding: 8px;
                        background: #dc3545;
                        color: white;
                        border: none;
                        border-radius: 3px;
                        cursor: pointer;
                        font-weight: bold;
                        font-size: 13px;
                    ">[STOP] DETENER Automatico</button>
                </div>

                <button id="btnCerrar" style="
                    width: 100%;
                    padding: 5px;
                    margin-top: 5px;
                    background: rgba(255,255,255,0.2);
                    color: white;
                    border: none;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 11px;
                ">[X] Ocultar Panel</button>

                <div id="autoStatus" style="
                    margin-top: 8px;
                    font-size: 11px;
                    color: #ddd;
                    text-align: center;
                    min-height: 16px;
                "></div>
            </div>
            <style>
                @keyframes pulse {
                    0% { box-shadow: 0 0 0 0 rgba(40, 167, 69, 0.4); }
                    70% { box-shadow: 0 0 0 10px rgba(40, 167, 69, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(40, 167, 69, 0); }
                }
            </style>
        `;
        document.body.appendChild(panel);

        // Eventos
        document.getElementById('btnLlenarSolo').addEventListener('click', function() {
            var calif = document.getElementById('autoCalif').value;
            var resultado = llenarPregunta(calif);
            mostrarStatus('[OK] ' + resultado.llenadas + ' respuestas marcadas con ' + calif);
        });

        document.getElementById('btnIniciarAuto').addEventListener('click', function() {
            var calif = document.getElementById('autoCalif').value;
            guardarEstado(true, calif);
            actualizarPanel();
            mostrarStatus('>> Iniciando modo automatico...');
            ejecutarPasoAutomatico(obtenerEstado());
        });

        document.getElementById('btnDetener').addEventListener('click', function() {
            detenerAuto();
            actualizarPanel();
            mostrarStatus('[STOP] Modo automatico detenido');
        });

        document.getElementById('btnCerrar').addEventListener('click', function() {
            panel.remove();
        });
    }

    function actualizarPanel() {
        crearPanel();
    }

    function mostrarStatus(msg) {
        var st = document.getElementById('autoStatus');
        if (st) st.innerHTML = msg;
    }

    // ============================================================
    // INICIO
    // ============================================================
    window.addEventListener('load', function() {
        var form = document.getElementById('cuestionario');
        if (!form) {
            log('No se encontro formulario de encuesta. Saliendo.');
            return;
        }

        log('Pagina de encuesta detectada. Inicializando panel...');
        crearPanel();

        var estado = obtenerEstado();
        if (estado.activo) {
            log('Modo automatico detectado. Continuando...');
            // Pequena espera para asegurar que todo cargo
            setTimeout(function() {
                ejecutarPasoAutomatico(estado);
            }, 600);
        }
    });
})();
