import {RUNNER_APPROACH_LAST_FRAME,RUNNER_APPROACH_DURATION} from '../components/story/runner-approach-clock.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRunnerFocusFrames} from '../components/story/runner-focus-frames.ts';

test('a loading boundary retains the displayed sheet until a new frame is actually drawn', async () => {
  const previousWorker = globalThis.Worker;
  const requests = [], frames = [];
  let worker;
  class Bitmap {
    closed = false;
    close() {this.closed = true;}
  }
  globalThis.Worker = class {
    constructor() {worker = this;}
    postMessage(request) {requests.push(request);}
    terminate() {}
    async finish(sheet) {
      const request = requests.find(value => value.path.endsWith('/' + sheet + '.webp'));
      const decoded = Array.from({length: request.count}, () => new Bitmap());
      frames.push(...decoded);
      this.onmessage({data: {id: request.id, frames: decoded}});
      await Promise.resolve();
      return decoded;
    }
  };
  const context = {drawImage() {}, getImageData() {return {data: new Uint8ClampedArray(4)};}};
  const canvas = {hidden: true, dataset: {}, getContext: () => context};
  const sampler = createRunnerFocusFrames(canvas, 'desktop');
  try {
    const entry = await worker.finish('00');
    const displayed = await worker.finish('01');
    assert.equal(sampler.render(57 / RUNNER_APPROACH_LAST_FRAME, false), 'ready');
    assert.equal(sampler.render(61 / RUNNER_APPROACH_LAST_FRAME, false), 'loading');
    assert.equal(requests.filter(request => request.path.endsWith('/03.webp')).length, 0,
      'An unready target must not repeatedly prefetch beyond its own sheet.');
    assert.ok(displayed.every(frame => !frame.closed), 'A pending new sheet cannot dispose the visible sheet.');
    assert.equal(sampler.render(58 / RUNNER_APPROACH_LAST_FRAME, false), 'ready');
    assert.equal(requests.filter(request => request.path.endsWith('/01.webp')).length, 1, 'Frame58 must reuse its prepared sheet.');
    assert.equal(sampler.render(60 / RUNNER_APPROACH_LAST_FRAME, false), 'loading');
    assert.ok(displayed.every(frame => !frame.closed));
    await worker.finish('02');
    assert.equal(sampler.render(60 / RUNNER_APPROACH_LAST_FRAME, false), 'ready');
    assert.equal(requests.filter(request => request.path.endsWith('/03.webp')).length, 1,
      'The next sheet is prefetched once the target is actually displayed.');
    assert.ok(displayed.every(frame => frame.closed), 'The old sheet is released after the next sheet is displayed.');
    assert.ok(entry.every(frame => !frame.closed), 'The initial entry remains prepared for a top reset.');
    assert.equal(requests.filter(request => request.path.endsWith('/02.webp')).length, 1);
  } finally {
    sampler.dispose();
    globalThis.Worker = previousWorker;
  }
  assert.ok(frames.every(frame => frame.closed));
});

test('warming HD positions prepares only current and next sheets without painting or changing visibility', async () => {
  const previousWorker = globalThis.Worker, requests = [], bitmaps = [];
  let worker, draws = 0, reads = 0;
  globalThis.Worker = class {
    constructor() {worker = this;}
    postMessage(request) {requests.push(request);}
    terminate() {}
    async finish(sheet) {
      const request = requests.find(value => value.path.endsWith('/' + sheet + '.webp'));
      const frames = Array.from({length: request.count}, () => ({closed: false, close() {this.closed = true;}}));
      bitmaps.push(...frames);
      this.onmessage({data: {id: request.id, frames}});await Promise.resolve();
      return frames;
    }
  };
  const context = {drawImage() {draws++;}, getImageData() {reads++;return {data: new Uint8ClampedArray(4)};}};
  const canvas = {hidden: true, dataset: {}, getContext: () => context};
  const sampler = createRunnerFocusFrames(canvas, 'desktop');
  try {
    await worker.finish('00');await worker.finish('01');
    const before = {draws, reads, hidden: canvas.hidden, data: {...canvas.dataset}};
    sampler.warm(150 / RUNNER_APPROACH_LAST_FRAME);sampler.warm(151 / RUNNER_APPROACH_LAST_FRAME);
    assert.deepEqual(requests.filter(request=>/\/\d\d\.webp$/.test(request.path)).map(request => request.path.split('/').at(-1)), ['00.webp','01.webp','05.webp','06.webp']);
    const current = await worker.finish('05');await worker.finish('06');
    assert.deepEqual({draws, reads, hidden: canvas.hidden, data: {...canvas.dataset}}, before);
    sampler.warm(180 / RUNNER_APPROACH_LAST_FRAME);
    assert.ok(current.every(frame => frame.closed), 'An obsolete hidden sheet is released by the bounded warm cache.');
    assert.equal(requests.filter(request => request.path.endsWith('/07.webp')).length, 1);
    assert.equal(requests.filter(request=>/\/\d\d\.webp$/.test(request.path)).length, 5, 'Warming does not decode the whole camera shot.');
  } finally {sampler.dispose();globalThis.Worker = previousWorker;}
  assert.ok(bitmaps.every(frame => frame.closed));
});

test('desktop handoff waits for exact-phase preroll and registered release cells',async()=>{
  const previousWorker=globalThis.Worker,requests=[];
  let worker;
  globalThis.Worker=class{
    constructor(){worker=this;}
    postMessage(request){requests.push(request);}
    terminate(){}
    async finish(name){
      const request=requests.find(r=>r.path.endsWith('/'+name+'.webp'));
      const frames=Array.from({length:request.count},()=>({close(){}}));
      this.onmessage({data:{id:request.id,frames}});await Promise.resolve();
    }
  };
  const canvas={hidden:true,dataset:{},getContext:()=>({drawImage(){},getImageData(){return{data:new Uint8ClampedArray(4)}}})};
  const sampler=createRunnerFocusFrames(canvas,'desktop');
  try{
    await worker.finish('00');await worker.finish('01');
    assert.equal(sampler.ready(),false);
    await worker.finish('native-preroll');
    assert.equal(sampler.status(),'loading');
    await worker.finish('native-release');
    assert.equal(sampler.ready(),true);
    assert.equal(sampler.gate(2,8,true),true);
    assert.equal(canvas.dataset.focusSource,'release');
    assert.equal(canvas.dataset.focusGate,'2');
    assert.equal(canvas.dataset.focusOffset,'8');
  }finally{sampler.dispose();globalThis.Worker=previousWorker;}
});
