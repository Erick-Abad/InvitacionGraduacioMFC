// assets/js/storage.js
const KEY = "babyshower_invite_data_v1";

export function saveInviteData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function loadInviteData() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
