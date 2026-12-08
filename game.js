/* ==========================================================================
   CORAL THERMOPILE (G0659) — Complete 2D Survival Puzzle Engine
   Pure HTML5 Canvas + ES6 JavaScript + Web Audio API + LocalStorage
   ========================================================================== */

'use strict';

(() => {
  // ------------------------------------------------------------------------
  // Constants & Directions
  // ------------------------------------------------------------------------
  const TILE = 52;
  const STORAGE_KEY = 'coral_thermopile_g0659_v1';
  const MAX_NODE_RANGE = 8;

  // 0: Right (East), 1: Down (South), 2: Left (West), 3: Up (North)
  const DIRS = [
    { dx: 1, dy: 0, label: 'EAST →', angle: 0 },
    { dx: 0, dy: 1, label: 'SOUTH ↓', angle: Math.PI / 2 },
    { dx: -1, dy: 0, label: 'WEST ←', angle: Math.PI },
    { dx: 0, dy: -1, label: 'NORTH ↑', angle: -Math.PI / 2 }
  ];

  const PHASE = {
    EBB: 'EBB',
    FLOOD: 'FLOOD'
  };

  // ------------------------------------------------------------------------
  // Procedural Web Audio API Sound Engine (Offline & CORS-safe)
  // ------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ambienceGain = null;
      this.ambienceStarted = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.startAmbience();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.ambienceGain && this.ctx) {
        this.ambienceGain.gain.setTargetAtTime(
          this.muted ? 0 : 0.045,
          this.ctx.currentTime,
          0.08
        );
      }
    }

    startAmbience() {
      if (!this.ctx || this.ambienceStarted) return;
      this.ambienceStarted = true;

      // Low-pass filtered underwater ocean drone
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 58;
      osc2.type = 'triangle';
      osc2.frequency.value = 87;

      filter.type = 'lowpass';
      filter.frequency.value = 180;

      gain.gain.value = this.muted ? 0 : 0.045;
      this.ambienceGain = gain;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start();
    }

    playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.18, volume = 0.12, delay = 0 }) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
      }

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    collectEmber() {
      this.playTone({ freq: 587, endFreq: 880, type: 'triangle', duration: 0.16, volume: 0.14 });
      this.playTone({ freq: 880, endFreq: 1318, type: 'sine', duration: 0.22, volume: 0.12, delay: 0.06 });
    }

    collectPickup() {
      this.playTone({ freq: 440, endFreq: 660, type: 'sine', duration: 0.16, volume: 0.11 });
    }

    rotateNode() {
      this.playTone({ freq: 310, endFreq: 420, type: 'sine', duration: 0.1, volume: 0.1 });
    }

    activateThermopile() {
      this.playTone({ freq: 260, endFreq: 520, type: 'triangle', duration: 0.24, volume: 0.11 });
    }

    energyTransfer() {
      this.playTone({ freq: 640, endFreq: 960, type: 'sine', duration: 0.12, volume: 0.06 });
    }

    doorUnlock() {
      this.playTone({ freq: 220, endFreq: 330, type: 'triangle', duration: 0.22, volume: 0.15 });
      this.playTone({ freq: 330, endFreq: 660, type: 'sine', duration: 0.3, volume: 0.14, delay: 0.09 });
    }

    doorDenied() {
      this.playTone({ freq: 180, endFreq: 120, type: 'sawtooth', duration: 0.16, volume: 0.09 });
    }

    currentWarning() {
      this.playTone({ freq: 720, type: 'sine', duration: 0.1, volume: 0.09 });
      this.playTone({ freq: 720, type: 'sine', duration: 0.1, volume: 0.09, delay: 0.16 });
    }

    currentFlip() {
      this.playTone({ freq: 240, endFreq: 150, type: 'triangle', duration: 0.35, volume: 0.14 });
    }

    barrierWarning() {
      this.playTone({ freq: 280, endFreq: 210, type: 'sawtooth', duration: 0.12, volume: 0.06 });
    }

    damage() {
      this.playTone({ freq: 150, endFreq: 65, type: 'sawtooth', duration: 0.24, volume: 0.16 });
    }

    checkpoint() {
      this.playTone({ freq: 523, type: 'sine', duration: 0.15, volume: 0.12 });
      this.playTone({ freq: 659, type: 'sine', duration: 0.2, volume: 0.12, delay: 0.1 });
    }

    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, type: 'triangle', duration: 0.28, volume: 0.14, delay: i * 0.1 });
      });
    }

    gameOver() {
      const notes = [349.23, 293.66, 220, 146.83];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, type: 'sawtooth', duration: 0.26, volume: 0.11, delay: i * 0.13 });
      });
    }
  }

  // ------------------------------------------------------------------------
  // Five Progressive Hand-Crafted Levels
  // ------------------------------------------------------------------------
  const LEVELS = [
    {
      id: 1,
      name: 'GLOWING SHELF',
      subtitle: 'Harvest cooling embers, align the thermopile nodes, and unlock the EBB bulkhead.',
      startPhase: PHASE.EBB,
      ebbDuration: 26,
      floodDuration: 14,
      oxygenDrain: 1.6,
      map: [
        '####################',
        '#............#.....#',
        '#............#.....#',
        '#............#.....#',
        '#....~~......#.....#',
        '#....~~......#.....#',
        '#..................#',
        '#....~~......#.....#',
        '#............#.....#',
        '#............#.....#',
        '#............#.....#',
        '####################'
      ],
      spawn: { gx: 2, gy: 6 },
      gateway: { gx: 17, gy: 6, requiresPower: false },
      vents: [
        { gx: 4, gy: 9 },
        { gx: 15, gy: 6 }
      ],
      checkpoints: [
        { id: 'cp1', gx: 11, gy: 6 }
      ],
      embers: [
        { id: 'e1', gx: 3, gy: 2 },
        { id: 'e2', gx: 8, gy: 9 },
        { id: 'e3', gx: 11, gy: 2 }
      ],
      pickups: [
        { id: 'o1', type: 'oxygen', gx: 6, gy: 3 }
      ],
      nodes: [
        { id: 'S1', type: 'source', gx: 4, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N1', type: 'relay', gx: 4, gy: 6, dir: 3, fixed: false, reversing: false },
        { id: 'N2', type: 'relay', gx: 9, gy: 6, dir: 1, fixed: false, reversing: false }
      ],
      doors: [
        { id: 'D1', gx: 13, gy: 6, reqEmbers: 1, reqPhase: PHASE.EBB, requiresPower: true, label: 'Shelf Bulkhead' }
      ],
      barriers: []
    },
    {
      id: 2,
      name: 'REVERSING CHANNEL',
      subtitle: 'Master EBB and FLOOD reversals using current-coupled thermopile nodes (⇄).',
      startPhase: PHASE.EBB,
      ebbDuration: 18,
      floodDuration: 18,
      oxygenDrain: 2.0,
      map: [
        '######################',
        '#.........#.....#....#',
        '#..~~~....#..F..#....#',
        '#.........#.....#....#',
        '#.........#.....#....#',
        '#.........#..........#',
        '#...~~~...#.....#....#',
        '#.........#.....#....#',
        '#.........#.....#....#',
        '#...............#....#',
        '#...~~~...#.....#....#',
        '#.........#.....#....#',
        '#.........#.....#....#',
        '######################'
      ],
      spawn: { gx: 2, gy: 7 },
      gateway: { gx: 19, gy: 7, requiresPower: false },
      vents: [
        { gx: 3, gy: 3 },
        { gx: 12, gy: 8 },
        { gx: 18, gy: 11 }
      ],
      checkpoints: [
        { id: 'cp1', gx: 12, gy: 7 }
      ],
      embers: [
        { id: 'e1', gx: 2, gy: 2 },
        { id: 'e2', gx: 7, gy: 11 },
        { id: 'e3', gx: 14, gy: 2 },
        { id: 'e4', gx: 13, gy: 11 }
      ],
      pickups: [
        { id: 'o1', type: 'oxygen', gx: 8, gy: 2 },
        { id: 'h1', type: 'health', gx: 14, gy: 11 }
      ],
      nodes: [
        { id: 'S1', type: 'source', gx: 5, gy: 3, dir: 1, fixed: true, reversing: false },
        { id: 'N1', type: 'relay', gx: 5, gy: 9, dir: 3, fixed: false, reversing: false },
        { id: 'S2', type: 'source', gx: 13, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N2', type: 'relay', gx: 13, gy: 5, dir: 2, fixed: false, reversing: true }
      ],
      doors: [
        { id: 'D1', gx: 10, gy: 9, reqEmbers: 1, reqPhase: PHASE.EBB, requiresPower: true, label: 'Ebb Gate' },
        { id: 'D2', gx: 16, gy: 5, reqEmbers: 2, reqPhase: PHASE.FLOOD, requiresPower: true, label: 'Flood Gate' }
      ],
      barriers: []
    },
    {
      id: 3,
      name: 'CALCIFYING PASSAGE',
      subtitle: 'Navigate growing magenta tide barriers using swift timing or outer reef tunnels.',
      startPhase: PHASE.EBB,
      ebbDuration: 17,
      floodDuration: 17,
      oxygenDrain: 2.2,
      map: [
        '########################',
        '#.............#....#...#',
        '#..##....##...#....#...#',
        '#..#......#...#....#...#',
        '#..#......#...#....#...#',
        '#.............#....#...#',
        '#..###...###..#....#...#',
        '#......................#',
        '#..###...###..#....#...#',
        '#.............#....#...#',
        '#..#......#...#....#...#',
        '#..#......#...#....#...#',
        '#..##....##...#....#...#',
        '#.............#....#...#',
        '########################'
      ],
      spawn: { gx: 2, gy: 7 },
      gateway: { gx: 21, gy: 7, requiresPower: false },
      vents: [
        { gx: 8, gy: 1 },
        { gx: 8, gy: 13 },
        { gx: 16, gy: 11 }
      ],
      checkpoints: [
        { id: 'cp1', gx: 13, gy: 7 }
      ],
      embers: [
        { id: 'e1', gx: 3, gy: 1 },
        { id: 'e2', gx: 10, gy: 13 },
        { id: 'e3', gx: 17, gy: 12 },
        { id: 'e4', gx: 17, gy: 2 }
      ],
      pickups: [
        { id: 'o1', type: 'oxygen', gx: 5, gy: 4 },
        { id: 'h1', type: 'health', gx: 15, gy: 3 }
      ],
      nodes: [
        { id: 'S1', type: 'source', gx: 9, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N1', type: 'relay', gx: 9, gy: 5, dir: 2, fixed: false, reversing: false },
        { id: 'N2', type: 'relay', gx: 12, gy: 5, dir: 0, fixed: false, reversing: false },
        { id: 'N3', type: 'relay', gx: 12, gy: 7, dir: 3, fixed: false, reversing: false },
        { id: 'S2', type: 'source', gx: 16, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N4', type: 'relay', gx: 16, gy: 7, dir: 3, fixed: false, reversing: true }
      ],
      doors: [
        { id: 'D1', gx: 14, gy: 7, reqEmbers: 1, reqPhase: PHASE.EBB, requiresPower: true, label: 'Tide Lock A' },
        { id: 'D2', gx: 19, gy: 7, reqEmbers: 2, reqPhase: PHASE.FLOOD, requiresPower: true, label: 'Tide Lock B' }
      ],
      barriers: [
        { id: 'B1', gx: 7, gy: 7, growTime: 11, holdTime: 8, offset: 1 },
        { id: 'B2', gx: 10, gy: 7, growTime: 12, holdTime: 8, offset: 7 }
      ]
    },
    {
      id: 4,
      name: 'THERMAL NETWORK',
      subtitle: 'Route multi-branch splitter beams across three sealed reef chambers.',
      startPhase: PHASE.EBB,
      ebbDuration: 15,
      floodDuration: 15,
      oxygenDrain: 2.35,
      map: [
        '##########################',
        '#........#.......#.......#',
        '#..~~~...#.......#.......#',
        '#........#.......#.......#',
        '#........#...............#',
        '#........#.......#.......#',
        '#........#.......#.......#',
        '#........#.......#.......#',
        '#................####.####',
        '#........#.......#.......#',
        '#........#.......#.......#',
        '#..~~~...#.......#.......#',
        '#........#.......#.......#',
        '#........#.......#.......#',
        '#........#.......#.......#',
        '##########################'
      ],
      spawn: { gx: 2, gy: 8 },
      gateway: { gx: 23, gy: 12, requiresPower: false },
      vents: [
        { gx: 3, gy: 13 },
        { gx: 11, gy: 8 },
        { gx: 19, gy: 5 },
        { gx: 20, gy: 13 }
      ],
      checkpoints: [
        { id: 'cp1', gx: 12, gy: 8 }
      ],
      embers: [
        { id: 'e1', gx: 2, gy: 2 },
        { id: 'e2', gx: 7, gy: 13 },
        { id: 'e3', gx: 11, gy: 2 },
        { id: 'e4', gx: 15, gy: 13 },
        { id: 'e5', gx: 19, gy: 3 }
      ],
      pickups: [
        { id: 'o1', type: 'oxygen', gx: 7, gy: 2 },
        { id: 'o2', type: 'oxygen', gx: 15, gy: 2 },
        { id: 'h1', type: 'health', gx: 24, gy: 6 }
      ],
      nodes: [
        { id: 'S1', type: 'source', gx: 3, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N1', type: 'relay', gx: 3, gy: 5, dir: 2, fixed: false, reversing: false },
        { id: 'N2', type: 'relay', gx: 6, gy: 5, dir: 0, fixed: false, reversing: false },
        { id: 'N3', type: 'relay', gx: 6, gy: 8, dir: 1, fixed: false, reversing: false },
        { id: 'S2', type: 'source', gx: 13, gy: 13, dir: 3, fixed: true, reversing: false },
        { id: 'N4', type: 'splitter', gx: 13, gy: 10, dir: 1, fixed: false, reversing: false },
        { id: 'N5', type: 'relay', gx: 13, gy: 4, dir: 2, fixed: false, reversing: true },
        { id: 'S3', type: 'source', gx: 23, gy: 2, dir: 2, fixed: true, reversing: false },
        { id: 'N6', type: 'relay', gx: 21, gy: 2, dir: 0, fixed: false, reversing: false },
        { id: 'N7', type: 'relay', gx: 21, gy: 5, dir: 2, fixed: false, reversing: false }
      ],
      doors: [
        { id: 'D1', gx: 9, gy: 8, reqEmbers: 1, reqPhase: 'ANY', requiresPower: true, label: 'Hub Intake' },
        { id: 'D2', gx: 17, gy: 4, reqEmbers: 1, reqPhase: PHASE.EBB, requiresPower: true, label: 'Vault Lock' },
        { id: 'D3', gx: 21, gy: 8, reqEmbers: 2, reqPhase: PHASE.FLOOD, requiresPower: true, label: 'Core Sluice' }
      ],
      barriers: [
        { id: 'B1', gx: 12, gy: 6, growTime: 10, holdTime: 7, offset: 2 },
        { id: 'B2', gx: 15, gy: 9, growTime: 11, holdTime: 7, offset: 6 }
      ]
    },
    {
      id: 5,
      name: 'THE ANCIENT REEF CORE',
      subtitle: 'Rapid tidal reversals! Stabilize every bulkhead and energize the Ancient Gateway.',
      startPhase: PHASE.EBB,
      ebbDuration: 13,
      floodDuration: 13,
      oxygenDrain: 2.55,
      map: [
        '############################',
        '#.......#.......#..........#',
        '#..~~...#.......#..........#',
        '#.......#.......#..........#',
        '#.......#..................#',
        '#.......#.......#..........#',
        '#.......#.......#..........#',
        '#.......#.......#..........#',
        '#...............#..........#',
        '#.......#.......#####.######',
        '#.......#.......#..........#',
        '#..~~...#.......#..........#',
        '#.......#.......#..........#',
        '#.......#.......#..........#',
        '#.......#.......#..........#',
        '#.......#.......#..........#',
        '############################'
      ],
      spawn: { gx: 2, gy: 8 },
      gateway: { gx: 25, gy: 13, requiresPower: true },
      vents: [
        { gx: 4, gy: 3 },
        { gx: 11, gy: 8 },
        { gx: 23, gy: 4 },
        { gx: 19, gy: 13 }
      ],
      checkpoints: [
        { id: 'cp1', gx: 11, gy: 8 },
        { id: 'cp2', gx: 19, gy: 7 }
      ],
      embers: [
        { id: 'e1', gx: 2, gy: 13 },
        { id: 'e2', gx: 6, gy: 2 },
        { id: 'e3', gx: 14, gy: 14 },
        { id: 'e4', gx: 14, gy: 2 },
        { id: 'e5', gx: 24, gy: 6 },
        { id: 'e6', gx: 19, gy: 12 }
      ],
      pickups: [
        { id: 'o1', type: 'oxygen', gx: 5, gy: 14 },
        { id: 'o2', type: 'oxygen', gx: 12, gy: 2 },
        { id: 'h1', type: 'health', gx: 25, gy: 3 },
        { id: 'h2', type: 'health', gx: 22, gy: 14 }
      ],
      nodes: [
        { id: 'S1', type: 'source', gx: 3, gy: 2, dir: 1, fixed: true, reversing: false },
        { id: 'N1', type: 'relay', gx: 3, gy: 8, dir: 3, fixed: false, reversing: false },
        { id: 'N2', type: 'relay', gx: 6, gy: 8, dir: 2, fixed: false, reversing: true },
        { id: 'S2', type: 'source', gx: 10, gy: 14, dir: 3, fixed: true, reversing: false },
        { id: 'N3', type: 'relay', gx: 10, gy: 10, dir: 1, fixed: false, reversing: false },
        { id: 'N4', type: 'relay', gx: 13, gy: 10, dir: 2, fixed: false, reversing: false },
        { id: 'N5', type: 'relay', gx: 13, gy: 4, dir: 2, fixed: false, reversing: true },
        { id: 'S3', type: 'source', gx: 24, gy: 2, dir: 2, fixed: true, reversing: false },
        { id: 'N6', type: 'relay', gx: 21, gy: 2, dir: 0, fixed: false, reversing: false },
        { id: 'N7', type: 'relay', gx: 21, gy: 6, dir: 3, fixed: false, reversing: false },
        { id: 'S4', type: 'source', gx: 18, gy: 14, dir: 0, fixed: true, reversing: false },
        { id: 'N8', type: 'relay', gx: 21, gy: 14, dir: 1, fixed: false, reversing: false },
        { id: 'N9', type: 'relay', gx: 21, gy: 11, dir: 2, fixed: false, reversing: false },
        { id: 'N10', type: 'relay', gx: 25, gy: 11, dir: 0, fixed: false, reversing: false }
      ],
      doors: [
        { id: 'D1', gx: 8, gy: 8, reqEmbers: 1, reqPhase: PHASE.EBB, requiresPower: true, label: 'Outer Gate' },
        { id: 'D2', gx: 16, gy: 4, reqEmbers: 2, reqPhase: PHASE.FLOOD, requiresPower: true, label: 'Core Valve' },
        { id: 'D3', gx: 21, gy: 9, reqEmbers: 2, reqPhase: PHASE.EBB, requiresPower: true, label: 'Sanctum Door' }
      ],
      barriers: [
        { id: 'B1', gx: 11, gy: 5, growTime: 9, holdTime: 6, offset: 0 },
        { id: 'B2', gx: 14, gy: 11, growTime: 10, holdTime: 6, offset: 5 },
        { id: 'B3', gx: 19, gy: 5, growTime: 9, holdTime: 6, offset: 3 }
      ]
    }
  ];

  // ------------------------------------------------------------------------
  // LocalStorage Progress & Settings
  // ------------------------------------------------------------------------
  function loadSaveData() {
    const defaults = {
      unlockedLevel: 1,
      bestTimes: {},
      muted: false,
      touchMode: 'auto' // 'auto' | 'on' | 'off'
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel || 1)),
        bestTimes: parsed.bestTimes || {},
        muted: Boolean(parsed.muted),
        touchMode: parsed.touchMode || 'auto'
      };
    } catch {
      return defaults;
    }
  }

  function writeSaveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  // ------------------------------------------------------------------------
  // Utility Helpers
  // ------------------------------------------------------------------------
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function isTouchCapable() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  // ------------------------------------------------------------------------
  // Main Game Controller
  // ------------------------------------------------------------------------
  class CoralThermopileGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();
      this.save = loadSaveData();
      this.sound.setMuted(this.save.muted);

      // Game State: 'MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAMEOVER'
      this.state = 'MENU';
      this.currentLevelIndex = 0;
      this.level = null;
      this.checkpointSnapshot = null;

      // Timing
      this.lastFrameTime = performance.now();
      this.animTime = 0;
      this.survivalTime = 0;

      // Camera & Screen Shake
      this.camera = { x: 0, y: 0, zoom: 1 };
      this.shakeTime = 0;
      this.shakeMag = 0;

      // Input state
      this.keys = new Set();
      this.joyVec = { x: 0, y: 0 };
      this.joyActive = false;
      this.joyPointerId = null;

      // Ambient Background Visuals (Bubbles, Particles, Seaweed)
      this.bgBubbles = Array.from({ length: 48 }, () => this.makeAmbientBubble());
      this.bgParticles = Array.from({ length: 65 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        speed: 0.03 + Math.random() * 0.07,
        alpha: 0.2 + Math.random() * 0.5
      }));
      this.fxParticles = [];
      this.floatingTexts = [];
      this.alertTimeout = null;
      this.phaseWarned = false;

      this.cacheDOM();
      this.bindUI();
      this.bindInput();
      this.handleResize();
      this.updateSettingsUI();
      this.renderLevelGrid();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    makeAmbientBubble() {
      return {
        x: Math.random(),
        y: Math.random(),
        r: 2 + Math.random() * 5.5,
        vy: 0.04 + Math.random() * 0.09,
        wobble: Math.random() * Math.PI * 2
      };
    }

    cacheDOM() {
      this.dom = {
        hud: document.getElementById('hud'),
        hudHealthBar: document.getElementById('hudHealthBar'),
        hudHealthText: document.getElementById('hudHealthText'),
        hudOxygenBar: document.getElementById('hudOxygenBar'),
        hudOxygenText: document.getElementById('hudOxygenText'),
        hudEmbers: document.getElementById('hudEmbers'),
        hudDoors: document.getElementById('hudDoors'),
        hudPhaseBadge: document.getElementById('hudPhaseBadge'),
        hudPhaseArrow: document.getElementById('hudPhaseArrow'),
        hudPhaseLabel: document.getElementById('hudPhaseLabel'),
        hudPhaseDir: document.getElementById('hudPhaseDir'),
        hudPhaseTimer: document.getElementById('hudPhaseTimer'),
        hudLevelName: document.getElementById('hudLevelName'),
        hudTime: document.getElementById('hudTime'),
        hudContextBar: document.getElementById('hudContextBar'),
        nodeInspector: document.getElementById('nodeInspector'),
        actionHint: document.getElementById('actionHint'),
        alertBanner: document.getElementById('alertBanner'),
        transitionOverlay: document.getElementById('transitionOverlay'),
        mobileControls: document.getElementById('mobileControls'),
        joystickZone: document.getElementById('joystickZone'),
        joystickKnob: document.getElementById('joystickKnob'),
        btnMobileCollect: document.getElementById('btnMobileCollect'),
        btnMobileRotate: document.getElementById('btnMobileRotate'),
        btnMobileInteract: document.getElementById('btnMobileInteract'),
        screenMenu: document.getElementById('screenMenu'),
        screenLevels: document.getElementById('screenLevels'),
        screenHelp: document.getElementById('screenHelp'),
        screenSettings: document.getElementById('screenSettings'),
        screenPause: document.getElementById('screenPause'),
        screenVictory: document.getElementById('screenVictory'),
        screenGameOver: document.getElementById('screenGameOver'),
        levelGrid: document.getElementById('levelGrid'),
        menuSaveInfo: document.getElementById('menuSaveInfo'),
        btnMenuSound: document.getElementById('btnMenuSound'),
        btnHudSound: document.getElementById('btnHudSound'),
        btnSettingsSound: document.getElementById('btnSettingsSound'),
        btnSettingsTouch: document.getElementById('btnSettingsTouch'),
        btnPauseSound: document.getElementById('btnPauseSound'),
        btnPauseTouch: document.getElementById('btnPauseTouch'),
        btnPauseCheckpoint: document.getElementById('btnPauseCheckpoint'),
        pauseLevelInfo: document.getElementById('pauseLevelInfo'),
        victoryTitle: document.getElementById('victoryTitle'),
        victorySub: document.getElementById('victorySub'),
        vicEmbers: document.getElementById('vicEmbers'),
        vicTime: document.getElementById('vicTime'),
        vicBest: document.getElementById('vicBest'),
        btnNextLevel: document.getElementById('btnNextLevel'),
        gameOverReason: document.getElementById('gameOverReason'),
        goTime: document.getElementById('goTime'),
        goEmbers: document.getElementById('goEmbers'),
        btnRetryCheckpoint: document.getElementById('btnRetryCheckpoint')
      };
    }

    bindUI() {
      const unlockAudio = () => this.sound.init();

      document.getElementById('btnPlay').addEventListener('click', () => {
        unlockAudio();
        const target = Math.min(this.save.unlockedLevel, LEVELS.length) - 1;
        this.startLevel(target);
      });

      document.getElementById('btnLevelSelect').addEventListener('click', () => {
        unlockAudio();
        this.renderLevelGrid();
        this.openOverlay('screenLevels');
      });

      document.getElementById('btnHowToPlay').addEventListener('click', () => {
        unlockAudio();
        this.openOverlay('screenHelp');
      });

      document.getElementById('btnSettings').addEventListener('click', () => {
        unlockAudio();
        this.openOverlay('screenSettings');
      });

      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-close');
          document.getElementById(id).classList.remove('active');
          if (this.state === 'MENU') {
            this.dom.screenMenu.classList.add('active');
          }
        });
      });

      const toggleSound = () => {
        unlockAudio();
        this.save.muted = !this.save.muted;
        this.sound.setMuted(this.save.muted);
        writeSaveData(this.save);
        this.updateSettingsUI();
      };

      this.dom.btnMenuSound.addEventListener('click', toggleSound);
      this.dom.btnHudSound.addEventListener('click', toggleSound);
      this.dom.btnSettingsSound.addEventListener('click', toggleSound);
      this.dom.btnPauseSound.addEventListener('click', toggleSound);

      const cycleTouchMode = () => {
        const order = ['auto', 'on', 'off'];
        const next = order[(order.indexOf(this.save.touchMode) + 1) % order.length];
        this.save.touchMode = next;
        writeSaveData(this.save);
        this.updateSettingsUI();
        this.updateTouchVisibility();
      };

      this.dom.btnSettingsTouch.addEventListener('click', cycleTouchMode);
      this.dom.btnPauseTouch.addEventListener('click', cycleTouchMode);

      document.getElementById('btnResetProgress').addEventListener('click', () => {
        this.save.unlockedLevel = 1;
        this.save.bestTimes = {};
        writeSaveData(this.save);
        this.renderLevelGrid();
        this.updateSettingsUI();
        this.showAlert('Saved progress reset to Level 1.');
      });

      // Pause & Gameplay Controls
      document.getElementById('btnPause').addEventListener('click', () => this.togglePause());
      document.getElementById('btnResume').addEventListener('click', () => this.resumeGame());
      this.dom.btnPauseCheckpoint.addEventListener('click', () => this.restartFromCheckpoint());
      document.getElementById('btnPauseRestart').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btnPauseMenu').addEventListener('click', () => this.returnToMenu());

      // Victory Buttons
      this.dom.btnNextLevel.addEventListener('click', () => {
        if (this.currentLevelIndex + 1 < LEVELS.length) {
          this.startLevel(this.currentLevelIndex + 1);
        } else {
          this.returnToMenu();
        }
      });
      document.getElementById('btnVictoryReplay').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btnVictoryMenu').addEventListener('click', () => this.returnToMenu());

      // Game Over Buttons
      this.dom.btnRetryCheckpoint.addEventListener('click', () => this.restartFromCheckpoint());
      document.getElementById('btnRetryLevel').addEventListener('click', () => this.startLevel(this.currentLevelIndex));
      document.getElementById('btnGameOverMenu').addEventListener('click', () => this.returnToMenu());
    }

    bindInput() {
      window.addEventListener('resize', () => this.handleResize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }

        if (code === 'KeyP' || code === 'Escape') {
          if (this.state === 'PLAYING') {
            this.togglePause();
          } else if (this.state === 'PAUSED') {
            this.resumeGame();
          }
          return;
        }

        if (this.state !== 'PLAYING') return;

        if (!this.keys.has(code)) {
          if (code === 'KeyE') this.actionCollect();
          if (code === 'KeyR') this.actionRotate();
          if (code === 'Space') this.actionInteract();
        }
        this.keys.add(code);
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      // Prevent accidental scrolling on mobile while playing
      document.addEventListener(
        'touchmove',
        (e) => {
          if (this.state === 'PLAYING') {
            e.preventDefault();
          }
        },
        { passive: false }
      );

      // Virtual Joystick (Pointer Events + Touch Events safe)
      const zone = this.dom.joystickZone;
      const maxRadius = 38;

      const updateJoystick = (clientX, clientY) => {
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const mag = Math.hypot(dx, dy);
        if (mag > maxRadius) {
          dx = (dx / mag) * maxRadius;
          dy = (dy / mag) * maxRadius;
        }
        this.dom.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.joyVec.x = Math.abs(dx) < 5 ? 0 : dx / maxRadius;
        this.joyVec.y = Math.abs(dy) < 5 ? 0 : dy / maxRadius;
      };

      const resetJoystick = () => {
        this.joyActive = false;
        this.joyPointerId = null;
        this.joyVec.x = 0;
        this.joyVec.y = 0;
        this.dom.joystickKnob.style.transform = 'translate(0px, 0px)';
      };

      zone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sound.init();
        if (this.joyActive) return;
        this.joyActive = true;
        this.joyPointerId = e.pointerId;
        if (zone.setPointerCapture) {
          try { zone.setPointerCapture(e.pointerId); } catch {}
        }
        updateJoystick(e.clientX, e.clientY);
      });

      zone.addEventListener('pointermove', (e) => {
        if (!this.joyActive || e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        updateJoystick(e.clientX, e.clientY);
      });

      zone.addEventListener('pointerup', (e) => {
        if (e.pointerId === this.joyPointerId) resetJoystick();
      });
      zone.addEventListener('pointercancel', resetJoystick);

      // Action Touch Buttons (debounced single-fire on pointerdown)
      const bindTouchAction = (btn, fn) => {
        let lastFire = 0;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.sound.init();
          const now = performance.now();
          if (now - lastFire < 140) return;
          lastFire = now;
          btn.classList.add('pressed');
          if (this.state === 'PLAYING') fn();
        });
        const release = () => btn.classList.remove('pressed');
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
      };

      bindTouchAction(this.dom.btnMobileCollect, () => this.actionCollect());
      bindTouchAction(this.dom.btnMobileRotate, () => this.actionRotate());
      bindTouchAction(this.dom.btnMobileInteract, () => this.actionInteract());
    }

    handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.viewW = w;
      this.viewH = h;
      this.updateTouchVisibility();
    }

    updateTouchVisibility() {
      if (this.state !== 'PLAYING') {
        this.dom.mobileControls.classList.add('hidden');
        return;
      }
      const mode = this.save.touchMode;
      const show = mode === 'on' || (mode === 'auto' && isTouchCapable());
      this.dom.mobileControls.classList.toggle('hidden', !show);
    }

    updateSettingsUI() {
      const soundLabel = this.save.muted ? 'OFF' : 'ON';
      this.dom.btnMenuSound.textContent = `🔊 SOUND: ${soundLabel}`;
      this.dom.btnHudSound.textContent = this.save.muted ? '🔇' : '🔊';
      this.dom.btnSettingsSound.textContent = soundLabel;
      this.dom.btnPauseSound.textContent = `🔊 SOUND: ${soundLabel}`;

      const touchLabel = this.save.touchMode.toUpperCase();
      this.dom.btnSettingsTouch.textContent = touchLabel;
      this.dom.btnPauseTouch.textContent = `🎮 TOUCH: ${touchLabel}`;

      const unlocked = this.save.unlockedLevel;
      this.dom.menuSaveInfo.textContent = `Unlocked Chambers: ${unlocked}/${LEVELS.length} • Progress saved locally`;
    }

    renderLevelGrid() {
      this.dom.levelGrid.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.save.unlockedLevel;
        const best = this.save.bestTimes[lvl.id];
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card ${unlocked ? '' : 'locked'}`;
        card.disabled = !unlocked;
        card.innerHTML = `
          <div class="level-card-top">
            <span>LEVEL ${lvl.id}</span>
            <span>${unlocked ? '● OPEN' : '🔒 LOCKED'}</span>
          </div>
          <div class="level-card-title">${lvl.name}</div>
          <div class="level-card-desc">${lvl.subtitle}</div>
          <div class="level-card-meta">${best ? `Best Time: ${formatTime(best)}` : unlocked ? 'Ready to Dive' : 'Complete previous level'}</div>
        `;
        if (unlocked) {
          card.addEventListener('click', () => {
            this.dom.screenLevels.classList.remove('active');
            this.startLevel(idx);
          });
        }
        this.dom.levelGrid.appendChild(card);
      });
    }

    openOverlay(id) {
      document.querySelectorAll('.screen-overlay').forEach((el) => el.classList.remove('active'));
      document.getElementById(id).classList.add('active');
    }

    hideAllOverlays() {
      document.querySelectorAll('.screen-overlay').forEach((el) => el.classList.remove('active'));
    }

    flashTransition(callback) {
      this.dom.transitionOverlay.classList.add('active');
      setTimeout(() => {
        callback();
        setTimeout(() => {
          this.dom.transitionOverlay.classList.remove('active');
        }, 180);
      }, 220);
    }

    showAlert(msg, duration = 2600) {
      this.dom.alertBanner.textContent = msg;
      this.dom.alertBanner.classList.remove('hidden');
      clearTimeout(this.alertTimeout);
      this.alertTimeout = setTimeout(() => {
        this.dom.alertBanner.classList.add('hidden');
      }, duration);
    }

    // ------------------------------------------------------------------------
    // Level Initialization & Thermopile Simulation
    // ------------------------------------------------------------------------
    startLevel(index) {
      this.flashTransition(() => {
        this.currentLevelIndex = clamp(index, 0, LEVELS.length - 1);
        const template = LEVELS[this.currentLevelIndex];

        this.level = {
          id: template.id,
          name: template.name,
          subtitle: template.subtitle,
          rows: template.map.length,
          cols: template.map[0].length,
          grid: template.map.map((r) => r.split('')),
          phase: template.startPhase,
          ebbDuration: template.ebbDuration,
          floodDuration: template.floodDuration,
          phaseTimer: template.startPhase === PHASE.EBB ? template.ebbDuration : template.floodDuration,
          oxygenDrain: template.oxygenDrain,
          gateway: { ...template.gateway, powered: false },
          vents: template.vents.map((v) => ({ ...v })),
          checkpoints: template.checkpoints.map((c) => ({ ...c, activated: false })),
          embers: template.embers.map((e) => ({ ...e, collected: false })),
          pickups: template.pickups.map((p) => ({ ...p, collected: false })),
          nodes: template.nodes.map((n) => ({
            ...n,
            energy: n.type === 'source' ? 100 : 0,
            capacity: 100,
            temperature: n.type === 'source' ? 92 : 24,
            connected: n.type === 'source',
            active: n.type === 'source',
            beams: []
          })),
          doors: template.doors.map((d) => ({
            ...d,
            unlocked: false,
            powered: false
          })),
          barriers: template.barriers.map((b) => ({
            ...b,
            timer: b.offset || 0,
            growth: 0,
            calcified: false,
            warned: false
          }))
        };

        this.player = {
          x: (template.spawn.gx + 0.5) * TILE,
          y: (template.spawn.gy + 0.5) * TILE,
          vx: 0,
          vy: 0,
          radius: 15,
          facing: 0,
          health: 100,
          maxHealth: 100,
          oxygen: 100,
          maxOxygen: 100,
          embers: 0,
          embersHarvestedTotal: 0,
          invulnTimer: 0,
          swimPhase: 0
        };

        this.survivalTime = 0;
        this.phaseWarned = false;
        this.checkpointSnapshot = null;
        this.fxParticles = [];
        this.floatingTexts = [];
        this.keys.clear();

        this.recomputeThermopileNetwork();
        this.state = 'PLAYING';
        this.hideAllOverlays();
        this.dom.hud.classList.remove('hidden');
        this.dom.hudContextBar.classList.remove('hidden');
        this.updateTouchVisibility();
        this.updateHUD();
        this.showAlert(`LEVEL ${this.level.id}: ${this.level.name}`, 2800);
      });
    }

    saveCheckpoint(cp) {
      cp.activated = true;
      this.sound.checkpoint();
      this.player.oxygen = Math.min(this.player.maxOxygen, this.player.oxygen + 25);
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 15);
      this.spawnBurst(cp.gx * TILE + TILE / 2, cp.gy * TILE + TILE / 2, '#5eead4', 18);

      this.checkpointSnapshot = {
        x: (cp.gx + 0.5) * TILE,
        y: (cp.gy + 0.5) * TILE,
        health: Math.max(65, this.player.health),
        embers: this.player.embers,
        embersHarvestedTotal: this.player.embersHarvestedTotal,
        survivalTime: this.survivalTime,
        phase: this.level.phase,
        phaseTimer: this.level.phaseTimer,
        collectedEmbers: this.level.embers.filter((e) => e.collected).map((e) => e.id),
        collectedPickups: this.level.pickups.filter((p) => p.collected).map((p) => p.id),
        unlockedDoors: this.level.doors.filter((d) => d.unlocked).map((d) => d.id),
        nodeDirs: this.level.nodes.map((n) => ({ id: n.id, dir: n.dir }))
      };

      this.showAlert('CHECKPOINT ACTIVATED • PROGRESS SAVED');
    }

    restartFromCheckpoint() {
      if (!this.checkpointSnapshot) {
        this.startLevel(this.currentLevelIndex);
        return;
      }
      const snap = this.checkpointSnapshot;
      this.player.x = snap.x;
      this.player.y = snap.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.health = snap.health;
      this.player.oxygen = 100;
      this.player.embers = snap.embers;
      this.player.embersHarvestedTotal = snap.embersHarvestedTotal;
      this.player.invulnTimer = 1.0;

      this.survivalTime = snap.survivalTime;
      this.level.phase = snap.phase;
      this.level.phaseTimer = snap.phaseTimer;
      this.phaseWarned = false;

      this.level.embers.forEach((e) => {
        e.collected = snap.collectedEmbers.includes(e.id);
      });
      this.level.pickups.forEach((p) => {
        p.collected = snap.collectedPickups.includes(p.id);
      });
      this.level.doors.forEach((d) => {
        d.unlocked = snap.unlockedDoors.includes(d.id);
      });
      snap.nodeDirs.forEach((saved) => {
        const node = this.level.nodes.find((n) => n.id === saved.id);
        if (node) node.dir = saved.dir;
      });
      this.level.barriers.forEach((b) => {
        b.timer = b.offset || 0;
        b.growth = 0;
        b.calcified = false;
      });

      this.recomputeThermopileNetwork();
      this.state = 'PLAYING';
      this.hideAllOverlays();
      this.dom.hud.classList.remove('hidden');
      this.dom.hudContextBar.classList.remove('hidden');
      this.updateTouchVisibility();
      this.updateHUD();
      this.showAlert('RESTORED FROM CHECKPOINT');
    }

    getEffectiveNodeDir(node) {
      if (!node.reversing || this.level.phase === PHASE.EBB) {
        return node.dir;
      }
      // During FLOOD, reversing current-coupled nodes flip horizontal flow (East <-> West)
      if (node.dir === 0) return 2;
      if (node.dir === 2) return 0;
      return node.dir;
    }

    recomputeThermopileNetwork() {
      const lvl = this.level;
      if (!lvl) return;

      // Reset connectivity
      lvl.nodes.forEach((n) => {
        n.connected = n.type === 'source';
        n.active = n.type === 'source';
        n.energy = n.type === 'source' ? 100 : 0;
        n.beams = [];
      });
      lvl.doors.forEach((d) => {
        d.powered = false;
      });
      lvl.gateway.powered = false;

      // BFS from sources
      const queue = lvl.nodes.filter((n) => n.type === 'source');
      const visited = new Set(queue.map((n) => n.id));

      while (queue.length > 0) {
        const current = queue.shift();
        const primaryDir = this.getEffectiveNodeDir(current);
        const outDirs = current.type === 'splitter' ? [primaryDir, (primaryDir + 1) % 4] : [primaryDir];

        for (const dIdx of outDirs) {
          const vec = DIRS[dIdx];
          let hitGx = current.gx;
          let hitGy = current.gy;
          let targetType = 'none';

          for (let step = 1; step <= MAX_NODE_RANGE; step++) {
            const tx = current.gx + vec.dx * step;
            const ty = current.gy + vec.dy * step;
            if (tx < 0 || ty < 0 || tx >= lvl.cols || ty >= lvl.rows) break;

            const cell = lvl.grid[ty][tx];
            if (cell === '#') {
              hitGx = tx - vec.dx * 0.45;
              hitGy = ty - vec.dy * 0.45;
              targetType = 'wall';
              break;
            }

            // Check Door at tile
            const door = lvl.doors.find((d) => d.gx === tx && d.gy === ty);
            if (door) {
              door.powered = true;
              hitGx = tx;
              hitGy = ty;
              targetType = 'door';
              if (!door.unlocked) break; // Unlocked door allows beam to continue if needed
            }

            // Check Gateway at tile
            if (lvl.gateway.gx === tx && lvl.gateway.gy === ty) {
              lvl.gateway.powered = true;
              hitGx = tx;
              hitGy = ty;
              targetType = 'gateway';
              break;
            }

            // Check downstream Node
            const nextNode = lvl.nodes.find((n) => n.gx === tx && n.gy === ty);
            if (nextNode) {
              hitGx = tx;
              hitGy = ty;
              targetType = 'node';
              nextNode.connected = true;
              nextNode.active = true;
              nextNode.energy = 100;
              if (!visited.has(nextNode.id)) {
                visited.add(nextNode.id);
                queue.push(nextNode);
              }
              break;
            }

            hitGx = tx;
            hitGy = ty;
          }

          current.beams.push({
            fromGx: current.gx,
            fromGy: current.gy,
            toGx: hitGx,
            toGy: hitGy,
            dir: dIdx,
            hitType: targetType
          });
        }
      }
    }

    // ------------------------------------------------------------------------
    // Player Actions (Collect / Rotate / Interact)
    // ------------------------------------------------------------------------
    getNearestEntity(list, maxDist = 56) {
      let best = null;
      let bestD = maxDist;
      for (const item of list) {
        const ix = (item.gx + 0.5) * TILE;
        const iy = (item.gy + 0.5) * TILE;
        const d = dist(this.player.x, this.player.y, ix, iy);
        if (d < bestD) {
          bestD = d;
          best = item;
        }
      }
      return best;
    }

    actionCollect() {
      const ember = this.getNearestEntity(
        this.level.embers.filter((e) => !e.collected),
        58
      );
      if (ember) {
        ember.collected = true;
        this.player.embers += 1;
        this.player.embersHarvestedTotal += 1;
        this.sound.collectEmber();
        const cx = (ember.gx + 0.5) * TILE;
        const cy = (ember.gy + 0.5) * TILE;
        this.spawnBurst(cx, cy, '#fbbf24', 16);
        this.addFloatingText(cx, cy - 12, '+1 COOLING EMBER', '#fde047');
        this.updateHUD();
        return;
      }

      const pickup = this.getNearestEntity(
        this.level.pickups.filter((p) => !p.collected),
        58
      );
      if (pickup) {
        this.collectPickup(pickup);
      }
    }

    collectPickup(pickup) {
      pickup.collected = true;
      const cx = (pickup.gx + 0.5) * TILE;
      const cy = (pickup.gy + 0.5) * TILE;
      this.sound.collectPickup();
      if (pickup.type === 'oxygen') {
        this.player.oxygen = Math.min(this.player.maxOxygen, this.player.oxygen + 35);
        this.spawnBurst(cx, cy, '#38bdf8', 14);
        this.addFloatingText(cx, cy - 12, '+35% O₂', '#7dd3fc');
      } else {
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 30);
        this.spawnBurst(cx, cy, '#fb7185', 14);
        this.addFloatingText(cx, cy - 12, '+30 HULL', '#fda4af');
      }
      this.updateHUD();
    }

    actionRotate() {
      const node = this.getNearestEntity(
        this.level.nodes.filter((n) => !n.fixed),
        64
      );
      if (!node) {
        this.addFloatingText(this.player.x, this.player.y - 24, 'Move closer to a relay node', '#94a3b8');
        return;
      }

      const prevPoweredDoors = this.level.doors.filter((d) => d.powered).length;
      node.dir = (node.dir + 1) % 4;
      this.sound.rotateNode();
      this.recomputeThermopileNetwork();
      const newPoweredDoors = this.level.doors.filter((d) => d.powered).length;

      const cx = (node.gx + 0.5) * TILE;
      const cy = (node.gy + 0.5) * TILE;
      this.spawnBurst(cx, cy, '#2dd4bf', 10);

      if (node.connected && newPoweredDoors > prevPoweredDoors) {
        this.sound.energyTransfer();
        this.addFloatingText(cx, cy - 16, 'POWER LINKED!', '#5eead4');
      } else if (node.connected) {
        this.sound.activateThermopile();
      }
    }

    actionInteract() {
      // 1. Check nearby locked Auxiliary Door
      const door = this.getNearestEntity(
        this.level.doors.filter((d) => !d.unlocked),
        68
      );
      if (door) {
        if (door.requiresPower && !door.powered) {
          this.sound.doorDenied();
          this.showAlert('DOOR UNPOWERED — Connect Thermopile Beam!');
          return;
        }
        if (door.reqPhase !== 'ANY' && this.level.phase !== door.reqPhase) {
          this.sound.doorDenied();
          this.showAlert(`WRONG CURRENT — Wait for ${door.reqPhase} phase!`);
          return;
        }
        if (this.player.embers < door.reqEmbers) {
          this.sound.doorDenied();
          this.showAlert(`NEED ${door.reqEmbers} COOLING EMBER(S) (Have ${this.player.embers})`);
          return;
        }

        this.player.embers -= door.reqEmbers;
        door.unlocked = true;
        this.recomputeThermopileNetwork();
        this.sound.doorUnlock();
        this.triggerShake(0.2, 4);
        const dx = (door.gx + 0.5) * TILE;
        const dy = (door.gy + 0.5) * TILE;
        this.spawnBurst(dx, dy, '#22d3ee', 24);
        this.addFloatingText(dx, dy - 14, `${door.label.toUpperCase()} UNLOCKED!`, '#67e8f9');
        this.updateHUD();
        return;
      }

      // 2. Check Gateway interaction if standing nearby
      const gx = (this.level.gateway.gx + 0.5) * TILE;
      const gy = (this.level.gateway.gy + 0.5) * TILE;
      if (dist(this.player.x, this.player.y, gx, gy) < 68) {
        this.tryEnterGateway();
        return;
      }

      // 3. Convenience fallback: if standing next to a node or ember, trigger helpful hint
      const nearEmber = this.getNearestEntity(this.level.embers.filter((e) => !e.collected), 58);
      if (nearEmber) {
        this.actionCollect();
        return;
      }
      const nearNode = this.getNearestEntity(this.level.nodes.filter((n) => !n.fixed), 60);
      if (nearNode) {
        this.actionRotate();
      }
    }

    tryEnterGateway() {
      const allDoorsOpen = this.level.doors.every((d) => d.unlocked);
      if (!allDoorsOpen) {
        this.showAlert('Unlock all Auxiliary Doors before escaping!');
        return;
      }
      if (this.level.gateway.requiresPower && !this.level.gateway.powered) {
        this.sound.doorDenied();
        this.showAlert('FINAL GATEWAY UNPOWERED — Route Core Thermopile!');
        return;
      }
      this.triggerVictory();
    }

    // ------------------------------------------------------------------------
    // Pause / Victory / Game Over / Menu Transitions
    // ------------------------------------------------------------------------
    togglePause() {
      if (this.state !== 'PLAYING') return;
      this.state = 'PAUSED';
      this.dom.pauseLevelInfo.textContent = `Level ${this.level.id} — ${this.level.name}`;
      this.dom.btnPauseCheckpoint.disabled = !this.checkpointSnapshot;
      this.dom.btnPauseCheckpoint.style.opacity = this.checkpointSnapshot ? '1' : '0.45';
      this.openOverlay('screenPause');
      this.updateTouchVisibility();
    }

    resumeGame() {
      if (this.state !== 'PAUSED') return;
      this.state = 'PLAYING';
      this.hideAllOverlays();
      this.updateTouchVisibility();
    }

    triggerVictory() {
      this.state = 'VICTORY';
      this.sound.victory();
      this.dom.mobileControls.classList.add('hidden');

      const lvlId = this.level.id;
      if (lvlId >= this.save.unlockedLevel && lvlId < LEVELS.length) {
        this.save.unlockedLevel = lvlId + 1;
      }
      const prevBest = this.save.bestTimes[lvlId];
      if (!prevBest || this.survivalTime < prevBest) {
        this.save.bestTimes[lvlId] = this.survivalTime;
      }
      writeSaveData(this.save);
      this.updateSettingsUI();

      this.dom.vicEmbers.textContent = `${this.player.embersHarvestedTotal}`;
      this.dom.vicTime.textContent = formatTime(this.survivalTime);
      this.dom.vicBest.textContent = formatTime(this.save.bestTimes[lvlId]);

      if (lvlId === LEVELS.length) {
        this.dom.victoryTitle.textContent = 'REEF CORE RESTORED!';
        this.dom.victorySub.textContent = 'All 5 chambers stabilized. You escaped Sector G0659!';
        this.dom.btnNextLevel.textContent = '⌂ RETURN TO BASE';
      } else {
        this.dom.victoryTitle.textContent = `LEVEL ${lvlId} COMPLETE!`;
        this.dom.victorySub.textContent = `${this.level.name} thermopile network stabilized.`;
        this.dom.btnNextLevel.textContent = 'NEXT CHAMBER ▶';
      }

      this.openOverlay('screenVictory');
    }

    triggerGameOver(reason) {
      if (this.state !== 'PLAYING') return;
      this.state = 'GAMEOVER';
      this.sound.gameOver();
      this.dom.mobileControls.classList.add('hidden');
      this.dom.gameOverReason.textContent = reason;
      this.dom.goTime.textContent = formatTime(this.survivalTime);
      this.dom.goEmbers.textContent = `${this.player.embers}`;
      this.dom.btnRetryCheckpoint.classList.toggle('hidden', !this.checkpointSnapshot);
      this.openOverlay('screenGameOver');
    }

    returnToMenu() {
      this.state = 'MENU';
      this.dom.hud.classList.add('hidden');
      this.dom.hudContextBar.classList.add('hidden');
      this.dom.mobileControls.classList.add('hidden');
      this.dom.alertBanner.classList.add('hidden');
      this.renderLevelGrid();
      this.openOverlay('screenMenu');
    }

    // ------------------------------------------------------------------------
    // Physics, Survival, Barriers & Current Loop
    // ------------------------------------------------------------------------
    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.animTime += dt;

      this.updateAmbient(dt);
      if (this.state === 'PLAYING') {
        this.updateGameplay(dt);
      }
      this.render();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    updateAmbient(dt) {
      const flowDir = this.level ? (this.level.phase === PHASE.EBB ? -1 : 1) : -1;
      for (const b of this.bgBubbles) {
        b.y -= b.vy * dt;
        b.x += flowDir * 0.015 * dt + Math.sin(this.animTime * 2 + b.wobble) * 0.004 * dt;
        if (b.y < -0.05) {
          b.y = 1.05;
          b.x = Math.random();
        }
        if (b.x < -0.05) b.x = 1.05;
        if (b.x > 1.05) b.x = -0.05;
      }

      for (const p of this.bgParticles) {
        p.x += flowDir * p.speed * dt;
        if (p.x < 0) p.x = 1;
        if (p.x > 1) p.x = 0;
      }
    }

    updateGameplay(dt) {
      const lvl = this.level;
      const pl = this.player;
      this.survivalTime += dt;

      if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

      // 1. EBB / FLOOD Phase Timer
      lvl.phaseTimer -= dt;
      if (lvl.phaseTimer <= 3.0 && !this.phaseWarned) {
        this.phaseWarned = true;
        this.sound.currentWarning();
        const nextP = lvl.phase === PHASE.EBB ? PHASE.FLOOD : PHASE.EBB;
        this.showAlert(`CURRENT REVERSAL IN 3s → ${nextP}`, 2200);
      }

      if (lvl.phaseTimer <= 0) {
        lvl.phase = lvl.phase === PHASE.EBB ? PHASE.FLOOD : PHASE.EBB;
        lvl.phaseTimer = lvl.phase === PHASE.EBB ? lvl.ebbDuration : lvl.floodDuration;
        this.phaseWarned = false;
        this.sound.currentFlip();
        this.recomputeThermopileNetwork();
        this.showAlert(
          lvl.phase === PHASE.EBB ? 'EBB CURRENT ACTIVE (FLOW ←)' : 'FLOOD CURRENT ACTIVE (FLOW →)',
          2200
        );
      }

      // 2. Thermopile Temperature Dynamics
      for (const n of lvl.nodes) {
        const targetTemp = n.connected ? 86 : 22;
        n.temperature += (targetTemp - n.temperature) * Math.min(1, dt * 2.5);
      }

      // 3. Calcifying Tide Barriers
      for (const b of lvl.barriers) {
        b.timer += dt;
        const total = b.growTime + b.holdTime;
        const t = b.timer % total;
        if (t < b.growTime) {
          b.growth = t / b.growTime;
          b.calcified = false;
          if (b.growth > 0.72 && !b.warned) {
            b.warned = true;
            this.sound.barrierWarning();
          }
        } else {
          b.growth = 1;
          b.calcified = true;
          b.warned = false;
        }
      }

      // 4. Player Movement Input (Keyboard + Mobile Joystick)
      let ix = this.joyVec.x;
      let iy = this.joyVec.y;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;

      const mag = Math.hypot(ix, iy);
      if (mag > 1) {
        ix /= mag;
        iy /= mag;
      }

      // Subtle ocean drift based on current phase & current lanes
      const pGx = Math.floor(pl.x / TILE);
      const pGy = Math.floor(pl.y / TILE);
      const onCurrentTile =
        pGy >= 0 && pGy < lvl.rows && pGx >= 0 && pGx < lvl.cols && lvl.grid[pGy][pGx] === '~';
      const driftForce = (lvl.phase === PHASE.EBB ? -1 : 1) * (onCurrentTile ? 42 : 16);

      const moveSpeed = 195;
      const targetVx = ix * moveSpeed + driftForce;
      const targetVy = iy * moveSpeed;

      pl.vx += (targetVx - pl.vx) * Math.min(1, dt * 11);
      pl.vy += (targetVy - pl.vy) * Math.min(1, dt * 11);

      if (Math.hypot(ix, iy) > 0.15) {
        pl.facing = Math.atan2(iy, ix);
        pl.swimPhase += dt * 9;
      } else {
        pl.swimPhase += dt * 2.5;
      }

      this.movePlayerWithCollisions(dt);

      // 5. Auto-collect Oxygen & Health pods on touch (while Embers can be collected with E or walking close + E, let's keep Embers on E/Collect OR auto-hint)
      for (const p of lvl.pickups) {
        if (!p.collected) {
          const px = (p.gx + 0.5) * TILE;
          const py = (p.gy + 0.5) * TILE;
          if (dist(pl.x, pl.y, px, py) < 28) {
            this.collectPickup(p);
          }
        }
      }

      // 6. Checkpoints
      for (const cp of lvl.checkpoints) {
        if (!cp.activated) {
          const cx = (cp.gx + 0.5) * TILE;
          const cy = (cp.gy + 0.5) * TILE;
          if (dist(pl.x, pl.y, cx, cy) < 34) {
            this.saveCheckpoint(cp);
          }
        }
      }

      // 7. Oxygen Vents & Oxygen Depletion
      let nearVent = false;
      for (const v of lvl.vents) {
        const vx = (v.gx + 0.5) * TILE;
        const vy = (v.gy + 0.5) * TILE;
        if (dist(pl.x, pl.y, vx, vy) < 50) {
          nearVent = true;
          break;
        }
      }

      if (nearVent) {
        pl.oxygen = Math.min(pl.maxOxygen, pl.oxygen + 26 * dt);
      } else {
        // Swimming against strong current drains slightly more O2
        const againstCurrent = (lvl.phase === PHASE.EBB && ix > 0.3) || (lvl.phase === PHASE.FLOOD && ix < -0.3);
        const drainMult = againstCurrent ? 1.25 : 1.0;
        pl.oxygen = Math.max(0, pl.oxygen - lvl.oxygenDrain * drainMult * dt);
      }

      if (pl.oxygen <= 0) {
        this.triggerGameOver('Oxygen supply depleted in the abyss.');
        return;
      }
      if (pl.health <= 0) {
        this.triggerGameOver('Diving suit integrity compromised by calcified coral.');
        return;
      }

      // 8. Check Gateway Touch
      const gwX = (lvl.gateway.gx + 0.5) * TILE;
      const gwY = (lvl.gateway.gy + 0.5) * TILE;
      if (dist(pl.x, pl.y, gwX, gwY) < 32) {
        const allOpen = lvl.doors.every((d) => d.unlocked);
        if (allOpen && (!lvl.gateway.requiresPower || lvl.gateway.powered)) {
          this.triggerVictory();
          return;
        }
      }

      // 9. Update FX Particles & Floating Text
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const pt = this.fxParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.fxParticles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      this.updateHUD();
      this.updateContextInspector();
    }

    isTileSolid(gx, gy) {
      const lvl = this.level;
      if (gx < 0 || gy < 0 || gx >= lvl.cols || gy >= lvl.rows) return true;
      const cell = lvl.grid[gy][gx];
      if (cell === '#') return true;
      if (cell === 'E' && lvl.phase !== PHASE.EBB) return true;
      if (cell === 'F' && lvl.phase !== PHASE.FLOOD) return true;

      const door = lvl.doors.find((d) => d.gx === gx && d.gy === gy && !d.unlocked);
      if (door) return true;

      const barrier = lvl.barriers.find((b) => b.gx === gx && b.gy === gy && b.calcified);
      if (barrier) return true;

      return false;
    }

    movePlayerWithCollisions(dt) {
      const pl = this.player;
      const r = pl.radius;

      // X axis
      const nextX = pl.x + pl.vx * dt;
      if (!this.collidesCircle(nextX, pl.y, r)) {
        pl.x = nextX;
      } else {
        this.checkBarrierDamage(nextX, pl.y, r);
        pl.vx = 0;
      }

      // Y axis
      const nextY = pl.y + pl.vy * dt;
      if (!this.collidesCircle(pl.x, nextY, r)) {
        pl.y = nextY;
      } else {
        this.checkBarrierDamage(pl.x, nextY, r);
        pl.vy = 0;
      }
    }

    collidesCircle(cx, cy, r) {
      const minGx = Math.floor((cx - r) / TILE);
      const maxGx = Math.floor((cx + r) / TILE);
      const minGy = Math.floor((cy - r) / TILE);
      const maxGy = Math.floor((cy + r) / TILE);

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          if (!this.isTileSolid(gx, gy)) continue;
          const rx = gx * TILE;
          const ry = gy * TILE;
          const closestX = clamp(cx, rx, rx + TILE);
          const closestY = clamp(cy, ry, ry + TILE);
          if (Math.hypot(cx - closestX, cy - closestY) < r) {
            return true;
          }
        }
      }
      return false;
    }

    checkBarrierDamage(cx, cy, r) {
      if (this.player.invulnTimer > 0) return;
      for (const b of this.level.barriers) {
        if (!b.calcified) continue;
        const rx = b.gx * TILE;
        const ry = b.gy * TILE;
        const closestX = clamp(cx, rx, rx + TILE);
        const closestY = clamp(cy, ry, ry + TILE);
        if (Math.hypot(cx - closestX, cy - closestY) < r + 2) {
          this.player.health = Math.max(0, this.player.health - 15);
          this.player.invulnTimer = 0.9;
          this.sound.damage();
          this.triggerShake(0.22, 6);
          this.spawnBurst(this.player.x, this.player.y, '#f43f5e', 14);
          this.addFloatingText(this.player.x, this.player.y - 18, '-15 HULL', '#fb7185');
          break;
        }
      }
    }

    // ------------------------------------------------------------------------
    // HUD & Context Inspector Updates
    // ------------------------------------------------------------------------
    updateHUD() {
      const pl = this.player;
      const lvl = this.level;
      if (!lvl || !pl) return;

      const hpPct = Math.round((pl.health / pl.maxHealth) * 100);
      const o2Pct = Math.round((pl.oxygen / pl.maxOxygen) * 100);
      this.dom.hudHealthBar.style.width = `${hpPct}%`;
      this.dom.hudHealthText.textContent = `${hpPct}%`;
      this.dom.hudOxygenBar.style.width = `${o2Pct}%`;
      this.dom.hudOxygenText.textContent = `${o2Pct}%`;

      this.dom.hudEmbers.textContent = `${pl.embers}`;
      const unlockedDoors = lvl.doors.filter((d) => d.unlocked).length;
      this.dom.hudDoors.textContent = `${unlockedDoors}/${lvl.doors.length}`;

      const isEbb = lvl.phase === PHASE.EBB;
      this.dom.hudPhaseBadge.classList.toggle('phase-ebb', isEbb);
      this.dom.hudPhaseBadge.classList.toggle('phase-flood', !isEbb);
      this.dom.hudPhaseBadge.classList.toggle('phase-warning', lvl.phaseTimer <= 3.0);
      this.dom.hudPhaseArrow.textContent = isEbb ? '◀' : '▶';
      this.dom.hudPhaseLabel.textContent = isEbb ? 'EBB CURRENT' : 'FLOOD CURRENT';
      this.dom.hudPhaseDir.textContent = isEbb ? 'FLOW: RIGHT → LEFT' : 'FLOW: LEFT → RIGHT';
      this.dom.hudPhaseTimer.textContent = `${lvl.phaseTimer.toFixed(1)}s`;

      this.dom.hudLevelName.textContent = `L${lvl.id}: ${lvl.name}`;
      this.dom.hudTime.textContent = formatTime(this.survivalTime);
    }

    updateContextInspector() {
      const nearNode = this.getNearestEntity(this.level.nodes, 64);
      const nearDoor = this.getNearestEntity(this.level.doors.filter((d) => !d.unlocked), 70);
      const nearEmber = this.getNearestEntity(this.level.embers.filter((e) => !e.collected), 58);

      if (nearNode) {
        const effDir = DIRS[this.getEffectiveNodeDir(nearNode)].label;
        const status = nearNode.connected ? 'ACTIVE ⚡' : 'IDLE ○';
        const kind = nearNode.type === 'source'
          ? 'THERMAL SOURCE'
          : nearNode.type === 'splitter'
            ? 'SPLITTER NODE'
            : nearNode.reversing
              ? 'CURRENT NODE ⇄'
              : 'RELAY NODE';
        this.dom.nodeInspector.textContent = `${kind} [${nearNode.id}] • Dir: ${effDir} • Temp: ${Math.round(nearNode.temperature)}°C • Cap: ${nearNode.energy}/${nearNode.capacity} • ${status}`;
        this.dom.nodeInspector.classList.remove('hidden');
      } else if (nearDoor) {
        const pTxt = nearDoor.powered ? '⚡ Powered' : '⚡ Needs Beam';
        const eTxt = `◆ ${this.player.embers}/${nearDoor.reqEmbers} Embers`;
        const cTxt = `🌊 ${nearDoor.reqPhase}`;
        this.dom.nodeInspector.textContent = `${nearDoor.label}: ${pTxt} • ${eTxt} • Current: ${cTxt}`;
        this.dom.nodeInspector.classList.remove('hidden');
      } else {
        this.dom.nodeInspector.classList.add('hidden');
      }

      if (nearEmber) {
        this.dom.actionHint.textContent = 'Press [E] or COLLECT to harvest Cooling Ember';
        this.dom.actionHint.classList.remove('hidden');
      } else if (nearDoor) {
        this.dom.actionHint.textContent = 'Press [SPACE] or ACTIVATE to unlock Door';
        this.dom.actionHint.classList.remove('hidden');
      } else if (nearNode && !nearNode.fixed) {
        this.dom.actionHint.textContent = 'Press [R] or ROTATE to aim Thermopile Beam';
        this.dom.actionHint.classList.remove('hidden');
      } else {
        this.dom.actionHint.classList.add('hidden');
      }
    }

    // ------------------------------------------------------------------------
    // Particle & Shake Helpers
    // ------------------------------------------------------------------------
    spawnBurst(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 40 + Math.random() * 110;
        this.fxParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2 + Math.random() * 3,
          color,
          life: 0.45 + Math.random() * 0.35
        });
      }
    }

    addFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 1.25 });
    }

    triggerShake(duration, mag) {
      this.shakeTime = duration;
      this.shakeMag = mag;
    }

    // ------------------------------------------------------------------------
    // Canvas 2D Rendering Pipeline
    // ------------------------------------------------------------------------
    render() {
      const ctx = this.ctx;
      const w = this.viewW || window.innerWidth;
      const h = this.viewH || window.innerHeight;

      // 1. Deep Ocean Gradient Background
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#07213d');
      grad.addColorStop(0.55, '#041428');
      grad.addColorStop(1, '#020914');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Parallax Underwater Light Rays & Currents
      this.renderParallaxBackdrop(ctx, w, h);

      if (!this.level || this.state === 'MENU') {
        return;
      }

      // 2. Compute Responsive Camera
      const worldW = this.level.cols * TILE;
      const worldH = this.level.rows * TILE;
      const hudReserveTop = w < 900 ? 112 : 70;
      const availW = w - 24;
      const availH = h - hudReserveTop - 24;
      const fitZoom = Math.min(availW / worldW, availH / worldH);
      // On very small mobile screens zoom in slightly so the character is legible, otherwise fit cleanly
      const zoom = clamp(Math.max(fitZoom, w < 640 ? 0.78 : 0.72), 0.68, 1.25);
      this.camera.zoom = zoom;

      let camX = this.player.x - w / (2 * zoom);
      let camY = this.player.y - (h + hudReserveTop * 0.5) / (2 * zoom);

      if (worldW * zoom <= availW) {
        camX = -(w / zoom - worldW) / 2;
      } else {
        camX = clamp(camX, -16, worldW - w / zoom + 16);
      }

      if (worldH * zoom <= availH) {
        camY = -(h / zoom - worldH) / 2 - hudReserveTop / (2.5 * zoom);
      } else {
        camY = clamp(camY, -hudReserveTop / zoom, worldH - h / zoom + 20);
      }

      const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
      const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;

      ctx.save();
      ctx.scale(zoom, zoom);
      ctx.translate(-camX + sx, -camY + sy);

      this.renderWorldGrid(ctx);
      this.renderVentsAndCheckpoints(ctx);
      this.renderThermopileBeams(ctx);
      this.renderDoorsAndGateway(ctx);
      this.renderBarriers(ctx);
      this.renderCollectibles(ctx);
      this.renderNodes(ctx);
      this.renderPlayer(ctx);
      this.renderFX(ctx);

      ctx.restore();
    }

    renderParallaxBackdrop(ctx, w, h) {
      ctx.save();
      // Subtle diagonal caustic light shafts
      for (let i = 0; i < 4; i++) {
        const shift = Math.sin(this.animTime * 0.35 + i) * 35;
        const x = w * (0.15 + i * 0.24) + shift;
        const rayGrad = ctx.createLinearGradient(x, 0, x + 90, h * 0.85);
        rayGrad.addColorStop(0, 'rgba(34, 211, 238, 0.065)');
        rayGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(x - 30, 0);
        ctx.lineTo(x + 55, 0);
        ctx.lineTo(x + 160, h);
        ctx.lineTo(x + 20, h);
        ctx.closePath();
        ctx.fill();
      }

      // Floating glowing plankton particles
      for (const p of this.bgParticles) {
        ctx.fillStyle = `rgba(103, 232, 249, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rising bubbles
      for (const b of this.bgBubbles) {
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Animated swaying purple seaweeds along bottom edge
      ctx.fillStyle = 'rgba(147, 51, 234, 0.22)';
      const count = Math.ceil(w / 70);
      for (let i = 0; i <= count; i++) {
        const bx = i * 70;
        const sway = Math.sin(this.animTime * 1.6 + i) * 14;
        ctx.beginPath();
        ctx.moveTo(bx - 10, h);
        ctx.quadraticCurveTo(bx + sway, h - 42, bx + sway * 1.3, h - 82);
        ctx.quadraticCurveTo(bx + sway + 12, h - 42, bx + 10, h);
        ctx.fill();
      }
      ctx.restore();
    }

    renderWorldGrid(ctx) {
      const lvl = this.level;
      const isEbb = lvl.phase === PHASE.EBB;

      for (let gy = 0; gy < lvl.rows; gy++) {
        for (let gx = 0; gx < lvl.cols; gx++) {
          const x = gx * TILE;
          const y = gy * TILE;
          const cell = lvl.grid[gy][gx];

          if (cell === '#') {
            // Coral reef wall with bioluminescent trim
            ctx.fillStyle = '#09223f';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);

            // Subtle coral texture dot
            if ((gx + gy) % 3 === 0) {
              ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
              ctx.beginPath();
              ctx.arc(x + TILE * 0.5, y + TILE * 0.5, 5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // Reef chamber floor
            ctx.fillStyle = (gx + gy) % 2 === 0 ? 'rgba(6, 26, 52, 0.55)' : 'rgba(8, 32, 62, 0.55)';
            ctx.fillRect(x, y, TILE, TILE);

            if (cell === '~') {
              ctx.fillStyle = isEbb ? 'rgba(45, 212, 191, 0.14)' : 'rgba(168, 85, 247, 0.14)';
              ctx.fillRect(x, y, TILE, TILE);
              // Animated current chevron
              const flowShift = ((this.animTime * 28) % 22) * (isEbb ? -1 : 1);
              ctx.strokeStyle = isEbb ? 'rgba(94, 234, 212, 0.5)' : 'rgba(192, 132, 252, 0.5)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              const cx = x + TILE / 2 + flowShift * 0.4;
              const cy = y + TILE / 2;
              const dir = isEbb ? -1 : 1;
              ctx.moveTo(cx - dir * 5, cy - 6);
              ctx.lineTo(cx + dir * 5, cy);
              ctx.lineTo(cx - dir * 5, cy + 6);
              ctx.stroke();
            }

            if (cell === 'E' || cell === 'F') {
              const open = (cell === 'E' && isEbb) || (cell === 'F' && !isEbb);
              ctx.fillStyle = open ? 'rgba(34, 211, 238, 0.12)' : 'rgba(244, 63, 94, 0.25)';
              ctx.fillRect(x, y, TILE, TILE);
              ctx.strokeStyle = open ? '#22d3ee' : '#fb7185';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 10px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(open ? `${cell} OPEN` : `${cell} SURGE`, x + TILE / 2, y + TILE / 2 + 3);
            }
          }
        }
      }
    }

    renderVentsAndCheckpoints(ctx) {
      // Oxygen Bubble Vents
      for (const v of this.level.vents) {
        const cx = (v.gx + 0.5) * TILE;
        const cy = (v.gy + 0.5) * TILE;
        const pulse = 1 + Math.sin(this.animTime * 3.5 + v.gx) * 0.14;

        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(cx, cy, 20 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('O₂', cx, cy + 3.5);
      }

      // Checkpoints
      for (const cp of this.level.checkpoints) {
        const cx = (cp.gx + 0.5) * TILE;
        const cy = (cp.gy + 0.5) * TILE;
        ctx.strokeStyle = cp.activated ? '#5eead4' : '#94a3b8';
        ctx.fillStyle = cp.activated ? 'rgba(45, 212, 191, 0.25)' : 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cp.activated ? '#99f6e4' : '#cbd5e1';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cp.activated ? 'SAVED' : 'CP', cx, cy + 3);
      }
    }

    renderThermopileBeams(ctx) {
      for (const n of this.level.nodes) {
        if (!n.connected) continue;
        for (const beam of n.beams) {
          const x1 = (beam.fromGx + 0.5) * TILE;
          const y1 = (beam.fromGy + 0.5) * TILE;
          const x2 = (beam.toGx + 0.5) * TILE;
          const y2 = (beam.toGy + 0.5) * TILE;

          // Outer glow beam
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Core beam
          ctx.strokeStyle = '#5eead4';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Animated energy pulses traveling along beam
          const t = (this.animTime * 1.4) % 1;
          const px = x1 + (x2 - x1) * t;
          const py = y1 + (y2 - y1) * t;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    renderNodes(ctx) {
      for (const n of this.level.nodes) {
        const cx = (n.gx + 0.5) * TILE;
        const cy = (n.gy + 0.5) * TILE;
        const effDir = this.getEffectiveNodeDir(n);
        const angle = DIRS[effDir].angle;

        // Subtle dotted aim guide
        const vec = DIRS[effDir];
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = n.connected ? 'rgba(94, 234, 212, 0.45)' : 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + vec.dx * TILE * 1.4, cy + vec.dy * TILE * 1.4);
        ctx.stroke();
        ctx.restore();

        // Hexagon / Circle Pedestal
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = n.type === 'source' ? '#0f766e' : n.connected ? '#0e7490' : '#1e293b';
        ctx.strokeStyle = n.type === 'source' ? '#fde047' : n.reversing ? '#c084fc' : n.connected ? '#2dd4bf' : '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Direction Pointer
        ctx.rotate(angle);
        ctx.fillStyle = n.connected ? '#99f6e4' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(4, -6);
        ctx.lineTo(4, 6);
        ctx.closePath();
        ctx.fill();

        if (n.type === 'splitter') {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(4, -5);
          ctx.lineTo(4, 5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Reversing badge or Source glyph
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        if (n.type === 'source') {
          ctx.fillText('⚡', cx, cy + 4);
        } else if (n.reversing) {
          ctx.fillStyle = '#e9d5ff';
          ctx.fillText('⇄', cx, cy - 20);
        }
      }
    }

    renderDoorsAndGateway(ctx) {
      // Auxiliary Doors
      for (const d of this.level.doors) {
        const x = d.gx * TILE;
        const y = d.gy * TILE;
        if (d.unlocked) {
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
          continue;
        }

        ctx.fillStyle = d.powered ? '#0f4c5c' : '#331c2e';
        ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = d.powered ? '#2dd4bf' : '#fb7185';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`◆${d.reqEmbers} ${d.reqPhase}`, x + TILE / 2, y + TILE / 2 - 2);
        ctx.fillStyle = d.powered ? '#5eead4' : '#fda4af';
        ctx.fillText(d.powered ? 'POWER OK' : 'NO POWER', x + TILE / 2, y + TILE / 2 + 11);
      }

      // Final Reef Gateway
      const gw = this.level.gateway;
      const gx = (gw.gx + 0.5) * TILE;
      const gy = (gw.gy + 0.5) * TILE;
      const ready = this.level.doors.every((d) => d.unlocked) && (!gw.requiresPower || gw.powered);

      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(this.animTime * (ready ? 1.5 : 0.4));
      ctx.strokeStyle = ready ? '#5eead4' : '#64748b';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = ready ? 'rgba(45, 212, 191, 0.35)' : 'rgba(51, 65, 85, 0.45)';
      ctx.beginPath();
      ctx.arc(gx, gy, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ready ? '#ffffff' : '#94a3b8';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ready ? 'EXIT' : 'LOCKED', gx, gy + 3);
    }

    renderBarriers(ctx) {
      for (const b of this.level.barriers) {
        const cx = (b.gx + 0.5) * TILE;
        const cy = (b.gy + 0.5) * TILE;
        const radius = 6 + b.growth * (TILE * 0.42);

        ctx.save();
        ctx.fillStyle = b.calcified ? 'rgba(225, 29, 72, 0.78)' : 'rgba(219, 39, 119, 0.36)';
        ctx.strokeStyle = b.calcified ? '#fda4af' : '#f472b6';
        ctx.lineWidth = 2;

        // Spiky coral growth polygon
        ctx.beginPath();
        const spikes = 8;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (Math.PI * i) / spikes + this.animTime * 0.4;
          const r = i % 2 === 0 ? radius : radius * 0.58;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Countdown label
        const total = b.growTime + b.holdTime;
        const t = b.timer % total;
        const rem = b.calcified ? Math.ceil(total - t) : Math.ceil(b.growTime - t);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.calcified ? `SOLID ${rem}s` : `${rem}s`, cx, cy + 4);
        ctx.restore();
      }
    }

    renderCollectibles(ctx) {
      // Cooling Embers
      for (const e of this.level.embers) {
        if (e.collected) continue;
        const cx = (e.gx + 0.5) * TILE;
        const cy = (e.gy + 0.5) * TILE + Math.sin(this.animTime * 3 + e.gx) * 3.5;

        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 12);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // O2 & Health Pickups
      for (const p of this.level.pickups) {
        if (p.collected) continue;
        const cx = (p.gx + 0.5) * TILE;
        const cy = (p.gy + 0.5) * TILE + Math.sin(this.animTime * 2.6 + p.gy) * 3;
        const isO2 = p.type === 'oxygen';
        ctx.fillStyle = isO2 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 113, 133, 0.25)';
        ctx.strokeStyle = isO2 ? '#7dd3fc' : '#fda4af';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isO2 ? 'O₂' : '+', cx, cy + 3);
      }
    }

    renderPlayer(ctx) {
      const pl = this.player;
      ctx.save();
      ctx.translate(pl.x, pl.y);

      // Invulnerability blink
      if (pl.invulnTimer > 0 && Math.floor(pl.invulnTimer * 12) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Suit flashlight / bioluminescent aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      aura.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
      aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(pl.facing);

      // Animated Swim Fins
      const finSwing = Math.sin(pl.swimPhase) * 4;
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(-22, -9 + finSwing);
      ctx.lineTo(-19, -2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(-22, 9 - finSwing);
      ctx.lineTo(-19, 2);
      ctx.closePath();
      ctx.fill();

      // Diver Body / Suit
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet Visor
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(5, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor Highlight
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.arc(8, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    renderFX(ctx) {
      for (const pt of this.fxParticles) {
        ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = clamp(ft.life, 0, 1);
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Boot Game
  window.addEventListener('DOMContentLoaded', () => {
    window.coralThermopile = new CoralThermopileGame();
  });
})();
