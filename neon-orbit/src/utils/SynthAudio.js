const SEMITONE_RATIO = Math.pow(2, 1 / 12);

function note(root, offset) {
  return root * Math.pow(SEMITONE_RATIO, offset);
}

export default class SynthAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicMode = null;
    this.sceneMode = 'menu';
    this.musicTimer = null;
    this.musicStep = 0;
    this.lastGameOverAt = 0;

    try {
      this.isMuted = localStorage.getItem('neonOrbitMuted') === '1';
    } catch (_error) {
      this.isMuted = false;
    }

    this.patterns = {
      menu: {
        root: 220,
        stepMs: 220,
        bassGain: 0.055,
        leadGain: 0.032,
        padGain: 0.024,
        leadType: 'triangle',
        steps: [
          { bass: -12, pad: [0, 7, 12], lead: [12] },
          { bass: null, pad: null, lead: [14] },
          { bass: -5, pad: [2, 9, 14], lead: [16] },
          { bass: null, pad: null, lead: [14] },
          { bass: -7, pad: [4, 11, 16], lead: [19] },
          { bass: null, pad: null, lead: [16] },
          { bass: -5, pad: [2, 9, 14], lead: [14] },
          { bass: null, pad: null, lead: [11] }
        ]
      },
      game: {
        root: 174.61,
        stepMs: 170,
        bassGain: 0.062,
        leadGain: 0.038,
        padGain: 0.018,
        leadType: 'square',
        steps: [
          { bass: -12, pad: [0, 7, 10], lead: [12, 19] },
          { bass: null, pad: null, lead: [15] },
          { bass: -10, pad: [2, 9, 12], lead: [14] },
          { bass: null, pad: null, lead: [10] },
          { bass: -7, pad: [5, 12, 15], lead: [17, 12] },
          { bass: null, pad: null, lead: [14] },
          { bass: -10, pad: [2, 9, 12], lead: [12] },
          { bass: null, pad: null, lead: [10] }
        ]
      },
      gameover: {
        root: 196,
        stepMs: 260,
        bassGain: 0.05,
        leadGain: 0.028,
        padGain: 0.022,
        leadType: 'sine',
        steps: [
          { bass: -12, pad: [0, 3, 7], lead: [10] },
          { bass: null, pad: null, lead: [8] },
          { bass: -14, pad: [-2, 1, 5], lead: [7] },
          { bass: null, pad: null, lead: [5] },
          { bass: -17, pad: [-5, -2, 2], lead: [3] },
          { bass: null, pad: null, lead: [2] },
          { bass: -19, pad: [-7, -4, 0], lead: [0] },
          { bass: null, pad: null, lead: [-2] }
        ]
      }
    };
  }

  bindSceneInput(scene) {
    scene.input.once('pointerdown', () => {
      this.unlock();
    });

    if (scene.input.keyboard) {
      scene.input.keyboard.once('keydown', () => {
        this.unlock();
      });
    }
  }

  ensureContext() {
    if (this.ctx) return true;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.gain.value = 0.7;
    this.sfxGain.gain.value = 1;

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applyMute();
    return true;
  }

  applyMute() {
    if (!this.masterGain || !this.ctx) return;

    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.42, this.ctx.currentTime, 0.015);
  }

  unlock() {
    if (!this.ensureContext()) return false;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.applyMute();
    this.startMusic(this.sceneMode);
    return true;
  }

  setScene(mode) {
    this.sceneMode = mode;
    this.startMusic(mode);
  }

  toggleMuted() {
    this.isMuted = !this.isMuted;

    try {
      localStorage.setItem('neonOrbitMuted', this.isMuted ? '1' : '0');
    } catch (_error) {
      // Ignore storage failures.
    }

    if (!this.ensureContext()) {
      return this.isMuted;
    }

    this.applyMute();
    return this.isMuted;
  }

  getMuteLabel() {
    return this.isMuted ? '[ SOUND OFF ]' : '[ SOUND ON ]';
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  startMusic(mode) {
    if (this.musicMode === mode && this.musicTimer) return;

    this.stopMusic();
    this.musicMode = mode;
    this.musicStep = 0;

    if (!this.ensureContext() || this.ctx.state === 'suspended') {
      return;
    }

    const pattern = this.patterns[mode] || this.patterns.menu;

    const tick = () => {
      if (this.musicMode !== mode) return;

      const when = this.ctx.currentTime + 0.04;
      const step = pattern.steps[this.musicStep % pattern.steps.length];
      this.playPatternStep(pattern, step, when);
      this.musicStep += 1;
      this.musicTimer = window.setTimeout(tick, pattern.stepMs);
    };

    tick();
  }

  playPatternStep(pattern, step, when) {
    if (!step) return;

    if (step.pad) {
      step.pad.forEach((offset, index) => {
        this.playTone({
          freq: note(pattern.root, offset),
          type: 'triangle',
          duration: (pattern.stepMs / 1000) * 1.8,
          gain: pattern.padGain * (index === 0 ? 1 : 0.85),
          when: when + index * 0.015,
          detune: index * 3 - 2,
          pan: index * 0.12 - 0.12,
          bus: 'music',
          filterFrequency: 1400
        });
      });
    }

    if (step.bass !== null && step.bass !== undefined) {
      this.playTone({
        freq: note(pattern.root, step.bass),
        type: 'triangle',
        duration: (pattern.stepMs / 1000) * 0.94,
        gain: pattern.bassGain,
        when,
        detune: -5,
        bus: 'music',
        filterFrequency: 460
      });
    }

    if (step.lead) {
      step.lead.forEach((offset, index) => {
        this.playTone({
          freq: note(pattern.root, offset),
          type: pattern.leadType,
          duration: (pattern.stepMs / 1000) * 0.55,
          gain: pattern.leadGain * (index === 0 ? 1 : 0.78),
          when: when + index * 0.03,
          pan: index === 0 ? -0.16 : 0.16,
          detune: index === 0 ? -2 : 2,
          bus: 'music',
          filterFrequency: 2800
        });
      });
    }
  }

  playTone({
    freq,
    type = 'sine',
    duration = 0.14,
    gain = 0.08,
    when,
    attack = 0.006,
    release = 0.1,
    pan = 0,
    detune = 0,
    bus = 'sfx',
    filterFrequency = 2400
  }) {
    if (!this.ensureContext() || this.ctx.state === 'suspended' || this.isMuted) return;

    const startAt = when || this.ctx.currentTime;
    const oscillator = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();
    const destination = bus === 'music' ? this.musicGain : this.sfxGain;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(24, freq), startAt);
    oscillator.detune.setValueAtTime(detune, startAt);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFrequency, startAt);
    filter.Q.setValueAtTime(0.5, startAt);

    amp.gain.setValueAtTime(0.0001, startAt);
    amp.gain.exponentialRampToValueAtTime(gain, startAt + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, startAt + duration + release);

    oscillator.connect(filter);
    filter.connect(amp);

    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, startAt);
      amp.connect(panner);
      panner.connect(destination);
    } else {
      amp.connect(destination);
    }

    oscillator.start(startAt);
    oscillator.stop(startAt + duration + release + 0.02);
  }

  playUiTap() {
    this.playTone({
      freq: 660,
      type: 'triangle',
      duration: 0.05,
      gain: 0.04,
      filterFrequency: 3000
    });
  }

  playStart() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.01 : undefined;
    this.playTone({ freq: 392, type: 'triangle', duration: 0.08, gain: 0.05, when: now, pan: -0.1, filterFrequency: 2600 });
    this.playTone({ freq: 523.25, type: 'triangle', duration: 0.1, gain: 0.06, when: now ? now + 0.06 : undefined, pan: 0.1, filterFrequency: 3200 });
  }

  playShift() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.005 : undefined;
    this.playTone({ freq: 280, type: 'sine', duration: 0.045, gain: 0.03, when: now, filterFrequency: 1600 });
    this.playTone({ freq: 420, type: 'triangle', duration: 0.05, gain: 0.03, when: now ? now + 0.025 : undefined, filterFrequency: 2200 });
  }

  playCollect(rare = false) {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.005 : undefined;
    const base = rare ? 440 : 520;
    this.playTone({ freq: base, type: 'triangle', duration: 0.05, gain: rare ? 0.06 : 0.045, when: now, filterFrequency: 3200 });
    this.playTone({ freq: base * 1.5, type: 'sine', duration: rare ? 0.12 : 0.08, gain: rare ? 0.06 : 0.04, when: now ? now + 0.03 : undefined, filterFrequency: 3800 });
    if (rare) {
      this.playTone({ freq: base * 2.1, type: 'sine', duration: 0.12, gain: 0.05, when: now ? now + 0.06 : undefined, filterFrequency: 4200 });
    }
  }

  playAlert() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.005 : undefined;
    this.playTone({ freq: 310, type: 'square', duration: 0.05, gain: 0.025, when: now, filterFrequency: 1800 });
    this.playTone({ freq: 260, type: 'square', duration: 0.05, gain: 0.022, when: now ? now + 0.06 : undefined, filterFrequency: 1400 });
  }

  playPulse() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.005 : undefined;
    this.playTone({ freq: 196, type: 'triangle', duration: 0.08, gain: 0.06, when: now, filterFrequency: 1200 });
    this.playTone({ freq: 392, type: 'sawtooth', duration: 0.14, gain: 0.055, when: now ? now + 0.02 : undefined, filterFrequency: 1600 });
    this.playTone({ freq: 784, type: 'sine', duration: 0.22, gain: 0.045, when: now ? now + 0.04 : undefined, filterFrequency: 3400 });
  }

  playStageUp() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.01 : undefined;
    [261.63, 329.63, 392, 523.25].forEach((freq, index) => {
      this.playTone({
        freq,
        type: 'triangle',
        duration: 0.09,
        gain: 0.06,
        when: now ? now + index * 0.055 : undefined,
        filterFrequency: 3000
      });
    });
  }

  playHit() {
    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.005 : undefined;
    this.playTone({ freq: 220, type: 'sawtooth', duration: 0.09, gain: 0.055, when: now, filterFrequency: 1200 });
    this.playTone({ freq: 110, type: 'square', duration: 0.12, gain: 0.048, when: now ? now + 0.02 : undefined, filterFrequency: 900 });
  }

  playGameOver() {
    const stamp = Date.now();
    if (stamp - this.lastGameOverAt < 1200) return;
    this.lastGameOverAt = stamp;

    const now = this.ctx && this.ctx.state !== 'suspended' ? this.ctx.currentTime + 0.01 : undefined;
    [329.63, 246.94, 196, 146.83].forEach((freq, index) => {
      this.playTone({
        freq,
        type: 'triangle',
        duration: 0.2,
        gain: 0.06,
        when: now ? now + index * 0.08 : undefined,
        filterFrequency: 1800
      });
    });
  }
}
