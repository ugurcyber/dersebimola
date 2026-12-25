// Name speech runs entirely inside the board. No names are sent to a server.
import { EMA, RATE } from './tts.js?v=2';
let modelPromise;
let queue = Promise.resolve();
async function init() {
  if (!modelPromise) modelPromise = EMA.load('wasm', new URL('./models/', import.meta.url).href).catch(e => { modelPromise = null; throw e; });
  return modelPromise;
}
self.onmessage=({data})=>{ queue = queue.then(async()=>{
  try {
    const engine=await init();
    if (data.job==='init') {self.postMessage({rsp:'ready',jobId:data.jobId});return;}
    if (data.job!=='speak') return;
    const text=String(data.text||'').normalize('NFC').trim().slice(0,200);
    const chunks=[];
    for await(const chunk of engine.stream(text,{speed:.9,seed:7})) chunks.push(chunk);
    const size=chunks.reduce((sum,x)=>sum+x.length,0);
    if (!size) throw Error('Empty output');
    const pcm=new Float32Array(size);let offset=0;
    for (const chunk of chunks) {pcm.set(chunk,offset);offset+=chunk.length;}
    self.postMessage({rsp:'audio',jobId:data.jobId,rate:RATE,pcm},[pcm.buffer]);
  } catch {
    self.postMessage({rsp:'error',jobId:data.jobId});
  }
}); };
