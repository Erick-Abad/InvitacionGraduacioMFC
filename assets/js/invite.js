import { getParam, setText } from "./utils.js";
import { loadInviteData } from "./storage.js";

let digitalTimer = null;
let timeLeftTimer = null;

// ✅ MAPA EMBED FIJO (tu link)
const MAP_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3986.6584680862834!2d-79.8781435!3d-2.2804634999999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x902d657690543b83%3A0xdc48958409f13b5d!2sUnidad%20Educativa%20Miguel%20Febres%20Cordero!5e0!3m2!1ses-419!2sec!4v1770588615981!5m2!1ses-419!2sec";

function startInvite() {
  const splash = document.getElementById("splash-screen");
  splash.style.opacity = "0";
  setTimeout(() => {
    splash.style.display = "none";
    document.getElementById("invitation-body").style.display = "block";
  }, 550);
}
window.__startInvite = startInvite;

function parseEventDateTime(dateStr, timeStr) {
  const d = (dateStr || "").trim();
  const t = (timeStr || "").trim();

  let dt = null;

  // yyyy-mm-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) dt = new Date(`${d}T00:00:00`);

  // dd/mm/yyyy
  if (!dt && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(d)) {
    const [dd, mm, yyyy] = d.split("/").map(n => parseInt(n, 10));
    dt = new Date(yyyy, mm - 1, dd, 0, 0, 0);
  }

  // "7 Feb 2026"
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

  // parse hora (16:30 o 4:30 PM)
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
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function computeTimeLeft(eventDT) {
  const diff = eventDT.getTime() - Date.now();
  if (diff <= 0) return "¡Hoy es la Graduación! 🎓✨";

  const totalMinutes = Math.floor(diff / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return `Faltan ${days} días, ${hours} horas y ${minutes} minutos 🎓`;
}

function formatClock(now) {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function init() {
  const saved = loadInviteData() || {};

  // ✅ Datos graduación
  const student = getParam("student", saved.student || "Nombre del Graduado/a");
  const promo   = getParam("promo", saved.promo || "Promoción");
  const year    = getParam("year", saved.year || "2026");

  const date  = getParam("date", saved.date || "7 Feb 2026");
  const time  = getParam("time", saved.time || "4:30 PM");
  const place = getParam("place", saved.place || "Unidad Educativa Miguel Febres Cordero");
  const addr  = getParam("addr", saved.addr || "Guayaquil, Ecuador");

  const dress = getParam("dress", saved.dress || "Formal");
  const msg   = getParam("msg", saved.msg || "");

  const guest = getParam("guest", saved.guest || "Invitado/a");
  const max = parseInt(getParam("max", String(saved.max || 2)), 10);
  const maxSafe = Number.isFinite(max) && max > 0 ? Math.min(max, 20) : 2;

  // Pintar datos
  setText("studentName", student);
  setText("promotion", promo);
  setText("gradYear", year);

  setText("eventDate", date);
  setText("eventTime", time);
  setText("eventPlace", place);
  setText("eventAddress", addr);

  setText("dressCode", dress);

  setText("guestNameLabel", guest);
  setText("fixedGuest", guest);
  setText("fixedReservation", String(maxSafe));

  // Mensaje opcional
  if (msg && msg.trim()) {
    const box = document.getElementById("messageBox");
    if (box) box.style.display = "block";
    setText("customMessageText", msg);
  }

  const eventDT = parseEventDateTime(date, time);

  // Fecha click → calendario
  const dateEl = document.getElementById("eventDate");
  if (dateEl && eventDT) {
    dateEl.addEventListener("click", () => {
      const modalEl = document.getElementById("calendarModal");
      if (!modalEl || !window.bootstrap?.Modal) return;

      const modal = new window.bootstrap.Modal(modalEl);

      const input = document.getElementById("calendarInput");
      if (input) input.value = toISODateInput(eventDT);
      setText("eventDateBadge", date);

      modal.show();
    });
  }

  // Hora click → reloj digital + countdown
  const timeEl = document.getElementById("eventTime");
  if (timeEl && eventDT) {
    timeEl.addEventListener("click", () => {
      const modalEl = document.getElementById("clockModal");
      if (!modalEl || !window.bootstrap?.Modal) return;

      const modal = new window.bootstrap.Modal(modalEl);

      const digital = document.getElementById("digitalClock");
      const out = document.getElementById("timeLeftText");

      const updateClock = () => {
        if (digital) digital.textContent = formatClock(new Date());
      };

      const updateCountdown = () => {
        if (out) out.textContent = computeTimeLeft(eventDT);
      };

      if (digitalTimer) clearInterval(digitalTimer);
      if (timeLeftTimer) clearInterval(timeLeftTimer);

      updateClock();
      updateCountdown();

      digitalTimer = setInterval(updateClock, 1000);
      timeLeftTimer = setInterval(updateCountdown, 30 * 1000);

      modal.show();

      modalEl.addEventListener("hidden.bs.modal", () => {
        if (digitalTimer) clearInterval(digitalTimer);
        if (timeLeftTimer) clearInterval(timeLeftTimer);
        digitalTimer = null;
        timeLeftTimer = null;
      }, { once: true });
    });
  }

  // Lugar click → mapa embed fijo
  const placeEl = document.getElementById("eventPlace");
  if (placeEl) {
    placeEl.addEventListener("click", () => {
      const modalEl = document.getElementById("mapModal");
      if (!modalEl || !window.bootstrap?.Modal) return;

      const modal = new window.bootstrap.Modal(modalEl);

      setText("mapAddressLabel", "Unidad Educativa Miguel Febres Cordero");

      const iframe = document.getElementById("mapFrame");
      if (iframe) iframe.src = MAP_EMBED_URL;

      modal.show();
    });
  }
}

init();
