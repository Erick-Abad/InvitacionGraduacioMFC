import { HOST_WHATSAPP_NUMBER, HOST_DISPLAY_NAME } from "./config.js";
import { getParam, setText, waLink } from "./utils.js";
import { loadInviteData } from "./storage.js";

let clockTimer = null;
let timeLeftTimer = null;

// ✅ dirección de prueba temporal
const TEST_ADDRESS = "Malecón 2000, Guayaquil, Ecuador";

function startInvite() {
  const splash = document.getElementById("splash-screen");
  splash.style.opacity = "0";
  setTimeout(() => {
    splash.style.display = "none";
    document.getElementById("invitation-body").style.display = "block";
  }, 550);
}
window.__startInvite = startInvite;

/** Parse fecha/hora flexible */
function parseEventDateTime(dateStr, timeStr) {
  const d = (dateStr || "").trim();
  const t = (timeStr || "").trim();

  // yyyy-mm-dd
  let dt = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    dt = new Date(`${d}T00:00:00`);
  }

  // dd/mm/yyyy
  if (!dt && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(d)) {
    const [dd, mm, yyyy] = d.split("/").map(n => parseInt(n, 10));
    dt = new Date(yyyy, mm - 1, dd, 0, 0, 0);
  }

  // "7 Feb 2026" (mes texto)
  if (!dt) {
    const monthMap = {
      ene:"jan", enero:"january",
      feb:"feb", febrero:"february",
      mar:"mar", marzo:"march",
      abr:"apr", abril:"april",
      may:"may", mayo:"may",
      jun:"jun", junio:"june",
      jul:"jul", julio:"july",
      ago:"aug", agosto:"august",
      sep:"sep", septiembre:"september",
      oct:"oct", octubre:"october",
      nov:"nov", noviembre:"november",
      dic:"dec", diciembre:"december",
    };

    const parts = d.split(/\s+/);
    if (parts.length >= 3) {
      const day = parts[0];
      const monRaw = parts[1].toLowerCase();
      const year = parts[2];
      const mon = monthMap[monRaw] || monRaw;
      const parsed = new Date(`${day} ${mon} ${year}`);
      if (!isNaN(parsed.getTime())) dt = parsed;
    }
  }

  if (!dt) return null;

  // Hora: mostrar solo la hora (ya viene en texto)
  // Parse 16:30 o 4:30 PM
  let hours = 0, minutes = 0;

  if (/^\d{1,2}:\d{2}$/.test(t)) {
    const [hh, mm] = t.split(":").map(n => parseInt(n, 10));
    hours = hh; minutes = mm;
  } else if (/am|pm/i.test(t)) {
    const m = t.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    if (m) {
      let hh = parseInt(m[1], 10);
      const mm = parseInt(m[2] || "0", 10);
      const ap = m[3].toUpperCase();
      if (ap === "PM" && hh < 12) hh += 12;
      if (ap === "AM" && hh === 12) hh = 0;
      hours = hh; minutes = mm;
    }
  }

  dt.setHours(hours, minutes, 0, 0);
  return dt;
}

