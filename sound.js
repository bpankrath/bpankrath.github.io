/* =========================================================================
 * SOUND.js — self-contained Web Audio + Speech Synthesis sound system
 * for the "rat picks a cheese" party spinner.
 *
 * Exports: window.SOUND (single global). Nothing else is exported.
 *
 * Everything is synthesized at runtime — no external audio files.
 * All one-shots have ADSR envelopes to avoid clicks.
 * Call SOUND.init() (or SOUND.unlock()) from the first user gesture.
 *
 * Tweak timings & gains inline — each sound is commented.
 * =======================================================================*/

(function (global) {
  'use strict';

  // ---------------------------------------------------------------------
  // Internal state
  // ---------------------------------------------------------------------
  const state = {
    ctx: null,              // AudioContext
    master: null,           // master GainNode -> destination
    reverbBus: null,        // Convolver wet bus
    reverbSend: null,       // gain feeding reverbBus
    dryBus: null,           // dry GainNode (sources route here)
    muted: false,
    masterVolume: 0.9,
    ready: false,

    // loop handles
    loops: {
      sniffing: null,
      ratRun: null,
      heartbeat: null,
      drumroll: null,
    },

    // speech
    speaking: false,
  };

  // Convenience
  const now = () => state.ctx ? state.ctx.currentTime : 0;

  // ---------------------------------------------------------------------
  // Init / Unlock
  // ---------------------------------------------------------------------
  function _buildReverbImpulse(ctx, durationSec = 1.5, decay = 2.5) {
    // Build a noise-decay impulse response for ConvolverNode
    const rate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * durationSec));
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return impulse;
  }

  function _initInternal() {
    if (state.ctx) return Promise.resolve();
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return Promise.reject(new Error('Web Audio API not supported'));
    const ctx = new Ctx();

    // Master chain:  dryBus --\
    //                          +--> master --> destination
    // reverbSend -> convolver /
    const master = ctx.createGain();
    master.gain.value = state.masterVolume;
    master.connect(ctx.destination);

    const dryBus = ctx.createGain();
    dryBus.gain.value = 1.0;
    dryBus.connect(master);

    const convolver = ctx.createConvolver();
    convolver.buffer = _buildReverbImpulse(ctx, 1.5, 2.8);

    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.35;             // overall wet amount
    convolver.connect(reverbWet).connect(master);

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.25;            // default send into reverb
    reverbSend.connect(convolver);

    state.ctx = ctx;
    state.master = master;
    state.dryBus = dryBus;
    state.reverbBus = convolver;
    state.reverbSend = reverbSend;
    state.ready = true;

    return ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
  }

  function init() { return _initInternal(); }
  function unlock() { return _initInternal(); }
  function isReady() { return !!state.ready && state.ctx && state.ctx.state === 'running'; }

  // Ensure context exists for a one-shot call. Returns true if usable.
  function _ensure() {
    if (!state.ctx) {
      try { _initInternal(); } catch (e) { return false; }
    }
    return !!state.ctx;
  }

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------
  function _connectToBuses(node, { reverb = 0.25, dry = 1.0 } = {}) {
    // Route a source's output to the dry bus and to the reverb send.
    const dry_g = state.ctx.createGain(); dry_g.gain.value = dry;
    const wet_g = state.ctx.createGain(); wet_g.gain.value = reverb;
    node.connect(dry_g).connect(state.dryBus);
    node.connect(wet_g).connect(state.reverbBus);
    return { dry_g, wet_g };
  }

  function _makeNoiseBuffer(durationSec = 1.0) {
    const rate = state.ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * durationSec));
    const buf = state.ctx.createBuffer(1, length, rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function _env(gainNode, t0, { a = 0.005, d = 0.1, s = 0.0, r = 0.1, peak = 1.0, sustainLevel = 0.0, holdSec = 0 } = {}) {
    // Simple ADSR: ramps up to peak, decays to sustainLevel, holds, releases.
    const g = gainNode.gain;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0001), t0 + a);
    g.exponentialRampToValueAtTime(Math.max(sustainLevel, 0.0001), t0 + a + d);
    const releaseStart = t0 + a + d + holdSec;
    g.setValueAtTime(Math.max(sustainLevel, 0.0001), releaseStart);
    g.exponentialRampToValueAtTime(0.0001, releaseStart + r);
    return t0 + a + d + holdSec + r;
  }

  // ---------------------------------------------------------------------
  // Looped / continuous sounds
  // ---------------------------------------------------------------------

  // Tense pad + subtle sniffing noise
  function startSniffing() {
    if (!_ensure()) return;
    stopSniffing();
    const ctx = state.ctx;
    const t = now();

    // Low drone oscillator (slow vibrato up/down for suspense)
    const osc1 = ctx.createOscillator();  osc1.type = 'sawtooth';  osc1.frequency.value = 55;
    const osc2 = ctx.createOscillator();  osc2.type = 'sawtooth';  osc2.frequency.value = 55 * 1.5;

    // LFO modulating a filter cutoff for the "rising/falling" tension
    const lfo = ctx.createOscillator();   lfo.frequency.value = 0.15;
    const lfoGain = ctx.createGain();     lfoGain.gain.value = 700;
    lfo.connect(lfoGain);

    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass';
    filt.frequency.value = 900;
    filt.Q.value = 6;
    lfoGain.connect(filt.frequency);

    const padGain = ctx.createGain(); padGain.gain.value = 0.12;
    osc1.connect(filt); osc2.connect(filt);
    filt.connect(padGain);
    _connectToBuses(padGain, { reverb: 0.5, dry: 1.0 });

    // Subtle noise "breath" / sniffing bed
    const noise = ctx.createBufferSource();
    noise.buffer = _makeNoiseBuffer(2.0); noise.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const noiseGain = ctx.createGain(); noiseGain.gain.value = 0.04;
    noise.connect(hp).connect(noiseGain);
    _connectToBuses(noiseGain, { reverb: 0.3, dry: 0.7 });

    osc1.start(t); osc2.start(t); lfo.start(t); noise.start(t);

    // Periodic tiny inhale blips scheduled on top
    const schedule = setInterval(() => {
      if (!state.loops.sniffing) return;
      _sniffPulse(0.6);
    }, 1200);

    state.loops.sniffing = { stop: (when) => {
      const tt = when || now();
      padGain.gain.cancelScheduledValues(tt);
      padGain.gain.setValueAtTime(padGain.gain.value, tt);
      padGain.gain.exponentialRampToValueAtTime(0.0001, tt + 0.4);
      noiseGain.gain.cancelScheduledValues(tt);
      noiseGain.gain.setValueAtTime(noiseGain.gain.value, tt);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, tt + 0.4);
      osc1.stop(tt + 0.5); osc2.stop(tt + 0.5); lfo.stop(tt + 0.5); noise.stop(tt + 0.5);
      clearInterval(schedule);
    }};
  }
  function stopSniffing() {
    if (state.loops.sniffing) { state.loops.sniffing.stop(); state.loops.sniffing = null; }
  }

  // Scurrying footsteps loop — short noise taps at ~12 Hz
  function startRatRun() {
    if (!_ensure()) return;
    stopRatRun();
    const ctx = state.ctx;
    let stopped = false;

    const scheduleAhead = 0.3;
    let nextTick = now() + 0.05;
    const stepInterval = 1 / 12; // ~12 steps per second

    const scurry = () => {
      if (stopped) return;
      const horizon = now() + scheduleAhead;
      while (nextTick < horizon) {
        _footstep(nextTick, 0.9 + Math.random() * 0.2);
        nextTick += stepInterval * (0.8 + Math.random() * 0.4);
      }
      state.loops.ratRun._to = setTimeout(scurry, 100);
    };

    state.loops.ratRun = {
      stop: () => {
        stopped = true;
        clearTimeout(state.loops.ratRun._to);
      },
      _to: null,
    };
    scurry();
  }
  function stopRatRun() {
    if (state.loops.ratRun) { state.loops.ratRun.stop(); state.loops.ratRun = null; }
  }

  // Slow heartbeat thump — two sub kicks per beat
  function startHeartbeat() {
    if (!_ensure()) return;
    stopHeartbeat();
    let stopped = false;
    const bpm = 60;
    const beat = 60 / bpm;
    let t = now() + 0.1;

    const tick = () => {
      if (stopped) return;
      const horizon = now() + 1.0;
      while (t < horizon) {
        _heartThump(t,       1.0);
        _heartThump(t + 0.14, 0.7);
        t += beat;
      }
      state.loops.heartbeat._to = setTimeout(tick, 200);
    };
    state.loops.heartbeat = {
      stop: () => { stopped = true; clearTimeout(state.loops.heartbeat._to); },
      _to: null,
    };
    tick();
  }
  function stopHeartbeat() {
    if (state.loops.heartbeat) { state.loops.heartbeat.stop(); state.loops.heartbeat = null; }
  }

  // Rising snare/timpani drumroll
  function startDrumroll() {
    if (!_ensure()) return;
    stopDrumroll();
    const ctx = state.ctx;
    let stopped = false;

    // Overall swell gain — ramps up
    const swell = ctx.createGain();
    swell.gain.setValueAtTime(0.0001, now());
    swell.gain.exponentialRampToValueAtTime(1.0, now() + 3.5);
    _connectToBuses(swell, { reverb: 0.4, dry: 1.0 });

    let rate = 18;     // rolls per second, climbs
    let t = now() + 0.05;

    const tick = () => {
      if (stopped) return;
      const horizon = now() + 0.3;
      while (t < horizon) {
        // snare hit — short noise burst with bandpass
        const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.08);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = 1800; bp.Q.value = 0.8;
        const g = ctx.createGain(); g.gain.value = 0;
        n.connect(bp).connect(g).connect(swell);
        _env(g, t, { a: 0.001, d: 0.05, r: 0.03, peak: 0.6 });
        n.start(t); n.stop(t + 0.1);

        // timpani low tone every few hits
        if (Math.random() < 0.15) {
          const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 70;
          const og = ctx.createGain(); og.gain.value = 0;
          o.connect(og).connect(swell);
          _env(og, t, { a: 0.003, d: 0.2, r: 0.1, peak: 0.5 });
          o.start(t); o.stop(t + 0.35);
        }

        t += 1 / rate;
        rate = Math.min(60, rate + 0.4); // accelerate
      }
      state.loops.drumroll._to = setTimeout(tick, 80);
    };

    state.loops.drumroll = {
      stop: () => {
        stopped = true;
        clearTimeout(state.loops.drumroll._to);
        const tt = now();
        swell.gain.cancelScheduledValues(tt);
        swell.gain.setValueAtTime(swell.gain.value, tt);
        swell.gain.exponentialRampToValueAtTime(0.0001, tt + 0.2);
      },
      _to: null,
    };
    tick();
  }
  function stopDrumroll() {
    if (state.loops.drumroll) { state.loops.drumroll.stop(); state.loops.drumroll = null; }
  }

  // ---------------------------------------------------------------------
  // One-shot building blocks (used internally + exposed)
  // ---------------------------------------------------------------------

  function _sniffPulse(intensity = 1) {
    // Quick inhale: filtered noise with fast attack, pitch envelope on filter
    const ctx = state.ctx;
    const t0 = now();
    const noise = ctx.createBufferSource(); noise.buffer = _makeNoiseBuffer(0.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, t0);
    bp.frequency.exponentialRampToValueAtTime(2500, t0 + 0.2);
    bp.Q.value = 2;
    const g = ctx.createGain(); g.gain.value = 0;
    noise.connect(bp).connect(g);
    _connectToBuses(g, { reverb: 0.15, dry: 0.9 });
    _env(g, t0, { a: 0.02, d: 0.05, r: 0.15, peak: 1.6 * intensity });
    noise.start(t0); noise.stop(t0 + 0.4);
  }

  function _footstep(t0, intensity = 1) {
    const ctx = state.ctx;
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.04);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.value = 900 + Math.random() * 400;
    const g = ctx.createGain(); g.gain.value = 0;
    n.connect(lp).connect(g);
    _connectToBuses(g, { reverb: 0.15, dry: 0.5 });
    _env(g, t0, { a: 0.001, d: 0.02, r: 0.02, peak: 0.12 * intensity });
    n.start(t0); n.stop(t0 + 0.05);
  }

  function _heartThump(t0, intensity = 1) {
    const ctx = state.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(90, t0);
    o.frequency.exponentialRampToValueAtTime(40, t0 + 0.18);
    const g = ctx.createGain(); g.gain.value = 0;
    o.connect(g);
    _connectToBuses(g, { reverb: 0.3, dry: 1.0 });
    _env(g, t0, { a: 0.005, d: 0.18, r: 0.08, peak: 0.6 * intensity });
    o.start(t0); o.stop(t0 + 0.35);
  }

  // ---------------------------------------------------------------------
  // Public one-shots
  // ---------------------------------------------------------------------

  function sniff() { if (!_ensure()) return; _sniffPulse(1); setTimeout(() => { try { _sniffPulse(0.8); } catch (e) {} }, 190); }

  // Crunchy bite — cheese crack + tooth snap
  function bite() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();

    // CRACK — short burst of noise through resonant bandpass
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.12);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 2200; bp.Q.value = 6;
    const g1 = ctx.createGain(); g1.gain.value = 0;
    n.connect(bp).connect(g1);
    _connectToBuses(g1, { reverb: 0.2, dry: 1.0 });
    _env(g1, t0, { a: 0.001, d: 0.04, r: 0.05, peak: 0.6 });
    n.start(t0); n.stop(t0 + 0.15);

    // TOOTH SNAP — short click + low thud
    const o = ctx.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(400, t0 + 0.05);
    o.frequency.exponentialRampToValueAtTime(120, t0 + 0.12);
    const g2 = ctx.createGain(); g2.gain.value = 0;
    o.connect(g2);
    _connectToBuses(g2, { reverb: 0.2, dry: 1.0 });
    _env(g2, t0 + 0.05, { a: 0.001, d: 0.05, r: 0.05, peak: 0.35 });
    o.start(t0 + 0.05); o.stop(t0 + 0.2);
  }

  // Classic mousetrap snap — metallic ping + woody thwack + sprung tail
  function trapSnap() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();

    // (a) FM metallic PING
    const carrier = ctx.createOscillator();   carrier.type = 'sine';
    carrier.frequency.value = 2400;
    const mod = ctx.createOscillator();        mod.type = 'sine';
    mod.frequency.value = 3700;
    const modGain = ctx.createGain(); modGain.gain.value = 1800;
    mod.connect(modGain).connect(carrier.frequency);
    const pingG = ctx.createGain(); pingG.gain.value = 0;
    carrier.connect(pingG);
    _connectToBuses(pingG, { reverb: 0.5, dry: 1.0 });
    _env(pingG, t0, { a: 0.001, d: 0.18, r: 0.25, peak: 0.55 });
    carrier.start(t0); mod.start(t0);
    carrier.stop(t0 + 0.5); mod.stop(t0 + 0.5);

    // (b) Woody THWACK — short noise burst, sharp attack, lowpass
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.08);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.value = 1200; lp.Q.value = 2;
    const wG = ctx.createGain(); wG.gain.value = 0;
    n.connect(lp).connect(wG);
    _connectToBuses(wG, { reverb: 0.25, dry: 1.0 });
    _env(wG, t0, { a: 0.001, d: 0.04, r: 0.03, peak: 0.9 });
    n.start(t0); n.stop(t0 + 0.1);

    // (c) Sprung "boing" tail — small pitch-sliding sine
    const b = ctx.createOscillator(); b.type = 'triangle';
    b.frequency.setValueAtTime(900, t0 + 0.04);
    b.frequency.exponentialRampToValueAtTime(220, t0 + 0.35);
    const bG = ctx.createGain(); bG.gain.value = 0;
    b.connect(bG);
    _connectToBuses(bG, { reverb: 0.45, dry: 0.8 });
    _env(bG, t0 + 0.04, { a: 0.005, d: 0.2, r: 0.25, peak: 0.35 });
    b.start(t0 + 0.04); b.stop(t0 + 0.6);
  }

  // Big boom + crackle sparkle; opts.intensity 0..1
  function explosion(opts) {
    if (!_ensure()) return;
    opts = opts || {};
    const intensity = Math.max(0, Math.min(1, opts.intensity ?? 0.7));
    const ctx = state.ctx;
    const t0 = now();

    // Sub boom — sine with pitch envelope dropping to 25 Hz
    const sub = ctx.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(120, t0);
    sub.frequency.exponentialRampToValueAtTime(25, t0 + 0.6);
    const subG = ctx.createGain(); subG.gain.value = 0;
    sub.connect(subG);
    _connectToBuses(subG, { reverb: 0.6, dry: 1.0 });
    _env(subG, t0, { a: 0.005, d: 0.35, r: 0.5, peak: 1.0 * intensity });
    sub.start(t0); sub.stop(t0 + 1.2);

    // Noise crackle body — lowpass noise burst, long tail
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(1.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, t0);
    lp.frequency.exponentialRampToValueAtTime(400, t0 + 0.8);
    const nG = ctx.createGain(); nG.gain.value = 0;
    n.connect(lp).connect(nG);
    _connectToBuses(nG, { reverb: 0.55, dry: 1.0 });
    _env(nG, t0, { a: 0.002, d: 0.25, r: 0.9, peak: 0.85 * intensity });
    n.start(t0); n.stop(t0 + 1.5);

    // Highpass sparkle — short noise burst for the "snap"
    const n2 = ctx.createBufferSource(); n2.buffer = _makeNoiseBuffer(0.3);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
    hp.frequency.value = 4500;
    const n2G = ctx.createGain(); n2G.gain.value = 0;
    n2.connect(hp).connect(n2G);
    _connectToBuses(n2G, { reverb: 0.4, dry: 1.0 });
    _env(n2G, t0, { a: 0.001, d: 0.08, r: 0.2, peak: 0.6 * intensity });
    n2.start(t0); n2.stop(t0 + 0.4);
  }

  // Sparkle whistle-up then crackle pops
  function fireworks() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();

    // Whistle up — sine sliding upward
    const w = ctx.createOscillator(); w.type = 'sine';
    w.frequency.setValueAtTime(300, t0);
    w.frequency.exponentialRampToValueAtTime(2200, t0 + 0.6);
    const wG = ctx.createGain(); wG.gain.value = 0;
    w.connect(wG);
    _connectToBuses(wG, { reverb: 0.5, dry: 1.0 });
    _env(wG, t0, { a: 0.01, d: 0.15, r: 0.1, peak: 0.35, holdSec: 0.4 });
    w.start(t0); w.stop(t0 + 0.8);

    // BURST + crackle pops
    for (let i = 0; i < 18; i++) {
      const t = t0 + 0.65 + Math.random() * 0.9;
      const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.2);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
      hp.frequency.value = 2500 + Math.random() * 3000;
      const g = ctx.createGain(); g.gain.value = 0;
      n.connect(hp).connect(g);
      _connectToBuses(g, { reverb: 0.6, dry: 1.0 });
      _env(g, t, { a: 0.001, d: 0.03, r: 0.1, peak: 0.25 + Math.random() * 0.3 });
      n.start(t); n.stop(t + 0.2);
    }

    // Low thud at the moment of burst
    explosion({ intensity: 0.5 });
  }

  // Crowd cheering/applause — many filtered noise bursts at pitch offsets
  function cheer() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();

    // Underlying crowd noise bed
    const bed = ctx.createBufferSource(); bed.buffer = _makeNoiseBuffer(3.0);
    const bedBp = ctx.createBiquadFilter(); bedBp.type = 'bandpass';
    bedBp.frequency.value = 1400; bedBp.Q.value = 0.6;
    const bedG = ctx.createGain(); bedG.gain.value = 0;
    bed.connect(bedBp).connect(bedG);
    _connectToBuses(bedG, { reverb: 0.7, dry: 1.0 });
    _env(bedG, t0, { a: 0.15, d: 0.3, r: 0.8, peak: 0.55, holdSec: 2.0 });
    bed.start(t0); bed.stop(t0 + 3.2);

    // Lots of short claps — noise bursts with slight pitch offsets
    for (let i = 0; i < 60; i++) {
      const t = t0 + Math.random() * 2.6;
      const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.05);
      n.playbackRate.value = 0.8 + Math.random() * 0.6;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 1500;
      bp.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 0;
      n.connect(bp).connect(g);
      _connectToBuses(g, { reverb: 0.6, dry: 1.0 });
      _env(g, t, { a: 0.001, d: 0.02, r: 0.05, peak: 0.25 + Math.random() * 0.25 });
      n.start(t); n.stop(t + 0.1);
    }
  }

  // Stadium air horn
  function airhorn() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();

    // Stacked detuned sawtooths through a bandpass for a horn-ish tone
    const freqs = [220, 277, 330]; // A3, C#4, E4 (A major triad)
    const mix = ctx.createGain(); mix.gain.value = 0;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 900; bp.Q.value = 1.3;
    mix.connect(bp);
    _connectToBuses(bp, { reverb: 0.3, dry: 1.0 });

    const oscs = freqs.map((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.value = f;
      // Slight detune for "beefier" tone
      o.detune.value = (i - 1) * 7;
      o.connect(mix);
      o.start(t0);
      o.stop(t0 + 1.4);
      return o;
    });

    _env(mix, t0, { a: 0.02, d: 0.05, r: 0.25, peak: 0.5, holdSec: 0.9 });
  }

  function whoosh() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(400, t0);
    bp.frequency.exponentialRampToValueAtTime(3500, t0 + 0.4);
    const g = ctx.createGain(); g.gain.value = 0;
    n.connect(bp).connect(g);
    _connectToBuses(g, { reverb: 0.35, dry: 1.0 });
    _env(g, t0, { a: 0.05, d: 0.12, r: 0.2, peak: 0.5 });
    n.start(t0); n.stop(t0 + 0.6);
  }

  function ding() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    // FM bell: carrier + modulator at inharmonic ratio
    const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = 1760; // A6
    const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = 1760 * 1.414;
    const modG = ctx.createGain(); modG.gain.value = 900;
    mod.connect(modG).connect(car.frequency);
    const g = ctx.createGain(); g.gain.value = 0;
    car.connect(g);
    _connectToBuses(g, { reverb: 0.65, dry: 1.0 });
    _env(g, t0, { a: 0.002, d: 0.6, r: 1.2, peak: 0.45 });
    car.start(t0); mod.start(t0);
    car.stop(t0 + 2.0); mod.stop(t0 + 2.0);
  }

  // Comedic needle-drop record scratch
  function recordScratch() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 10;
    // Rapidly sweep the bandpass up and down twice
    bp.frequency.setValueAtTime(400, t0);
    bp.frequency.linearRampToValueAtTime(3000, t0 + 0.08);
    bp.frequency.linearRampToValueAtTime(500, t0 + 0.18);
    bp.frequency.linearRampToValueAtTime(2500, t0 + 0.28);
    bp.frequency.linearRampToValueAtTime(200, t0 + 0.4);
    const g = ctx.createGain(); g.gain.value = 0;
    n.playbackRate.setValueAtTime(1.0, t0);
    n.playbackRate.linearRampToValueAtTime(0.3, t0 + 0.4);
    n.connect(bp).connect(g);
    _connectToBuses(g, { reverb: 0.25, dry: 1.0 });
    _env(g, t0, { a: 0.005, d: 0.08, r: 0.1, peak: 0.6, holdSec: 0.3 });
    n.start(t0); n.stop(t0 + 0.6);
  }

  // Bayern-flavored brass fanfare (NOT the actual anthem notes — same vibe)
  // Riff in G major-ish: G A B D | D C B A | G A B G | D - - -
  function bayernHymne() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    const bpm = 120;
    const beat = 60 / bpm;

    // Scale in Hz for G4..D5-ish range
    const N = {
      G: 196.00, A: 220.00, B: 246.94, C: 261.63, D: 293.66, E: 329.63,
      G5: 392.00, A5: 440.00, B5: 493.88, D5: 587.33
    };

    // Little 16-note melody (4 bars of 4)
    const melody = [
      ['G', 1], ['A', 1], ['B', 1], ['D', 1],
      ['D', 1], ['C', 1], ['B', 1], ['A', 1],
      ['G', 1], ['A', 1], ['B', 1], ['G', 1],
      ['D', 3], ['G', 1],
    ];

    // Lead brass — detuned sawtooths through lowpass
    const brassMix = ctx.createGain(); brassMix.gain.value = 0.25;
    _connectToBuses(brassMix, { reverb: 0.35, dry: 1.0 });

    let t = t0;
    melody.forEach(([name, dur]) => {
      const f = N[name];
      const length = beat * dur * 0.9;
      [0, 7, -7].forEach((detune) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = f; o.detune.value = detune;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1500, t);
        lp.frequency.exponentialRampToValueAtTime(3500, t + 0.08);
        lp.frequency.exponentialRampToValueAtTime(1800, t + length);
        const g = ctx.createGain(); g.gain.value = 0;
        o.connect(lp).connect(g).connect(brassMix);
        _env(g, t, { a: 0.02, d: 0.08, r: 0.1, peak: 0.6, holdSec: length - 0.2 });
        o.start(t); o.stop(t + length + 0.2);
      });

      // Bass oompah — tuba doubling root an octave down
      const bass = ctx.createOscillator(); bass.type = 'triangle';
      bass.frequency.value = f / 2;
      const bg = ctx.createGain(); bg.gain.value = 0;
      bass.connect(bg).connect(brassMix);
      _env(bg, t, { a: 0.005, d: 0.08, r: 0.1, peak: 0.4, holdSec: length - 0.15 });
      bass.start(t); bass.stop(t + length + 0.15);

      t += beat * dur;
    });
  }

  // Four-on-the-floor techno for `duration` seconds
  function techno(bpm = 128, duration = 5) {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    const beat = 60 / bpm;
    const endT = t0 + duration;

    // Kick: sine with pitch envelope down
    const scheduleKick = (t) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(g);
      _connectToBuses(g, { reverb: 0.1, dry: 1.0 });
      _env(g, t, { a: 0.002, d: 0.14, r: 0.05, peak: 0.9 });
      o.start(t); o.stop(t + 0.25);
    };
    // Hihat: highpass noise burst
    const scheduleHat = (t) => {
      const n = ctx.createBufferSource(); n.buffer = _makeNoiseBuffer(0.05);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass';
      hp.frequency.value = 7000;
      const g = ctx.createGain(); g.gain.value = 0;
      n.connect(hp).connect(g);
      _connectToBuses(g, { reverb: 0.2, dry: 1.0 });
      _env(g, t, { a: 0.001, d: 0.03, r: 0.02, peak: 0.25 });
      n.start(t); n.stop(t + 0.08);
    };
    // Stab: short detuned saw chord through lowpass
    const scheduleStab = (t) => {
      const freqs = [220, 277, 330];
      const mix = ctx.createGain(); mix.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = 1800; lp.Q.value = 3;
      mix.connect(lp);
      _connectToBuses(lp, { reverb: 0.3, dry: 1.0 });
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = f; o.detune.value = (i - 1) * 8;
        o.connect(mix);
        o.start(t); o.stop(t + 0.3);
      });
      _env(mix, t, { a: 0.003, d: 0.08, r: 0.1, peak: 0.35 });
    };

    // Schedule all events up-front (duration is bounded so this is fine)
    let t = t0 + 0.02;
    let beatIdx = 0;
    while (t < endT) {
      scheduleKick(t);                          // 1,2,3,4
      scheduleHat(t + beat * 0.5);              // off-beat hats
      if (beatIdx % 2 === 1) scheduleStab(t + beat * 0.5); // stab on the 'ands' of 2 & 4
      t += beat;
      beatIdx++;
    }
  }

  // Short Bavarian oompah riff — tuba + accordion feel
  function schuhplattler() {
    if (!_ensure()) return;
    const ctx = state.ctx;
    const t0 = now();
    const bpm = 140;
    const beat = 60 / bpm;

    // F major chord tones for accordion stabs; F bass for tuba
    const F = 174.61, A = 220.00, C = 261.63, F5 = 349.23;
    // Pattern: oom-pah oom-pah oom-pah oom-pah  (2 bars, 8 beats)
    const steps = 8;

    const accordionMix = ctx.createGain(); accordionMix.gain.value = 0.35;
    _connectToBuses(accordionMix, { reverb: 0.4, dry: 1.0 });

    for (let i = 0; i < steps; i++) {
      const t = t0 + i * beat;
      if (i % 2 === 0) {
        // OOM — tuba (triangle bass)
        const o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.value = (i % 4 === 0) ? F : C; // F, C, F, C ...
        const g = ctx.createGain(); g.gain.value = 0;
        o.connect(g); _connectToBuses(g, { reverb: 0.35, dry: 1.0 });
        _env(g, t, { a: 0.005, d: 0.1, r: 0.08, peak: 0.55, holdSec: beat * 0.5 });
        o.start(t); o.stop(t + beat);
      } else {
        // PAH — accordion chord (stacked sawtooths)
        [A, C, F5].forEach((f, k) => {
          const o = ctx.createOscillator(); o.type = 'sawtooth';
          o.frequency.value = f; o.detune.value = (k - 1) * 4;
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
          lp.frequency.value = 2500;
          const g = ctx.createGain(); g.gain.value = 0;
          o.connect(lp).connect(g).connect(accordionMix);
          _env(g, t, { a: 0.005, d: 0.08, r: 0.06, peak: 0.35, holdSec: beat * 0.3 });
          o.start(t); o.stop(t + beat);
        });
      }
    }
  }

  // ---------------------------------------------------------------------
  // Speech announcement
  // ---------------------------------------------------------------------

  function _getGermanVoice() {
    if (!global.speechSynthesis) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    const de = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('de-de'));
    if (de) return de;
    const any_de = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('de'));
    if (any_de) return any_de;
    return voices[0] || null;
  }

  function announce(name, opts) {
    opts = opts || {};
    const repeat = Math.max(1, opts.repeat ?? 3);
    const volume = Math.max(0, Math.min(1, opts.volume ?? 1));
    const pitch  = opts.pitch ?? 0.8;
    const rate   = opts.rate ?? 0.9;

    return new Promise((resolve) => {
      if (!global.speechSynthesis) { resolve(); return; }

      // Ensure voices are loaded (some browsers populate async)
      const speakAll = () => {
        let remaining = repeat;
        state.speaking = true;

        const speakOnce = () => {
          if (remaining <= 0) {
            state.speaking = false;
            resolve();
            return;
          }
          remaining--;
          const u = new SpeechSynthesisUtterance(String(name));
          const v = _getGermanVoice();
          if (v) u.voice = v;
          u.lang   = v?.lang || 'de-DE';
          u.volume = volume;
          u.pitch  = pitch;
          u.rate   = rate;
          u.onend  = () => {
            if (remaining > 0) setTimeout(speakOnce, 300);
            else { state.speaking = false; resolve(); }
          };
          u.onerror = () => {
            if (remaining > 0) setTimeout(speakOnce, 300);
            else { state.speaking = false; resolve(); }
          };
          global.speechSynthesis.speak(u);
        };

        speakOnce();
      };

      const voices = global.speechSynthesis.getVoices();
      if (voices && voices.length) {
        speakAll();
      } else {
        // Wait for voices once
        const handler = () => {
          global.speechSynthesis.removeEventListener('voiceschanged', handler);
          speakAll();
        };
        global.speechSynthesis.addEventListener('voiceschanged', handler);
        // Fallback: also try after a short delay
        setTimeout(() => {
          if (!state.speaking) speakAll();
        }, 250);
      }
    });
  }

  function stopAnnounce() {
    if (global.speechSynthesis) {
      try { global.speechSynthesis.cancel(); } catch (e) {}
    }
    state.speaking = false;
  }

  // ---------------------------------------------------------------------
  // Master controls
  // ---------------------------------------------------------------------

  function setMasterVolume(v) {
    state.masterVolume = Math.max(0, Math.min(1, v));
    if (state.master && !state.muted) {
      state.master.gain.setTargetAtTime(state.masterVolume, now(), 0.02);
    }
  }
  function muteAll() {
    state.muted = true;
    if (state.master) state.master.gain.setTargetAtTime(0, now(), 0.02);
    stopAnnounce();
  }
  function unmuteAll() {
    state.muted = false;
    if (state.master) state.master.gain.setTargetAtTime(state.masterVolume, now(), 0.02);
  }

  // ---------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------
  global.SOUND = {
    // lifecycle
    init, unlock, isReady, context: () => state.ctx, masterNode: () => state.master,
    // loops
    startSniffing, stopSniffing,
    startRatRun,   stopRatRun,
    startHeartbeat, stopHeartbeat,
    startDrumroll, stopDrumroll,
    // one-shots
    sniff, bite, trapSnap, explosion, fireworks, cheer, airhorn,
    whoosh, ding, recordScratch, bayernHymne, techno, schuhplattler,
    // voice
    announce, stopAnnounce,
    // master
    setMasterVolume, muteAll, unmuteAll,
  };
})(typeof window !== 'undefined' ? window : globalThis);
