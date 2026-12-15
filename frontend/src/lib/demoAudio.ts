import type { DemoScene } from "./demoScript";

/**
 * Subtle modern technological soundtrack + Web Speech voiceover controller.
 * All audio is generated locally in the browser with zero external audio URLs.
 */
export class DemoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pulseTimer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private musicEnabled = true;
  private voiceEnabled = true;
  private active = false;

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        enabled && this.active ? 0.14 : 0.0,
        this.ctx.currentTime,
        0.15
      );
    }
  }

  setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  startMusic() {
    this.active = true;
    if (typeof window === "undefined") return;

    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.musicEnabled ? 0.14 : 0.0;
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(
          this.musicEnabled ? 0.14 : 0.0,
          this.ctx.currentTime,
          0.25
        );
      }

      if (this.pulseTimer) return;

      // Subtle warm technological chord progression (Am9 -> Fmaj7 -> Cmaj9 -> G6)
      const chords = [
        [220.0, 261.63, 329.63, 493.88],
        [174.61, 220.0, 261.63, 329.63],
        [261.63, 329.63, 392.0, 587.33],
        [196.0, 246.94, 329.63, 392.0],
      ];

      this.pulseTimer = setInterval(() => {
        if (!this.ctx || !this.masterGain || !this.active || !this.musicEnabled) return;
        const now = this.ctx.currentTime;
        const bar = Math.floor(this.step / 8) % chords.length;
        const chord = chords[bar];
        const beatInBar = this.step % 8;

        // Soft pad hit on beat 0
        if (beatInBar === 0) {
          chord.slice(0, 3).forEach((freq) => {
            if (!this.ctx || !this.masterGain) return;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq * 0.5, now);
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(620, now);

            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.16, now + 0.5);
            g.gain.exponentialRampToValueAtTime(0.001, now + 2.45);

            osc.connect(filter);
            filter.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 2.5);
          });
        }

        // Delicate high-tech arpeggio pluck
        const note = chord[beatInBar % chord.length];
        const pluck = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        const pFilter = this.ctx.createBiquadFilter();
        pluck.type = "triangle";
        pluck.frequency.setValueAtTime(note, now);
        pFilter.type = "lowpass";
        pFilter.frequency.setValueAtTime(1100, now);

        pg.gain.setValueAtTime(0.0001, now);
        pg.gain.linearRampToValueAtTime(0.09, now + 0.02);
        pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

        pluck.connect(pFilter);
        pFilter.connect(pg);
        pg.connect(this.masterGain);
        pluck.start(now);
        pluck.stop(now + 0.3);

        this.step++;
      }, 312); // ~96 BPM eighth-note pulse
    } catch {
      // AudioContext unavailable
    }
  }

  stopMusic() {
    this.active = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
    }
    if (this.pulseTimer) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  stopSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  speakScene(scene: DemoScene) {
    if (!this.voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();

    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang.startsWith("en") && /google|natural|samantha|daniel/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith("en"));
    const hiVoice = voices.find((v) => v.lang.startsWith("hi")) || enVoice;

    if (scene.hindiDialogue) {
      const u1 = new SpeechSynthesisUtterance(scene.hindiDialogue.user);
      u1.lang = "hi-IN";
      if (hiVoice) u1.voice = hiVoice;
      u1.rate = 0.96;

      const u2 = new SpeechSynthesisUtterance(scene.hindiDialogue.app);
      u2.lang = "hi-IN";
      if (hiVoice) u2.voice = hiVoice;
      u2.rate = 1.02;
      u2.pitch = 1.08;

      const u3 = new SpeechSynthesisUtterance(scene.voiceover);
      u3.lang = "en-US";
      if (enVoice) u3.voice = enVoice;
      u3.rate = 0.98;

      window.speechSynthesis.speak(u1);
      window.speechSynthesis.speak(u2);
      window.speechSynthesis.speak(u3);
      return;
    }

    const utter = new SpeechSynthesisUtterance(scene.voiceover);
    utter.lang = "en-US";
    if (enVoice) utter.voice = enVoice;
    utter.rate = 0.97;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  }

  dispose() {
    this.stopMusic();
    this.stopSpeech();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
