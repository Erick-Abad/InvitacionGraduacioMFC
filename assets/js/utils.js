export function getParam(name, fallback = "") {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(name);
  return value === null || value === "" ? fallback : value;
}

export function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

export function waLink(phone, text) {
  const clean = String(phone || "").replace(/\D/g, "");
  const encoded = encodeURIComponent(text || "");
  // wa.me requiere teléfono sin '+'
  return `https://wa.me/${clean}?text=${encoded}`;
}
