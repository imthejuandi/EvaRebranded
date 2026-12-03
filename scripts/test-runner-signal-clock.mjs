import assert from 'node:assert/strict';
import test from 'node:test';
import {signalTravelMs,signalRevealAt,signalVisualEnd} from '../components/story/runner-signal-clock.ts';
test('reverse starts at the visible reveal time, and ends with no labels visible',()=>{
  const tail=signalVisualEnd(64,29);
  assert.ok(tail>=(64+23)/24);
  for (const time of [1.2,2.7,tail]){
    assert.equal(signalRevealAt(time,time,0,1.5),time);
    assert.equal(signalRevealAt(12,time,1,1.5),Math.min(time,1.5));
    assert.ok(signalRevealAt(12,time,.7,1.5)<=signalRevealAt(12,time,.3,1.5));
  }
  assert.equal(signalRevealAt(4,null,null,1.5),4);
});
test('every reverse frame retraces the entrance at the original speed, including a partial arrival',()=>{
  const floor=1.5, rate=2.48;
  for(const tail of [1.5,1.77,2.97,signalVisualEnd(64,29)]){
    const duration=signalTravelMs(tail,floor,rate);
    for(let ms=0;ms<duration;ms+=1000/60){
      assert.ok(Math.abs(signalRevealAt(12,tail,ms/duration,floor)-(tail-ms*rate/1000))<1e-8);
    }
    assert.equal(signalRevealAt(12,tail,1,floor),floor);
  }
});
