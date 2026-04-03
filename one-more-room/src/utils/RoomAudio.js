const STORAGE_KEY = 'oneMoreRoomMuted';

export default class RoomAudio {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.loopTimer = null;
    this.currentScene = 'menu';
    this.muted = this.readMutedState();
    this.unlocked = false;
  }

  readMutedState() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  writeMutedState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage errors and keep audio functional for the session.
    }
  }

  ensureContext() {
    if (this.context) {
      return true;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return false;
    }

    this.context = new AudioContextClass();
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.16;
    this.masterGain.connect(this.context.destination);
    return true;
  }

  async unlock() {
    if (!this.ensureContext()) {
      return false;
    }

    if (this.context.state === 'suspended') {
      await this.context.resume();
    }

    this.unlocked = true;
    this.updateMasterGain();
    this.startLoop(this.currentScene);
    return true;
  }

  bindSceneInput(scene) {
    scene.input.once('pointerdown', () => {
      this.unlock();
    });

    scene.input.keyboard?.once('keydown', () => {
      this.unlock();
    });
  }

  updateMasterGain() {
    if (!this.masterGain) {
      return;
    }

    this.masterGain.gain.cancelScheduledValues(0);
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.16, this.context.currentTime, 0.02);
  }

  toggleMuted() {
    this.muted = !this.muted;
    this.writeMutedState();
    this.updateMasterGain();
    return this.muted;
  }

  getMuteLabel() {
    return this.muted ? 'UNMUTE' : 'MUTE';
  }

  setScene(sceneName) {
    this.currentScene = sceneName;
    if (this.unlocked) {
      this.startLoop(sceneName);
    }
  }

  clearLoop() {
    if (this.loopTimer) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  startLoop(sceneName) {
    this.clearLoop();

    if (!this.unlocked || !this.context) {
      return;
    }

    const patterns = {
      menu: {
        tempo: 980,
        bars: [
          [196, 246.94, 329.63],
          [220, 277.18, 369.99],
          [174.61, 220, 293.66]
        ],
        type: 'triangle'
      },
      game: {
        tempo: 700,
        bars: [
          [110, 220, 329.63],
          [123.47, 246.94, 369.99],
          [146.83, 293.66, 440]
        ],
        type: 'sawtooth'
      },
      gameover: {
        tempo: 1200,
        bars: [
          [185, 233.08],
          [164.81, 220],
          [146.83, 196]
        ],
        type: 'triangle'
      }
    };

    const pattern = patterns[sceneName] ?? patterns.menu;
    let step = 0;

    const schedule = () => {
      if (!this.unlocked || !this.context) {
        return;
      }

      const now = this.context.currentTime;
      const notes = pattern.bars[step];
      notes.forEach((note, index) => {
        this.playTone(note, 0.28, {
          type: pattern.type,
          delay: index * 0.08,
          volume: sceneName === 'game' ? 0.06 : 0.05
        });
      });

      this.playTone(notes[0] / 2, 0.5, {
        type: 'sine',
        volume: sceneName === 'game' ? 0.045 : 0.03
      });

      step = (step + 1) % pattern.bars.length;
      this.loopTimer = window.setTimeout(schedule, pattern.tempo);
    };

    schedule();
  }

  playTone(frequency, duration, options = {}) {
    if (!this.unlocked || this.muted || !this.context) {
      return;
    }

    const {
      type = 'triangle',
      delay = 0,
      volume = 0.09,
      attack = 0.01,
      release = 0.16
    } = options;

    const startAt = this.context.currentTime + delay;
    const endAt = startAt + duration;

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt + release);

    oscillator.connect(gain);
    gain.connect(this.masterGain);
    oscillator.start(startAt);
    oscillator.stop(endAt + release + 0.02);
  }

  playUi() {
    this.playTone(440, 0.08, { type: 'square', volume: 0.05 });
    this.playTone(659.25, 0.06, { type: 'square', delay: 0.04, volume: 0.04 });
  }

  playStart() {
    this.playTone(220, 0.1, { type: 'triangle', volume: 0.07 });
    this.playTone(329.63, 0.12, { type: 'triangle', delay: 0.06, volume: 0.07 });
    this.playTone(493.88, 0.14, { type: 'triangle', delay: 0.12, volume: 0.07 });
  }

  playShoot() {
    this.playTone(780, 0.04, { type: 'square', volume: 0.035 });
  }

  playDash() {
    this.playTone(160, 0.07, { type: 'sawtooth', volume: 0.055 });
    this.playTone(320, 0.09, { type: 'triangle', delay: 0.03, volume: 0.045 });
  }

  playHit() {
    this.playTone(120, 0.12, { type: 'sawtooth', volume: 0.08 });
    this.playTone(90, 0.16, { type: 'triangle', delay: 0.03, volume: 0.06 });
  }

  playClear() {
    this.playTone(261.63, 0.08, { type: 'triangle', volume: 0.065 });
    this.playTone(329.63, 0.1, { type: 'triangle', delay: 0.06, volume: 0.065 });
    this.playTone(392, 0.14, { type: 'triangle', delay: 0.12, volume: 0.065 });
  }

  playUpgrade() {
    this.playTone(392, 0.08, { type: 'square', volume: 0.055 });
    this.playTone(523.25, 0.12, { type: 'triangle', delay: 0.05, volume: 0.055 });
  }

  playShield() {
    this.playTone(523.25, 0.05, { type: 'square', volume: 0.05 });
    this.playTone(783.99, 0.09, { type: 'triangle', delay: 0.04, volume: 0.045 });
  }

  playUnlock() {
    this.playTone(392, 0.07, { type: 'triangle', volume: 0.06 });
    this.playTone(523.25, 0.09, { type: 'triangle', delay: 0.05, volume: 0.06 });
    this.playTone(659.25, 0.12, { type: 'triangle', delay: 0.1, volume: 0.065 });
  }

  playCashout() {
    this.playTone(220, 0.08, { type: 'triangle', volume: 0.06 });
    this.playTone(293.66, 0.1, { type: 'triangle', delay: 0.06, volume: 0.06 });
    this.playTone(440, 0.16, { type: 'triangle', delay: 0.12, volume: 0.07 });
  }

  playGameOver() {
    this.playTone(185, 0.12, { type: 'triangle', volume: 0.06 });
    this.playTone(155.56, 0.18, { type: 'triangle', delay: 0.08, volume: 0.06 });
    this.playTone(123.47, 0.26, { type: 'sawtooth', delay: 0.16, volume: 0.05 });
  }
}
