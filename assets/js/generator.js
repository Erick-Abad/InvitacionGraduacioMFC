import { waLink } from "./utils.js";
import { saveInviteData } from "./storage.js";
import { DEFAULT_INVITE_MESSAGE } from "./config.js";

function val(id) {
  const el = document.getElementById(id);
  return el ? (el.value || "").trim() : "";
}

// 🔁 Lee primero nuevo ID, si no existe usa el viejo
function valAny(ids = []) {
  for (const id of ids) {
    const v = val(id);
    if (v) return v;
  }
  return "";
}

// Token único para que CADA LINK SEA DIFERENTE
function uniqueToken() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildInviteUrl(data) {
  const url = new URL("invite.html", window.location.href);

  url.searchParams.set("student", data.student);
  url.searchParams.set("promo", data.promo);
  url.searchParams.set("year", data.year);

  url.searchParams.set("date", data.date);
  url.searchParams.set("time", data.time);
  url.searchParams.set("place", data.place);
  url.searchParams.set("addr", data.addr);

  url.searchParams.set("dress", data.dress);

  if (data.msg) url.searchParams.set("msg", data.msg);

  url.searchParams.set("guest", data.guest);
  url.searchParams.set("max", String(data.max));

  // ✅ link único
  url.searchParams.set("id", data.id);

  return url.toString();
}

function buildData() {
  // ✅ soporte IDs nuevos y viejos
  const student = valAny(["studentName", "babyName"]) || "Nombre del Graduado/a";
  const promo   = valAny(["promotion"]) || "Promoción";
  const year    = valAny(["gradYear"]) || "2026";

  const date  = valAny(["eventDate"]) || "7 Feb 2026";
  const time  = valAny(["eventTime"]) || "4:30 PM";
  const place = valAny(["eventPlace"]) || "Unidad Educativa Miguel Febres Cordero";
  const addr  = valAny(["eventAddress"]) || "Guayaquil, Ecuador";

  const dress = valAny(["dressCode"]) || "Formal";
  const msg   = valAny(["customMessage"]);

  const guest = valAny(["guestName"]) || "Invitado/a";
  const max   = Math.max(1, Math.min(parseInt(valAny(["maxGuests"]) || "2", 10), 20));

  const phone = valAny(["guestPhone"]);
  const id = uniqueToken();

  return { student, promo, year, date, time, place, addr, dress, msg, guest, max, phone, id };
}

let lastLink = "";

function setButtons(enabled) {
  document.getElementById("btnWhatsApp").disabled = !enabled;
  document.getElementById("btnCopy").disabled = !enabled;
}

/**
 * Normaliza números ecuatorianos a formato wa.me
 */
function normalizeEcuadorPhone(input) {
  if (!input) return null;

  let n = String(input).replace(/\D/g, "");

  if (n.length === 10 && n.startsWith("0")) n = "593" + n.substring(1);
  if (n.length === 9 && n.startsWith("9")) n = "593" + n;

  if (n.startsWith("593")) {
    if (n.length === 12 && n[3] === "9") return n;
  }
  return null;
}

document.getElementById("btnGenerate").addEventListener("click", () => {
  const data = buildData();
  saveInviteData(data);

  lastLink = buildInviteUrl(data);
  document.getElementById("linkBox").textContent = lastLink;
  setButtons(true);
});

document.getElementById("btnCopy").addEventListener("click", async () => {
  if (!lastLink) return;
  try {
    await navigator.clipboard.writeText(lastLink);
    alert("✅ Link copiado.");
  } catch {
    alert("No se pudo copiar automáticamente. Copia el link manualmente.");
  }
});

document.getElementById("btnWhatsApp").addEventListener("click", () => {
  const data = buildData();
  saveInviteData(data);

  lastLink = buildInviteUrl(data);
  document.getElementById("linkBox").textContent = lastLink;
  setButtons(true);

  const phoneEC = normalizeEcuadorPhone(data.phone);
  if (!phoneEC) {
    alert(
      "❌ Solo se permite enviar a números ecuatorianos.\n\n" +
      "Ejemplos válidos:\n• 0991234567\n• 991234567\n• 593991234567\n\n" +
      "Intenta nuevamente 🇪🇨"
    );
    return;
  }

  const guestDisplay = (data.guest || "Hola").trim();

  const msg =
`${DEFAULT_INVITE_MESSAGE}

💚 ${guestDisplay}, con mucha alegría te invitamos a la ceremonia de graduación 🎓✨
del Colegio Miguel Febres Cordero.

📌 Datos del evento:
• Graduado/a: ${data.student}
• Promoción: ${data.promo} - ${data.year}
• Fecha: ${data.date}
• Hora: ${data.time}
• Lugar: ${data.place}

📩 Invitación:
${lastLink}

¡Te esperamos con muchísimo cariño! 💚🎓`;

  window.open(waLink(phoneEC, msg), "_blank");
});
