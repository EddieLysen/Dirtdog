'use strict';
// ---------- cars ----------
const carNear = () =>
  S.car && S.car.px != null && S.scene === 'town' && Math.hypot(S.px - S.car.px, S.py - S.car.py) < 30;
function toggleDrive() {
  const mc = myCar();
  if (!mc) return toast("You don't own a car. Buy one from the phone (P).");
  if (S.scene !== 'town') return;
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
    toast('Parked.');
    return;
  }
  if (famOut()) toast(`${famWho()} hop${S.fam.jenn && S.fam.nathan ? '' : 's'} in.`);
  if (S.car.px != null && !carNear()) return toast('Your car is parked somewhere else. Walk to it.', 'bad');
  S.driving = true;
  S.car.px = null;
}
const RACE_SPOT = [78, 28];
