import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server/index.mjs';
async function withServer(config, callback) {
  const server=createGameServer(config);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {await callback(`http://127.0.0.1:${server.address().port}`);} finally {await new Promise(r=>server.close(r));}
}
const post=(url,body,extra={})=>fetch(url+'/api/strategy',{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify(body)});
test('missing key falls back; malformed histories and cross-site requests are rejected',()=>withServer({apiKey:''},async url=>{
  assert.equal((await (await post(url,{history:['attack']})).json()).source,'local');
  assert.equal((await post(url,{history:['invented']})).status,400);
  assert.equal((await post(url,{history:[]},{Origin:'https://evil.example'})).status,403);
  assert.equal((await post(url,{history:Array(25).fill('attack')})).status,400);
  assert.equal((await post(url,{history:[]},{Host:'evil.example',Origin:'http://evil.example'})).status,403);
}));
test('model result is validated; API key stays in server-to-provider request',()=>withServer({apiKey:'test-secret',fetchImpl:async(_url,init)=>{
  assert.equal(init.headers.Authorization,'Bearer test-secret');
  return Response.json({choices:[{message:{content:'{"action":"dodge"}'}}]});
}},async url=>{
  const result=await(await post(url,{history:['attack']})).json();assert.deepEqual(result,{source:'model',action:'dodge'});assert.ok(!JSON.stringify(result).includes('test-secret'));
}));
test('provider failure and malformed model output fall back',async()=>{
  for(const fetchImpl of [async()=>{throw Error('network');},async()=>Response.json({choices:[{message:{content:'{"action":"cheat"}'}}]})]) {
    await withServer({apiKey:'test',fetchImpl},async url=>assert.equal((await(await post(url,{history:[]})).json()).source,'local'));
  }
});
