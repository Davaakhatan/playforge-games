export default class StudyAudio {
  static context = null;

  constructor(scene) {
    this.scene = scene;
  }

  isMuted() {
    return Boolean(this.scene.game.registry.get('studyMuted'));
  }

  toggleMute() {
    const next = !this.isMuted();
    this.scene.game.registry.set('studyMuted', next);
    return next;
  }

  unlock() {
    const context = this.getContext();
    if (!context) {
      return;
    }

    if (context.state === 'suspended') {
      context.resume();
    }
  }

  getContext() {
    if (StudyAudio.context) {
      return StudyAudio.context;
    }

    if (typeof window === 'undefined') {
      return null;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }

    StudyAudio.context = new AudioContextClass();
    return StudyAudio.context;
  }

  playTone(frequency, duration, options = {}) {
    if (this.isMuted()) {
      return;
    }

    const context = this.getContext();
    if (!context) {
      return;
    }

    const now = context.currentTime + (options.delay ?? 0);
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = options.type ?? 'triangle';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      options.toFrequency ?? Math.max(80, frequency * 0.9),
      now + duration
    );

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(options.volume ?? 0.035, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  click() {
    this.playTone(420, 0.09, { volume: 0.03, type: 'square', toFrequency: 500 });
  }

  correct() {
    this.playTone(540, 0.12, { volume: 0.04, type: 'triangle', toFrequency: 760 });
    this.playTone(760, 0.14, { delay: 0.02, volume: 0.03, type: 'sine', toFrequency: 980 });
  }

  wrong() {
    this.playTone(280, 0.18, { volume: 0.04, type: 'sawtooth', toFrequency: 160 });
  }

  burst() {
    this.playTone(660, 0.15, { volume: 0.04, type: 'triangle', toFrequency: 940 });
    this.playTone(940, 0.18, { delay: 0.03, volume: 0.03, type: 'sine', toFrequency: 1280 });
  }

  finish() {
    this.playTone(520, 0.18, { volume: 0.035, type: 'triangle', toFrequency: 720 });
    this.playTone(720, 0.22, { delay: 0.05, volume: 0.03, type: 'triangle', toFrequency: 980 });
  }
}
