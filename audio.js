// Adaptive environment audio for VoxelCraft.
// Audio is enabled only after the player presses the Start button.
const audioFiles = {
  cave: './assets/audio/cave.ogg',
  night: './assets/audio/night.ogg',
  day: './assets/audio/day.ogg',
  footsteps: './assets/audio/footsteps.ogg'
};

export function createAmbientAudioSystem() {
  let context = null;
  let master = null;
  let loading = null;
  let ready = false;
  let muted = false;
  let volume = 0.72;
  const buffers = Object.create(null);
  const tracks = Object.create(null);
  const lastTargets = Object.create(null);

  function ensureContext() {
    if (context) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Trình duyệt không hỗ trợ Web Audio.');
    context = new AudioContextClass();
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
      if (ready) return true;
      if (!loading) {
        loading = Promise.all(Object.entries(audioFiles).map(async ([name, url]) => {
          const response = await fetch(url);
          if (!response.ok) throw new Error('Không tải được âm thanh ' + url + ' (' + response.status + ')');
          const bytes = await response.arrayBuffer();
          buffers[name] = await context.decodeAudioData(bytes);
        })).then(() => {
          Object.keys(audioFiles).forEach(startLoop);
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

  function update(_dt, state = {}) {
    if (!ready || !context) return;
    const active = state.active !== false;
    const night = Math.max(0, Math.min(1, Number(state.night) || 0));
    const isCave = Boolean(state.isCave);
    const targets = {
      cave: active && isCave ? 0.78 : 0,
      night: active && !isCave ? night * 0.58 : 0,
      day: active && !isCave ? (1 - night) * 0.52 : 0,
      footsteps: active && !isCave && state.moving ? 0.30 : 0
    };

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
    for (const key of Object.keys(tracks)) delete tracks[key];
    ready = false;
    if (context) context.close();
    context = null;
    master = null;
    loading = null;
  }

  return { start, update, setVolume, setMuted, toggleMute, isMuted: () => muted, dispose };
}
