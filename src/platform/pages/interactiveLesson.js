import { state, completed, recordAnswer, finishLesson, save } from '../store.js';
import { tracks, lessonWords, lessonNames } from '../data.js';
import { loadLearningLibrary } from '../lessonLibrary.js';
import { heading, icon, mascot, escapeHtml as esc } from '../ui.js';
import { buildLessonActivities, makeLessonChoices, normalizeLessonAnswer, assembledLessonAnswer, lessonWordExample } from '../lessonActivities.js';
import { createLessonSpeech } from '../lessonSpeech.js';
import { createLessonAudio } from '../lessonAudio.js';
import { assetUrl } from '../content.js';
import { interfaceAudio, soundToggle, showAnswerFeedback, celebrateCompletion } from '../feedback.js';

const copy = {
  meaning: ['HIỂU VÀ GHI NHỚ', 'Chọn nghĩa đúng của từ này', 'search'],
  listening: ['LẮNG NGHE MỘT CHÚT', 'Bạn vừa nghe từ nào?', 'headphones'],
  letters: ['GHÉP TỪ, NHỚ LÂU', 'Xếp chữ cái thành từ tiếng Anh', 'letters'],
  sentence: ['TỪ NHỎ, CÂU HAY', 'Xếp các từ thành câu hoàn chỉnh', 'book'],
  cloze: ['DÙNG TỪ TRONG CÂU', 'Chọn từ còn thiếu trong câu', 'book'],
  reading: ['TỰ TIN CẤT TIẾNG', 'Nghe mẫu rồi đọc từ này nhé', 'microphone'],
};

export function renderLesson(args) {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id < 0 || id >= tracks[state.track].units.length * lessonNames.length || (id > 0 && !completed().includes(id - 1))) return `${heading('TỪNG BƯỚC MỘT', 'Bài học chưa mở khóa', 'Hoàn thành bài trước để tiếp tục nhé.')}<a class="button primary" href="#/learn">Về lộ trình</a>`;
  return '<div id="lesson-stage"></div>';
}

export function bindLesson(root, app, args) {
  const stage = root.querySelector('#lesson-stage');
  if (!stage) return;
  let disposed = false, cleanup = () => {};
  stage.innerHTML = '<div class="lesson-loading" role="status">Đang mở bộ từ và phát âm…</div>';
  loadLearningLibrary().then(() => {
    if (!disposed && stage.isConnected) cleanup = bindLoadedLesson(root, app, args);
  });
  return () => { disposed = true; cleanup(); };
}

