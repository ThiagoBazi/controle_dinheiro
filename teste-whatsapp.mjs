import {parse} from './supabase/functions/whatsapp-webhook/parse.mjs'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {readFileSync} from 'node:fs'
for(const [,script] of readFileSync('index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script)
assert.deepEqual(await parse('Coloquei 50 reais de gasolina hoje.'),{op:'expense',amount:50,descr:'Gasolina',cat:'Transporte'})
for(const [s,op] of Object.entries({'Saldo':'balance','A pagar 90 de internet':'pending','Recebi 300 de serviço':'income','Gastei 10 e 20':'help','Gastei -10 em almoço':'help','VINCULAR':'link','desvincular':'unlink','Gastei 0 reais':'help','Gastei 20?':'help'}))assert.equal((await parse(s)).op,op)
assert.equal((await parse('Gastei R$ 12,30 no mercado')).amount,12.3)
assert.equal((await parse('Foram 20 no ônibus',async()=>({op:'expense',cat:'Transporte',descr:'ônibus'}))).amount,20)
let serve
const cfg={WA_PHONE_ID:'100',WA_ALLOWED:'123',WA_VERIFY_TOKEN:'verify',META_APP_SECRET:'secret'}
globalThis.Deno={env:{get:k=>cfg[k]},serve:f=>serve=f}
const calls=[]
globalThis.fetch=async(url,options)=>{
 const obj=JSON.parse(options.body)
 calls.push(obj)
 return Response.json(obj.op==='check'?'yes':'OK')
}
await import('./supabase/functions/whatsapp-webhook/index.ts')
assert.equal(await (await serve(new Request('https://example.org/?hub.mode=subscribe&hub.verify_token=verify&hub.challenge=123'))).text(),'123')
const body=JSON.stringify({entry:[{changes:[{value:{metadata:{phone_number_id:'100'},messages:[{id:'1',from:'123',timestamp:'1797000000',text:{body:'Gastei 50 de gasolina'}}]}}]}]})
const send=s=>serve(new Request('https://example.org',{body,method:'POST',headers:{'x-hub-signature-256':s}}))
assert.equal((await send('invalid')).status,403)
const signature='sha256='+createHmac('sha256','secret').update(body).digest('hex')
assert.equal((await send(signature)).status,200)
assert.equal(calls[1].op,'expense')
assert.equal(calls[2].to,'123')
cfg.WA_ALLOWED='456'
await send(signature)
assert.equal(calls.length,3)
console.log('OK: scripts, interpretação e webhook simulado.')
