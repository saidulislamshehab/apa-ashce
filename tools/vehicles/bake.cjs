/* Run against the project Vite server with Playwright available on NODE_PATH. */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const ids=['old_sedan','microbus','mini_pickup','patrol_car','sports_car','local_truck','cng','rickshaw'];
const dir=path.resolve(__dirname,'../../public/assets/vehicles');

async function compress(glb){
  const {MeshoptEncoder}=await import('meshoptimizer/encoder');
  await MeshoptEncoder.ready;
  const jsonLength=glb.readUInt32LE(12);
  const doc=JSON.parse(glb.toString('utf8',20,20+jsonLength));
  const bin=glb.subarray(28+jsonLength),parts=[];
  let cursor=0,fallback=0;
  function append(bytes){
    const start=cursor, padding=(4-bytes.byteLength%4)%4;
    parts.push(bytes,Buffer.alloc(padding));cursor+=bytes.byteLength+padding;return start;
  }
  const ext='EXT_meshopt_compression';
  for(const [i,view] of doc.bufferViews.entries()){
    const start=view.byteOffset||0,raw=bin.subarray(start,start+view.byteLength);
    const accessor=doc.accessors.find(a=>a.bufferView===i);
    if(!accessor){view.byteOffset=append(raw);continue;}
    const stride=view.byteStride||raw.length/accessor.count;
    const mode=view.target===34963?'TRIANGLES':'ATTRIBUTES';
    if(!Number.isInteger(stride)||(mode==='ATTRIBUTES'&&stride%4)){view.byteOffset=append(raw);continue;}
    const encoded=MeshoptEncoder.encodeGltfBuffer(raw,accessor.count,stride,mode);
    view.extensions={[ext]:{buffer:0,byteOffset:append(encoded),byteLength:encoded.length,byteStride:stride,count:accessor.count,mode}};
    view.buffer=1;view.byteOffset=fallback;fallback+=Math.ceil(raw.length/4)*4;
  }
  doc.buffers=[{byteLength:cursor},{byteLength:fallback,extensions:{[ext]:{fallback:true}}}];
  doc.extensionsUsed=[...(doc.extensionsUsed||[]),ext];doc.extensionsRequired=[...(doc.extensionsRequired||[]),ext];
  const json=Buffer.from(JSON.stringify(doc)),jsonPadded=Buffer.alloc(Math.ceil(json.length/4)*4,32);
  json.copy(jsonPadded);
  const header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+jsonPadded.length+cursor,8);
  header.writeUInt32LE(jsonPadded.length,12);header.write('JSON',16);binHeader.writeUInt32LE(cursor);binHeader.write('BIN',4);
  return Buffer.concat([header,jsonPadded,binHeader,...parts]);
}
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    await page.goto((process.argv[2]||'http://127.0.0.1:5197')+'/tools/vehicles/studio.html');
    await page.waitForFunction(() => typeof window.bakeVehicle==='function');
    for(const id of ids){
      const {glb,preview}=await page.evaluate(async id=>(await import('/tools/vehicles/studio.js')).bake(id),id);
      const model=await compress(Buffer.from(glb,'base64'));
      fs.writeFileSync(path.join(dir,id+'.glb'),model);
      fs.writeFileSync(path.join(dir,id+'.webp'),Buffer.from(preview,'base64'));
      console.log(id,model.length);
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

