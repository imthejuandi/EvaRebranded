import assert from 'node:assert/strict';
import test from 'node:test';
import {createRunnerFocusFrames} from '../components/story/runner-focus-frames.ts';
import supportLayout from '../components/story/runner-support-layout.json' with {type:'json'};

const flush=()=>new Promise(resolve=>setImmediate(resolve));
const assetPath=path=>new URL(path,'https://eva.test').pathname;

test('original source support keeps native entry geometry, serial preparation and fresh opaque fields',async()=>{
  const previousWorker=globalThis.Worker;
  const requests=[],bitmaps=[],ops=[];
  let worker,active=0,peak=0;
  globalThis.Worker=class{
    constructor(){worker=this;}
    postMessage(request){requests.push(request);active++;peak=Math.max(peak,active);}
    terminate(){}
    async finish(name,offsets){
      const request=requests.find(r=>assetPath(r.path).endsWith('/'+name+'.webp'));
      assert.ok(request,'Expected a posted decoder request for '+name);
      const frames=Array.from({length:request.count},(_,i)=>({name:name+':'+i,closed:0,close(){this.closed++;}}));
      bitmaps.push(...frames);active--;
      this.onmessage({data:{id:request.id,frames,offsets}});
      await flush();return frames;
    }
  };
  const registration={field:'rgb(9 14 15)',left:0,top:0,width:640,height:360,sides:false};
  const context={fillStyle:'',fillRect(...args){ops.push(['fill',this.fillStyle,...args]);},drawImage(frame,...args){ops.push(['draw',frame.name,...args]);},getImageData(){return{data:new Uint8ClampedArray(4)};}};
  const canvas={hidden:true,dataset:{},getContext:()=>context};
  const sampler=createRunnerFocusFrames(canvas,'desktop',()=>registration,true);
  try{
    await flush();
    assert.deepEqual([canvas.width,canvas.height],[640,360]);
    assert.equal(requests.length,1,'Only one large sheet may be preparing at once.');
    assert.equal(new URL(requests[0].path,'https://eva.test').searchParams.get('v'),supportLayout.assetVersion,
      'Repaired photography must not reuse an older cached frame bank.');
    assert.deepEqual([requests[0].width,requests[0].height,requests[0].count],[640,360,33]);
    await worker.finish('native-preroll');
    assert.equal(requests.length,2);
    assert.deepEqual([requests[1].width,requests[1].height,requests[1].count],[640,360,27]);
    await worker.finish('native-release');
    assert.deepEqual([requests[2].width,requests[2].height],[640,360]);
    await worker.finish('00',[{x:186,y:29}]);
    assert.equal(sampler.ready(),true);
    assert.equal(peak,1);
    assert.equal(sampler.gate(2,8,true),true);
    assert.deepEqual(ops.at(-1),['draw','native-release:26',0,0],
      'The original 640px photograph keeps its physical source origin.');
    assert.equal(sampler.render(0,false),'ready');
    assert.deepEqual(ops.slice(-2),[['fill','rgb(9 14 15)',0,0,640,360],['draw','00:0',186,29]]);
    registration.field='rgb(10 15 16)';
    assert.equal(sampler.render(0,false),'ready');
    assert.deepEqual(ops.slice(-2),[['fill','rgb(10 15 16)',0,0,640,360],['draw','00:0',186,29]],
      'A later native-field measurement must repaint even the same frame.');
    const before=ops.length;
    await flush();
    sampler.warm(.51);
    await worker.finish('01');
    sampler.dispose();
    const afterDispose=ops.length;
    const pending=requests.at(-1);
    if(assetPath(pending.path).endsWith('/05.webp'))await worker.finish('05');
    await flush();
    assert.equal(ops.length,afterDispose,'Disposed queued work must never repaint the held surface.');
    assert.equal(before,afterDispose,'Warming non-visible support may not paint the target.');
    assert.equal(requests.some(r=>assetPath(r.path).endsWith('/06.webp')),false,'Disposal cancels queued decoder work before posting it.');
    assert.ok(bitmaps.every(frame=>frame.closed===1),'Every decoded raster is released exactly once.');
  }finally{sampler.dispose();globalThis.Worker=previousWorker;}
});

