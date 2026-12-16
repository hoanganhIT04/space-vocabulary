export function createLessonAudio({ host = window, onUnavailable = () => {} } = {}) {
  let recording = null, utterance = null, version = 0, disposed = false;
  function stop() {
    version++;
    if (recording) {
      const previous = recording; recording = null;
      previous.onerror = null;
      previous.pause();
      previous.removeAttribute?.('src');
      previous.load?.();
    }
    utterance = null;
    host.speechSynthesis?.cancel();
  }
  function play(text, { url, slow = false } = {}) {
    if (disposed) return;
    stop();
    const token = version;
    const current = () => !disposed && version === token;
    let fellBack = false;
    const synthesis = () => {
      if (!current() || fellBack) return;
      fellBack = true;
      if (!host.speechSynthesis || !host.SpeechSynthesisUtterance) { onUnavailable(); return; }
      const voice = new host.SpeechSynthesisUtterance(text); utterance = voice;
      voice.lang = 'en-US'; voice.rate = slow ? .68 : .88;
      voice.onerror = event => {
        if (current() && utterance === voice && !['interrupted', 'canceled'].includes(event.error)) onUnavailable();
      };
      host.speechSynthesis.speak(voice);
    };
    if (url && host.Audio) {
      try {
        const audio = new host.Audio(url); recording = audio;
        audio.playbackRate = slow ? .8 : 1;
        const failed = () => {
          if (!current() || recording !== audio) return;
          audio.onerror = null; audio.pause(); recording = null; synthesis();
        };
        audio.onerror = failed;
        Promise.resolve(audio.play()).catch(failed);
      } catch { synthesis(); }
    } else synthesis();
  }
  return { play, stop, dispose() { disposed = true; stop(); } };
}
