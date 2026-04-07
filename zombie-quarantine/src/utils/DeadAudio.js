const AUDIO_KEY = 'playforge-zombie-quarantine-muted';

export default class DeadAudio {
  constructor(scene) {
    this.scene = scene;
    this.context = null;
  }

  unlock() {
    if (this.context) {
      return;
    }

    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      this.context = AudioContextCtor ? new AudioContextCtor() : null;
    } catch {
      this.context = null;
    }
  }

  isMuted() {
    return this.scene.game.registry.get('zqMuted') === true;
  }

  toggleMute() {
    const next = !this.isMuted();
    this.scene.game.registry.set('zqMuted', next);
    window.localStorage.setItem(AUDIO_KEY, next ? '1' : '0');
  }

  static bootRegistry(game) {
    const muted = window.localStorage.getItem(AUDIO_KEY) === '1';
    game.registry.set('zqMuted', muted);
  }

  tone(frequency, duration, type = 'square', gainValue = 0.024, slideTo = null) {
    if (!this.context || this.isMuted()) {
      return;
    }

    if (this.context.state === 'suspended') {
      this.context.resume();
    }

    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) {
      osc.frequency.linearRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(520, 0.06, 'square', 0.014, 420);
  }

  shoot() {
    this.tone(180, 0.08, 'sawtooth', 0.024, 110);
  }

  hit() {
    this.tone(120, 0.09, 'triangle', 0.028, 70);
  }

  zombieDown() {
    this.tone(210, 0.1, 'square', 0.022, 90);
  }

  explosion() {
    this.tone(72, 0.22, 'sawtooth', 0.04, 34);
  }

  pickup() {
    this.tone(520, 0.14, 'triangle', 0.02, 760);
  }

  wave() {
    this.tone(330, 0.12, 'square', 0.026, 480);
    this.tone(480, 0.18, 'triangle', 0.02, 640);
  }

  loss() {
    this.tone(180, 0.26, 'sawtooth', 0.03, 72);
  }
}