test('extended worker crops retain exact offsets and even one-alpha fringes without previous-frame ghosts',async()=>{
  const {readFile}=await import('node:fs/promises');
  const vm=await import('node:vm');
  const source=await readFile(new URL('../public/art/runner-scroll/frame-decoder.js',import.meta.url),'utf8');
  const width=4,height=3,sheetWidth=width*6;
  const rgba=new Uint8ClampedArray(sheetWidth*height*4);
  function pixel(x,y,value){rgba.set(value,(y*sheetWidth+x)*4);}
  pixel(1,1,[13,25,46,255]);pixel(2,1,[2,3,4,1]);
  pixel(width+3,2,[70,80,90,128]);
  const results=[],contexts=[],readbackAreas=[];
  const scope={
    self:{postMessage(result){results.push(result);}},
    fetch:async()=>({ok:true,blob:async()=>({sheet:true})}),
    createImageBitmap:async(input,sx=0,sy=0,sw=input.width,sh=input.height)=>{
      if(input.sheet)return{width:sheetWidth,height,data:rgba,close(){}};
      const data=new Uint8ClampedArray(sw*sh*4);
      for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)data.set(input.data.subarray(((y+sy)*input.width+x+sx)*4,((y+sy)*input.width+x+sx)*4+4),(y*sw+x)*4);
      return{width:sw,height:sh,data,close(){}};
    },
    OffscreenCanvas:class{
      constructor(w,h){this._width=w;this._height=h;this.data=new Uint8ClampedArray(w*h*4);}
      get width(){return this._width;}
      set width(w){this._width=w;this.data=new Uint8ClampedArray(w*this._height*4);}
      get height(){return this._height;}
      set height(h){this._height=h;this.data=new Uint8ClampedArray(this._width*h*4);}
      getContext(_,options){
        contexts.push(options);const canvas=this;
        return{
          clearRect(){canvas.data.fill(0);},
          drawImage(image,sx,sy,w,h){for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const at=((y+sy)*image.width+x+sx)*4;
            if(image.data[at+3])canvas.data.set(image.data.subarray(at,at+4),(y*canvas.width+x)*4);
          }},
          getImageData(){readbackAreas.push(canvas.width*canvas.height);return{width:canvas.width,height:canvas.height,data:canvas.data.slice()};}
        };
      }
    }
  };
  vm.runInNewContext(source,scope);
  await scope.self.onmessage({data:{id:1,path:'/fixture',count:2,width,height,alpha:true,trim:true}});
  const result=results[0];assert.equal(result.error,undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(result.offsets)),[{x:1,y:1},{x:3,y:2}]);
  assert.deepEqual(JSON.parse(JSON.stringify(result.frames.map(f=>[f.width,f.height]))),[[2,1],[1,1]]);
  assert.deepEqual([...result.frames[0].data],[13,25,46,255,2,3,4,1]);
  assert.deepEqual([...result.frames[1].data],[70,80,90,128]);
  assert.equal(contexts[0].alpha,true);
  await scope.self.onmessage({data:{id:2,path:'/fixture',count:1,width,height}});
  assert.equal(contexts[1].alpha,false,'Legacy callers preserve opaque defaults.');
  assert.equal(results[1].offsets,undefined,'Legacy message shape does not gain crop offsets.');
  assert.deepEqual([results[1].frames[0].width,results[1].frames[0].height],[width,height]);
  const boxes=[[1,1,3,2],[3,2,4,3]];
  await scope.self.onmessage({data:{id:3,path:'/fixture',count:2,width,height,alpha:true,trim:true,bounds:boxes}});
  assert.deepEqual(readbackAreas.slice(-2),[2,1],'Validated bounds read only occupied photographic pixels.');
  assert.deepEqual(JSON.parse(JSON.stringify(results[2].offsets)),[{x:1,y:1},{x:3,y:2}]);
  for(let i=0;i<2;i++)assert.deepEqual([...results[2].frames[i].data],[...result.frames[i].data],'ROI and the original full scan retain identical RGBA.');
  for(const bad of [[[1,1,5,2],[3,2,4,3]],[[1,1,3,2]],[[1.5,1,3,2],[3,2,4,3]]]){
    await scope.self.onmessage({data:{id:4,path:'/fixture',count:2,width,height,alpha:true,trim:true,bounds:bad}});
    const fallback=results.at(-1);
    assert.deepEqual(readbackAreas.slice(-2),[12,12],'Invalid bounds use the full-cell compatibility path.');
    for(let i=0;i<2;i++)assert.deepEqual([...fallback.frames[i].data],[...result.frames[i].data]);
  }
});

test('a sampled forward endpoint retains its prepared final three sheets for immediate reverse',async()=>{
  const previousWorker=globalThis.Worker;
  const requests=[],framesBySheet=new Map();
  globalThis.Worker=class{
    postMessage(request){
      requests.push(request);
      const name=assetPath(request.path).split('/').at(-1).replace('.webp','');
      const frames=Array.from({length:request.count},()=>({closed:0,close(){this.closed++;}}));
      framesBySheet.set(name,frames);
      setImmediate(()=>this.onmessage({data:{id:request.id,frames}}));
    }
    terminate(){}
  };
  const context={fillRect(){},drawImage(){},getImageData(){return{data:new Uint8ClampedArray(4)};}};
  const canvas={hidden:true,dataset:{},getContext:()=>context};
  const sampler=createRunnerFocusFrames(canvas,'desktop',undefined,true);
  const settled=async()=>{for(let turn=0;turn<12;turn++)await flush();};
  try{
    await settled();
    assert.equal(sampler.render(210/299,false),'loading');
    await settled();
    assert.equal(sampler.render(210/299,false),'ready');
    await settled();
    assert.equal(sampler.render(240/299,false),'ready');
    assert.equal(sampler.render(1,false),'ready');
    for(const name of ['07','08','09'])assert.ok(framesBySheet.get(name).every(f=>f.closed===0),name+' remains prepared at hold');
    const requestCount=requests.length;
    assert.equal(sampler.render(1,true),'ready');
    assert.equal(sampler.render(270/299,true),'ready');
    assert.equal(requests.length,requestCount,'Returning does not request the already prepared endpoint sheets again.');
    assert.equal(sampler.render(269/299,true),'ready');
    await settled();
    for(const name of ['07','08'])assert.equal(requests.filter(r=>assetPath(r.path).endsWith('/'+name+'.webp')).length,1);
  }finally{sampler.dispose();globalThis.Worker=previousWorker;}
});
