export interface KeystrokeData {
  key: string;
  timestamp: number;
  duration: number;
  interval: number;
}

export interface KeystrokePair {
  from: string;
  to: string;
  interval: number;
}

export interface KeystrokeSequence {
  sequence: string;
  intervals: number[];
  totalTime: number;
}

export interface FingerprintData {
  keystrokeDynamics: {
    keystrokes: KeystrokeData[];
    keystrokePairs: KeystrokePair[];
    sequences: KeystrokeSequence[];
    avgDuration: number;
    avgInterval: number;
    typingSpeed: number;
    dwellTimes: number[];
    flightTimes: number[];
    digraphs: { [key: string]: number[] }; // e.g., "th": [120, 115, 118]
    trigraphs: { [key: string]: number[] }; // e.g., "the": [235, 240]
  };
  behavioral: {
    mouseMovements: { x: number; y: number; timestamp: number }[];
    scrollPatterns: { delta: number; timestamp: number }[];
    focusBlurEvents: { type: string; timestamp: number }[];
    copyPasteEvents: number;
  };
  system: {
    userAgent: string;
    platform: string;
    language: string;
    languages: string[];
    timezone: string;
    timezoneOffset: number;
    screenResolution: string;
    colorDepth: number;
    pixelRatio: number;
    hardwareConcurrency: number;
    memory: number | undefined;
    cookieEnabled: boolean;
    doNotTrack: string | null;
    plugins: string[];
    touchSupport: boolean;
  };
  network: {
    ip?: string;
    connectionType?: string;
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
  };
  canvas: {
    fingerprint?: string;
  };
  webgl: {
    vendor?: string;
    renderer?: string;
  };
  audio: {
    fingerprint?: string;
  };
  fonts: string[];
  timestamp: number;
  sessionId: string;
}

export class FingerprintCollector {
  private keystrokeData: KeystrokeData[] = [];
  private keystrokePairs: KeystrokePair[] = [];
  private keySequence: string[] = [];
  private keySequenceTimestamps: number[] = [];
  private lastKeyTime: number = 0;
  private lastKey: string = '';
  private keyDownTimes: Map<string, number> = new Map();
  private mouseMovements: { x: number; y: number; timestamp: number }[] = [];
  private scrollPatterns: { delta: number; timestamp: number }[] = [];
  private focusBlurEvents: { type: string; timestamp: number }[] = [];
  private copyPasteCount = 0;
  private digraphs: Map<string, number[]> = new Map();
  private trigraphs: Map<string, number[]> = new Map();

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (typeof window === 'undefined') return;

