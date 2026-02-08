# Invitación Baby Shower (Web) – Proyecto listo para VS Code

## ✅ Qué incluye
- **Pantalla de bienvenida** (sobre) + animación simple
- **Invitación estilo “tarjeta en celular”** (similar a tu referencia)
- **Generador de link** con parámetros (nombre del invitado + cupo máximo)
- **Botón para enviar por WhatsApp** el link generado
- **RSVP** (confirmación) que envía mensaje por WhatsApp al anfitrión

> **No requiere backend.** Todo funciona con parámetros en la URL.

---

## 1) Cómo abrir
1. Descomprime el ZIP.
2. Abre la carpeta en **Visual Studio Code**.
3. Abre `index.html` con Live Server (o doble clic).

---

## 2) Configurar el WhatsApp del anfitrión
Edita:
`assets/js/config.js`

Cambia:
- `HOST_WHATSAPP_NUMBER` → número en formato internacional **sin +** (Ej: Ecuador: 5939xxxxxxxx)
- `HOST_DISPLAY_NAME` → nombre a mostrar

---

## 3) Cómo usar (flujo)
### A) Generar invitación para una persona
1. Abre `index.html`.
2. Completa: nombre del bebé, fecha, hora, lugar, etc.
3. Completa **Nombre del invitado** y **Cupo máximo**.
4. Presiona **Generar link** y luego **Enviar por WhatsApp**.

### B) Invitado abre el link
- Verá `invite.html` con su **nombre** y su **cupo máximo**.
- Puede confirmar asistencia y eso enviará un mensaje al WhatsApp del anfitrión.

---

## 4) Personalización rápida
- Diseño principal: `assets/css/styles.css`
- Lógica de invitación: `assets/js/invite.js`
- Lógica de generador: `assets/js/generator.js`

---

## 5) Hosting (para que el link funcione)
Puedes subir la carpeta a:
- GitHub Pages
- Netlify
- Vercel
- Hosting tradicional

El link que se envía por WhatsApp debe ser la URL pública, por ejemplo:
`https://tudominio.com/invite.html?...`

En local también funciona para probar.

¡Listo! ✨
