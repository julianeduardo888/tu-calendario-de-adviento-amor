# 31 días para ti, Luisa ♡

Un calendario digital de 31 días hecho con amor, en rosado, vino tinto y crema. No necesita instalar nada: funciona con HTML, CSS y JavaScript y es compatible con GitHub Pages.

## Cómo verlo ahora

1. Abre `index.html` en tu navegador.
2. Como todavía no es diciembre, verás los sobres bloqueados.
3. Pulsa cualquier sobre cerrado para ver el mensaje y la **cuenta regresiva en vivo**, sin tener que esperar a diciembre para comprobar el efecto.
4. Para inspeccionar anticipadamente el contenido de los 31 sobres, abre el archivo separado `calendario-luisa-demo-v2.html?preview=1` (se entrega fuera del ZIP destinado a GitHub). En la versión publicada no está habilitado el parámetro de vista previa.

## Cómo publicarlo en GitHub Pages

1. Crea un repositorio llamado, por ejemplo, `31-dias-para-luisa`.
2. Sube los archivos `index.html`, `styles.css`, `script.js`, `data.js`, `README.md` y la carpeta `assets` a la raíz del repositorio. Nota: las carpetas vacías no se conservan en GitHub; súbelas cuando tengas fotos, audios o videos.
3. En el repositorio abre **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**, usa la rama `main` y la carpeta `/ (root)`.
5. Abre el enlace que te indique GitHub Pages, que habitualmente tendrá esta forma: `https://TU-USUARIO.github.io/31-dias-para-luisa/`.

## Cómo personalizarlo SIN programar (recomendado) 💗

**Usa `editar-sobres.html` solamente tú, desde tu computador.** Mantén el archivo junto a `data.js` en la misma carpeta para que pueda leer los mensajes actuales.

1. Descomprime el ZIP de este proyecto y **no cambies de lugar los archivos**.
2. Haz doble clic en **`editar-sobres.html`** para abrir el editor en tu navegador (Chrome, Edge, etc.).
3. Elige el número de sobre (1 al 31). Modifica **tipo, emoji, título y mensaje**. Según el tipo, también podrás añadir una ruta de foto/audio/video, un enlace musical, el texto de un cupón, un mensaje secreto o las opciones de un juego.
4. Cambia de día sin problema: el editor guarda un **borrador automático en ese navegador**. Para no perder el trabajo si cambias de equipo o limpias el navegador, **descarga tu `data.js` actualizado** de vez en cuando.
5. Haz clic en **«⬇ Descargar mi data.js actualizado»**. El navegador descargará un archivo con exactamente ese nombre.
6. Reemplaza el archivo `data.js` antiguo de tu carpeta por el recién descargado.
7. Cuando quieras que los cambios aparezcan en la página de Luisa, abre tu repositorio de GitHub y **sube el `data.js` nuevo reemplazando el anterior**. Confirma el cambio (Commit changes). GitHub Pages suele actualizar el sitio poco después.
8. Si agregaste fotos, audios o videos, **sube también los archivos** a las carpetas correspondientes en `assets/`.

**¡No subas `editar-sobres.html` al repositorio público!** Es tu herramienta personal, no parte de la página de Luisa. Tampoco hay que subir a GitHub los archivos `.zip` ni la demo de prueba.

**Para volver al editor más adelante:** abre otra vez `editar-sobres.html` desde la misma carpeta. Si editaste `data.js` en otro computador o directamente en GitHub, primero descarga y reemplaza tu copia local de `data.js`, luego abre el editor y pulsa «Restaurar desde data.js» para descartar un borrador local antiguo. 

### Alternativa rápida: editar directamente en GitHub

Si solo quieres corregir una frase y no tienes tu computador a mano: abre el archivo **`data.js`** en GitHub, pulsa el lápiz **Edit this file**, encuentra `dia: 1`, `dia: 2`, etc. (o sus equivalentes con comillas si ya exportaste desde el editor), cambia **solo** `titulo` o `mensaje` y selecciona **Commit changes**. Nunca es necesario tocar `script.js`.

### Ejemplo de un sobre

Un sobre tiene una estructura como esta en `data.js`:

```js
{ dia: 3, icono: '📸', tipo: 'foto',
  titulo: 'Nuestra primera foto juntos',
  mensaje: 'Mi flaquita, este día me encantó porque...',
  media: 'assets/fotos/dia-03.jpg' }
```

El editor construye ese contenido por ti. Si prefieres modificarlo a mano, **respeta las comillas y comas** para que el calendario siga funcionando.

### ¿Puedo completar los sobres poco a poco?

**Sí.** Los sobres ya tienen textos de ejemplo, así que no necesitas escribir los 31 de una sola vez. Puedes cambiar cada uno con tiempo, exportar `data.js` y actualizar GitHub tantas veces como quieras. El candado y la cuenta regresiva siguen iguales. Eso sí: el repositorio y `data.js` son públicos en GitHub Pages, por lo que un visitante con conocimientos técnicos podría leer futuras sorpresas. Si quieres mantener el contenido realmente oculto hasta el momento, publica el mensaje definitivo y sus medios **solo cuando corresponda** (por ejemplo, antes de la fecha del sobre).

### Agregar una foto

Coloca una foto llamada `dia-03.jpg` en `assets/fotos/`. Busca el día 3 en `data.js` y cambia:

```js
media: ''
```

por:

```js
media: 'assets/fotos/dia-03.jpg'
```

También puedes hacer esto con las otras tarjetas de foto.

### Agregar audio o video

- En el día 12, sube el audio a `assets/audios/mensaje.mp3` y escribe `media: 'assets/audios/mensaje.mp3'`.
- En el día 22, sube el video a `assets/videos/recuerdos.mp4` y escribe `media: 'assets/videos/recuerdos.mp4'`.
- Para canciones o playlists, añade la propiedad `enlace` con una URL real.

Ten en cuenta que los videos pesados pueden cargar lento en GitHub Pages. Puedes comprimirlos o usar un enlace externo cuando lo decidamos.

## Apertura diaria, cuenta regresiva y privacidad

El calendario comienza el **1 de diciembre de 2026**. Todos los cambios de día se calculan a la **medianoche de Colombia (`America/Bogota`, UTC-5)**:

- Antes del 1 de diciembre, todos los sobres están cerrados. Al pulsar cualquiera, aparece un mensaje romántico con los **días, horas, minutos y segundos** restantes para ese sobre.
- El 1 de diciembre puede abrirse el sobre 01. El sobre 02 sigue cerrado hasta el 2 de diciembre a las 00:00 (hora de Colombia); al tocarlo se muestra su contador específico.
- **Máximo un sobre NUEVO por día**. Si ese día ya abrió uno, los demás sobres aún no abiertos mostrarán una cuenta regresiva hasta la siguiente medianoche, aun cuando sean sobres de fechas pasadas.
- Los sobres previamente abiertos pueden **volver a leerse** sin límites. Si se pierde un día, puede recuperar ese sobre en una fecha posterior, respetando el límite de uno nuevo por día.
- La cuenta regresiva se actualiza automáticamente **cada segundo**, incluso si la página queda abierta al cambiar el día.
- El historial se guarda con `localStorage` en ese navegador. Si Luisa borra los datos del navegador o usa otro teléfono/computador, no se sincronizarán las aperturas.

**Importante:** GitHub Pages sirve archivos públicos. Aunque quitamos el atajo `?preview=1` del proyecto publicado, el contenido de `data.js`, el reloj y `localStorage` se pueden inspeccionar o manipular desde el navegador. El control es una experiencia romántica, **NO una barrera de seguridad inviolable**. Si quieres que el contenido sea técnicamente imposible de consultar antes de tiempo, habrá que publicarlo poco a poco (p. ej., con GitHub Actions) o usar un backend protegido.

Las elecciones de juegos se muestran en pantalla, pero **no se envían ni guardan para ti**. Podemos añadir un servicio con consentimiento de ella si más adelante quieren guardar respuestas.

## Archivos

```text
31-dias-para-luisa/
├── index.html     # Página principal
├── styles.css     # Diseño romántico
├── data.js        # Contenido editable de los 31 días
├── editar-sobres.html  # Editor personal (NO SUBIR a GitHub)
├── script.js      # Apertura, fechas, progreso y juegos
├── assets/
│   ├── fotos/
│   ├── audios/
│   └── videos/
└── README.md
```

Hecho con cariño ♡
