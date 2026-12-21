'use strict';
// ---------- texts: messages on the phone ----------
// The phone's systems load after this one (see index.html): seasons, cooking, errands, the bank, delivery,
// crew, cars, court, the rival boss and pets, one file each.
function sms(from, msg, cls) {
  msg = gx(msg);
  S.texts.unshift({ from, msg, day: S.day, t: Math.floor(S.min) });
  S.texts = S.texts.slice(0, 40);
  S.unread = (S.unread || 0) + 1;
  toast(`${from}: ${msg}`, cls || '', from);
}
