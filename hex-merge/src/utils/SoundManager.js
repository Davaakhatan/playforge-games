/**
 * Enhanced Procedural Audio Manager - Dopamine Edition
 * Uses Web Audio API for satisfying, addictive game sounds
 */
class SoundManager {
  constructor() {
    this.audioContext = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.initialized = false;
    this.comboCount = 0;
    this.lastMergeTime = 0;
  }

  init() {
    if (this.initialized) return;

    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

      // Master gain
      this.masterGain = this.audioContext.createGain();
      this.masterGain.connect(this.audioContext.destination);
      this.masterGain.gain.value = 0.5;

      // Separate gains for music and SFX
      this.musicGain = this.audioContext.createGain();
      this.musicGain.connect(this.masterGain);
      this.musicGain.gain.value = 0.3;

      this.sfxGain = this.audioContext.createGain();
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.gain.value = 0.6;

      this.initialized = true;
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * Play a tone with envelope
   */
  playTone(frequency, duration, type = 'sine', volume = 0.5, attack = 0.01, decay = 0.1) {
    if (!this.initialized || this.muted) return;
    this.resume();

    const now = this.audioContext.currentTime;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    // ADSR envelope for punchier sound
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(volume * 0.5, now + attack);
    gainNode.gain.exponentialRampToValueAtTime(volume * 0.3, now + attack + decay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGain);

    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  /**
   * Play chord (multiple notes)
   */
  playChord(frequencies, duration, type = 'sine', volume = 0.3) {
    frequencies.forEach(freq => {
      this.playTone(freq, duration, type, volume / frequencies.length);
    });
  }

  /**
   * Create noise burst (for impacts)
   */
  playNoise(duration, volume = 0.3) {
    if (!this.initialized || this.muted) return;
    this.resume();

    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    }

    const noise = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();

    noise.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = 2000;

    gainNode.gain.value = volume;

    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    noise.start();
  }

  /**
   * UI hover - subtle tick
   */
  playHover() {
    this.playTone(1200, 0.03, 'sine', 0.15, 0.005, 0.01);
  }

  /**
   * UI click - satisfying pop
   */
  playClick() {
    this.playTone(800, 0.08, 'sine', 0.4, 0.005, 0.02);
    this.playTone(1200, 0.05, 'sine', 0.2, 0.01, 0.02);
  }

  /**
   * Tile slide - whoosh sound
   */
  playSlide() {
    if (!this.initialized || this.muted) return;
    this.resume();

    const now = this.audioContext.currentTime;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(400, now);
    oscillator.frequency.exponentialRampToValueAtTime(150, now + 0.12);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.12);

    gainNode.gain.setValueAtTime(0.25, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.sfxGain);

    oscillator.start(now);
    oscillator.stop(now + 0.15);

    // Add subtle noise for texture
    this.playNoise(0.08, 0.1);
  }

  /**
   * MEGA satisfying merge sound - the dopamine hit!
   * Pitch and intensity increase with level and combo
   */
  playMerge(level = 1, combo = 1) {
    if (!this.initialized || this.muted) return;
    this.resume();

    const now = this.audioContext.currentTime;

    // Track combo timing
    const timeSinceLastMerge = now - this.lastMergeTime;
    if (timeSinceLastMerge < 0.5) {
      this.comboCount++;
    } else {
      this.comboCount = 1;
    }
    this.lastMergeTime = now;

    const effectiveCombo = Math.min(this.comboCount, 10);
    const baseFreq = 250 + level * 80 + effectiveCombo * 30;

    // Main "pop" sound
    const pop = this.audioContext.createOscillator();
    const popGain = this.audioContext.createGain();

    pop.type = 'sine';
    pop.frequency.setValueAtTime(baseFreq * 2, now);
    pop.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.05);

