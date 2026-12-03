export type NarrationStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface NarrationRequest {
  id: string;
  title: string;
  text: string;
  style?: string;
  voiceName?: 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';
}

type Listener = (state: AudioEngineState) => void;

export interface AudioEngineState {
  ambientEnabled: boolean;
  narrationStatus: NarrationStatus;
  activeId: string | null;
  activeTitle: string | null;
  progress: number; // 0..1
  duration: number; // seconds
  currentTime: number; // seconds
  errorMessage: string | null;
  usingLocalFallback: boolean;
}

class ObservatoryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private ambientEnabled = false;

  private audioEl: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private requestCounter = 0;
  private fallbackTimer: number | null = null;
  private fallbackStartMs = 0;
  private fallbackDurationSec = 0;
  private fallbackPausedOffsetSec = 0;

  private state: AudioEngineState = {
    ambientEnabled: false,
    narrationStatus: 'idle',
    activeId: null,
    activeTitle: null,
    progress: 0,
    duration: 0,
    currentTime: 0,
    errorMessage: null,
    usingLocalFallback: false,
  };

  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(partial?: Partial<AudioEngineState>) {
    if (partial) {
      this.state = { ...this.state, ...partial };
    }
    const snapshot = { ...this.state };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startAmbient() {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.masterGain || this.ambientEnabled) return;

    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    ambientGain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 1.8);
    ambientGain.connect(this.masterGain);
    this.ambientGain = ambientGain;

    // 1. Soft nocturnal lake shore lapping (filtered pink-ish noise + slow wave LFO)
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.05;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 340;
    noiseFilter.Q.value = 0.7;

    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.22;

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.085;
    const waveLfoDepth = ctx.createGain();
    waveLfoDepth.gain.value = 140;
    waveLfo.connect(waveLfoDepth);
    waveLfoDepth.connect(noiseFilter.frequency);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(waveGain);
    waveGain.connect(ambientGain);

    noiseSource.start();
    waveLfo.start();

    // 2. Warm nocturnal obsidian drone (D2 - A2 - E3 open fifth harmonic bed)
    const freqs = [73.42, 110.0, 164.81];
    const oscGains = [0.055, 0.035, 0.018];
    const oscNodes: AudioNode[] = [];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const g = ctx.createGain();
      g.gain.value = oscGains[idx];

      osc.connect(filter);
      filter.connect(g);
      g.connect(ambientGain);
      osc.start();
      oscNodes.push(osc, filter, g);
    });

    this.ambientNodes = [
      noiseSource,
      noiseFilter,
      waveGain,
      waveLfo,
      waveLfoDepth,
      ...oscNodes,
    ];
    this.ambientEnabled = true;
    this.emit({ ambientEnabled: true });
  }

  stopAmbient() {
    if (!this.ambientEnabled || !this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const gainNode = this.ambientGain;
    const nodes = [...this.ambientNodes];
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(Math.max(gainNode.gain.value, 0.001), now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    setTimeout(() => {
      nodes.forEach((node) => {
        try {
          if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
            (node as OscillatorNode).stop();
          }
          node.disconnect();
        } catch {
          // ignore cleanup errors
        }
      });
      gainNode.disconnect();
    }, 650);

    this.ambientNodes = [];
    this.ambientGain = null;
    this.ambientEnabled = false;
    this.emit({ ambientEnabled: false });
  }

  toggleAmbient() {
    if (this.ambientEnabled) {
      this.stopAmbient();
    } else {
      this.startAmbient();
    }
  }

  private duckAmbient(duck: boolean) {
    if (!this.ctx || !this.ambientGain || !this.ambientEnabled) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(duck ? 0.09 : 0.24, now, 0.35);
  }

  playRippleChime(freqHz = 440, xRatio = 0.5, isCrimson = false) {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.8, Math.min(0.8, (xRatio - 0.5) * 1.6));
    panner.connect(this.masterGain);

    // Primary water harmonic tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freqHz, now);

    // Subtle fifth / octave shimmer
    const osc2 = ctx.createOscillator();
    osc2.type = isCrimson ? 'triangle' : 'sine';
    osc2.frequency.setValueAtTime(isCrimson ? freqHz * 1.5 : freqHz * 2, now);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(0.025, now + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(panner);
    g2.connect(panner);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.5);
    osc2.stop(now + 1.6);
  }

  private clearFallbackTimer() {
    if (this.fallbackTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  private cleanupAudioElement() {
    this.clearFallbackTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl.onended = null;
      this.audioEl.ontimeupdate = null;
      this.audioEl.onerror = null;
      this.audioEl = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  async playNarration(req: NarrationRequest) {
    const reqId = ++this.requestCounter;
    this.cleanupAudioElement();

    if (!this.ambientEnabled) {
      this.startAmbient();
    }

    this.emit({
      narrationStatus: 'loading',
      activeId: req.id,
      activeTitle: req.title,
      progress: 0,
      currentTime: 0,
      duration: 0,
      errorMessage: null,
      usingLocalFallback: false,
    });

    try {
      const res = await fetch('/api/narrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: req.id,
          text: req.text,
          style: req.style,
          voiceName: req.voiceName ?? 'Kore',
        }),
      });

      const data = await res.json();
      if (reqId !== this.requestCounter) return;

      if (!res.ok || !data.audioBase64) {
        const msg =
          data?.error || 'Could not synthesize Gemini storytelling audio.';
        this.duckAmbient(false);
        this.emit({
          narrationStatus: 'error',
          errorMessage: msg,
        });
        return;
      }

      const byteChars = atob(data.audioBase64);
      const bytes = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        bytes[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      this.objectUrl = url;

      const audio = new Audio(url);
      this.audioEl = audio;

      audio.ontimeupdate = () => {
        if (reqId !== this.requestCounter) return;
        const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        const currentTime = audio.currentTime || 0;
        const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
        this.emit({ currentTime, duration, progress });
      };

      audio.onended = () => {
        if (reqId !== this.requestCounter) return;
        this.duckAmbient(false);
        this.emit({
          narrationStatus: 'idle',
          progress: 1,
        });
      };

      audio.onerror = () => {
        if (reqId !== this.requestCounter) return;
        this.duckAmbient(false);
        this.emit({
          narrationStatus: 'error',
          errorMessage: 'Audio playback failed in this browser.',
        });
      };

      this.duckAmbient(true);
      await audio.play();
      if (reqId !== this.requestCounter) return;

      this.emit({
        narrationStatus: 'playing',
        errorMessage: null,
      });
    } catch (err: unknown) {
      if (reqId !== this.requestCounter) return;
      this.duckAmbient(false);
      this.emit({
        narrationStatus: 'error',
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Network error while requesting storytelling audio.',
      });
    }
  }

  playBrowserSpeechFallback(req: NarrationRequest) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({
        narrationStatus: 'error',
        errorMessage: 'Browser speech synthesis is unavailable.',
      });
      return;
    }
    this.cleanupAudioElement();
    const reqId = ++this.requestCounter;
    const utterance = new SpeechSynthesisUtterance(req.text);
    utterance.rate = 0.88;
    utterance.pitch = 0.96;

    utterance.onstart = () => {
      if (reqId !== this.requestCounter) return;
      this.duckAmbient(true);
      this.fallbackDurationSec = Math.max(6, req.text.length / 13.5);
      this.fallbackPausedOffsetSec = 0;
      this.fallbackStartMs = performance.now();
      this.clearFallbackTimer();
      this.fallbackTimer = window.setInterval(() => {
        if (reqId !== this.requestCounter) return;
        const elapsedSec =
          this.fallbackPausedOffsetSec +
          (performance.now() - this.fallbackStartMs) / 1000;
        const progress = Math.min(0.99, elapsedSec / this.fallbackDurationSec);
        this.emit({
          currentTime: Math.min(elapsedSec, this.fallbackDurationSec),
          duration: this.fallbackDurationSec,
          progress,
        });
      }, 150);

      this.emit({
        narrationStatus: 'playing',
        activeId: req.id,
        activeTitle: req.title,
        progress: 0.01,
        currentTime: 0,
        duration: this.fallbackDurationSec,
        errorMessage: null,
        usingLocalFallback: true,
      });
    };

    utterance.onend = () => {
      if (reqId !== this.requestCounter) return;
      this.clearFallbackTimer();
      this.duckAmbient(false);
      this.emit({
        narrationStatus: 'idle',
        progress: 1,
        usingLocalFallback: false,
      });
    };

    window.speechSynthesis.speak(utterance);
  }

  pauseNarration() {
    if (this.state.usingLocalFallback && 'speechSynthesis' in window) {
      this.clearFallbackTimer();
      this.fallbackPausedOffsetSec +=
        (performance.now() - this.fallbackStartMs) / 1000;
      window.speechSynthesis.pause();
      this.duckAmbient(false);
      this.emit({ narrationStatus: 'paused' });
      return;
    }
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
      this.duckAmbient(false);
      this.emit({ narrationStatus: 'paused' });
    }
  }

  resumeNarration() {
    if (this.state.usingLocalFallback && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      this.fallbackStartMs = performance.now();
      this.clearFallbackTimer();
      this.fallbackTimer = window.setInterval(() => {
        const elapsedSec =
          this.fallbackPausedOffsetSec +
          (performance.now() - this.fallbackStartMs) / 1000;
        const progress = Math.min(0.99, elapsedSec / this.fallbackDurationSec);
        this.emit({
          currentTime: Math.min(elapsedSec, this.fallbackDurationSec),
          duration: this.fallbackDurationSec,
          progress,
        });
      }, 150);
      this.duckAmbient(true);
      this.emit({ narrationStatus: 'playing' });
      return;
    }
    if (this.audioEl && this.audioEl.paused) {
      this.duckAmbient(true);
      this.audioEl
        .play()
        .then(() => this.emit({ narrationStatus: 'playing' }))
        .catch(() => {});
    }
  }

  stopNarration() {
    this.requestCounter++;
    this.cleanupAudioElement();
    this.duckAmbient(false);
    this.emit({
      narrationStatus: 'idle',
      progress: 0,
      currentTime: 0,
      usingLocalFallback: false,
    });
  }
}

export const audioEngine = new ObservatoryAudioEngine();
