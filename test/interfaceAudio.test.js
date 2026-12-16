import test from 'node:test';
import assert from 'node:assert/strict';
import { createInterfaceAudio } from '../src/platform/interfaceAudio.js';

function fakeAudio({ suspended = false } = {}) {
  const contexts = [], hidden = { hidden:false };
  let allow = true, resume;
  class AudioContext {
    constructor() { this.state = suspended ? 'suspended' : 'running'; this.currentTime = 1; this.destination = {}; this.voices = []; contexts.push(this); }
    resume() { return new Promise(resolve => { resume = () => { this.state = 'running'; resolve(); }; }); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createOscillator() {
      const voice = { frequencies:[], stops:[], disconnected:false, frequency:{ setValueAtTime(value,time) { voice.frequencies.push([value,time]); }, exponentialRampToValueAtTime(value,time) { voice.frequencies.push([value,time]); } }, connect() {}, disconnect() { this.disconnected = true; }, start(time) { this.started = time; }, stop(time) { this.stops.push(time); } };
      this.voices.push(voice); return voice;
    }
    createGain() { const gain = { peaks:[], cancelled:[], gain:{ setValueAtTime() {}, linearRampToValueAtTime(value,time) { gain.peaks.push([value,time]); }, exponentialRampToValueAtTime() {}, cancelScheduledValues(time) { gain.cancelled.push(time); }, setTargetAtTime() {} }, connect() {}, disconnect() {} }; return gain; }
  }
  const audio = createInterfaceAudio({ host:{AudioContext,document:hidden}, enabled:()=>allow });
  return { audio, contexts, hidden, mute() { allow=false; audio.stop(); }, resume() { resume(); } };
}

test('interface sound requires an interaction and creates no audio context while muted or hidden', async () => {
  const f=fakeAudio(); assert.equal(await f.audio.play('correct'),false); assert.equal(f.contexts.length,0);
  f.audio.unlock(); f.hidden.hidden=true; assert.equal(await f.audio.play('correct'),false); f.hidden.hidden=false;
  f.mute(); assert.equal(await f.audio.play('tap'),false); assert.equal(f.contexts.length,0);
});

test('correct, incorrect and completion are distinct finite cues; rapid taps cannot stack', async () => {
  const f=fakeAudio(); f.audio.unlock(); assert.equal(await f.audio.play('tap'),true);
  const ctx=f.contexts[0]; assert.equal(await f.audio.play('tap'),false); assert.equal(ctx.voices.length,1);
  await f.audio.play('correct'); const correct=ctx.voices.slice(1).map(v=>v.frequencies[0][0]); assert.ok(correct.at(-1)>correct[0]);
  let before=ctx.voices.length; await f.audio.play('incorrect'); const wrong=ctx.voices.slice(before).map(v=>v.frequencies[0][0]); assert.ok(wrong.at(-1)<wrong[0]);
  before=ctx.voices.length; await f.audio.play('complete'); assert.ok(ctx.voices.length-before>wrong.length);
  assert.ok(ctx.voices.every(v=>v.stops[0]-v.started<.6));
  for (const voice of ctx.voices) voice.onended(); assert.ok(ctx.voices.every(v=>v.disconnected));
});

test('muting or starting a microphone cancels scheduled cues and blocks new sounds until capture stops', async () => {
  const f=fakeAudio(); f.audio.unlock(); await f.audio.play('complete'); const ctx=f.contexts[0];
  f.audio.setCaptureActive(true); assert.ok(ctx.voices.every(v=>v.stops.length===2)); assert.equal(await f.audio.play('correct'),false);
  f.audio.setCaptureActive(false); assert.equal(await f.audio.play('select'),true);
  f.mute(); assert.equal(await f.audio.play('complete'),false);
});

test('a suspended context cannot play after stop, mute or dispose while resume is pending', async () => {
  for (const action of ['stop','mute','dispose']) {
    const f=fakeAudio({suspended:true}); f.audio.unlock(); const playing=f.audio.play('correct');
    if (action==='mute') f.mute(); else f.audio[action](); f.resume();
    assert.equal(await playing,false); assert.equal(f.contexts[0].voices.length,0);
  }
});

test('unsupported, blocked or unavailable audio never prevents an interface action', async () => {
  for (const AudioContext of [undefined,class { constructor() { throw Error('blocked'); } },class { constructor() { this.state='suspended'; } resume() { return Promise.reject(Error('denied')); } }]) {
    const audio=createInterfaceAudio({host:{AudioContext}}); audio.unlock(); assert.equal(await audio.play('correct'),false); audio.dispose();
  }
});