    popGain.gain.setValueAtTime(0.5 + effectiveCombo * 0.05, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    pop.connect(popGain);
    popGain.connect(this.sfxGain);
    pop.start(now);
    pop.stop(now + 0.2);

    // Harmonic overtone for richness
    const harmonic = this.audioContext.createOscillator();
    const harmGain = this.audioContext.createGain();

    harmonic.type = 'triangle';
    harmonic.frequency.value = baseFreq * 1.5;

    harmGain.gain.setValueAtTime(0.2, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    harmonic.connect(harmGain);
    harmGain.connect(this.sfxGain);
    harmonic.start(now);
    harmonic.stop(now + 0.15);

    // Rising sparkle notes for higher combos
    if (effectiveCombo >= 2) {
      const sparkleNotes = [1, 1.25, 1.5, 1.75, 2].slice(0, Math.min(effectiveCombo, 5));
      sparkleNotes.forEach((mult, i) => {
        setTimeout(() => {
          this.playTone(baseFreq * mult * 2, 0.1, 'sine', 0.15 + effectiveCombo * 0.02, 0.005, 0.02);
        }, i * 40);
      });
    }

    // Big combo celebration
    if (effectiveCombo >= 5) {
      this.playComboFanfare(effectiveCombo);
    }

    // Add satisfying "thump" for high levels
    if (level >= 4) {
      this.playNoise(0.05, 0.2 + level * 0.03);
    }
  }

  /**
   * Combo fanfare - plays when hitting combo milestones
   */
  playComboFanfare(combo) {
    if (!this.initialized || this.muted) return;

    const notes = [523, 659, 784, 880, 1047]; // C5 to C6
    const count = Math.min(combo - 3, notes.length);

    notes.slice(0, count).forEach((freq, i) => {
      setTimeout(() => {
        this.playChord([freq, freq * 1.25, freq * 1.5], 0.15, 'sine', 0.25);
      }, i * 60);
    });
  }

  /**
   * New tile spawn - subtle but satisfying
   */
  playSpawn() {
    if (!this.initialized || this.muted) return;
    this.resume();

    const now = this.audioContext.currentTime;

    // Soft "bloop"
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.08);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Level up celebration - when reaching new tile level
   */
  playLevelUp(level) {
    if (!this.initialized || this.muted) return;
    this.resume();

    // Triumphant ascending arpeggio
    const baseFreq = 300 + level * 50;
    const notes = [1, 1.25, 1.5, 2, 2.5, 3];

    notes.forEach((mult, i) => {
      setTimeout(() => {
        this.playChord(
          [baseFreq * mult, baseFreq * mult * 1.25],
          0.2,
          'sine',
          0.3
        );
      }, i * 80);
    });

    // Celebration noise burst
    setTimeout(() => this.playNoise(0.1, 0.15), 400);
  }

  /**
   * Game over - dramatic descending
   */
  playGameOver() {
    if (!this.initialized || this.muted) return;
    this.resume();

    const notes = [400, 350, 300, 250, 200];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playChord([freq, freq * 0.75], 0.4, 'sawtooth', 0.2);
      }, i * 250);
    });
  }

  /**
   * High score fanfare
   */
  playHighScore() {
    if (!this.initialized || this.muted) return;
    this.resume();

    // Triumphant fanfare
    const melody = [
      { freq: 523, delay: 0 },      // C
      { freq: 659, delay: 150 },    // E
      { freq: 784, delay: 300 },    // G
      { freq: 1047, delay: 450 },   // C (octave)
      { freq: 784, delay: 600 },    // G
      { freq: 1047, delay: 750 },   // C
      { freq: 1319, delay: 900 },   // E (high)
    ];

    melody.forEach(({ freq, delay }) => {
      setTimeout(() => {
        this.playChord([freq, freq * 1.25, freq * 1.5], 0.25, 'sine', 0.35);
      }, delay);
    });
  }

  /**
   * Warning sound - board almost full
   */
  playWarning() {
    if (!this.initialized || this.muted) return;

    this.playTone(200, 0.15, 'square', 0.3);
    setTimeout(() => this.playTone(180, 0.15, 'square', 0.25), 200);
  }

  /**
   * Reset combo counter
   */
  resetCombo() {
    this.comboCount = 0;
  }

  /**
   * Get current combo
   */
  getCombo() {
    return this.comboCount;
  }

  /**
   * Toggle mute
   */
  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 0.5;
    }
    return this.muted;
  }

  /**
   * Set master volume
   */
  setVolume(value) {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, value));
    }
  }

  // === AMBIENT MUSIC SYSTEM ===

  /**
   * Start ambient background music
   * Uses procedural generation for endless, non-repetitive music
   */
  startMusic() {
    if (!this.initialized || this.musicPlaying) return;
    this.resume();

    this.musicPlaying = true;
    this.musicIntensity = 0;
    this.playAmbientLoop();
  }

  stopMusic() {
    this.musicPlaying = false;
  }

  /**
   * Set music intensity (0-1) based on gameplay
   */
  setMusicIntensity(intensity) {
    this.musicIntensity = Math.max(0, Math.min(1, intensity));
  }

  playAmbientLoop() {
    if (!this.musicPlaying || this.muted) return;

    // Base chord progression (relaxing)
    const chords = [
      [261.63, 329.63, 392.00], // C major
      [293.66, 369.99, 440.00], // D minor
      [329.63, 392.00, 493.88], // E minor
      [349.23, 440.00, 523.25], // F major
    ];

    const chordIndex = Math.floor(Math.random() * chords.length);
    const chord = chords[chordIndex];
    const baseVolume = 0.08 + this.musicIntensity * 0.05;

    // Play soft pad chord
    chord.forEach((freq, i) => {
      this.playPadNote(freq, 2.5, baseVolume * (1 - i * 0.15));
    });

    // Add melody note on higher intensity
    if (this.musicIntensity > 0.3 && Math.random() > 0.5) {
      const melodyFreq = chord[Math.floor(Math.random() * chord.length)] * 2;
      setTimeout(() => {
        this.playPadNote(melodyFreq, 1.5, baseVolume * 0.6);
      }, 500 + Math.random() * 500);
    }

    // Add bass on higher intensity
    if (this.musicIntensity > 0.5) {
      this.playPadNote(chord[0] / 2, 2, baseVolume * 0.7);
    }

    // Schedule next chord
    const nextDelay = 2500 + Math.random() * 1000 - this.musicIntensity * 500;
    setTimeout(() => this.playAmbientLoop(), nextDelay);
  }

  playPadNote(frequency, duration, volume) {
    if (!this.initialized || this.muted) return;

    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.value = frequency;

    filter.type = 'lowpass';
    filter.frequency.value = 800 + this.musicIntensity * 400;

    // Soft attack and release
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.3);
    gain.gain.setValueAtTime(volume, now + duration - 0.5);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration);
  }
}

export const soundManager = new SoundManager();
