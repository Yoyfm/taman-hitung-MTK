/* =========================================================
   Web Audio Synthesizer — 100% Offline Sound Effects
   ========================================================= */

const SoundFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = "sine", gainPeak = 0.16, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) this.tap();
      return enabled;
    },
    tap() {
      tone(520, 0.07, "triangle", 0.12);
    },
    step() {
      tone(587.33, 0.09, "sine", 0.14, 0);
      tone(783.99, 0.11, "sine", 0.14, 0.06);
    },
    correct() {
      tone(523.25, 0.12, "triangle", 0.18, 0);
      tone(659.25, 0.14, "triangle", 0.18, 0.08);
      tone(783.99, 0.22, "triangle", 0.2, 0.16);
    },
    wrong() {
      tone(240, 0.14, "sawtooth", 0.1, 0);
      tone(190, 0.2, "sawtooth", 0.1, 0.1);
    },
    pop() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;

      // 1. Sharp acoustic crack (white noise burst through bandpass)
      const bufSize = Math.floor(ac.sampleRate * 0.11);
      const noiseBuf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        // Fast exponential envelope baked into noise for crisp latex snap
        const env = Math.exp(-i / (ac.sampleRate * 0.018));
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ac.createBufferSource();
      noise.buffer = noiseBuf;

      const bandpass = ac.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1600, now);
      bandpass.frequency.exponentialRampToValueAtTime(420, now + 0.085);
      bandpass.Q.setValueAtTime(0.85, now);

      const noiseGain = ac.createGain();
      noiseGain.gain.setValueAtTime(0.9, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(ac.destination);
      noise.start(now);

      // 2. Low-end air-pressure thump ("POP!" punch)
      const thump = ac.createOscillator();
      const thumpGain = ac.createGain();
      thump.type = "triangle";
      thump.frequency.setValueAtTime(210, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.055);
      thumpGain.gain.setValueAtTime(0.55, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      thump.connect(thumpGain);
      thumpGain.connect(ac.destination);
      thump.start(now);
      thump.stop(now + 0.07);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone(n, 0.24, "triangle", 0.2, i * 0.11);
      });
    },
  };
})();
