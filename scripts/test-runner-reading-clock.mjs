import assert from 'node:assert/strict';
import test from 'node:test';
import {runnerForegroundOpacity,runnerQuestionReading,runnerQuestionReturn,RUNNER_QUESTION_REVEAL_MS} from '../components/story/runner-reading-clock.ts';

test('all hero foreground exits with the labels and stays absent throughout camera ownership',()=>{
  assert.equal(runnerForegroundOpacity(-1),1);
  assert.equal(runnerForegroundOpacity(0),1);
  for(let frame=1;frame<=60;frame++)assert.ok(runnerForegroundOpacity(frame/60)<=runnerForegroundOpacity((frame-1)/60));
  assert.equal(runnerForegroundOpacity(1),0);
  assert.equal(runnerForegroundOpacity(2),0);
  assert.equal(runnerForegroundOpacity(.35),runnerForegroundOpacity(1-(1-.35)),'A partial reverse returns through the same opacity.');
});

test('reversing a never-read or partly-read question cannot invent words or brighten them',()=>{
  for(const ms of [-1,100,400,650]){
    const shown=runnerQuestionReading(ms);
    const start=runnerQuestionReturn(.91,shown);
    for(const key of ['first','second','emphasis'])assert.equal(start[key],shown[key]);
    let previous=start;
    for(let p=.91;p>=0;p-=.01){
      const current=runnerQuestionReturn(p,shown);
      for(const key of ['first','second','emphasis']){
        assert.ok(current[key]<=previous[key]+1e-8);
        assert.ok(current[key]<=shown[key]);
      }
      previous=current;
    }
    assert.deepEqual(runnerQuestionReturn(0,shown),{progress:1,first:0,second:0,emphasis:0});
  }
});

test('the question cannot reveal before an endpoint and finishes its stagger on a held picture',()=>{
  for(const ms of [-1000,-100,0])assert.deepEqual(runnerQuestionReading(ms),{progress:0,first:0,second:0,emphasis:0});
  for(let ms=0;ms<=RUNNER_QUESTION_REVEAL_MS;ms+=1000/60){
    const r=runnerQuestionReading(ms);
    assert.ok(r.first>=r.second&&r.second>=r.emphasis);
    const next=runnerQuestionReading(ms+1000/60);
    for(const key of ['first','second','emphasis'])assert.ok(next[key]>=r[key]);
  }
  assert.deepEqual(runnerQuestionReading(RUNNER_QUESTION_REVEAL_MS),{progress:1,first:1,second:1,emphasis:1});
  assert.deepEqual(runnerQuestionReading(20000),runnerQuestionReading(RUNNER_QUESTION_REVEAL_MS));
});
