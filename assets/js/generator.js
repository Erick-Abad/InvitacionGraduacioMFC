import { waLink } from "./utils.js";
import { saveInviteData } from "./storage.js";

function val(id) {
  return (document.getElementById(id).value || "").trim();
}

function buildInviteUrl(data) {
  const url = new URL(window.location.href);
  url.pathname = url.pathname.replace(/\/[^/]*$/, "/invite.html");

  url.searchParams.set("baby", data.baby);
  url.searchParams.set("date", data.date);
  url.searchParams.set("time", data.time);
  url.searchParams.set("place", data.place);
  url.searchParams.set("addr", data.addr);

  url.searchParams.set("guest", data.guest);
  url.searchParams.set("max", String(data.max));

  return url.toString();
}

function buildData() {
  const baby = val("babyName") || "Nombre del Bebé";
  const date = val("eventDate") || "7 Feb 2026";
  const time = val("eventTime") || "4:30 PM";
  const place = val("eventPlace") || 'Salón "Ositos"';
  const addr = val("eventAddress") || "Calle Azul #123";

  const guest = val("guestName") || "Invitado/a";
  const max = Math.max(1, Math.min(parseInt(val("maxGuests") || "2", 10), 20));
  const phone = val("guestPhone"); // Ecuador

  return { baby, date, time, place, addr, guest, max, phone };
}

let lastLink = "";

function setButtons(enabled) {
  document.getElementById("btnWhatsApp").disabled = !enabled;
  document.getElementById("btnCopy").disabled = !enabled;
}

/**
 * Normaliza números ecuatorianos a formato wa.me:
 * - 09xxxxxxxx  -> 5939xxxxxxxx
 * - 9xxxxxxxx   -> 5939xxxxxxxx
 * - 5939xxxxxxx -> 5939xxxxxxxx
 * - +5939xxxxxx -> 5939xxxxxxxx
 * Retorna null si NO es Ecuador válido
 */
function normalizeEcuadorPhone(input) {
  if (!input) return null;

  // solo dígitos
  let n = String(input).replace(/\D/g, "");

  // si empieza con 0 y tiene 10 dígitos (09xxxxxxxx)
  if (n.length === 10 && n.startsWith("0")) {
    n = "593" + n.substring(1); // quita 0, agrega 593
  }

  // si tiene 9 dígitos y empieza con 9 (celular sin 0)
  if (n.length === 9 && n.startsWith("9")) {
    n = "593" + n;
  }

  // si ya viene con 593...
  if (n.startsWith("593")) {
    // celulares Ecuador normalmente: 593 + 9 + 8 dígitos = 12 dígitos
    // Ej: 593991234567 (12)
    if (n.length === 12 && n[3] === "9") return n;
  }

  return null;
}

document.getElementById("btnGenerate").addEventListener("click", () => {
  const data = buildData();

  // Guardar para que invite.html lo tome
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
  if (!lastLink) return;

  const data = buildData();
  saveInviteData(data);

  const phoneEC = normalizeEcuadorPhone(data.phone);

  if (!phoneEC) {
    alert(
      "❌ Solo se permite enviar a números ecuatorianos.\n\n" +
      "Ejemplos válidos:\n" +
      "• 0991234567\n" +
      "• 991234567\n" +
      "• 593991234567\n\n" +
      "Intenta nuevamente 🇪🇨"
    );
    return;
  }

  const guestDisplay = (data.guest || "Hola").trim();

const msg =
`Con muchísimo amor, ${guestDisplay} te invitan a celebrar el Baby Shower de su amado principe 👶

Será un encuentro lleno de ternura, alegría y emoción. Nos haría inmensamente felices contar con tu presencia para compartir juntos esta dulce espera.

Agradecemos de corazón tu compañía y cualquier detalle que desees obsequiar a nuestro bebé, quien ya es profundamente amado 💖.

Por favor, confirma tu asistencia en el siguiente link 📩:
${lastLink}

Te pedimos amablemente puntualidad, ya que el local estará reservado de 15:00 a 19:00 hrs.

¡Te esperamos con mucha ilusión para celebrar juntos este momento tan especial! ✨💕`;

window.open(waLink(phoneEC, msg), "_blank");

});

// Guardar en vivo mientras escribes
[
  "babyName",
  "eventDate",
  "eventTime",
  "eventPlace",
  "eventAddress",
  "guestName",
  "maxGuests",
  "guestPhone",
].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("input", () => saveInviteData(buildData()));
});
