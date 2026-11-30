(() => {
  'use strict';

  const config = window.CALENDARIO;
  if (!config || !Array.isArray(config.dias)) {
    document.getElementById('calendar-grid').textContent = 'No se pudieron cargar las sorpresas.';
    return;
  }

  const calendar = document.getElementById('calendar-grid');
  const dialog = document.getElementById('surprise-dialog');
  const dialogContent = document.getElementById('dialog-content');
  const closeButton = document.getElementById('dialog-close');
  const count = document.getElementById('progress-count');
  const progressBar = document.getElementById('progress-bar');
  // Los candados de producción NO tienen un parámetro público para saltarse las fechas.
  // Solo la demo independiente admite ?preview=1 para revisar los contenidos.
  const preview = window.CALENDARIO_DEMO === true && new URLSearchParams(window.location.search).get('preview') === '1';
  const storageKey = `luisa-calendario-abiertos-${config.anio}`;
  const historyKey = `luisa-calendario-fechas-${config.anio}`;
  const statusTitle = document.getElementById('countdown-title');
  const statusTime = document.getElementById('countdown-time');
  const statusHint = document.getElementById('countdown-hint');
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  let opened = new Set();
  let openedOn = {};
  let activeCountdown = null;
  let lastDateKey = '';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) opened = new Set(saved.filter(x => Number.isInteger(x) && x >= 1 && x <= 31));
    const dates = JSON.parse(localStorage.getItem(historyKey) || '{}');
    if (dates && typeof dates === 'object' && !Array.isArray(dates)) openedOn = dates;
  } catch { /* La web sigue funcionando si el almacenamiento está desactivado. */ }

  function getDateParts(at = new Date()) {
    const parts = dateFormatter.formatToParts(at);
    const part = name => Number(parts.find(p => p.type === name)?.value || 0);
    const year = part('year');
    const month = part('month');
    const day = part('day');
    return { year, month, day, key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
  }

  // Colombia usa UTC-5 todo el año (sin cambio estacional de horario).
  // Cada sobre se desbloquea a las 00:00 de su fecha EN COLOMBIA.
  function releaseAt(day) {
    return Date.UTC(config.anio, config.mes - 1, day, 5, 0, 0);
  }

  function nextMidnight() {
    const today = getDateParts();
    return Date.UTC(today.year, today.month - 1, today.day + 1, 5, 0, 0);
  }

  function hasOpenedNewToday() {
    const todayKey = getDateParts().key;
    return Object.values(openedOn).some(value => value === todayKey);
  }

  function stateForDay(day) {
    if (opened.has(day)) return 'opened'; // Los anteriores se pueden releer siempre.
    if (preview) return 'ready';
    if (Date.now() < releaseAt(day)) return 'future';
    if (hasOpenedNewToday()) return 'used'; // Máximo UN sobre nuevo por día.
    return 'ready';
  }

  function markOpened(day) {
    if (!opened.has(day)) {
      opened.add(day);
      if (!preview) {
        openedOn[String(day)] = getDateParts().key;
        try {
          localStorage.setItem(storageKey, JSON.stringify([...opened]));
          localStorage.setItem(historyKey, JSON.stringify(openedOn));
        } catch { /* Funciona mientras la pestaña permanezca abierta. */ }
      }
    }
    updateProgress();
    refreshCalendar();
    updateCountdownBanner();
  }

  function formatRemaining(remainingMs) {
    if (remainingMs <= 0) return '¡Ya llegó el momento! ♡';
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
      statusTime.textContent = 'Los 31 sobres están disponibles para probar';
      statusHint.textContent = 'En el sitio real, cada sobre tiene su día y solo puedes abrir uno nuevo por fecha.';
      return;
    }
    if (opened.size === config.dias.length) {
      statusTitle.textContent = '¡Abriste todos los sobres, mi amor! ♡';
      statusTime.textContent = '31 recuerdos para volver a visitar';
      statusHint.textContent = 'Puedes releer cualquier sorpresa cuando quieras.';
    } else if (Date.now() < releaseAt(1)) {
      statusTitle.textContent = 'Nuestra historia empieza el 1 de diciembre 💌';
      statusTime.textContent = formatRemaining(releaseAt(1) - Date.now());
      statusHint.textContent = 'A medianoche, hora de Colombia, el primer sobre estará listo para ti.';
    } else if (hasOpenedNewToday()) {
      statusTitle.textContent = 'Hoy ya abriste tu sorpresa, preciosa ♡';
      statusTime.textContent = formatRemaining(nextMidnight() - Date.now());
      statusHint.textContent = 'Este es el tiempo que falta para que puedas abrir otro sobre.';
    } else {
      const today = getDateParts();
      const suggested = config.dias.find(item => !opened.has(item.dia) && Date.now() >= releaseAt(item.dia));
      statusTitle.textContent = '¡Hoy tienes un sobre para descubrir! 💗';
      statusTime.textContent = '¡Ya puedes abrirlo!';
      statusHint.textContent = suggested ? `Puedes descubrir el sobre ${String(suggested.dia).padStart(2, '0')}. Solo uno nuevo hoy, mi flaquita.` : 'Puedes seguir leyendo tus recuerdos abiertos.';
    }
  }

  function refreshCalendar() {
    config.dias.forEach(item => {
      const button = calendar.querySelector(`[data-day="${item.dia}"]`);
      if (!button) return;
      const state = stateForDay(item.dia);
      button.classList.toggle('opened', state === 'opened');
      button.classList.toggle('locked', state === 'future' || state === 'used');
      button.classList.toggle('today-ready', state === 'ready');
      button.querySelector('.day-icon').textContent = state === 'opened' ? '💗' : state === 'ready' ? item.icono : '🔒';
      button.querySelector('.day-mark').textContent = state === 'opened' ? 'Abierto ♡' : state === 'ready' ? 'Abrir sobre' : state === 'used' ? 'Mañana ♡' : 'Próximamente';
      button.setAttribute('aria-label', state === 'opened' ? `Volver a leer el sobre ${item.dia}` : state === 'ready' ? `Abrir sobre ${item.dia}` : state === 'used' ? `Sobre ${item.dia}: hoy ya abriste uno; toca para ver la cuenta regresiva` : `Sobre ${item.dia}: se abre el ${item.dia} de diciembre; toca para ver cuánto falta`);
      button.title = state === 'ready' ? 'Abrir tu regalo de hoy' : state === 'opened' ? 'Volver a leer esta carta' : 'Toca para ver cuánto falta ♡';
    });
  }

  function showDialog() {
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function showWaiting(item, state) {
    activeCountdown = { day: item.dia, state, target: state === 'future' ? releaseAt(item.dia) : nextMidnight() };
    dialogContent.replaceChildren();
    dialogContent.append(element('div', 'dialog-icon waiting-icon', '💌'));
    dialogContent.append(element('p', 'dialog-kicker', `Sobre ${String(item.dia).padStart(2, '0')} · Solo para Luisa`));
    const heading = element('h2', 'dialog-title', state === 'future' ? 'Todavía no, mi flaquita ♡' : 'Por hoy, un detallito es suficiente ♡');
    heading.id = 'dialog-title';
    dialogContent.append(heading);
    dialogContent.append(element('p', 'dialog-message', state === 'future'
      ? `Este sobre guarda una sorpresa que solo podrás descubrir el ${item.dia} de diciembre. Te prometo que vale la pena esperar, preciosa. 💗`
      : 'Mi niña, hoy ya abriste un sobre nuevo. Puedes volver a leer todos los que hayas abierto, pero para descubrir uno nuevo tendremos que esperar a mañana. 💗'));
    const timer = element('div', 'waiting-timer');
    timer.append(element('span', 'waiting-caption', 'Falta exactamente'));
    const digits = element('strong', 'waiting-digits', formatRemaining(activeCountdown.target - Date.now()));
    digits.id = 'waiting-digits';
    digits.setAttribute('role', 'timer');
    timer.append(digits);
    dialogContent.append(timer);
    dialogContent.append(element('p', 'dialog-signature', 'Las cosas lindas también se disfrutan esperando ♡'));
    showDialog();
  }

  function handleDayClick(item) {
    const state = stateForDay(item.dia); // Siempre comprobar de nuevo la fecha.
    if (state === 'future' || state === 'used') showWaiting(item, state);
    else { activeCountdown = null; openDay(item); }
  }

  function updateProgress() {
    const total = Math.min(opened.size, config.dias.length);
    count.innerHTML = `${total} <span>/ ${config.dias.length}</span>`;
    progressBar.style.width = `${(total / config.dias.length) * 100}%`;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function placeholder(icon, text) {
    const node = element('div', 'media-placeholder');
    node.append(element('strong', '', icon));
    node.append(element('span', '', text));
    return node;
  }

  function specialContent(item) {
    if (item.tipo === 'foto') {
      if (item.media) {
        const img = element('img', 'dialog-media');
        img.src = item.media;
        img.alt = `Recuerdo fotográfico del día ${item.dia}`;
        img.onerror = () => img.replaceWith(placeholder('📸', 'Mi niña, esta fotico está en camino. Pronto la veremos aquí. ♡'));
        dialogContent.append(img);
      } else {
        dialogContent.append(placeholder('📸', 'Aquí quiero guardar uno de nuestros recuerdos más bonitos. ♡'));
      }
    }
    if (item.tipo === 'audio') {
      if (item.media) {
        const audio = element('audio', 'dialog-media');
        audio.controls = true; audio.preload = 'none'; audio.src = item.media;
        audio.style.height = '55px';
        dialogContent.append(audio);
      } else {
        dialogContent.append(placeholder('🎙️', 'Aquí irá tu nota de voz grabada para Luisa.'));
      }
    }
    if (item.tipo === 'video') {
      if (item.media) {
        const video = element('video', 'dialog-media');
        video.controls = true; video.preload = 'metadata'; video.src = item.media;
        dialogContent.append(video);
      } else {
        dialogContent.append(placeholder('🎬', 'Aquí irá tu video con sus momentos favoritos.'));
      }
    }
    if (item.tipo === 'cancion') {
      if (item.enlace && /^https?:\/\//i.test(item.enlace)) {
        const link = element('a', 'dialog-link', 'Escuchar nuestra canción ↗');
        link.href = item.enlace; link.rel = 'noopener noreferrer'; link.target = '_blank';
        dialogContent.append(link);
      } else {
        dialogContent.append(placeholder('🎵', 'Esta canción todavía está por llegar. ♡'));
      }
    }
    if (item.tipo === 'cupon') {
      const zone = element('div', 'interaction-zone');
      zone.append(element('div', 'coupon', item.cupon || (item.dia === 25 ? 'VALE POR UN ABRAZO ENORME ♡' : 'VALE POR UNA CITA CONTIGO ♡')));
      zone.append(element('p', 'interaction-text', 'Válido cuando tú quieras, mi flaquita.'));
      dialogContent.append(zone);
    }
    if (item.tipo === 'sorpresa') {
      const zone = element('div', 'interaction-zone');
      const reveal = element('button', '', 'Descubrir mi sorpresa ♡');
      const secret = element('p', 'interaction-text');
      reveal.addEventListener('click', () => {
        secret.textContent = item.secreto || 'Me haces muy feliz ♡';
        reveal.disabled = true;
        reveal.textContent = '¡Sorpresa descubierta!';
        burst(6);
      });
      zone.append(reveal, secret);
      dialogContent.append(zone);
    }
    if (item.tipo === 'juego') {
      const zone = element('div', 'interaction-zone');
      if (item.juego === 'corazones') {
        let taps = 0;
        const heart = element('button', 'heart-game', '♡');
        heart.setAttribute('aria-label', 'Tocar corazón');
        const status = element('p', 'interaction-text', '0 de 5 besitos para ti');
        heart.addEventListener('click', () => {
          taps = Math.min(5, taps + 1);
          heart.textContent = taps === 5 ? '♥' : '♡';
          status.textContent = taps === 5 ? '¡Misión cumplida! Te mando cinco besitos, preciosa. 💗' : `${taps} de 5 besitos para ti`;
          if (taps === 5) { heart.disabled = true; burst(9); }
        });
        zone.append(heart, status);
      } else if (Array.isArray(item.opciones)) {
        const status = element('p', 'interaction-text', 'Elige tu opción favorita:');
        zone.append(status);
        item.opciones.forEach(option => {
          const choice = element('button', '', option);
          choice.addEventListener('click', () => {
            status.textContent = `Elegiste: ${option}. ¡Me encanta la idea, mi amor! ♡`;
            zone.querySelectorAll('button').forEach(b => b.disabled = true);
            burst(5);
          });
          zone.append(choice);
        });
        zone.append(element('p', 'interaction-text', 'Tu elección se muestra aquí, pero no se envía automáticamente. Cuéntamela luego ♡'));
      }
      dialogContent.append(zone);
    }
  }

  function burst(quantity) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < quantity; i++) {
      const piece = element('span', 'heart-burst', i % 2 ? '♡' : '♥');
      piece.style.left = `${10 + Math.random() * 80}%`;
      piece.style.color = i % 2 ? '#d98ba5' : '#6e1d3d';
      piece.style.animationDelay = `${i * 70}ms`;
      document.body.append(piece);
      piece.addEventListener('animationend', () => piece.remove(), { once: true });
    }
  }

  function openDay(item) {
    dialogContent.replaceChildren();
    dialogContent.append(element('div', 'dialog-icon', item.icono));
    dialogContent.append(element('p', 'dialog-kicker', `Día ${item.dia} · Un regalo para Luisa`));
    const heading = element('h2', 'dialog-title', item.titulo);
    heading.id = 'dialog-title';
    dialogContent.append(heading);
    dialogContent.append(element('p', 'dialog-message', item.mensaje));
    specialContent(item);
    dialogContent.append(element('p', 'dialog-signature', 'Con todo mi cariño, para mi flaquita ♡'));
    markOpened(item.dia);
    showDialog();
    if ([24,25,31].includes(item.dia)) burst(12);
  }

  if (preview) document.getElementById('preview-banner').hidden = false;
  config.dias.forEach(item => {
    const button = element('button', 'day-card');
    button.type = 'button';
    button.dataset.day = String(item.dia);
    if ([1, 24, 25, 31].includes(item.dia)) button.classList.add('special');
    // Nunca deshabilitar un sobre futuro: al tocarlo aparece su cuenta regresiva.
    button.append(element('span', 'day-number', String(item.dia).padStart(2, '0')));
    button.append(element('span', 'day-icon', '🔒'));
    button.append(element('span', 'day-mark', 'Próximamente'));
    button.addEventListener('click', () => handleDayClick(item));
    calendar.append(button);
  });
  refreshCalendar();
  updateProgress();
  updateCountdownBanner();
  lastDateKey = getDateParts().key;

  // Un contador vivo: cambia cada segundo, incluso si Luisa deja la página abierta.
  window.setInterval(() => {
    const newKey = getDateParts().key;
    if (newKey !== lastDateKey) {
      lastDateKey = newKey;
      refreshCalendar();
    }
    updateCountdownBanner();
    if (activeCountdown && dialog.open) {
      const digits = document.getElementById('waiting-digits');
      if (digits) {
        const ms = activeCountdown.target - Date.now();
        digits.textContent = formatRemaining(ms);
        if (ms <= 0) {
          const item = config.dias.find(value => value.dia === activeCountdown.day);
          const state = item ? stateForDay(item.dia) : 'future';
          if (item && (state === 'ready' || state === 'opened')) {
            activeCountdown = null;
            dialog.close();
            openDay(item);
          }
        }
      }
    }
  }, 1000);

  closeButton.addEventListener('click', () => { activeCountdown = null; dialog.close(); });
  dialog.addEventListener('click', event => { if (event.target === dialog) { activeCountdown = null; dialog.close(); } });
  dialog.addEventListener('close', () => { activeCountdown = null; });
})();
