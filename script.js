
(() => {
  'use strict';

  // CONFIGURACIÓN DE WHATSAPP
  // Escribe tu número con indicativo 57, sin + ni espacios.
  // Si queda vacío, Luisa elegirá el contacto en WhatsApp.
  const WHATSAPP_DESTINO = '573112180099';

  const config = window.CALENDARIO;
  if (!config || !Array.isArray(config.dias)) {
    document.getElementById('calendar-grid').textContent =
      'No se pudieron cargar las sorpresas.';
    return;
  }

  const calendar = document.getElementById('calendar-grid');
  const dialog = document.getElementById('surprise-dialog');
  const dialogContent = document.getElementById('dialog-content');
  const closeButton = document.getElementById('dialog-close');
  const count = document.getElementById('progress-count');
  const progressBar = document.getElementById('progress-bar');

  // Vista previa solamente en la demo.
  const preview =
    window.CALENDARIO_DEMO === true &&
    new URLSearchParams(window.location.search).get('preview') === '1';

  const storageKey = `luisa-calendario-abiertos-${config.anio}`;
  const historyKey = `luisa-calendario-fechas-${config.anio}`;

  const statusTitle = document.getElementById('countdown-title');
  const statusTime = document.getElementById('countdown-time');
  const statusHint = document.getElementById('countdown-hint');

  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  let opened = new Set();
  let openedOn = {};
  let activeCountdown = null;
  let lastDateKey = '';

  // Recuperar sobres abiertos anteriormente.
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey) || '[]'
    );

    if (Array.isArray(saved)) {
      opened = new Set(
        saved.filter(
          x => Number.isInteger(x) && x >= 1 && x <= 31
        )
      );
    }

    const dates = JSON.parse(
      localStorage.getItem(historyKey) || '{}'
    );

    if (
      dates &&
      typeof dates === 'object' &&
      !Array.isArray(dates)
    ) {
      openedOn = dates;
    }
  } catch {
    // El calendario funciona aunque falle el almacenamiento.
  }

  function getDateParts(at = new Date()) {
    const parts = dateFormatter.formatToParts(at);

    const part = name => Number(
      parts.find(p => p.type === name)?.value || 0
    );

    const year = part('year');
    const month = part('month');
    const day = part('day');

    return {
      year,
      month,
      day,
      key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    };
  }

  // Colombia utiliza UTC-5 durante todo el año.
  // Cada sobre se desbloquea a medianoche.
  function releaseAt(day) {
    return Date.UTC(
      config.anio,
      config.mes - 1,
      day,
      5, 0, 0
    );
  }

  // Sobres anteriores y actuales disponibles.
  // Sobres futuros bloqueados.
  function stateForDay(day) {
    if (opened.has(day)) return 'opened';
    if (preview) return 'ready';

    return Date.now() < releaseAt(day)
      ? 'future'
      : 'ready';
  }

  function markOpened(day) {
    if (!opened.has(day)) {
      opened.add(day);

      if (!preview) {
        openedOn[String(day)] = getDateParts().key;

        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify([...opened])
          );

          localStorage.setItem(
            historyKey,
            JSON.stringify(openedOn)
          );
        } catch {
          // Continúa funcionando durante la sesión.
        }
      }
    }

    updateProgress();
    refreshCalendar();
    updateCountdownBanner();
  }

  function formatRemaining(remainingMs) {
    if (remainingMs <= 0) {
      return '¡Ya llegó el momento! ♡';
    }

    const total = Math.ceil(remainingMs / 1000);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const two = value => String(value).padStart(2, '0');

    return `${days}d  ${two(hours)}h  ${two(minutes)}m  ${two(seconds)}s`;
  }

  function updateCountdownBanner() {
    if (preview) {
      statusTitle.textContent = 'Estás en la demo ♡';
      statusTime.textContent =
        'Los 31 sobres están disponibles para probar';
      statusHint.textContent =
        'En la página real, los sobres se desbloquean a partir de su fecha.';
      return;
    }

    if (opened.size === config.dias.length) {
      statusTitle.textContent =
        '¡Abriste todos los sobres, mi amor! ♡';
      statusTime.textContent =
        '31 recuerdos para volver a visitar';
      statusHint.textContent =
        'Puedes releer cualquier sorpresa cuando quieras.';
      return;
    }

    const ahora = Date.now();

    const pendientes = config.dias.filter(
      item =>
        !opened.has(item.dia) &&
        ahora >= releaseAt(item.dia)
    );

    if (pendientes.length > 0) {
      statusTitle.textContent = pendientes.length === 1
        ? '¡Hay un sobre esperándote, mi flaquita! ♡'
        : `¡Tienes ${pendientes.length} sobres esperándote, preciosa! ♡`;

      statusTime.textContent = pendientes.length === 1
        ? `Sobre ${String(pendientes[0].dia).padStart(2, '0')} listo para abrir`
        : `${pendientes.length} sorpresas disponibles`;

      statusHint.textContent =
        'Puedes abrir hoy todos los sobres de fechas anteriores que tengas pendientes, y volver a leer los que ya abriste.';

      return;
    }

    const siguiente = config.dias.find(
      item =>
        !opened.has(item.dia) &&
        ahora < releaseAt(item.dia)
    );

    if (siguiente) {
      statusTitle.textContent = siguiente.dia === 1
        ? 'Nuestra historia empieza el 1 de diciembre 💌'
        : 'Tu próxima sorpresa está en camino ♡';

      statusTime.textContent = formatRemaining(
        releaseAt(siguiente.dia) - ahora
      );

      statusHint.textContent =
        `El sobre ${String(siguiente.dia).padStart(2, '0')} se abre el ${siguiente.dia} de diciembre a medianoche, hora de Colombia. Mientras tanto, puedes releer tus recuerdos.`;
    }
  }

  function refreshCalendar() {
    config.dias.forEach(item => {
      const button = calendar.querySelector(
        `[data-day="${item.dia}"]`
      );

      if (!button) return;

      const state = stateForDay(item.dia);

      const isPastPending =
        state === 'ready' &&
        Date.now() >= releaseAt(item.dia + 1);

      button.classList.toggle(
        'opened',
        state === 'opened'
      );

      button.classList.toggle(
        'locked',
        state === 'future'
      );

      button.classList.toggle(
        'today-ready',
        state === 'ready'
      );

      button.querySelector('.day-icon').textContent =
        state === 'opened'
          ? '💗'
          : state === 'ready'
            ? item.icono
            : '🔒';

      button.querySelector('.day-mark').textContent =
        state === 'opened'
          ? 'Abierto ♡'
          : state === 'future'
            ? 'Próximamente'
            : isPastPending
              ? 'Pendiente ♡'
              : 'Abrir sobre';

      button.setAttribute(
        'aria-label',
        state === 'opened'
          ? `Volver a leer el sobre ${item.dia}`
          : state === 'ready'
            ? `Abrir sobre ${item.dia}${isPastPending ? ' pendiente' : ' de hoy'}`
            : `Sobre ${item.dia}: se abre el ${item.dia} de diciembre; toca para ver cuánto falta`
      );

      button.title = state === 'ready'
        ? 'Abrir tu regalo'
        : state === 'opened'
          ? 'Volver a leer esta carta'
          : 'Toca para ver cuánto falta ♡';
    });
  }

  function showDialog() {
    if (
      typeof dialog.showModal === 'function' &&
      !dialog.open
    ) {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function showWaiting(item) {
    activeCountdown = {
      day: item.dia,
      target: releaseAt(item.dia)
    };

    dialogContent.replaceChildren();

    dialogContent.append(
      element('div', 'dialog-icon waiting-icon', '💌')
    );

    dialogContent.append(
      element(
        'p',
        'dialog-kicker',
        `Sobre ${String(item.dia).padStart(2, '0')} · Solo para Luisa`
      )
    );

    const heading = element(
      'h2',
      'dialog-title',
      'Todavía no, mi flaquita ♡'
    );

    heading.id = 'dialog-title';
    dialogContent.append(heading);

    dialogContent.append(
      element(
        'p',
        'dialog-message',
        `Este sobre guarda una sorpresa que solo podrás descubrir el ${item.dia} de diciembre. Te prometo que vale la pena esperar, preciosa. 💗`
      )
    );

    const timer = element('div', 'waiting-timer');

    timer.append(
      element(
        'span',
        'waiting-caption',
        'Falta exactamente'
      )
    );

    const digits = element(
      'strong',
      'waiting-digits',
      formatRemaining(activeCountdown.target - Date.now())
    );

    digits.id = 'waiting-digits';
    digits.setAttribute('role', 'timer');
    timer.append(digits);
    dialogContent.append(timer);

    dialogContent.append(
      element(
        'p',
        'dialog-signature',
        'Las cosas lindas también se disfrutan esperando ♡'
      )
    );

    showDialog();
  }

  function handleDayClick(item) {
    const state = stateForDay(item.dia);

    if (state === 'future') {
      showWaiting(item);
    } else {
      activeCountdown = null;
      openDay(item);
    }
  }

  function updateProgress() {
    const total = Math.min(
      opened.size,
      config.dias.length
    );

    count.innerHTML =
      `${total} <span>/ ${config.dias.length}</span>`;

    progressBar.style.width =
      `${(total / config.dias.length) * 100}%`;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined) {
      node.textContent = text;
    }

    return node;
  }

  function placeholder(icon, text) {
    const node = element('div', 'media-placeholder');

    node.append(
      element('strong', '', icon)
    );

    node.append(
      element('span', '', text)
    );

    return node;
  }

  function specialContent(item) {
    // FOTOGRAFÍAS
    if (item.tipo === 'foto') {
      if (item.media) {
        const img = element('img', 'dialog-media');

        img.src = item.media;
        img.alt =
          `Recuerdo fotográfico del día ${item.dia}`;

        img.onerror = () => img.replaceWith(
          placeholder(
            '📸',
            'Mi niña, esta fotico está en camino. Pronto la veremos aquí. ♡'
          )
        );

        dialogContent.append(img);
      } else {
        dialogContent.append(
          placeholder(
            '📸',
            'Aquí quiero guardar uno de nuestros recuerdos más bonitos. ♡'
          )
        );
      }
    }

    // AUDIOS
    if (item.tipo === 'audio') {
      if (item.media) {
        const audio = element('audio', 'dialog-media');

        audio.controls = true;
        audio.preload = 'none';
        audio.src = item.media;
        audio.style.height = '55px';

        dialogContent.append(audio);
      } else {
        dialogContent.append(
          placeholder(
            '🎙️',
            'Aquí irá tu nota de voz grabada para Luisa.'
          )
        );
      }
    }

    // VIDEOS
    if (item.tipo === 'video') {
      if (item.media) {
        const video = element('video', 'dialog-media');

        video.controls = true;
        video.preload = 'metadata';
        video.src = item.media;

        dialogContent.append(video);
      } else {
        dialogContent.append(
          placeholder(
            '🎬',
            'Aquí irá tu video con sus momentos favoritos.'
          )
        );
      }
    }

    // CANCIONES
    if (item.tipo === 'cancion') {
      if (
        item.enlace &&
        /^https?:\/\//i.test(item.enlace)
      ) {
        const link = element(
          'a',
          'dialog-link',
          'Escuchar nuestra canción ↗'
        );

        link.href = item.enlace;
        link.rel = 'noopener noreferrer';
        link.target = '_blank';

        dialogContent.append(link);
      } else {
        dialogContent.append(
          placeholder(
            '🎵',
            'Esta canción todavía está por llegar. ♡'
          )
        );
      }
    }

    // CUPONES
    if (item.tipo === 'cupon') {
      const zone = element(
        'div',
        'interaction-zone'
      );

      zone.append(
        element(
          'div',
          'coupon',
          item.cupon || (
            item.dia === 25
              ? 'VALE POR UN ABRAZO ENORME ♡'
              : 'VALE POR UNA CITA CONTIGO ♡'
          )
        )
      );

      zone.append(
        element(
          'p',
          'interaction-text',
          'Válido cuando tú quieras, mi flaquita.'
        )
      );

      dialogContent.append(zone);
    }

    // SORPRESAS SECRETAS
    if (item.tipo === 'sorpresa') {
      const zone = element(
        'div',
        'interaction-zone'
      );

      const reveal = element(
        'button',
        '',
        'Descubrir mi sorpresa ♡'
      );

      const secret = element(
        'p',
        'interaction-text'
      );

      reveal.addEventListener('click', () => {
        secret.textContent =
          item.secreto || 'Me haces muy feliz ♡';

        reveal.disabled = true;
        reveal.textContent = '¡Sorpresa descubierta!';

        burst(6);
      });

      zone.append(reveal, secret);
      dialogContent.append(zone);
    }

    // JUEGOS
    if (item.tipo === 'juego') {
      const zone = element(
        'div',
        'interaction-zone'
      );

      // Juego de los cinco corazones
      if (item.juego === 'corazones') {
        let taps = 0;

        const heart = element(
          'button',
          'heart-game',
          '♡'
        );

        heart.setAttribute(
          'aria-label',
          'Tocar corazón'
        );

        const status = element(
          'p',
          'interaction-text',
          '0 de 5 besitos para ti'
        );

        heart.addEventListener('click', () => {
          taps = Math.min(5, taps + 1);

          heart.textContent =
            taps === 5 ? '♥' : '♡';

          status.textContent = taps === 5
            ? '¡Misión cumplida! Te mando cinco besitos, preciosa. 💗'
            : `${taps} de 5 besitos para ti`;

          if (taps === 5) {
            heart.disabled = true;
            burst(9);
          }
        });

        zone.append(heart, status);

      } else if (Array.isArray(item.opciones)) {
        // NUEVA FUNCIÓN:
        // ENVIAR POR WHATSAPP LA ELECCIÓN DEL DÍA 6

        const esDia6 = item.dia === 6;

        const status = element(
          'p',
          'interaction-text',
          'Elige tu opción favorita:'
        );

        const botones = [];
        zone.append(status);

        const enviar = esDia6
          ? element(
              'a',
              'dialog-link',
              '💚 Enviar mi elección por WhatsApp ↗'
            )
          : null;

        if (enviar) {
          enviar.target = '_blank';
          enviar.rel = 'noopener noreferrer';
          enviar.hidden = true;
        }

        item.opciones.forEach(opcion => {
          const boton = element(
            'button',
            '',
            opcion
          );

          boton.type = 'button';

          if (esDia6) {
            boton.setAttribute(
              'aria-pressed',
              'false'
            );
          }

          boton.addEventListener('click', () => {
            status.textContent =
              `Elegiste: ${opcion}. ¡Me encanta la idea, mi amor! ♡`;

            if (esDia6) {
              const mensaje =
                `Hola, mi amor ❤️ Elegí esta opción del sobre 6 para nuestra próxima cita: ${opcion}. 🥹💕`;

              const numero =
                /^\d{8,15}$/.test(WHATSAPP_DESTINO)
                  ? WHATSAPP_DESTINO
                  : '';

              enviar.href =
                `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

              enviar.hidden = false;

              botones.forEach(b => {
                const seleccionada = b === boton;

                b.setAttribute(
                  'aria-pressed',
                  String(seleccionada)
                );

                b.style.backgroundColor =
                  seleccionada ? '#f8dce5' : '';
              });

            } else {
              // Los demás juegos conservan su funcionamiento.
              botones.forEach(b => {
                b.disabled = true;
              });
            }

            burst(5);
          });

          botones.push(boton);
          zone.append(boton);
        });

        if (enviar) {
          zone.append(enviar);

          zone.append(
            element(
              'p',
              'interaction-text',
              'Puedes cambiar tu elección antes de enviarla. WhatsApp abrirá el mensaje y tú pulsas Enviar, mi niña. ♡'
            )
          );
        } else {
          zone.append(
            element(
              'p',
              'interaction-text',
              'Tu elección se muestra aquí, pero no se envía automáticamente. Cuéntamela luego ♡'
            )
          );
        }
      }

      dialogContent.append(zone);
    }
  }

  // ANIMACIÓN DE CORAZONES
  function burst(quantity) {
    if (
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
    ) {
      return;
    }

    for (let i = 0; i < quantity; i++) {
      const piece = element(
        'span',
        'heart-burst',
        i % 2 ? '♡' : '♥'
      );

      piece.style.left =
        `${10 + Math.random() * 80}%`;

      piece.style.color =
        i % 2 ? '#d98ba5' : '#6e1d3d';

      piece.style.animationDelay =
        `${i * 70}ms`;

      document.body.append(piece);

      piece.addEventListener(
        'animationend',
        () => piece.remove(),
        { once: true }
      );
    }
  }

  // ABRIR UN SOBRE
  function openDay(item) {
    dialogContent.replaceChildren();

    dialogContent.append(
      element(
        'div',
        'dialog-icon',
        item.icono
      )
    );

    dialogContent.append(
      element(
        'p',
        'dialog-kicker',
        `Día ${item.dia} · Un regalo para Luisa`
      )
    );

    const heading = element(
      'h2',
      'dialog-title',
      item.titulo
    );

    heading.id = 'dialog-title';
    dialogContent.append(heading);

    dialogContent.append(
      element(
        'p',
        'dialog-message',
        item.mensaje
      )
    );

    specialContent(item);

    dialogContent.append(
      element(
        'p',
        'dialog-signature',
        'Con todo mi cariño, para mi flaquita ♡'
      )
    );

    markOpened(item.dia);
    showDialog();

    if ([24, 25, 31].includes(item.dia)) {
      burst(12);
    }
  }

  // CONSTRUIR LOS 31 SOBRES
  if (preview) {
    document.getElementById(
      'preview-banner'
    ).hidden = false;
  }

  config.dias.forEach(item => {
    const button = element(
      'button',
      'day-card'
    );

    button.type = 'button';
    button.dataset.day = String(item.dia);

    if ([1, 24, 25, 31].includes(item.dia)) {
      button.classList.add('special');
    }

    button.append(
      element(
        'span',
        'day-number',
        String(item.dia).padStart(2, '0')
      )
    );

    button.append(
      element(
        'span',
        'day-icon',
        '🔒'
      )
    );

    button.append(
      element(
        'span',
        'day-mark',
        'Próximamente'
      )
    );

    button.addEventListener(
      'click',
      () => handleDayClick(item)
    );

    calendar.append(button);
  });

  refreshCalendar();
  updateProgress();
  updateCountdownBanner();

  lastDateKey = getDateParts().key;

  // ACTUALIZAR CONTADOR CADA SEGUNDO
  window.setInterval(() => {
    const newKey = getDateParts().key;

    if (newKey !== lastDateKey) {
      lastDateKey = newKey;
      refreshCalendar();
    }

    updateCountdownBanner();

    if (activeCountdown && dialog.open) {
      const digits = document.getElementById(
        'waiting-digits'
      );

      if (digits) {
        const ms =
          activeCountdown.target - Date.now();

        digits.textContent = formatRemaining(ms);

        if (ms <= 0) {
          const item = config.dias.find(
            value =>
              value.dia === activeCountdown.day
          );

          const state = item
            ? stateForDay(item.dia)
            : 'future';

          if (
            item &&
            (
              state === 'ready' ||
              state === 'opened'
            )
          ) {
            activeCountdown = null;
            dialog.close();
            openDay(item);
          }
        }
      }
    }
  }, 1000);

  // CERRAR LAS CARTAS
  closeButton.addEventListener('click', () => {
    activeCountdown = null;
    dialog.close();
  });

  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      activeCountdown = null;
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    activeCountdown = null;
  });
})();
