# AutoEncuestaSII

Userscript para llenar automaticamente la evaluacion docente del SII (TecNM).

## Que hace?

Este script detecta todos los maestros de la pagina de evaluacion docente, marca la calificacion que elijas (5, 4, 3, 2 o 1) y avanza pregunta por pregunta hasta terminar la encuesta completa.

**Funciona con cualquier cantidad de maestros** (1, 3, 5, 10... los que sean).

## Requisitos

Necesitas instalar una extension de userscripts en tu navegador. La mas recomendada es **Tampermonkey**.

## Instalacion paso a paso

### Paso 1: Instalar Tampermonkey

**Opcion A - Chrome / Edge / Brave:**
1. Ve a la Chrome Web Store: [Tampermonkey](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
2. Haz clic en **"Agregar a Chrome"** o **"Obtener"**
3. Confirma la instalacion

**Opcion B - Firefox:**
1. Ve a: [Tampermonkey para Firefox](https://addons.mozilla.org/firefox/addon/tampermonkey/)
2. Haz clic en **"Agregar a Firefox"**

**Opcion C - Microsoft Edge (desde la tienda de Microsoft):**
1. Ve a: [Tampermonkey Edge Addons](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)
2. Haz clic en **"Obtener"**

### Paso 2: Instalar el script

1. Ve al archivo del script en este repositorio: [`auto_encuesta.user.js`](./auto_encuesta.user.js)
2. Haz clic en el boton **"Raw"** (arriba a la derecha del codigo)
3. Tampermonkey detectara automaticamente el script y mostrara una pantalla de instalacion
4. Haz clic en **"Instalar"**

**Alternativa si no funciona el metodo anterior:**
1. Abre Tampermonkey en tu navegador (icono del monito en la barra de extensiones)
2. Ve a **"Dashboard"** (Panel de control)
3. Haz clic en el simbolo **"+"** para agregar un nuevo script
4. Borra todo el codigo por defecto
5. Copia y pega todo el contenido de [`auto_encuesta.user.js`](./auto_encuesta.user.js)
6. Presiona **Ctrl+S** para guardar

### Paso 3: Usar el script

1. Inicia sesion en el SII y entra a la **evaluacion docente**
2. Aparecera un panel flotante en la esquina superior derecha con el titulo **[AUTO] Encuesta**
3. Selecciona la calificacion que quieras (por defecto es 5)
4. Haz clic en el boton **[GO] INICIAR AUTOMATICO (Todas)**
5. El script llenara la pregunta actual, dara clic en "Siguiente Pregunta", esperara a que cargue la siguiente y repetira el proceso hasta terminar todas las preguntas
6. Cuando termine, aparecera una alerta: **[FIN] Encuesta finalizada!**

## Botones del panel

| Boton | Accion |
|-------|--------|
| [Manual] Llenar Solo Esta Pregunta | Marca las respuestas solo en la pregunta actual. Tu das clic en "Siguiente" manualmente. |
| [GO] INICIAR AUTOMATICO | Marca, avanza, marca, avanza... hasta terminar la encuesta completa. |
| [STOP] DETENER | Detiene el modo automatico en cualquier momento. |
| [X] Ocultar Panel | Esconde el panel (vuelve a aparecer si recargas la pagina). |

## Notas importantes

- El script solo se activa en paginas que contengan "encuesta" en la URL del SII.
- Si la pagina se queda atorada, presiona **F5** y luego **[STOP]** si quieres pararlo.
- Funciona con cualquier cantidad de maestros porque detecta todos los botones de opcion (radio buttons) automaticamente.

## Desinstalar

1. Haz clic en el icono de Tampermonkey en tu navegador
2. Ve a **"Dashboard"**
3. Busca **"Auto Encuesta Docente - SII TecNM"**
4. Haz clic en el icono de la papelera para eliminarlo

## Autor

neri
