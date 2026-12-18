'use strict';
// =================== LIFE SYSTEMS: phone, seasons, cooking, crew, cars, court, rival ===================
// ---------- texts ----------
function sms(from, msg, cls) {
  msg = gx(msg);
  S.texts = S.texts || [];
  S.texts.unshift({ from, msg, day: S.day, t: Math.floor(S.min) });
  S.texts = S.texts.slice(0, 40);
  S.unread = (S.unread || 0) + 1;
  toast(`${from}: ${msg}`, cls || '', from);
}
