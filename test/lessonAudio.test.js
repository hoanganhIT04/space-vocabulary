import test from 'node:test';
import assert from 'node:assert/strict';
import { createLessonAudio } from '../src/platform/lessonAudio.js';

function harness() {
  const clips=[], spoken=[], missing=[];
  const host={
    Audio:class { constructor(url){this.url=url;clips.push(this);} play(){return Promise.resolve();} pause(){this.paused=true;} removeAttribute(){this.removed=true;} load(){} },
    SpeechSynthesisUtterance:class { constructor(text){this.text=text;} },
    speechSynthesis:{cancel(){},speak(voice){spoken.push(voice);}},
  };
  return {clips,spoken,missing,host,audio:createLessonAudio({host,onUnavailable:()=>missing.push(true)})};
}
test('recorded pronunciation is preferred and slow listening changes only that clip playback rate',()=>{
  const h=harness();h.audio.play('hello',{url:'/media/hello.mp3',slow:true});
  assert.equal(h.clips[0].url,'/media/hello.mp3');assert.equal(h.clips[0].playbackRate,.8);assert.equal(h.spoken.length,0);
  h.audio.stop();assert.ok(h.clips[0].paused);assert.ok(h.clips[0].removed);
});
test('a missing recording falls back once and stale failures cannot restart sound after leaving',()=>{
  const h=harness();h.audio.play('hello',{url:'/missing.mp3'});const failed=h.clips[0].onerror;
  failed();failed();assert.equal(h.spoken.length,1);assert.equal(h.spoken[0].text,'hello');
  h.audio.play('name',{url:'/name.mp3'});const late=h.clips[1].onerror;h.audio.dispose();late();h.audio.play('friend');
  assert.equal(h.spoken.length,1);assert.equal(h.missing.length,0);
});
test('unavailable speech or audio reports a fallback without inventing playback',()=>{
  let unavailable=0;const audio=createLessonAudio({host:{},onUnavailable:()=>unavailable++});audio.play('hello');assert.equal(unavailable,1);
});
