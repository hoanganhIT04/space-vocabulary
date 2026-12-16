import { state, save, today } from '../store.js';
import { loadPack, assetUrl, isCorrectAnswer, validateQuestion } from '../content.js';
import { heading, icon, escapeHtml as esc, speak, stopSpeaking } from '../ui.js';
import { enhanceSelects, refreshSelects, closeSelects } from '../select.js';
import { interfaceAudio, soundToggle, showAnswerFeedback, celebrateCompletion } from '../feedback.js';

const skillIcons = { reading:'book', listening:'headphones', writing:'letters', speaking:'microphone' };
const skillNames = { reading: 'Đọc hiểu', listening: 'Nghe', writing: 'Viết', speaking: 'Nói' };
export function renderPractice() {
  return `${heading('MỖI NGÀY MỘT CHÚT', 'Phòng ôn tập', 'Chọn kỹ năng, luyện một lượt ngắn và theo dõi tiến bộ mỗi ngày.')}<div id="practice-host" role="status">Đang mở ngân hàng bài luyện…</div>`;
}
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
export function renderChart(chart) {
  if (!chart) return '';
  if (chart.panels?.length) return chart.panels.map(renderChart).join('');
  if (chart.rows?.length) return `<div class="practice-chart"><h3>${esc(chart.title || '')}</h3><div class="table-scroll"><table>${chart.rows.map((row, index) => `<tr>${row.map(value => index ? `<td>${esc(value)}</td>` : `<th scope="col">${esc(value)}</th>`).join('')}</tr>`).join('')}</table></div></div>`;
  if (chart.snapshots?.length) {
    const number = value => Math.max(0, Math.min(100, Number(value) || 0));
    return `<h3>${esc(chart.title)}</h3><div class="resource-grid">${chart.snapshots.map(snapshot => `<figure class="map-snapshot"><figcaption>${esc(snapshot.label)}</figcaption><svg viewBox="0 0 100 100" role="img" aria-label="${esc(snapshot.label)}">${snapshot.features.map((feature, index) => `<rect x="${number(feature.x)}" y="${number(feature.y)}" width="${number(feature.w)}" height="${number(feature.h)}" fill="${feature.shape === 'river' ? '#a5d9ec' : feature.shape === 'road' ? '#b8c1b9' : '#d8ead2'}" stroke="#497e69" stroke-width=".3"/><text x="${number(feature.x) + number(feature.w) / 2}" y="${number(feature.y) + number(feature.h) / 2}" text-anchor="middle" dominant-baseline="middle" font-size="3">${index + 1}</text>`).join('')}</svg><ol>${snapshot.features.map(feature => `<li>${esc(feature.label)}</li>`).join('')}</ol></figure>`).join('')}</div>`;
  }
  const categories = chart.x_axis?.categories || chart.categories || [];
  const series = chart.series || [];
  if (categories.length && series.length) return `<div class="practice-chart"><h3>${esc(chart.title || 'Dữ liệu bài viết')}</h3><p>${esc(chart.unit || chart.y_axis?.label || '')}</p><div class="table-scroll"><table><thead><tr><th scope="col">${esc(chart.x_axis?.label || 'Nhóm')}</th>${series.map(row => `<th scope="col">${esc(row.name || '')}</th>`).join('')}</tr></thead><tbody>${categories.map((name, index) => `<tr><th scope="row">${esc(name)}</th>${series.map(row => `<td>${esc(row.values?.[index] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  if (Array.isArray(chart.steps)) return `<ol class="practice-passage">${chart.steps.map(step => `<li>${esc(typeof step === 'string' ? step : step.label || step.text || step.title || '')}${step.next?.length ? `<small> → ${esc(step.next.map(id => chart.steps.find(item => item.id === id)?.label || id).join(' / '))}</small>` : ''}</li>`).join('')}</ol>`;
  return '<p class="form-note">Hình minh họa của bài này chưa có trong bản luyện. Hãy chọn một đề khác nếu cần biểu đồ đầy đủ.</p>';
}
export function bindPractice(root, app) {
  const host = root.querySelector('#practice-host');
  let active = true, questions = [], prompts = [], deck = [], index = 0, checked = false, correctCount = 0, draftTimer, loadFailed = false;
  const filters = { track: state.track === 'general' ? 'toeic' : state.track, skill: 'reading', part: 'all', count: 10, mistakes: false };
  function sourceNote(question) {
    return `<a href="${esc(question.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(({ 'toeic-ocean': 'TOEIC Question Ocean', bandready: 'BandReady', 'ielts-ai': 'IELTS AI Dataset' })[question.sourceId] || question.sourceId)} ${icon('link')}</a>`;
  }
  function available() {
    const pool = ['writing', 'speaking'].includes(filters.skill) ? prompts : questions;
    return pool.filter(question => question.track === filters.track && question.skill === filters.skill && (filters.part === 'all' || question.part === filters.part) && (!filters.mistakes || state.practiceMistakes?.[question.id]?.remaining > 0));
  }
  function stopAudio() {
    stopSpeaking(); interfaceAudio.stop();
    host.querySelectorAll('audio').forEach(audio => audio.pause());
  }
  function setup() {
    if (!active) return;
    const focusedSelect = document.activeElement?.closest('.orbit-select')?.querySelector('select')?.id;
    closeSelects(); stopAudio();
    const pool = available(), subjective = ['writing', 'speaking'].includes(filters.skill);
    const parts = [...new Set(questions.filter(question => question.track === filters.track && question.skill === filters.skill).map(question => question.part).filter(Boolean))].sort();
    host.innerHTML = `<section class="panel practice-setup"><header class="practice-config-heading"><span class="practice-config-icon">${icon('target')}</span><div><span class="eyebrow">MỘT LƯỢT LUYỆN VỪA SỨC</span><h2>Chọn cách bạn muốn luyện</h2></div><span class="practice-skill-pill">${icon(skillIcons[filters.skill])} ${skillNames[filters.skill]}</span></header><div class="practice-filter-grid"><label><span>Hướng ôn tập</span><select class="field" id="practice-track"><option value="toeic" ${filters.track==='toeic'?'selected':''}>TOEIC</option><option value="ielts" ${filters.track==='ielts'?'selected':''}>IELTS</option></select></label><label><span>Kỹ năng</span><select class="field" id="practice-skill">${Object.entries(skillNames).filter(([id])=>filters.track==='ielts'||['reading','listening'].includes(id)).map(([id,name])=>`<option value="${id}" ${filters.skill===id?'selected':''}>${name}</option>`).join('')}</select></label><label ${subjective?'hidden':''}><span>Phần luyện</span><select class="field" id="practice-part"><option value="all">Tất cả phần</option>${parts.map(part=>`<option value="${esc(part)}" ${filters.part===part?'selected':''}>Part ${esc(part)}</option>`).join('')}</select></label></div><div class="practice-options" ${subjective?'hidden':''}><label class="practice-count-field"><span>Số câu mỗi lượt</span><select class="field" id="practice-count">${[10,20,40].map(count=>`<option value="${count}" ${count===filters.count?'selected':''}>${count} câu</option>`).join('')}</select></label><label class="practice-review-toggle"><input type="checkbox" id="practice-mistakes" ${filters.mistakes?'checked':''}/><span><strong>Ôn lại câu đã sai</strong><small>Dành thêm một lượt cho những câu cần nhớ.</small></span>${icon('review')}</label></div><footer class="practice-config-footer"><div class="practice-pool-count"><span>${icon(subjective?'book':'sparkles')}</span><div><strong>${pool.length.toLocaleString('vi-VN')}</strong><small>${subjective?'đề luyện':'câu hỏi'} phù hợp</small></div></div><button class="button primary" data-start ${pool.length?'':'disabled'}>${subjective?'Chọn đề luyện':'Bắt đầu ôn tập'} ${icon('arrow')}</button></footer></section><div class="practice-note">${icon('book')}<p>Học liệu cộng đồng · ${subjective?'Lưu bản nháp để tự luyện và xem lại.':'Theo dõi tiến bộ qua số câu đúng, không quy đổi sang điểm thi.'} <a href="#/sources">Xem nguồn học liệu ${icon('chevron')}</a></p></div>`;
    host.querySelector('#practice-track').onchange = event => { filters.track = event.target.value; filters.part = 'all'; if (filters.track === 'toeic' && ['writing','speaking'].includes(filters.skill)) filters.skill = 'reading'; setup(); };
    host.querySelector('#practice-skill').onchange = event => { filters.skill = event.target.value; filters.part = 'all'; filters.mistakes = false; setup(); };
    host.querySelector('#practice-part').onchange = event => { filters.part = event.target.value; setup(); };
    host.querySelector('#practice-count').onchange = event => { filters.count = Number(event.target.value); setup(); };
    host.querySelector('#practice-mistakes').onchange = event => { filters.mistakes = event.target.checked; setup(); interfaceAudio.play('select'); };
    host.querySelector('[data-start]').onclick = () => {
      if (['writing','speaking'].includes(filters.skill)) { choosePrompt(pool); return; }
      deck = shuffled(pool).slice(0, filters.count); index = 0; correctCount = 0; drawQuestion();
    };
    if (loadFailed) {
      host.querySelector('.practice-note').innerHTML = `${icon('book')}<p>Bộ học liệu chưa được kết nối. Các bộ lọc đã sẵn sàng; bạn có thể bắt đầu luyện khi có dữ liệu.</p><button class="text-button" data-retry>Thử tải lại</button>`;
      host.querySelector('[data-retry]').onclick = app.refresh;
    }
    enhanceSelects(host); refreshSelects(host);
    if (focusedSelect) interfaceAudio.play('select');
    if (focusedSelect) host.querySelector(`#${focusedSelect}`)?.closest('.orbit-select')?.querySelector('.orbit-select-trigger')?.focus({ preventScroll: true });
  }
  function choosePrompt(pool) {
    stopAudio();
    host.innerHTML = `<button class="text-button" data-back>${icon('left')} Đổi kỹ năng</button><div class="resource-grid">${pool.map(prompt => `<button class="resource-card" data-prompt="${esc(prompt.id)}"><span class="practice-task-icon">${icon(skillIcons[prompt.skill])}</span><span class="tag">${skillNames[prompt.skill]}</span><h3>${esc(prompt.title || 'Bài luyện')}</h3><p>${esc(prompt.prompt.slice(0, 150))}…</p></button>`).join('')}</div>`;
    host.querySelector('[data-back]').onclick = setup;
    host.querySelectorAll('[data-prompt]').forEach(button => button.onclick = () => showPrompt(pool.find(prompt => prompt.id === button.dataset.prompt)));
  }
  function showPrompt(prompt) {
    stopAudio();
    state.promptDrafts ||= {};
    host.innerHTML = `<button class="text-button" data-back>${icon('left')} Danh sách đề</button><section class="panel"><span class="practice-task-icon">${icon(skillIcons[prompt.skill])}</span><span class="tag">${skillNames[prompt.skill]}</span><h2>${esc(prompt.title)}</h2><div class="practice-passage">${esc(prompt.prompt)}</div>${renderChart(prompt.chart)}<label class="field-label" for="prompt-draft">${prompt.skill === 'writing' ? 'Bài viết của bạn' : 'Dàn ý và ghi chú của bạn'}</label><textarea class="field prompt-draft" id="prompt-draft" rows="12" placeholder="Viết tại đây…">${esc(state.promptDrafts[prompt.id] || '')}</textarea><p id="draft-status" role="status">Bản nháp được lưu trên trình duyệt này.</p><p class="form-note">Tự luyện và tự rà lại nội dung; phần này chưa chấm điểm tự động.</p>${sourceNote(prompt)}</section>`;
    host.querySelector('[data-back]').onclick = () => { clearTimeout(draftTimer); save(); choosePrompt(available()); };
    host.querySelector('textarea').oninput = event => {
      state.promptDrafts[prompt.id] = event.target.value;
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => { save(); if (active && host.querySelector('#draft-status')) host.querySelector('#draft-status').textContent = 'Đã lưu bản nháp · ' + event.target.value.trim().split(/\s+/).filter(Boolean).length + ' từ'; }, 250);
    };
  }
  function drawQuestion() {
    if (!active) return;
    stopAudio(); checked = false;
    const question = deck[index];
    host.innerHTML = `<div class="practice-runbar"><button class="text-button" data-exit>${icon('left')} Đổi bài luyện</button><div class="progress-track" role="progressbar" aria-label="Tiến độ lượt luyện" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(index/deck.length*100)}"><span style="width:${index/deck.length*100}%"></span></div><strong>${index + 1}<small> / ${deck.length}</small></strong>${soundToggle()}</div><section class="panel practice-question"><span class="tag">${filters.track.toUpperCase()} · ${skillNames[question.skill]}${question.part ? ` · Part ${esc(question.part)}` : ''}</span>${question.title ? `<h2>${esc(question.title)}</h2>` : ''}${question.passage ? `<details class="reading-context" open><summary>Đoạn đọc</summary><div class="practice-passage">${esc(question.passage)}</div></details>` : ''}${question.image ? `<div class="question-diagram"><img class="practice-image" src="${esc(assetUrl(question.image))}" alt="Hình cho câu hỏi"/>${(question.imageLabels || []).map(label => `<span class="diagram-label" style="left:${Math.max(0, Math.min(100, Number(label.x) || 0))}%;top:${Math.max(0, Math.min(100, Number(label.y) || 0))}%">${esc(label.number)}</span>`).join('')}</div>` : ''}${question.skill === 'listening' ? `${question.audio ? `<audio controls preload="metadata" src="${esc(assetUrl(question.audio))}"></audio>` : `<button class="button secondary" data-listen ${question.transcript ? '' : 'disabled'}>${icon('sound')} Nghe bằng giọng trình duyệt</button><button class="text-button" data-stop> Dừng đọc</button>`}<details><summary>Xem bản chép lời</summary><div class="practice-passage">${esc(question.transcript || 'Chưa có bản chép lời cho câu này.')}</div></details>` : ''}<p class="form-note">${esc(question.instruction || '')}</p><h2 class="practice-prompt" tabindex="-1">${esc(question.prompt)}</h2><form id="practice-answer">${question.choices.length ? `<div class="answer-choices">${question.choices.map(choice => `<button class="answer-choice" type="button" aria-pressed="false" data-choice="${esc(choice.value)}">${esc(choice.label)}</button>`).join('')}</div>` : '<label class="field-label" for="practice-input">Câu trả lời</label><input class="field" id="practice-input" autocomplete="off" required />'}<div id="practice-feedback" aria-live="polite"></div><button type="submit" class="button primary" id="practice-submit" ${question.choices.length ? 'disabled' : ''}>Kiểm tra ${icon('check')}</button></form><div class="source-caption">${sourceNote(question)}</div></section>`;
    host.querySelector('[data-exit]').onclick = setup;
    host.querySelector('[data-listen]')?.addEventListener('click', () => speak(question.transcript, app.toast));
    host.querySelector('[data-stop]')?.addEventListener('click', () => window.speechSynthesis?.cancel());
    let selected = '';
    host.querySelectorAll('[data-choice]').forEach(button => button.onclick = () => {
      if (checked) return;
      selected = button.dataset.choice;
      host.querySelectorAll('[data-choice]').forEach(item => { item.classList.toggle('selected',item===button); item.setAttribute('aria-pressed',String(item===button)); });
      host.querySelector('#practice-submit').disabled = false;
    });
    host.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (checked) {
        window.speechSynthesis?.cancel(); host.querySelector('audio')?.pause();
        index++; if (index < deck.length) { drawQuestion(); interfaceAudio.play('navigate'); } else result(); return;
      }
      if (question.choices.length && !selected) return;
      stopAudio(); checked = true;
      const answer = question.choices.length ? selected : host.querySelector('input').value;
      const correct = isCorrectAnswer(question, answer);
      correctCount += Number(correct);
      state.practiceMistakes ||= {};
      const previous = state.practiceMistakes[question.id];
      state.practiceMistakes[question.id] = { remaining: correct ? Math.max(0, (previous?.remaining || 0) - 1) : 2, lastCorrect: correct, date: today(), answer, track: question.track };
      state.xp += correct ? 5 : 0; state.activity[today()] = (state.activity[today()] || 0) + 1; save(); app.syncStats();
      host.querySelectorAll('[data-choice], input').forEach(item => item.disabled = true);
      host.querySelectorAll('[data-choice]').forEach(button => { button.classList.toggle('answer-is-right',isCorrectAnswer(question,button.dataset.choice)); button.classList.toggle('answer-is-wrong',button.dataset.choice===selected&&!correct); });
      host.querySelector('#practice-feedback').innerHTML = `<div class="lesson-feedback visible ${correct ? 'correct' : 'incorrect'}"><div><strong>${correct ? 'Chính xác!' : 'Mình cùng xem lại nhé.'}</strong><p>Đáp án: ${esc(question.answers.join(' / '))}</p>${question.evidence ? `<p>${esc(question.evidence)}</p>` : ''}${question.explanation ? `<details ${question.explanationLanguage === 'zh' ? '' : 'open'}><summary>Giải thích${question.explanationLanguage === 'zh' ? ' nguồn (tiếng Trung)' : ''}</summary><p>${esc(question.explanation)}</p></details>` : ''}</div></div>`;
      showAnswerFeedback(host.querySelector('.practice-question'), correct);
      host.querySelector('#practice-submit').textContent = index === deck.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo';
      host.querySelector('#practice-submit').focus({preventScroll:true});
      host.querySelector('#practice-submit').scrollIntoView({block:'nearest'});
    };
  }
  function result() {
    state.practiceHistory ||= [];
    state.practiceHistory.push({ track: filters.track, skill: filters.skill, correct: correctCount, total: deck.length, date: today() });
    state.practiceHistory = state.practiceHistory.slice(-100); save();
    host.innerHTML = `<section class="panel result-page practice-result"><span class="completion-icon">${icon('trophy')}</span><h1>Hoàn thành lượt ôn!</h1><p>${correctCount}/${deck.length} câu đúng · ${Math.round(correctCount / deck.length * 100)}%</p><p>+${correctCount * 5} XP · Những câu sai đã được lưu để luyện lại.</p><button class="button primary" data-again>Chọn lượt luyện tiếp theo</button></section>`;
    celebrateCompletion(host.querySelector('.practice-result'));
    host.querySelector('[data-again]').onclick = setup;
  }
  Promise.all([loadPack('practice.json'), loadPack('prompts.json')]).then(([bank, tasks]) => {
    if (!active) return;
    questions = bank.filter(validateQuestion); prompts = tasks; setup();
  }).catch(() => { if (active) { loadFailed = true; setup(); } });
  return () => { active = false; clearTimeout(draftTimer); if (state.promptDrafts) save(); closeSelects(); stopAudio(); };
}
