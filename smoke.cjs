const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']})
try{
const p=await b.newPage({viewport:{width:380,height:830}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{console.log(d.message());d.accept()})
await p.route('https://**',r=>r.fulfill({contentType:'application/javascript',body:'window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>({data:{}})}})}'}))
await p.addInitScript(()=>window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>({data:{}})}})})
await p.goto('file://'+process.cwd()+'/index.html')
await p.evaluate(()=>{
session={user:{id:'a'}};members=[{user_id:'a',display_name:'Thiago'},{user_id:'b',display_name:'Júlia'}];me=members[0];household={id:'c'};viewMode='a';ready=true;sharedLabel.textContent='Nosso Dinheiro · 2 pessoas';setSync('Atualizado agora')
data.settings=[{user_id:'a',month:monthKey(),salary:4000}]
data.expenses=[{id:'e',name:'Mercado',category:'Compras',value:35,month:monthKey(),owner_user_id:'a',created_at:new Date()}]
sb.from=table=>({insert:r=>{if(table==='nd_plan')plans.push({...r,user_id:'a',id:crypto.randomUUID()});else data.expenses.push(r);return {}}})
loadCloud=async()=>renderAll()
authScreen.classList.add('hidden');renderAll()
})
await p.waitForTimeout(300);await p.screenshot({path:'/tmp/ui.png'})
console.log(await p.evaluate(()=>[document.body.scrollWidth,remaining.textContent]))
await p.evaluate(()=>{goPlan();newCard()})
async function save(data){await p.evaluate(d=>{for(const [k,v] of Object.entries(d))el('ndForm').elements[k].value=v;el('ndForm').requestSubmit()},data);await p.waitForTimeout(80)}
await save({name:'Visa',amount:'2000',close:20,due:5})
await p.evaluate(()=>schedule(plans[0].id))
await save({name:'Curso',amount:'100',count:3})
if(await p.evaluate(()=>sum(dues(),x=>x.cents))!==10000)throw Error('Parcelas')
await p.evaluate(()=>openExpense())
await save({name:'Café',amount:'42.33',scope:'half'})
console.log(await p.evaluate(()=>[metrics(),data.expenses.at(-1)]))
await p.evaluate(async()=>{
 if(metrics().spent!==56.17)throw Error('Divisão')
 await add('private',{name:'Teste',cents:100,month:monthKey(),cat:'Casa'})
 if(metrics().spent!==57.17)throw Error('Privado')
 selectView('shared')
 if(metrics().spent!==77.33)throw Error('Total compartilhado')
 selectView('a')
 await add('limit',{cat:'Casa',cents:100})
 await add('goal',{cents:100,name:'Viagem',date:dateKey() },true)
 await add('bill',{name:'Luz',cat:'Casa',date:dateKey(),count:1,cents:1234})
 renderAll()
 const free=metrics().free
 await settleBill(ownDues()[0].ref)
 if(Math.abs(metrics().free-free)>.001||ownDues().length)throw Error('Pagamento duplicado')
 await ask('Qual meu saldo?')
 if(!el('answer').textContent.includes('Disponível'))throw Error('Consulta')
 goPlan();themeSwitch()
})
await p.waitForTimeout(300);await p.screenshot({path:'/tmp/pl.png'})
for(const width of [340,1280]){
await p.setViewportSize({width,height:840})
for(let i=0;i<6;i++)console.log(await p.evaluate(i=>{document.querySelectorAll('.nav button')[i].click();return [i,document.documentElement.scrollWidth]},i))
}
if(errors.length)throw Error(errors.join(' '));console.log('OK')
}finally{await b.close()}
})()
