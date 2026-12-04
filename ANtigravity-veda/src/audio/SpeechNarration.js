/**
 * SpeechNarration
 * Integrates Web Speech API (SpeechSynthesis) to provide clear anatomical
 * audio narration and facts when selecting organ nodes.
 */
export class SpeechNarration {
  constructor(onStateChange) {
    this.synth = window.speechSynthesis || null;
    this.currentUtterance = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.autoNarrate = true;
    this.rate = 1.0;
    this.pitch = 1.0;
    this.volume = 1.0;
    this.selectedVoice = null;
    this.onStateChange = onStateChange;

    this._initVoices();
  }

  _initVoices() {
    if (!this.synth) return;

    const loadVoices = () => {
      const voices = this.synth.getVoices();
      // Prefer natural English voices (e.g. Google UK English Male, Microsoft Natural, Samantha)
      this.selectedVoice = voices.find(v => (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('English')) && v.lang.startsWith('en')) || voices[0];
    };

    loadVoices();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = loadVoices;
    }
  }

  /**
   * Speak anatomical narration text
   * @param {string} text
   * @param {string} organTitle
   */
  speak(text, organTitle = '') {
    if (!this.synth || !text) return;

    this.stop();

    this.currentUtterance = new SpeechSynthesisUtterance(text);
    if (this.selectedVoice) {
      this.currentUtterance.voice = this.selectedVoice;
    }
    this.currentUtterance.rate = this.rate;
    this.currentUtterance.pitch = this.pitch;
    this.currentUtterance.volume = this.volume;

    this.currentUtterance.onstart = () => {
      this.isPlaying = true;
      this.isPaused = false;
      if (this.onStateChange) this.onStateChange({ isPlaying: true, isPaused: false, organTitle });
    };

    this.currentUtterance.onend = () => {
      this.isPlaying = false;
      this.isPaused = false;
      if (this.onStateChange) this.onStateChange({ isPlaying: false, isPaused: false, organTitle });
    };

    this.currentUtterance.onerror = (e) => {
      console.warn('Speech error:', e);
      this.isPlaying = false;
      this.isPaused = false;
      if (this.onStateChange) this.onStateChange({ isPlaying: false, isPaused: false, organTitle });
    };

    this.synth.speak(this.currentUtterance);
  }

  pause() {
    if (this.synth && this.isPlaying && !this.isPaused) {
      this.synth.pause();
      this.isPaused = true;
      if (this.onStateChange) this.onStateChange({ isPlaying: true, isPaused: true });
    }
  }

  resume() {
    if (this.synth && this.isPlaying && this.isPaused) {
      this.synth.resume();
      this.isPaused = false;
      if (this.onStateChange) this.onStateChange({ isPlaying: true, isPaused: false });
    }
  }

  stop() {
    if (this.synth) {
      this.synth.cancel();
      this.isPlaying = false;
      this.isPaused = false;
      if (this.onStateChange) this.onStateChange({ isPlaying: false, isPaused: false });
    }
  }

  setRate(rate) {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
  }

  setAutoNarrate(enabled) {
    this.autoNarrate = enabled;
  }
}
