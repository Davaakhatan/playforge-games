export default class DropAudio {
  constructor() {
    this.muted = false;
    this.scene = null;
    this.mode = null;
    this.musicEvents = [];
  }

  setScene(scene, mode) {
    if (!scene) {
      return;
    }

    this.scene = scene;

    if (this.mode !== mode) {
      this.mode = mode;
      this.restartMusic();
    }
  }

  bindSceneInput(scene) {
    if (!scene) {
      return;
    }

    const unlock = () => this.resumeContext(scene);
    scene.input.once('pointerdown', unlock);
    scene.input.keyboard?.once('keydown', unlock);
  }

  resumeContext(scene = this.scene) {
    const context = scene?.sound?.context;
    if (context?.state === 'suspended') {
      context.resume();
    }
  }

  getMuteLabel() {
    return this.muted ? 'UNMUTE' : 'MUTE';
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else {
      this.restartMusic();
    }
  }

  stopMusic() {
    this.musicEvents.forEach((event) => event.destroy());
    this.musicEvents = [];
  }

  restartMusic() {
    this.stopMusic();

    if (this.muted || !this.scene) {
      return;
    }

    if (this.mode === 'menu' || this.mode === 'gameover') {
      this.startMenuPulse();
    } else if (this.mode === 'game') {
      this.startGamePulse();
    }
  }

  playTone(freq, duration = 0.12, volume = 0.03, type = 'sine', slideTo = null) {
    if (this.muted || !this.scene?.sound?.context) {
      return;
    }

    const context = this.scene.sound.context;
    if (context.state === 'suspended') {
      return;
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  startMenuPulse() {
    const pattern = [220, 330, 392, 330];
    let step = 0;
    this.musicEvents.push(this.scene.time.addEvent({
      delay: 380,
      loop: true,
      callback: () => {
        const freq = pattern[step % pattern.length];
        this.playTone(freq, 0.16, 0.025, 'triangle', freq * 1.5);
        step += 1;
      }
    }));
  }

  startGamePulse() {
    const bass = [110, 110, 124, 98];
    const lead = [330, 392, 494, 440, 392, 330, 494, 554];
    let beat = 0;

    this.musicEvents.push(this.scene.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => {
        this.playTone(bass[beat % bass.length], 0.14, 0.03, 'sawtooth', bass[beat % bass.length] * 0.75);
        if (beat % 2 === 0) {
          this.playTone(lead[beat % lead.length], 0.1, 0.018, 'triangle', lead[beat % lead.length] * 1.15);
        }
        beat += 1;
      }
    }));
  }

  playUi() {
    this.playTone(520, 0.08, 0.03, 'triangle', 680);
  }

  playStart() {
    this.playTone(280, 0.1, 0.035, 'sawtooth', 520);
    this.playTone(520, 0.16, 0.025, 'triangle', 780);
  }

  playMove() {
    this.playTone(280, 0.06, 0.018, 'square', 360);
  }

  playShard() {
    this.playTone(620, 0.08, 0.024, 'triangle', 860);
  }

  playPickup() {
    this.playTone(440, 0.12, 0.026, 'triangle', 660);
    this.playTone(660, 0.16, 0.02, 'triangle', 920);
  }

  playShield() {
    this.playTone(330, 0.12, 0.028, 'square', 520);
    this.playTone(520, 0.18, 0.02, 'triangle', 760);
  }

  playMagnet() {
    this.playTone(260, 0.18, 0.026, 'triangle', 420);
    this.playTone(420, 0.22, 0.018, 'sine', 620);
  }

  playPhase() {
    this.playTone(200, 0.22, 0.038, 'sawtooth', 680);
  }

  playHit() {
    this.playTone(160, 0.18, 0.035, 'square', 90);
  }

  playSlipstream() {
    this.playTone(520, 0.2, 0.03, 'triangle', 980);
  }

  playRift() {
    this.playTone(300, 0.2, 0.03, 'sawtooth', 720);
    this.playTone(620, 0.14, 0.02, 'triangle', 980);
  }

  playMilestone() {
    this.playTone(480, 0.1, 0.022, 'triangle', 640);
    this.playTone(640, 0.16, 0.02, 'triangle', 900);
  }

  playGameOver() {
    this.playTone(220, 0.18, 0.03, 'sawtooth', 160);
    this.playTone(160, 0.24, 0.025, 'square', 110);
  }
}
