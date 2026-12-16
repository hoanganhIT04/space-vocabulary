// Original synthesized cues: no recordings, downloads, or background music.
const cues = {
  tap: [[580, 0, .045, .12, 740]],
  select: [[740, 0, .065, .15, 940]],
  place: [[640, 0, .055, .14, 820]],
  flip: [[440, 0, .075, .12, 660], [880, .045, .06, .06]],
  navigate: [[660, 0, .06, .12], [880, .045, .08, .09]],
  correct: [[523.25, 0, .16, .19], [659.25, .075, .17, .18], [783.99, .15, .25, .16], [1046.5, .21, .22, .07]],
  incorrect: [[349.23, 0, .13, .15, 329.63], [261.63, .12, .2, .14]],
  complete: [[523.25, 0, .18, .17], [659.25, .1, .18, .16], [783.99, .2, .2, .16], [1046.5, .32, .42, .17], [1318.5, .4, .34, .06]],
};
const outcomes = new Set(['correct', 'incorrect', 'complete']);

export function createInterfaceAudio({ host = globalThis, enabled = () => true } = {}) {
  let context, unlocked = false, captureActive = false, disposed = false, generation = 0, lastTap = -Infinity;
  const voices = new Set();
  const allowed = () => !disposed && unlocked && !captureActive && enabled() && !host.document?.hidden;
  function stop() {
    generation++; lastTap = -Infinity;
    for (const voice of voices) {
      try { voice.gain.gain.cancelScheduledValues(context.currentTime); voice.gain.gain.setTargetAtTime(.0001, context.currentTime, .005); voice.osc.stop(context.currentTime + .02); } catch {}
    }
    voices.clear();
  }
  async function play(name = 'tap') {
    if (!cues[name] || !allowed()) return false;
    if (outcomes.has(name)) stop();
    const token = generation;
    try {
      const AudioContext = host.AudioContext || host.webkitAudioContext;
      if (!AudioContext) return false;
      context ||= new AudioContext();
      if (context.state === 'suspended') await context.resume();
      if (!allowed() || token !== generation || context.state !== 'running') return false;
      const now = context.currentTime;
      if (!outcomes.has(name) && now - lastTap < .045) return false;
      if (!outcomes.has(name)) lastTap = now;
      for (const [frequency, delay, duration, volume, end] of cues[name]) {
        const osc = context.createOscillator(), gain = context.createGain(), start = now + delay;
        const voice = { osc, gain }; voices.add(voice);
        osc.type = 'sine'; osc.frequency.setValueAtTime(frequency, start);
        if (end) osc.frequency.exponentialRampToValueAtTime(end, start + duration);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.linearRampToValueAtTime(volume * .42, start + .008);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        osc.connect(gain); gain.connect(context.destination);
        osc.onended = () => { voices.delete(voice); osc.disconnect(); gain.disconnect(); };
        osc.start(start); osc.stop(start + duration + .015);
      }
      return true;
    } catch { return false; }
  }
  return {
    play, stop,
    unlock() { unlocked = true; },
    setCaptureActive(on) { captureActive = Boolean(on); if (on) stop(); },
    dispose() { disposed = true; stop(); try { context?.close()?.catch?.(() => {}); } catch {} },
  };
}