function bindLoadedLesson(root, app, args) {
  const stage = root.querySelector('#lesson-stage');
  if (!stage) return;
  const id = Number(args[0]), track = state.track, deck = lessonWords(track, Math.floor(id / 4));
  const activities = buildLessonActivities(track, id), total = activities.length;
  const session = { index:0, correct:0, checked:false, selected:null, picked:[], heard:[], mistakes:[], finished:false };
  const preview = { index:0, flipped:false, seen:new Set() };
  let alive = true, version = 0, micActive = false, speech;
  const active = () => alive && stage.isConnected;
  const current = () => activities[session.index];
  const top = (progress,label) => `<div class="lesson-top"><a class="icon-button" href="#/learn" aria-label="Thoát bài học">${icon('close')}</a><div class="progress-track" role="progressbar" aria-label="Tiến độ bài học" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}"><span style="width:${progress}%"></span></div><strong>${label}</strong>${soundToggle()}</div><div class="lesson-meta">${tracks[track].short} · Chặng ${Math.floor(id/4)+1} · ${lessonNames[id%4]}</div>`;

  const audio = createLessonAudio({ onUnavailable() {
    if (!active()) return;
    const fallback = stage.querySelector('[data-audio-fallback]');
    if (fallback) fallback.hidden = false;
    app.toast('Chưa phát được âm thanh. Bạn có thể thử nghe lại.');
  } });
  function stopPlayback() { audio.stop(); }
  function stopMedia() { speech?.stop(); micActive = false; interfaceAudio.setCaptureActive(false); interfaceAudio.stop(); stopPlayback(); }
  function playback(text, slow = false, recording) {
    speech?.stop(); micActive = false; interfaceAudio.setCaptureActive(false); interfaceAudio.stop(); paintMic();
    audio.play(text, { url: recording ? assetUrl(recording) : null, slow });
  }

  function drawPreview() {
    version++; stopMedia();
    const word = deck[preview.index], example = lessonWordExample(word, track, Math.floor(id / 4));
    stage.innerHTML = `${top(preview.seen.size/deck.length*100,`${preview.index+1}<span> / ${deck.length} thẻ</span>`)}<section class="lesson-preview"><span class="eyebrow">LÀM QUEN TRƯỚC KHI BẮT ĐẦU</span><h1>Bốn từ mới, một bước tiến</h1><p>Lật từng thẻ để khám phá nghĩa và câu ví dụ.</p><div class="preview-card-wrap"><button class="lesson-flip-card" type="button" data-flip aria-pressed="false" aria-label="Lật thẻ ${esc(word.en)}"><span class="flip-card-inner"><span class="flip-card-face flip-card-front" aria-hidden="false"><span class="preview-word-icon">${icon(tracks[track].icon)}</span><small>TỪ TIẾNG ANH</small><strong>${esc(word.en)}</strong>${word.ipa?`<span class="preview-ipa">${esc(word.ipa)}</span>`:''}<span class="preview-flip-hint">${icon('undo')} Chạm để xem nghĩa</span></span><span class="flip-card-face flip-card-back" aria-hidden="true"><small>${esc(word.en)}</small><strong>${esc(word.vi)}</strong>${example ? `<span class="preview-example">${esc(example)}</span>` : ''}<span class="preview-flip-hint">${icon('undo')} Chạm để trở lại</span></span></span></button></div><button class="lesson-listen-link" data-preview-speak type="button">${icon('sound')} Nghe phát âm</button><div class="preview-navigation"><button class="icon-button" data-preview-prev type="button" aria-label="Thẻ trước" ${preview.index===0?'disabled':''}>${icon('left')}</button><div class="preview-dots" aria-label="Các thẻ từ vựng">${deck.map((item,index)=>`<button type="button" data-preview-index="${index}" aria-label="Thẻ ${index+1}${preview.seen.has(index)?', đã xem':''}" ${index===preview.index?'aria-current="step"':''} class="${preview.seen.has(index)?'seen':''}">${preview.seen.has(index)?icon('check'):''}</button>`).join('')}</div><button class="icon-button" data-preview-next type="button" aria-label="Thẻ tiếp theo" ${preview.index===deck.length-1?'disabled':''}>${icon('chevron')}</button></div><p class="preview-progress" role="status">Đã xem ${preview.seen.size} / ${deck.length} từ</p><button class="button primary" data-start-lesson type="button" ${preview.seen.size<deck.length?'disabled':''}>Bắt đầu luyện tập ${icon('arrow')}</button><p class="preview-note">${preview.seen.size<deck.length?'Lật đủ các thẻ để sẵn sàng vào bài nhé.':'Sẵn sàng rồi! Cùng thử những từ vừa xem.'}</p></section>`;
    stage.querySelector('[data-flip]').onclick = () => {
      preview.flipped = !preview.flipped;
      if (preview.flipped) preview.seen.add(preview.index);
      const card = stage.querySelector('[data-flip]');
      card.classList.toggle('is-flipped',preview.flipped); card.setAttribute('aria-pressed',String(preview.flipped));
      card.querySelector('.flip-card-front').setAttribute('aria-hidden',String(preview.flipped));
      card.querySelector('.flip-card-back').setAttribute('aria-hidden',String(!preview.flipped));
      if (preview.seen.has(preview.index)) { const dot=stage.querySelector(`[data-preview-index="${preview.index}"]`); dot.classList.add('seen'); dot.innerHTML=icon('check'); dot.setAttribute('aria-label',`Thẻ ${preview.index+1}, đã xem`); }
      stage.querySelector('.preview-progress').textContent=`Đã xem ${preview.seen.size} / ${deck.length} từ`;
      stage.querySelector('[data-start-lesson]').disabled=preview.seen.size<deck.length;
      stage.querySelector('.progress-track>span').style.width=`${preview.seen.size/deck.length*100}%`;
      stage.querySelector('[role=progressbar]').setAttribute('aria-valuenow',Math.round(preview.seen.size/deck.length*100));
      if(preview.seen.size===deck.length)stage.querySelector('.preview-note').textContent='Sẵn sàng rồi! Cùng thử những từ vừa xem.';
    };
    const move=index=>{preview.index=index;preview.flipped=false;drawPreview();interfaceAudio.play('flip');stage.querySelector('[data-flip]').focus({preventScroll:true});};
    stage.querySelector('[data-preview-prev]').onclick=()=>move(preview.index-1);
    stage.querySelector('[data-preview-next]').onclick=()=>move(preview.index+1);
    stage.querySelectorAll('[data-preview-index]').forEach(button=>button.onclick=()=>move(Number(button.dataset.previewIndex)));
    stage.querySelector('[data-preview-speak]').onclick=()=>playback(word.en,false,word.audio);
    stage.querySelector('[data-start-lesson]').onclick=()=>{if(preview.seen.size===deck.length){draw();if(current().kind!=='listening')interfaceAudio.play('navigate');}};
  }

  function prompt(activity) {
    const {kind,word}=activity;
    if(kind==='cloze')return `<div class="question-word lesson-cloze-prompt"><span class="question-avatar">${icon('book')}</span><div><strong>${esc(activity.prompt)}</strong></div><button class="icon-button" type="button" data-play aria-label="Nghe câu mẫu">${icon('sound')}</button></div><p class="lesson-activity-note">${esc(activity.translation)}</p>`;
    if(kind==='listening')return `<div class="lesson-listening"><button class="lesson-audio-button" type="button" data-play aria-label="Nghe từ">${icon('sound')}</button><div class="lesson-sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><button class="lesson-listen-link" type="button" data-slow>${icon('slow')} Nghe chậm</button><p>Nghe giọng đọc rồi chọn từ tiếng Anh phù hợp.</p><button class="lesson-fallback" type="button" data-audio-fallback hidden>Đổi sang chọn nghĩa của từ ${icon('arrow')}</button></div>`;
    if(kind==='sentence')return `<div class="lesson-sentence-clue"><span>${icon('book')}</span><div><small>${activity.translation?'SẮP XẾP CÂU TIẾNG ANH':'CÂU VÍ DỤ VỚI TỪ'}</small><strong>${esc(activity.translation||word.vi)}</strong></div><button class="icon-button" type="button" data-play aria-label="Nghe câu mẫu">${icon('sound')}</button></div><p class="lesson-activity-note">Nghe câu mẫu nếu cần, rồi sắp xếp các từ bên dưới.</p>`;
    return `<div class="question-word ${kind==='reading'?'reading-word':''}"><span class="question-avatar">${icon(copy[kind][2])}</span><div><strong>${esc(kind==='letters'?word.vi:word.en)}</strong>${kind!=='letters'&&word.ipa?`<small>${esc(word.ipa)}</small>`:''}${kind==='reading'?`<small>${esc(word.vi)}</small>`:''}</div>${kind!=='letters'?`<button class="icon-button" data-play type="button" aria-label="Nghe phát âm">${icon('sound')}</button>`:''}</div>${word.image&&kind==='meaning'?`<img class="lesson-illustration" src="${esc(assetUrl(word.image))}" alt="" loading="lazy"/>`:''}`;
  }

  function controls(activity) {
    const {kind}=activity;
    if(['meaning','listening','cloze'].includes(kind))return `<div class="answer-choices">${activity.choices.map((word,index)=>`<button type="button" class="answer-choice" data-answer="${esc(word.id)}" aria-pressed="false"><span>${index+1}</span>${esc(kind==='meaning'?word.vi:word.en)}</button>`).join('')}</div>`;
    if(['letters','sentence'].includes(kind))return `<div class="lesson-tile-workspace"><div class="lesson-built-answer ${kind}" aria-label="Đáp án đang xếp"></div><p class="tile-bank-label">${kind==='letters'?'CHỌN CHỮ CÁI THEO ĐÚNG THỨ TỰ':'CHẠM VÀO TỪ ĐỂ XẾP CÂU'}</p><div class="lesson-tile-bank ${kind}" aria-label="${kind==='letters'?'Các chữ cái':'Các từ'}"></div><div class="lesson-tile-tools"><button type="button" data-undo>${icon('undo')} Hoàn tác</button><button type="button" data-clear>${icon('close')} Xếp lại</button></div><p class="lesson-activity-note">Chạm vào ${kind==='letters'?'chữ':'từ'} đã xếp để đưa về khay.</p></div>`;
    return `<div class="lesson-speaking"><button class="lesson-microphone" type="button" data-microphone aria-pressed="false">${icon('microphone')} <span>Bấm để đọc</span></button><p class="speech-status" role="status">Nghe mẫu, sau đó bấm micro và đọc từ trên thẻ.</p><p class="lesson-transcript" hidden><span>Đã nghe:</span> <strong></strong></p><p class="lesson-activity-note">Micro nhận diện từ bạn đọc, không chấm điểm phát âm.</p><button class="lesson-fallback" type="button" data-speaking-fallback>Luyện bằng nghe chọn từ ${icon('arrow')}</button></div>`;
  }

  function draw() {
    version++;stopMedia();Object.assign(session,{checked:false,selected:null,picked:[],heard:[]});
    const activity=current(),{kind}=activity;
    stage.innerHTML=`${top(session.index/total*100,`${session.index+1}<span> / ${total}</span>`)}<section class="question-area activity-${kind}"><span class="eyebrow">${copy[kind][0]}</span><h1 tabindex="-1" class="lesson-question-title">${copy[kind][1]}</h1>${prompt(activity)}<form id="answer-question">${controls(activity)}<div class="lesson-feedback" role="status" aria-live="polite"></div><div class="lesson-actions"><span>${icon('gem')} Mỗi câu đúng +5 XP</span><button class="button primary" id="check-answer" type="submit" disabled>Kiểm tra ${icon('check')}</button></div></form></section>`;
    stage.querySelector('.lesson-question-title').focus({preventScroll:true});
    stage.querySelectorAll('[data-play]').forEach(button=>button.onclick=()=>playback(kind==='sentence'?activity.answer:kind==='cloze'?activity.fullAnswer:activity.word.en,false,['sentence','cloze'].includes(kind)?null:activity.word.audio));
    stage.querySelector('[data-slow]')?.addEventListener('click',()=>playback(activity.word.en,true,activity.word.audio));
    stage.querySelectorAll('[data-answer]').forEach(button=>button.onclick=()=>{
      if(session.checked)return;session.selected=button.dataset.answer;
      stage.querySelectorAll('[data-answer]').forEach(item=>{item.classList.toggle('selected',item===button);item.setAttribute('aria-pressed',String(item===button));});updateCheck();
    });
    if(['letters','sentence'].includes(kind)){
      paintTiles();stage.querySelector('[data-undo]').onclick=()=>{if(!session.checked){session.picked.pop();paintTiles();}};
      stage.querySelector('[data-clear]').onclick=()=>{if(!session.checked){session.picked=[];paintTiles();}};
    }
    if(kind==='reading'){
      if(!speech.supported)stage.querySelector('.speech-status').textContent='Trình duyệt chưa hỗ trợ nhận diện giọng nói. Bạn vẫn có thể nghe mẫu và chuyển sang nghe chọn từ.';
      stage.querySelector('[data-microphone]').disabled=!speech.supported;
      stage.querySelector('[data-microphone]').onclick=()=>{
        if(session.checked)return;
        if(micActive){speech.stop();micActive=false;setSpeechStatus('Đã dừng micro. Bạn có thể bấm để đọc lại.');paintMic();}
        else{stopPlayback();session.heard=[];stage.querySelector('.lesson-transcript').hidden=true;updateCheck();speech.start();}
      };
      stage.querySelector('[data-speaking-fallback]').onclick=()=>fallback('listening');
    }
    stage.querySelector('[data-audio-fallback]')?.addEventListener('click',()=>fallback('meaning'));
    stage.querySelector('form').onsubmit=event=>{
      event.preventDefault();if(!active()||session.finished)return;
      if(session.checked){session.index++;if(session.index>=total)result();else{draw();if(current().kind!=='listening')interfaceAudio.play('navigate');}return;}
      if(!canCheck())return;stopMedia();session.checked=true;
      const correct=['meaning','listening','cloze'].includes(kind)?session.selected===activity.correctValue:kind==='reading'?session.heard.some(text=>normalizeLessonAnswer(text)===normalizeLessonAnswer(activity.answer)):normalizeLessonAnswer(assembledLessonAnswer(activity.tiles,session.picked,kind))===normalizeLessonAnswer(activity.answer);
      if(correct)session.correct++;else session.mistakes.push(activity);
      if(activity.sentenceId){state.exerciseReview||={};const previous=state.exerciseReview[activity.sentenceId];state.exerciseReview[activity.sentenceId]={prompt:activity.translation,en:activity.fullAnswer||activity.answer,vi:activity.translation||activity.word.vi,lessonId:id,track,remaining:correct?Math.max(0,(previous?.remaining||0)-1):2};save();}
      else recordAnswer(activity.word.id,correct);
      stage.querySelectorAll('form button:not(#check-answer)').forEach(button=>button.disabled=true);
      stage.querySelectorAll('[data-answer]').forEach(button=>{button.classList.toggle('answer-is-right',button.dataset.answer===activity.correctValue);button.classList.toggle('answer-is-wrong',button.dataset.answer===session.selected&&!correct);});
      const feedback=stage.querySelector('.lesson-feedback');feedback.className=`lesson-feedback visible ${correct?'correct':'incorrect'}`;
      feedback.innerHTML=`${icon(correct?'check':'book')}<div><strong>${correct?'Chính xác! Làm tốt lắm.':'Thêm một lần để nhớ lâu hơn nhé!'}</strong><p>${esc(['sentence','cloze'].includes(kind)?activity.fullAnswer||activity.answer:`${activity.word.en} — ${activity.word.vi}`)}</p>${['sentence','cloze'].includes(kind)&&activity.translation?`<p>${esc(activity.translation)}</p>`:''}</div>`;
      showAnswerFeedback(stage.querySelector('.question-area'), correct);
      const check=stage.querySelector('#check-answer');check.innerHTML=`Tiếp tục ${icon('arrow')}`;check.disabled=false;check.focus({preventScroll:true});check.scrollIntoView({block:'nearest'});
    };
    if(kind==='listening')playback(activity.word.en,false,activity.word.audio);
  }

  function canCheck(){const {kind,tiles}=current();return ['meaning','listening','cloze'].includes(kind)?session.selected!==null:kind==='reading'?session.heard.length>0:session.picked.length===tiles.length;}
  function updateCheck(){const check=stage.querySelector('#check-answer');if(check)check.disabled=!session.checked&&!canCheck();}
  function paintTiles(){
    const activity=current(),chosen=stage.querySelector('.lesson-built-answer'),bank=stage.querySelector('.lesson-tile-bank');
    const button=(tile,selected)=>`<button class="lesson-token ${selected?'placed':''}" type="button" data-tile="${tile.id}" aria-label="${selected?'Bỏ':'Chọn'} ${esc(tile.label)}" ${!selected&&session.picked.includes(tile.id)?'disabled':''}>${esc(tile.label)}</button>`;
    chosen.innerHTML=session.picked.map(id=>button(activity.tiles.find(tile=>tile.id===id),true)).join('')+(activity.kind==='letters'?'<span class="lesson-empty-slot" aria-hidden="true"></span>'.repeat(activity.tiles.length-session.picked.length):session.picked.length?'':'<span class="sentence-placeholder">Câu của bạn sẽ xuất hiện ở đây…</span>');
    bank.innerHTML=activity.tiles.map(tile=>button(tile,false)).join('');
    for(const [container,selected]of [[chosen,true],[bank,false]])container.querySelectorAll('[data-tile]').forEach(tile=>tile.onclick=()=>{
      if(session.checked)return;const id=Number(tile.dataset.tile);
      if(selected)session.picked=session.picked.filter(value=>value!==id);else if(!session.picked.includes(id))session.picked.push(id);paintTiles();
    });
    stage.querySelector('[data-undo]').disabled=!session.picked.length;stage.querySelector('[data-clear]').disabled=!session.picked.length;updateCheck();
  }
  function fallback(kind){if(session.checked)return;const activity=current();activity.kind=kind;activity.choices=makeLessonChoices(activity.word,track,kind,deck);draw();app.toast(kind==='listening'?'Mình chuyển sang luyện nghe cùng từ này nhé.':'Mình chuyển sang chọn nghĩa của từ này nhé.');}
  function setSpeechStatus(message){if(active()){const status=stage.querySelector('.speech-status');if(status)status.textContent=message;}}
  function paintMic(){const button=stage.querySelector('[data-microphone]');if(!button)return;button.classList.toggle('is-recording',micActive);button.setAttribute('aria-pressed',String(micActive));button.querySelector('span').textContent=micActive?'Dừng thu':session.heard.length?'Đọc lại':'Bấm để đọc';}
  speech=createLessonSpeech({
    onStatus(status,message){if(!active()||current().kind!=='reading'||session.checked)return;micActive=['starting','listening'].includes(status);interfaceAudio.setCaptureActive(micActive);setSpeechStatus(message);paintMic();},
    onResult(alternatives){
      if(!active()||current().kind!=='reading'||session.checked)return;session.heard=alternatives;speech.stop();micActive=false;interfaceAudio.setCaptureActive(false);
      const heard=stage.querySelector('.lesson-transcript');heard.hidden=!alternatives.length;heard.querySelector('strong').textContent=alternatives.find(text=>normalizeLessonAnswer(text)===normalizeLessonAnswer(current().answer))||alternatives[0]||'';
      setSpeechStatus(alternatives.length?'Bạn có thể đọc lại hoặc bấm Kiểm tra.':'Chưa nghe rõ. Bấm micro để thử lại nhé.');paintMic();updateCheck();
    },
    onUnavailable(message){if(!active())return;micActive=false;interfaceAudio.setCaptureActive(false);setSpeechStatus(`${message} Bạn có thể thử lại hoặc luyện bằng nghe chọn từ.`);paintMic();},
  });
  function result(){
    if(session.finished)return;session.finished=true;version++;stopMedia();
    const xp=finishLesson(track,id,session.correct,total),misses=[...new Map(session.mistakes.map(item=>[item.sentenceId||item.word.id,item])).values()];app.syncStats();
    stage.innerHTML=`<div class="result-page">${mascot()}<span class="eyebrow">THÊM MỘT BƯỚC TIẾN!</span><h1 tabindex="-1">Bạn vừa làm được rồi!</h1><p>Một bài học nhỏ, một phiên bản tự tin hơn.</p><div class="result-stats"><div><span>${icon('bolt')} KINH NGHIỆM</span><strong>+${xp} XP</strong></div><div><span>${icon('target')} CHÍNH XÁC</span><strong>${Math.round(session.correct/total*100)}%</strong></div><div><span>${icon('seedling')} ĐÃ LUYỆN</span><strong>${total} câu</strong></div></div>${misses.length?`<section class="panel"><h3>Mình cùng ghi nhớ lại</h3><div class="result-words">${misses.map(item=>`<span>${esc(item.sentenceId?item.fullAnswer||item.answer:item.word.en)} <small>${esc(item.sentenceId?item.translation:item.word.vi)}</small></span>`).join('')}</div><p>Từ và mẫu câu cần luyện đã được lưu trong Ôn tập.</p></section>`:`<div class="success-note">${icon('sparkles')} Tuyệt vời! Bạn trả lời đúng tất cả các câu.</div>`}<div class="result-actions"><a class="button secondary" href="#/review">Ôn tập</a><a class="button primary" href="#/learn">Về hành trình ${icon('arrow')}</a></div></div>`;
    celebrateCompletion(stage.querySelector('.result-page'));
    stage.querySelector('h1').focus({preventScroll:true});app.toast(`Đã lưu bài học · +${xp} XP`);
  }
  if(!deck.length||!total)stage.innerHTML='<p>Bài học chưa có nội dung.</p>';else if(id%4===0)drawPreview();else draw();
  return()=>{alive=false;version++;speech.dispose();audio.dispose();interfaceAudio.setCaptureActive(false);interfaceAudio.stop();};
}
