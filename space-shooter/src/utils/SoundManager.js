// Procedural sound effects using Web Audio API
export default class SoundManager {
  constructor() {
    this.audioContext = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.isMuted = false;
    this.musicEnabled = true;
    this.currentMusic = null;
  }

  init() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.connect(this.audioContext.destination);
      this.masterGain.gain.value = 0.5;

      this.musicGain = this.audioContext.createGain();
      this.musicGain.connect(this.masterGain);
      this.musicGain.gain.value = 0.3;

      this.sfxGain = this.audioContext.createGain();
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.gain.value = 0.6;
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  playLaser() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'square';
    osc.frequency.setValueAtTime(880, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, this.audioContext.currentTime + 0.1);

    gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

    osc.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.1);
  }

  playSpreadShot() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600 + i * 100, this.audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.08);

        gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.08);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + 0.08);
      }, i * 20);
    }
  }

  playBeam() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const osc = this.audioContext.createOscillator();
    const osc2 = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.audioContext.currentTime);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(442, this.audioContext.currentTime);

    gain.gain.setValueAtTime(0.15, this.audioContext.currentTime);

    osc.start(this.audioContext.currentTime);
    osc2.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.05);
    osc2.stop(this.audioContext.currentTime + 0.05);
  }

  playMissile() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.audioContext.currentTime + 0.3);

    gain.gain.setValueAtTime(0.25, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

    osc.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.3);
  }

  playExplosion(big = false) {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const bufferSize = this.audioContext.sampleRate * (big ? 0.5 : 0.3);
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, big ? 1.5 : 2);
    }

    const noise = this.audioContext.createBufferSource();
    const filter = this.audioContext.createBiquadFilter();
    const gain = this.audioContext.createGain();

    noise.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 800 : 1200, this.audioContext.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + (big ? 0.5 : 0.3));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    gain.gain.setValueAtTime(big ? 0.5 : 0.35, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + (big ? 0.5 : 0.3));

    noise.start(this.audioContext.currentTime);
  }

  playPowerup() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.audioContext.currentTime);

        gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + 0.15);
      }, i * 80);
    });
  }

  playHit() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'square';
    osc.frequency.setValueAtTime(200, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + 0.1);

    gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

    osc.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.1);
  }

  playBossWarning() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.type = 'square';
        osc.frequency.setValueAtTime(220, this.audioContext.currentTime);

        gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gain.gain.setValueAtTime(0, this.audioContext.currentTime + 0.15);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + 0.2);
      }, i * 300);
    }
  }

  playBossDeath() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.playExplosion(true);
      }, i * 150);
    }
  }

  playMenuSelect() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.audioContext.currentTime);
    osc.frequency.setValueAtTime(880, this.audioContext.currentTime + 0.05);

    gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

    osc.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.1);
  }

  playPurchase() {
    if (!this.audioContext || this.isMuted) return;
    this.resume();

    const notes = [392, 523.25, 659.25]; // G4, C5, E5
    notes.forEach((freq, i) => {
      setTimeout(() => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.audioContext.currentTime);

        gain.gain.setValueAtTime(0.25, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + 0.2);
      }, i * 100);
    });
  }

  startMusic() {
    if (!this.audioContext || !this.musicEnabled || this.currentMusic) return;
    this.resume();

    this.currentMusic = {
      isPlaying: true,
      oscillators: [],
      interval: null
    };

    // Simple ambient space music with arpeggios
    const playNote = (freq, duration, delay) => {
      if (!this.currentMusic || !this.currentMusic.isPlaying) return;

      setTimeout(() => {
        if (!this.currentMusic || !this.currentMusic.isPlaying) return;

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.musicGain);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.audioContext.currentTime);

        gain.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + duration);
      }, delay);
    };

    const bassNotes = [65.41, 73.42, 82.41, 87.31]; // C2, D2, E2, F2
    const melodyNotes = [261.63, 293.66, 329.63, 392.00, 440.00]; // C4, D4, E4, G4, A4

    let beatIndex = 0;

    const playBeat = () => {
      if (!this.currentMusic || !this.currentMusic.isPlaying) return;

      // Bass
      playNote(bassNotes[beatIndex % bassNotes.length], 0.8, 0);

      // Melody arpeggio
      const noteIndex = beatIndex % melodyNotes.length;
      playNote(melodyNotes[noteIndex], 0.3, 0);
      playNote(melodyNotes[(noteIndex + 2) % melodyNotes.length], 0.3, 200);
      playNote(melodyNotes[(noteIndex + 4) % melodyNotes.length], 0.3, 400);

      beatIndex++;
    };

    playBeat();
    this.currentMusic.interval = setInterval(playBeat, 800);
  }

  stopMusic() {
    if (this.currentMusic) {
      this.currentMusic.isPlaying = false;
      if (this.currentMusic.interval) {
        clearInterval(this.currentMusic.interval);
      }
      this.currentMusic = null;
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.isMuted ? 0 : 0.5;
    }
    return this.isMuted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.musicEnabled;
  }
}

// Singleton instance
export const soundManager = new SoundManager();