    // Mouse movement tracking (sample every 100ms)
    let lastMouseTime = 0;
    document.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMouseTime > 100) {
        this.mouseMovements.push({ x: e.clientX, y: e.clientY, timestamp: now });
        if (this.mouseMovements.length > 50) this.mouseMovements.shift();
        lastMouseTime = now;
      }
    });

    // Scroll tracking
    document.addEventListener('scroll', (e) => {
      const now = Date.now();
      this.scrollPatterns.push({ delta: window.scrollY, timestamp: now });
      if (this.scrollPatterns.length > 20) this.scrollPatterns.shift();
    });

    // Copy/Paste detection
    document.addEventListener('copy', () => this.copyPasteCount++);
    document.addEventListener('paste', () => this.copyPasteCount++);
  }

  recordKeyDown(key: string) {
    this.keyDownTimes.set(key, Date.now());
  }

  recordKeyUp(key: string) {
    const downTime = this.keyDownTimes.get(key);
    if (!downTime) return;

    const now = Date.now();
    const duration = now - downTime;
    const interval = this.lastKeyTime ? now - this.lastKeyTime : 0;

    // Store the actual key for sequence analysis (we'll anonymize later if needed)
    const actualKey = key.length === 1 ? key.toLowerCase() : key;
    
    this.keystrokeData.push({
      key: actualKey,
      timestamp: now,
      duration,
      interval
    });

    // Track key sequences and timing
    this.keySequence.push(actualKey);
    this.keySequenceTimestamps.push(now);

    // Track keystroke pairs (digraphs)
    if (this.lastKey && key.length === 1) {
      const pair = `${this.lastKey}${actualKey}`;
      const pairInterval = this.lastKeyTime ? now - this.lastKeyTime : 0;
      
      this.keystrokePairs.push({
        from: this.lastKey,
        to: actualKey,
        interval: pairInterval
      });

      // Store digraph timing
      if (!this.digraphs.has(pair)) {
        this.digraphs.set(pair, []);
      }
      this.digraphs.get(pair)?.push(pairInterval);

      // Track trigraphs (3-key sequences)
      if (this.keySequence.length >= 3) {
        const trigraph = this.keySequence.slice(-3).join('');
        const trigraphTime = now - this.keySequenceTimestamps[this.keySequenceTimestamps.length - 3];
        
        if (!this.trigraphs.has(trigraph)) {
          this.trigraphs.set(trigraph, []);
        }
        this.trigraphs.get(trigraph)?.push(trigraphTime);
      }
    }

    this.lastKeyTime = now;
    this.lastKey = actualKey;
    this.keyDownTimes.delete(key);

    // Keep only last 100 keystrokes
    if (this.keystrokeData.length > 100) {
      this.keystrokeData.shift();
    }
    if (this.keySequence.length > 100) {
      this.keySequence.shift();
      this.keySequenceTimestamps.shift();
    }
    if (this.keystrokePairs.length > 100) {
      this.keystrokePairs.shift();
    }
  }

  recordFocusBlur(type: 'focus' | 'blur') {
    this.focusBlurEvents.push({ type, timestamp: Date.now() });
    if (this.focusBlurEvents.length > 10) this.focusBlurEvents.shift();
  }

  private getCanvasFingerprint(): string {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#f60';
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = '#069';
      ctx.fillText('Canvas fingerprint', 2, 15);
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('Canvas fingerprint', 4, 17);

      return canvas.toDataURL();
    } catch {
      return '';
    }
  }

  private getWebGLInfo() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return {};

      const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
      if (!debugInfo) return {};

      return {
        vendor: (gl as any).getParameter(debugInfo.UNMASKED_VENDOR_WEBGL),
        renderer: (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      };
    } catch {
      return {};
    }
  }

  private getAudioFingerprint(): string {
    try {
      const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return '';

      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const analyser = context.createAnalyser();
      const gain = context.createGain();
      const scriptProcessor = context.createScriptProcessor(4096, 1, 1);

      gain.gain.value = 0; // Mute
      oscillator.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(gain);
      gain.connect(context.destination);

      oscillator.start(0);
      oscillator.stop(0.1);

      return 'audio_' + Math.random();
    } catch {
      return '';
    }
  }

  private getInstalledFonts(): string[] {
    const testFonts = [
      'Arial', 'Verdana', 'Times New Roman', 'Courier New',
      'Georgia', 'Palatino', 'Garamond', 'Bookman',
      'Comic Sans MS', 'Trebuchet MS', 'Arial Black', 'Impact'
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    const testString = 'mmmmmmmmmmlli';
    const baseFont = 'monospace';
    ctx.font = `72px ${baseFont}`;
    const baseWidth = ctx.measureText(testString).width;

    return testFonts.filter(font => {
      ctx.font = `72px '${font}', ${baseFont}`;
      return ctx.measureText(testString).width !== baseWidth;
    });
  }

  async collectFingerprint(): Promise<FingerprintData> {
    const nav = navigator as any;
    
    // Calculate keystroke metrics
    const dwellTimes = this.keystrokeData.map(k => k.duration);
    const flightTimes = this.keystrokeData.map(k => k.interval).filter(i => i > 0);
    const avgDuration = dwellTimes.reduce((a, b) => a + b, 0) / (dwellTimes.length || 1);
    const avgInterval = flightTimes.reduce((a, b) => a + b, 0) / (flightTimes.length || 1);
    const typingSpeed = this.keystrokeData.length / ((this.lastKeyTime - this.keystrokeData[0]?.timestamp) / 60000 || 1);

    // Analyze sequences (e.g., common words)
    const sequences = this.analyzeSequences();

    // Get network information
    const connection = (nav.connection || nav.mozConnection || nav.webkitConnection);
    
    const fingerprint: FingerprintData = {
      keystrokeDynamics: {
        keystrokes: this.keystrokeData,
        keystrokePairs: this.keystrokePairs,
        sequences,
        avgDuration,
        avgInterval,
        typingSpeed,
        dwellTimes,
        flightTimes,
        digraphs: Object.fromEntries(this.digraphs),
        trigraphs: Object.fromEntries(this.trigraphs)
      },
      behavioral: {
        mouseMovements: this.mouseMovements,
        scrollPatterns: this.scrollPatterns,
        focusBlurEvents: this.focusBlurEvents,
        copyPasteEvents: this.copyPasteCount
      },
      system: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        languages: [...(navigator.languages || [])],
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        timezoneOffset: new Date().getTimezoneOffset(),
        screenResolution: `${screen.width}x${screen.height}`,
        colorDepth: screen.colorDepth,
        pixelRatio: window.devicePixelRatio || 1,
        hardwareConcurrency: navigator.hardwareConcurrency || 0,
        memory: (nav.deviceMemory as number) || undefined,
        cookieEnabled: navigator.cookieEnabled,
        doNotTrack: navigator.doNotTrack,
        plugins: Array.from(navigator.plugins || []).map(p => p.name),
        touchSupport: 'ontouchstart' in window
      },
      network: {
        connectionType: connection?.type,
        effectiveType: connection?.effectiveType,
        downlink: connection?.downlink,
        rtt: connection?.rtt
      },
      canvas: {
        fingerprint: this.getCanvasFingerprint()
      },
      webgl: this.getWebGLInfo(),
      audio: {
        fingerprint: this.getAudioFingerprint()
      },
      fonts: this.getInstalledFonts(),
      timestamp: Date.now(),
      sessionId: this.generateSessionId()
    };

    return fingerprint;
  }

  private analyzeSequences(): KeystrokeSequence[] {
    const sequences: KeystrokeSequence[] = [];
    const commonWords = ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use'];
    
    const keyStr = this.keySequence.join('');
    
    for (const word of commonWords) {
      const indices = this.findWordOccurrences(keyStr, word);
      for (const index of indices) {
        if (index + word.length <= this.keySequence.length) {
          const wordTimestamps = this.keySequenceTimestamps.slice(index, index + word.length);
          if (wordTimestamps.length === word.length) {
            const intervals = [];
            for (let i = 1; i < wordTimestamps.length; i++) {
              intervals.push(wordTimestamps[i] - wordTimestamps[i - 1]);
            }
            sequences.push({
              sequence: word,
              intervals,
              totalTime: wordTimestamps[wordTimestamps.length - 1] - wordTimestamps[0]
            });
          }
        }
      }
    }
    
    return sequences;
  }

  private findWordOccurrences(text: string, word: string): number[] {
    const indices = [];
    let index = text.indexOf(word);
    while (index !== -1) {
      indices.push(index);
      index = text.indexOf(word, index + 1);
    }
    return indices;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  reset() {
    this.keystrokeData = [];
    this.keystrokePairs = [];
    this.keySequence = [];
    this.keySequenceTimestamps = [];
    this.lastKeyTime = 0;
    this.lastKey = '';
    this.keyDownTimes.clear();
    this.mouseMovements = [];
    this.scrollPatterns = [];
    this.focusBlurEvents = [];
    this.copyPasteCount = 0;
    this.digraphs.clear();
    this.trigraphs.clear();
  }
}