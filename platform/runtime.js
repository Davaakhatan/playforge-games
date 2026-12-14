// Mounted by the combined web and native build. Phaser listens on window.
const slug = document.body.dataset.game;
const move = ['A', 'W', 'S', 'D'];
const layouts = {
  'graveyard-roguelike': [...move, 'Space'],
  'graveyard-horror': [...move, 'Shift', 'E', 'Space'],
  'graveyard-shooter': move,
  'graveyard-platformer': ['A', 'D', 'Space'],
  'graveyard-runner': ['W', 'S', 'Space'],
  'zombie-quarantine': [...move, 'Q', 'Shift', 'Space'],
};
const labels = {
  A: '←',
  W: '↑',
  S: '↓',
  D: '→',
  Space:
    slug === 'graveyard-horror' ? 'Close note' :
    slug === 'graveyard-runner' || slug === 'graveyard-platformer'
      ? 'Jump'
      : slug === 'graveyard-roguelike'
        ? 'Strike'
        : 'Fire',
  Shift: slug === 'graveyard-horror' ? 'Sprint' : 'Dash',
  Q: 'Can',
  E: 'Hide',
};
const pad = document.querySelector('nav');
const pressed = new Map();
function send(name, down) {
  const keyCode = { Space: 32, Shift: 16 }[name] || name.charCodeAt(0);
  window.dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', {
      key: name === 'Space' ? ' ' : name.toLowerCase(),
      code:
        name === 'Shift' ? 'ShiftLeft' : name === 'Space' ? name : 'Key' + name,
      keyCode,
      which: keyCode,
      bubbles: true,
      cancelable: true,
    }),
  );
}
function release(id) {
  const name = pressed.get(id);
  if (!name) return;
  pressed.delete(id);
  if (![...pressed.values()].includes(name)) send(name, false);
}
for (const name of layouts[slug] || []) {
  const key = document.createElement('button');
  key.textContent = labels[name];
  key.onpointerdown = (e) => {
    e.preventDefault();
    key.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, name);
    send(name, true);
  };
  key.onlostpointercapture =
    key.onpointerup =
    key.onpointercancel =
      (e) => release(e.pointerId);
  pad.append(key);
}
window.addEventListener('blur', () => [...pressed.keys()].forEach(release));
window.addEventListener('resize', () =>
  requestAnimationFrame(() => window.playforge?.scale.refresh()),
);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) [...pressed.keys()].forEach(release);
});
// Pause and explain controls without opening another window or losing the run.
const help = document.querySelector('dialog');
const toggle = document.querySelector('#guide');
function pauseRun() {
  const game = window.playforge;
  if (!game || help.open) return;
  [...pressed.keys()].forEach(release);
  game.input?.keyboard?.resetKeys?.();
  game.pause();
  game.sound?.pauseAll();
  help.showModal();
}
toggle.onclick = pauseRun;
help.onclose = () => {
  window.playforge.resume();
  window.playforge.sound?.resumeAll();
  toggle.blur();
};
document.querySelector('#back').onclick = () => help.close();
document.querySelector('#restart').onclick = () => location.reload();
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && !e.repeat) {
    if (help.open) help.close();
    else pauseRun();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.playforge?.scene.isActive('GameScene'))
    pauseRun();
});
