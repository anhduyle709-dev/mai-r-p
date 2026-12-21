// VoxelCraft procedural ambience. No external audio files or base64 assets are required.
export function createAmbientAudioSystem() {
  let context = null, master = null, ready = false, muted = false, volume = 0.72;
  const tracks = Object.create(null);
  let birdTimer = null, dripTimer = null, stepTimer = null, cricketTimer = null;

  function noiseBuffer() {
    const length = Math.floor(context.sampleRate * 2);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    return buffer;
  }

  function makeNoise(name, filterType, frequency, q = 0.7) {
    const src = context.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
    tracks[name] = { gain, source: src };
  }

  function makeTone(name, frequency, type = 'sine') {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = 0;
    osc.connect(gain); gain.connect(master); osc.start();
    tracks[name] = { gain, source: osc };
  }

  function chirp(base, duration = 0.12, level = 0.025) {
    if (!context || !ready) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 1.25, now);
    osc.frequency.exponentialRampToValueAtTime(base, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain); gain.connect(master);
    osc.start(now); osc.stop(now + duration + 0.02);
  }

  function start() {
    try {
      if (!context) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) throw new Error('Trình duyệt không hỗ trợ Web Audio.');
        context = new AC();
        master = context.createGain();
        master.gain.value = muted ? 0 : volume;
        master.connect(context.destination);
        makeNoise('cave', 'lowpass', 650, 0.5);
        makeNoise('day', 'highpass', 2400, 0.4);
        makeNoise('night', 'bandpass', 4200, 3);
        makeNoise('footsteps', 'lowpass', 180, 0.8);
        makeTone('cricket', 4700, 'sine');
      }
      if (context.state === 'suspended') context.resume();
      if (!ready) {
        ready = true;
        birdTimer = setInterval(() => {
          if (tracks.day && tracks.day.gain.gain.value > 0.01) {
            chirp(1500 + Math.random() * 1700, 0.09 + Math.random() * 0.12, 0.018);
            if (Math.random() > 0.55) setTimeout(() => chirp(2100 + Math.random() * 1300, 0.08, 0.014), 130);
          }
        }, 1700);
        dripTimer = setInterval(() => {
          if (tracks.cave && tracks.cave.gain.gain.value > 0.01) chirp(650 + Math.random() * 450, 0.22, 0.045);
        }, 2600);
        cricketTimer = setInterval(() => {
          if (tracks.night && tracks.night.gain.gain.value > 0.01) {
            chirp(4300 + Math.random() * 900, 0.045, 0.012);
          }
        }, 420);
        stepTimer = setInterval(() => {
          if (tracks.footsteps && tracks.footsteps.gain.gain.value > 0.01) {
            const now = context.currentTime;
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(105, now);
            osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.12, now + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
            osc.connect(gain); gain.connect(master); osc.start(now); osc.stop(now + 0.14);
          }
        }, 420);
      }
      return Promise.resolve(true);
    } catch (error) {
      console.warn('[VoxelCraft audio]', error);
      return Promise.resolve(false);
    }
  }

  function setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.06);
  }
  function setMuted(value) {
    muted = Boolean(value);
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.06);
    return muted;
  }
  function toggleMute() { return setMuted(!muted); }

  function update(_dt, state = {}) {
    if (!ready || !context) return;
    const active = state.active !== false;
    const night = Math.max(0, Math.min(1, Number(state.night) || 0));
    const targets = {
      cave: active && state.isCave ? 0.42 : 0,
      night: active && !state.isCave ? night * 0.24 : 0,
      day: active && !state.isCave ? (1 - night) * 0.20 : 0,
      footsteps: active && state.moving ? 0.55 : 0
    };
    for (const [name, target] of Object.entries(targets)) {
      const track = tracks[name];
      if (track) track.gain.gain.setTargetAtTime(target, context.currentTime, name === 'footsteps' ? 0.10 : 1.1);
    }
    if (tracks.cricket) tracks.cricket.gain.gain.setTargetAtTime(active && !state.isCave ? night * 0.012 : 0, context.currentTime, 1.2);
  }

  function dispose() {
    for (const timer of [birdTimer, dripTimer, stepTimer, cricketTimer]) if (timer) clearInterval(timer);
    for (const track of Object.values(tracks)) {
      try { track.source.stop(); } catch {}
      track.source.disconnect(); track.gain.disconnect();
    }
    if (context) context.close();
    context = null; master = null; ready = false;
    birdTimer = dripTimer = stepTimer = cricketTimer = null;
  }
  return { start, update, setVolume, setMuted, toggleMute, isMuted: () => muted, dispose };
}
