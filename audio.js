// Adaptive positional ambience for VoxelCraft.
// Audio begins only after the player presses Start, respecting browser autoplay rules.
export function createAmbientAudioSystem() {
  const files = {
    cave: './assets/audio/cave.ogg',
    night: './assets/audio/night.ogg',
    day: './assets/audio/day.ogg',
    footsteps: './assets/audio/footsteps.ogg'
  };
  let context = null;
  let master = null;
  let loading = null;
  let ready = false;
  let muted = false;
  let volume = 0.72;
  const buffers = {};
  const tracks = {};
  const lastTargets = {};

  function ensureContext() {
    if (context) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error('Trình duyệt không hỗ trợ Web Audio.');
    context = new AudioCtx();
    master = context.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(context.destination);
  }

  function startLoop(name) {
    if (!context || !buffers[name] || tracks[name]) return;
    const source = context.createBufferSource();
    source.buffer = buffers[name];
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(master);
    source.start();
    tracks[name] = { source, gain };
    lastTargets[name] = 0;
  }

  async function start() {
    try {
      ensureContext();
      if (context.state === 'suspended') await context.resume();
      if (!loading) {
        loading = Promise.all(Object.entries(files).map(async ([name, url]) => {
          const response = await fetch(url);
          if (!response.ok) throw new Error('Không tải được âm thanh: ' + url);
          const data = await response.arrayBuffer();
          buffers[name] = await context.decodeAudioData(data);
        })).then(() => {
          Object.keys(files).forEach(startLoop);
          ready = true;
          return true;
        }).catch(error => {
          console.warn('[VoxelCraft audio]', error);
          loading = null;
          return false;
        });
      }
      return await loading;
    } catch (error) {
      console.warn('[VoxelCraft audio]', error);
      return false;
    }
  }

  function setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.06);
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.06);
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  function update(dt, state = {}) {
    if (!ready || !context) return;
    const active = state.active !== false && !muted;
    const night = Math.max(0, Math.min(1, Number(state.night) || 0));
    const cave = active && state.isCave ? 0.78 : 0;
    const nightMix = active && !state.isCave ? night * 0.58 : 0;
    const dayMix = active && !state.isCave ? (1 - night) * 0.52 : 0;
    const steps = active && state.moving ? 0.30 : 0;
    const targets = { cave, night: nightMix, day: dayMix, footsteps: steps };
    for (const [name, target] of Object.entries(targets)) {
      const track = tracks[name];
      if (!track) continue;
      if (lastTargets[name] === undefined || Math.abs(lastTargets[name] - target) > 0.008) {
        track.gain.gain.setTargetAtTime(target, context.currentTime, name === 'footsteps' ? 0.12 : 1.25);
        lastTargets[name] = target;
      }
    }
  }

  function dispose() {
    for (const track of Object.values(tracks)) {
      try { track.source.stop(); } catch {}
      track.source.disconnect();
      track.gain.disconnect();
    }
    Object.keys(tracks).forEach(key => delete tracks[key]);
    ready = false;
    if (context) context.close();
    context = null;
    master = null;
    loading = null;
  }

  return { start, update, setVolume, setMuted, toggleMute, isMuted, dispose };
}