function toISODateInput(dt) {
  // yyyy-mm-dd para input[type=date]
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/* Reloj analógico */
function setClockHands(now) {
  const sec = now.getSeconds();
  const min = now.getMinutes();
  const hr = now.getHours() % 12;

  const secDeg = sec * 6;
  const minDeg = (min + sec / 60) * 6;
  const hrDeg = (hr + min / 60) * 30;

  const h = document.getElementById("handHour");
  const m = document.getElementById("handMinute");
  const s = document.getElementById("handSecond");

  if (h) h.style.transform = `translate(-50%, -100%) rotate(${hrDeg}deg)`;
  if (m) m.style.transform = `translate(-50%, -100%) rotate(${minDeg}deg)`;
  if (s) s.style.transform = `translate(-50%, -100%) rotate(${secDeg}deg)`;
}

function computeTimeLeftText(eventDT) {
  const diff = eventDT.getTime() - Date.now();
  if (diff <= 0) return "¡Hoy es el Baby Shower! 🎉";

  const totalMinutes = Math.floor(diff / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return `Faltan ${days} días, ${hours} horas y ${minutes} minutos para el Baby Shower`;
}

function init() {
  const saved = loadInviteData() || {};

  // Prioridad URL > localStorage > fallback
  const baby  = getParam("baby",  saved.baby  || "Nombre del Bebé");
  const date  = getParam("date",  saved.date  || "7 Feb 2026");
  const time  = getParam("time",  saved.time  || "4:30 PM");
  const place = getParam("place", saved.place || 'Salón "Ositos"');
  const addr  = getParam("addr",  saved.addr  || "Calle Azul #123");

  const guest = getParam("guest", saved.guest || "Invitado/a");
  const max = parseInt(getParam("max", String(saved.max || 2)), 10);
  const maxSafe = Number.isFinite(max) && max > 0 ? Math.min(max, 20) : 2;

  // Pintar datos
  setText("babyName", baby);
  setText("eventDate", date);
  setText("eventTime", time); // ✅ mostrar SOLO hora
  setText("eventPlace", place);
  setText("eventAddress", addr);

  setText("guestNameLabel", guest);

  // 6) Confirmación: Invitado + Cupos reservados (no editable)
  setText("fixedGuest", guest);
  setText("fixedReservation", String(maxSafe));

  // Fecha/hora parse para modales
  const eventDT = parseEventDateTime(date, time);

  // 2) Fecha click → calendario interactivo
  const dateEl = document.getElementById("eventDate");
  if (dateEl && eventDT) {
    dateEl.addEventListener("click", () => {
      const modalEl = document.getElementById("calendarModal");
      const modal = new bootstrap.Modal(modalEl);

      const input = document.getElementById("calendarInput");
      input.value = toISODateInput(eventDT); // “resalta” el evento dejándolo seleccionado
      setText("eventDateBadge", date);

      modal.show();
    });
  }

  // 3) Hora click → reloj + mensaje faltan X...
  const timeEl = document.getElementById("eventTime");
  if (timeEl && eventDT) {
    timeEl.addEventListener("click", () => {
      const modalEl = document.getElementById("clockModal");
      const modal = new bootstrap.Modal(modalEl);

      // iniciar reloj
      if (clockTimer) clearInterval(clockTimer);
      setClockHands(new Date());
      clockTimer = setInterval(() => setClockHands(new Date()), 1000);

      // mensaje faltan X...
      const out = document.getElementById("timeLeftText");
      const updateText = () => {
        out.textContent = computeTimeLeftText(eventDT);
      };

      if (timeLeftTimer) clearInterval(timeLeftTimer);
      updateText();
      timeLeftTimer = setInterval(updateText, 30 * 1000); // actualiza cada 30s mientras modal abierto

      modal.show();

      modalEl.addEventListener("hidden.bs.modal", () => {
        if (clockTimer) clearInterval(clockTimer);
        if (timeLeftTimer) clearInterval(timeLeftTimer);
        clockTimer = null;
        timeLeftTimer = null;
      }, { once: true });
    });
  }

  // 4) Lugar click → mapa interactivo (dirección de prueba)
  const placeEl = document.getElementById("eventPlace");
  if (placeEl) {
    placeEl.addEventListener("click", () => {
      const modalEl = document.getElementById("mapModal");
      const modal = new bootstrap.Modal(modalEl);

      // Dirección temporal
      setText("mapAddressLabel", TEST_ADDRESS);

      // Mapa embed (sin API Key)
      const q = encodeURIComponent(TEST_ADDRESS);
      const iframe = document.getElementById("mapFrame");
      iframe.src = `https://www.google.com/maps?q=${q}&output=embed`;

      modal.show();
    });
  }

  // Botón confirmar por WhatsApp (mensaje claro y ordenado)
  document.getElementById("btnConfirm").addEventListener("click", (e) => {
    e.preventDefault();

    const msg =
`Hola ${HOST_DISPLAY_NAME} 👋
💙 Confirmación de Asistencia

Por favor verifica los datos de tu invitación:
• Invitado: ${guest}
• Cupos reservados: ${maxSafe}

Confirmo mi asistencia para ayudarlos a organizar este momento tan especial.
¡Nos vemos pronto! 👶🎉

Evento:
• Bebé: ${baby}
• Fecha: ${date}
• Hora: ${time}
• Lugar: ${place}
• Dirección: ${addr}`;

    window.open(waLink(HOST_WHATSAPP_NUMBER, msg), "_blank");
  });
}

init();
