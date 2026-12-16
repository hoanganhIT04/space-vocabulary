// Speech recognition checks the recognized word, rather than assigning a pronunciation score.
export function createLessonSpeech({ host = window, onStatus, onResult, onUnavailable }) {
  const Recognition = host.SpeechRecognition || host.webkitSpeechRecognition;
  let recognition = null, timeout = null, generation = 0, disposed = false;
  const clearTimer = () => { if (timeout !== null) host.clearTimeout(timeout); timeout = null; };
  function stop() {
    generation++;
    clearTimer();
    const active = recognition; recognition = null;
    if (active) { try { active.abort(); } catch { /* Already stopped. */ } }
  }
  function start() {
    if (disposed) return;
    stop();
    if (!Recognition) { onUnavailable('Trình duyệt chưa hỗ trợ nhận diện giọng nói.'); return; }
    const token = generation;
    const current = () => !disposed && token === generation && recognition === active;
    let heard = false, errored = false;
    let active;
    try { active = new Recognition(); }
    catch { onUnavailable('Chưa khởi động được nhận diện giọng nói.'); return; }
    recognition = active;
    active.lang = 'en-US'; active.interimResults = false; active.continuous = false; active.maxAlternatives = 3;
    active.onstart = () => { if (current()) onStatus('listening', 'Đang nghe… Đọc rõ từ tiếng Anh trên thẻ nhé.'); };
    active.onresult = event => {
      if (!current()) return;
      const alternatives = Array.from(event.results[event.resultIndex] || []).map(item => item.transcript).filter(Boolean);
      heard = true;
      clearTimer();
      onResult(alternatives);
    };
    active.onerror = event => {
      if (!current()) return;
      errored = true; clearTimer();
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
        onUnavailable(event.error === 'audio-capture' ? 'Chưa tìm thấy micro để thu âm.' : 'Chưa được cấp quyền sử dụng micro.');
      } else onStatus('idle', 'Chưa nghe rõ. Bấm micro để đọc lại nhé.');
    };
    active.onend = () => {
      if (!current()) return;
      recognition = null; clearTimer();
      if (!heard && !errored) onStatus('idle', 'Chưa nghe thấy từ nào. Bạn có thể thử lại.');
    };
    try {
      onStatus('starting', 'Đang mở micro…');
      active.start();
      if (current()) timeout = host.setTimeout(() => {
        if (!current()) return;
        stop(); onStatus('idle', 'Đã dừng micro. Bấm để thử đọc lại nhé.');
      }, 10000);
    } catch {
      stop(); onUnavailable('Chưa khởi động được nhận diện giọng nói.');
    }
  }
  return { supported: Boolean(Recognition), start, stop, dispose() { disposed = true; stop(); } };
}
