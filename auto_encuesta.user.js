// ==UserScript==
// @name         Auto Encuesta Docente - SII TecNM
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  Llena automaticamente la evaluacion docente del SII TecNM. Detecta cualquier cantidad de maestros, avanza pregunta por pregunta hasta terminar, y reintenta si la pagina tarda en cargar.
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

    // Evitar ejecuciones duplicadas
    if (window.__autoEncuestaInyectado) return;
    window.__autoEncuestaInyectado = true;

    // ============================================================
    // CONFIGURACION
    // ============================================================
    var DELAY_ANTES_DE_AVANZAR = 600;
    var DELAY_INICIO_AUTO      = 400;
    var MAX_REINTENTOS         = 25;
    var INTERVALO_REINTENTO    = 200;
    var DEBUG = true;

    function log(msg) {
        if (DEBUG) console.log('[Auto Encuesta] ' + msg);
    }

    // ============================================================
    // FUNCIONES AUXILIARES
    // ============================================================
    function guardarEstado(activo, calif) {
        try {
            sessionStorage.setItem('autoEncuestaActivo', activo ? '1' : '0');
            if (calif !== undefined && calif !== null) {
                sessionStorage.setItem('autoEncuestaCalif', calif);
            }
        } catch (e) {
            log('Error guardando estado: ' + e.message);
        }
    }

    function obtenerEstado() {
        try {
            return {
                activo: sessionStorage.getItem('autoEncuestaActivo') === '1',
                calif: sessionStorage.getItem('autoEncuestaCalif') || '5'
            };
        } catch (e) {
            return { activo: false, calif: '5' };
        }
    }

    function detenerAuto() {
        guardarEstado(false);
        log('Modo automatico detenido.');
    }

    function llenarPregunta(calif) {
        var radios = document.querySelectorAll('input[type="radio"]');
        if (radios.length === 0) {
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
        var selectores = [
            'input[type="button"][value*="Siguiente"]',
            'input[type="submit"][value*="Siguiente"]',
            'button[value*="Siguiente"]',
            'input[type="button"][onclick*="verificar"]',
            'input[type="button"][onclick*="encuesta"]',
            'input.boton[onclick*="verificar"]',
            'input[name="SP"]'
        ];

        for (var i = 0; i < selectores.length; i++) {
            var btn = document.querySelector(selectores[i]);
            if (btn) {
                log('Clic en boton: ' + (btn.value || btn.name || 'siguiente'));
                btn.click();
                return true;
            }
        }

        var form = document.getElementById('cuestionario');
        if (form) {
            log('Boton no encontrado. Haciendo submit manual.');
            form.method = 'POST';
            form.action = 'encuesta01.php';
            form.submit();
            return true;
        }

        return false;
    }

    function estaEncuestaTerminada() {
        var form = document.getElementById('cuestionario');
        var radios = document.querySelectorAll('input[type="radio"]');
        if (!form && radios.length === 0) return true;

        var bodyText = '';
        if (document.body) {
            bodyText = document.body.innerText || document.body.textContent || '';
        }
        if (/gracias|finalizado|concluido|terminado|encuesta completada|evaluacion finalizada/i.test(bodyText)) {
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
        log('Paso automatico. Pregunta: ' + (numPreg || '?') + ', Calif: ' + calif);

        if (estaEncuestaTerminada()) {
            alert('[FIN] Encuesta finalizada. Se han respondido todas las preguntas.');
            detenerAuto();
            refrescarPanel();
            return;
        }

        var resultado = llenarPregunta(calif);

        if (!resultado.hayRadios) {
            alert('[FIN] No hay mas preguntas. Encuesta completada.');
            detenerAuto();
            refrescarPanel();
            return;
        }

        log('Marcadas ' + resultado.llenadas + '/' + resultado.total + ' respuestas.');

        setTimeout(function() {
            var avanzo = clicSiguientePregunta();
            if (!avanzo) {
                log('No se pudo avanzar. Verificando si termino...');
                setTimeout(function() {
                    if (estaEncuestaTerminada() || document.querySelectorAll('input[type="radio"]').length === 0) {
                        alert('[FIN] Encuesta completada.');
                        detenerAuto();
                    } else {
                        log('No se avanzo ni termino. Reintentando en 1s...');
                        setTimeout(function() {
                            if (obtenerEstado().activo) {
                                ejecutarPasoAutomatico(obtenerEstado());
                            }
                        }, 1000);
                    }
                    refrescarPanel();
                }, 1500);
            }
            // Si avanzo, la pagina recargara y el script reiniciara
        }, DELAY_ANTES_DE_AVANZAR);
    }

    // ============================================================
    // PANEL DE CONTROL
    // ============================================================
    function refrescarPanel() {
        var p = document.getElementById('autoEncuestaPanel');
        if (p) p.remove();
        crearPanel();
    }

    function mostrarStatus(msg) {
        var st = document.getElementById('autoStatus');
        if (st) st.innerHTML = msg;
    }

    function crearPanel() {
        var estado = obtenerEstado();
        var numPreg = obtenerNumeroPregunta();

        var panel = document.createElement('div');
        panel.id = 'autoEncuestaPanel';
        panel.innerHTML = [
            '<div id="autoPanelInner" style="',
                'position:fixed;top:10px;right:10px;z-index:99999;',
                'background:#014E82;color:white;padding:15px;border-radius:8px;',
                'box-shadow:0 4px 15px rgba(0,0,0,0.3);font-family:Arial,sans-serif;',
                'min-width:230px;max-width:290px;',
            '">',
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">',
                    '<h3 style="margin:0;font-size:16px;">[AUTO] Auto Encuesta</h3>',
                    '<span id="autoPregNum" style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:10px;font-size:12px;">Preg: ',(numPreg || '?'),'</span>',
                '</div>',

                '<div style="margin-bottom:10px;">',
                    '<label style="display:block;margin-bottom:3px;font-size:13px;">Calificacion:</label>',
                    '<select id="autoCalif" style="width:100%;padding:6px;border-radius:3px;border:none;font-size:13px;color:#333;" ',(estado.activo ? 'disabled' : ''),'>',
                        '<option value="5" ',(estado.calif === '5' ? 'selected' : ''),'>5 - Totalmente de acuerdo</option>',
                        '<option value="4" ',(estado.calif === '4' ? 'selected' : ''),'>4 - De acuerdo</option>',
                        '<option value="3" ',(estado.calif === '3' ? 'selected' : ''),'>3 - Indiferente</option>',
                        '<option value="2" ',(estado.calif === '2' ? 'selected' : ''),'>2 - En desacuerdo</option>',
                        '<option value="1" ',(estado.calif === '1' ? 'selected' : ''),'>1 - Altamente en desacuerdo</option>',
                    '</select>',
                '</div>',

                '<div id="modoManual" style="display:',(estado.activo ? 'none' : 'block'),';">',
                    '<button id="btnLlenarSolo" style="',
                        'width:100%;padding:8px;background:#17a2b8;color:white;border:none;',
                        'border-radius:3px;cursor:pointer;font-weight:bold;font-size:13px;margin-bottom:5px;',
                    '">[Manual] Llenar y Avanzar</button>',

                    '<button id="btnIniciarAuto" style="',
                        'width:100%;padding:10px;background:#28a745;color:white;border:none;',
                        'border-radius:3px;cursor:pointer;font-weight:bold;font-size:14px;margin-bottom:5px;',
                    '">[GO] INICIAR AUTOMATICO (Todas)</button>',
                '</div>',

                '<div id="modoAuto" style="display:',(estado.activo ? 'block' : 'none'),';">',
                    '<div style="background:rgba(255,255,255,0.15);padding:8px;border-radius:4px;text-align:center;margin-bottom:8px;font-size:13px;">',
                        '>> Modo automatico activo...<br>',
                        '<span style="font-size:11px;opacity:0.8;">Llenando y avanzando solo</span>',
                    '</div>',
                    '<button id="btnDetener" style="',
                        'width:100%;padding:8px;background:#dc3545;color:white;border:none;',
                        'border-radius:3px;cursor:pointer;font-weight:bold;font-size:13px;',
                    '">[STOP] DETENER Automatico</button>',
                '</div>',

                '<button id="btnCerrar" style="',
                    'width:100%;padding:5px;margin-top:5px;background:rgba(255,255,255,0.2);',
                    'color:white;border:none;border-radius:3px;cursor:pointer;font-size:11px;',
                '">[X] Ocultar Panel</button>',

                '<div id="autoStatus" style="margin-top:8px;font-size:11px;color:#ddd;text-align:center;min-height:16px;"></div>',
            '</div>'
        ].join('');

        document.body.appendChild(panel);

        // Evento: Manual (llenar + avanzar)
        document.getElementById('btnLlenarSolo').addEventListener('click', function() {
            var calif = document.getElementById('autoCalif').value;
            guardarEstado(false, calif);
            var resultado = llenarPregunta(calif);
            mostrarStatus('[OK] ' + resultado.llenadas + ' marcadas. Avanzando...');
            setTimeout(function() {
                clicSiguientePregunta();
            }, 300);
        });

        // Evento: Iniciar automatico
        document.getElementById('btnIniciarAuto').addEventListener('click', function() {
            var calif = document.getElementById('autoCalif').value;
            guardarEstado(true, calif);
            refrescarPanel();
            mostrarStatus('>> Iniciando modo automatico...');
            setTimeout(function() {
                ejecutarPasoAutomatico(obtenerEstado());
            }, 200);
        });

        // Evento: Detener
        document.getElementById('btnDetener').addEventListener('click', function() {
            detenerAuto();
            refrescarPanel();
            mostrarStatus('[STOP] Modo automatico detenido');
        });

        // Evento: Cerrar panel
        document.getElementById('btnCerrar').addEventListener('click', function() {
            panel.remove();
        });
    }

    // ============================================================
    // INICIALIZACION ROBUSTA
    // ============================================================
    function inicializar(intentos) {
        intentos = intentos || 0;

        var form = document.getElementById('cuestionario');
        var estado = obtenerEstado();

        // Si no hay formulario, reintentar varias veces
        if (!form) {
            if (intentos < MAX_REINTENTOS) {
                log('Formulario no encontrado (intento ' + (intentos + 1) + '/' + MAX_REINTENTOS + '). Reintentando...');
                setTimeout(function() {
                    inicializar(intentos + 1);
                }, INTERVALO_REINTENTO);
                return;
            }

            // Se agotaron los reintentos
            if (estado.activo) {
                if (estaEncuestaTerminada()) {
                    alert('[FIN] Encuesta finalizada.');
                    detenerAuto();
                } else {
                    log('No se encontro formulario despues de ' + MAX_REINTENTOS + ' intentos. Posible error de red o pagina diferente.');
                }
            }
            return;
        }

        // Formulario encontrado
        log('Formulario detectado.');
        crearPanel();

        if (estado.activo) {
            log('Continuando modo automatico...');
            setTimeout(function() {
                ejecutarPasoAutomatico(estado);
            }, DELAY_INICIO_AUTO);
        }
    }

    // Arrancar tan pronto como sea posible
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        inicializar();
    } else {
        window.addEventListener('load', function() {
            inicializar();
        });
    }
})();
