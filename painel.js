const el=id=>document.getElementById(id),esc=escapeHtml,uid=()=>session.user.id
const categories=['Alimentação','Transporte','Casa','Lazer','Saúde','Compras','Outros','Conta paga']
const rows=k=>plans.filter(p=>p.kind===k),mine=k=>rows(k).filter(p=>p.user_id===uid()),findPlan=id=>plans.find(p=>p.id===id)
const sum=(a,f)=>a.reduce((t,x)=>t+Number(f(x)),0), cash=c=>money(c/100),pad=n=>String(n).padStart(2,'0')
const dateKey=(d=new Date())=>monthKey(d)+'-'+pad(d.getDate()), br=d=>d.split('-').reverse().join('/')
function plus(d,n,day){
 const [y,m,a]=d.split('-').map(Number),end=new Date(y,m+n,0)
 return monthKey(end)+'-'+pad(Math.min(day||a||1,end.getDate()))
}
let cursor=monthKey(),hiddenValues=false
const nativeMoney=money
money=v=>hiddenValues?'••••':nativeMoney(v)
function maskSwitch(){hiddenValues=!hiddenValues;document.querySelector('.mask').textContent=hiddenValues?'Mostrar valores':'Ocultar valores';renderAll()}
function themeSwitch(){localStorage.ndTheme=document.body.classList.toggle('dark')?'dark':'light'}
document.body.classList.toggle('dark',localStorage.ndTheme==='dark')
const btn=(text,fn)=>`<button type="button" class="mini" onclick="${fn}">${text}</button>`
const box=(title,content)=>`<article class="card block"><h2>${title}</h2>${content}</article>`
const line=(name,value,detail='',actions='')=>`<div class="pair"><div><b>${esc(name)}</b><small>${esc(detail)}</small></div><div><strong>${value}</strong>${actions}</div></div>`
const meter=(n,max,warn=false)=>`<div class="track"><i style="width:${Math.min(100,100*n/max)}%;background:${warn&&n>=max?'#d14a54':warn&&n>=max*.8?'#db922f':'#13a58c'}"></i></div>`
const field=(title,key,type='text',props='')=>`<label class="field">${title}<input required name="${key}" type="${type}" maxlength="70" ${props}></label>`
const amount=(title='Valor em reais')=>field(title,'amount','number','step=".01" min=".01" max="99999999" inputmode="decimal"')
const catSelect=()=>'<label class="field">Categoria<select name="cat">'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></label>'
const when=(label='Vencimento')=>field(label,'date','date','value="'+dateKey()+'"')
function form(title,html,fn){
 openModal(title,'<form id="ndForm">'+html+'<button class="btn primary">Salvar</button></form>')
 el('ndForm').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('.primary');if(b.disabled)return
  b.disabled=true
  try{
   const a=Object.fromEntries(new FormData(f));if(a.name!==undefined&&!(a.name=a.name.trim()))throw Error('Informe o nome.')
   a.cents=Math.round(Number(a.amount)*100)
   await fn(a);closeModal();if(loadingCloud)await loadingCloud;await loadCloud()
  }catch(err){alert(err.message)}finally{b.disabled=false}
 }
}
async function write(q){const {error}=await q;if(error)throw Error(error.code==='23505'?'Esse registro já existe. Atualize os dados.':error.message)}
const table=()=>sb.from('nd_plan'),house=()=>household.id
function add(kind,info,shared=false){
 return write(table().insert({household_id:house(),kind,info,shared}))
}
function removePlan(id){
 const p=findPlan(id)
 if(rows('deposit').some(d=>d.info.goal===id)||rows('bill').some(d=>d.info.card===id))return alert('Há registros vinculados. Remova-os primeiro.')
 if(confirm('Excluir este registro? As parcelas já pagas continuam no histórico.'))action(async()=>{closeModal();await write(table().delete().eq('id',id));await loadCloud()})
}
const del=p=>p.user_id===uid()?btn('Excluir',`removePlan('${p.id}')`):''
function privateRows(){
 return rows('private').filter(p=>viewMode===p.user_id).map(p=>({...p.info,id:p.id,created_at:p.created_at,value:p.info.cents/100,category:p.info.cat,owner_user_id:p.user_id,private:true}))
}
function privateItem(x){return line(x.name,money(x.value),'Privado · '+x.category,del(findPlan(x.id)))}
const standard=x=>({household_id:house(),author_id:uid(),author_name:myName(),owner_scope:'member',owner_user_id:uid(),month:monthKey(),...x})
function expenseForm(){
 form('Novo gasto',field('Descrição','name')+amount()+catSelect()+`<label class="field">Divisão<select name="scope"><option value="me">Minha conta · visível no espaço</option>${ready?'<option value="private">Privado · só no meu painel</option>':''}${ready&&members.length===2?'<option value="half">Casal · metade para cada</option><option value="ratio">Casal · proporcional aos salários</option>':''}</select></label><p>Nos gastos do casal, você registra o que pagou. Gastos privados ficam fora do total conjunto e do WhatsApp.</p>`,async a=>{
 const {name,cat,cents}=a
 if(a.scope==='private')return add('private',{name,cat,cents,month:monthKey()})
 const x=standard({name,category:cat,value:cents/100})
 if(['half','ratio'].includes(a.scope)){
 const other=members.find(m=>m.user_id!==uid()).user_id
 let ratio=.5
 if(a.scope==='ratio'){
 const l=salaryFor(uid()),r=salaryFor(other)
 if(!l||!r)throw Error('Definam os dois salários do mês primeiro.')
 ratio=l/(l+r)
 }
 const mine=Math.round(cents*ratio)
 Object.assign(x,{owner_scope:'shared',owner_user_id:null,nd_split:{[uid()]:mine,[other]:cents-mine}})
 }
 await write(sb.from('expenses').insert(x))
 })
}
openExpense=expenseForm
const prevEdit=editExpense
editExpense=id=>data.expenses.find(x=>x.id===id)?.nd_split?alert('Para mudar a divisão, exclua e registre o gasto novamente.'):prevEdit(id)
function newCard(){
 form('Novo cartão',field('Apelido do cartão · sem número','name')+amount('Limite em reais')+field('Dia de fechamento','close','number','min="1" max="31"')+field('Dia do vencimento','due','number','min="1" max="31"'),a=>add('card',{name:a.name,cents:a.cents,close:+a.close,due:+a.due}))
}
function schedule(id=''){
 const c=findPlan(id)?.info
 form(c?'Compra no cartão':'Agendar conta',field('Descrição','name')+amount(c?'Total da compra':'Valor de cada cobrança')+catSelect()+when(c?'Data da compra':'Primeiro vencimento')+field(c?'Número de parcelas':'Meses consecutivos','count','number','min="1" max="120" value="'+(c?1:12)+'"')+(c?'<p>Compras no dia do fechamento entram no próximo ciclo.</p>':'<p>Use 1 para uma conta única. As próximas cobranças aparecem automaticamente.</p>'),a=>{
 const count=+a.count
 let date=a.date
 if(c){
 if(a.date>dateKey()||a.cents<count)throw Error('Confira a data e o número de parcelas.')
 if(a.cents>available(id))throw Error('Compra acima do limite disponível.')
 const offset=Number(date>=plus(date,0,c.close))+Number(c.due<=c.close)
 date=plus(date,offset,c.due)
 }
 return add('bill',{card:id,name:a.name,cat:a.cat,date,count,cents:a.cents,day:c?.due||Number(date.slice(-2)),purchase:a.date})
 })
}
function dues(){
 const paid=new Set(data.expenses.filter(x=>x.author_id===uid()).map(x=>x.nd_ref))
 return mine('bill').flatMap(p=>{
 const a=p.info,n=+a.count
 return Array.from({length:n},(_,i)=>({id:p.id,ref:p.id+':'+i,date:plus(a.date,i,a.day),card:a.card,name:a.name+(n>1?' · '+(i+1)+'/'+n:''),cat:a.cat,cents:a.card?Math.floor(a.cents/n)+Number(i<a.cents%n):a.cents}))
 }).filter(x=>!paid.has(x.ref)).sort((a,b)=>a.date.localeCompare(b.date))
}
function available(id){return findPlan(id).info.cents-sum(dues().filter(x=>x.card===id),x=>x.cents)}
async function settleBill(ref){
 const x=dues().find(d=>d.ref===ref)
 if(!x||!confirm('Registrar '+cash(x.cents)+' como gasto pago neste mês?'))return
 await action(async()=>{await write(sb.from('expenses').insert(standard({name:x.name,value:x.cents/100,category:x.cat,nd_ref:ref})));await loadCloud()})
}
function newGoal(){
 form('Nova meta do casal',field('Nome da meta','name')+amount('Quanto querem juntar?')+when('Prazo')+'<p>Todos no espaço podem ver a meta e as contribuições. A meta acompanha valores já guardados, sem descontá-los do saldo.</p>',a=>add('goal',{name:a.name,cents:a.cents,date:a.date},true))
}
function deposit(id){form('Quanto você guardou?',amount(),a=>add('deposit',{goal:id,cents:a.cents},true))}
function budget(){
 form('Limite mensal',catSelect()+amount()+'<p>Vale para sua parte dos gastos. Salvar substitui o limite dessa categoria.</p>',a=>{
 const p=mine('limit').find(x=>x.info.cat===a.cat),info={cat:a.cat,cents:a.cents}
 return p?write(table().update({info}).eq('id',p.id)):add('limit',info)
 })
}
function profile(){
 topMenu.open=false
 if(!ready)return alert('Ative o planejamento primeiro.')
 form('Foto de perfil','<label class="field">Visível no espaço<input type="file" name="photo" accept="image/*" required></label>'+mine('avatar').map(del).join(''),async a=>{
 const img=await createImageBitmap(a.photo),canvas=document.createElement('canvas'),size=Math.min(img.width,img.height)
 canvas.width=canvas.height=160
 canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,160,160)
 const info={src:canvas.toDataURL('image/jpeg',.82)},p=mine('avatar')[0]
 return p?write(table().update({info}).eq('id',p.id)):add('avatar',info,true)
 })
}
const ownDues=()=>dues().filter(x=>x.date.slice(0,7)<=monthKey())
function goalPanel(){
 return rows('goal').map(p=>{
 const d=rows('deposit').filter(x=>x.info.goal===p.id),v=sum(d,x=>x.info.cents)
 return line(p.info.name,cash(v),br(p.info.date)+' · meta de '+cash(p.info.cents),del(p))+meter(v,p.info.cents)+btn('＋ Guardar',`deposit('${p.id}')`)+d.map(x=>line(memberName(x.user_id),cash(x.info.cents),'',del(x))).join('')
 }).join('')||'<p>Planejem uma viagem ou uma reserva de emergência.</p>'
}
function budgetPanel(){
 return mine('limit').map(p=>{
 const a=p.info,n=Math.round(sum(ledger().filter(x=>x.month===monthKey()&&x.category===a.cat),x=>itemShare(x,uid()))*100),r=Math.round(100*n/a.cents)
 return line(a.cat,hiddenValues?'•••':r+'%',cash(n)+' de '+cash(a.cents)+(r>=100?' · limite atingido':r>=80?' · atenção':''),del(p))+meter(n,a.cents,true)
 }).join('')||'<p>Defina quanto pretende gastar em cada categoria.</p>'
}
function couple(){
 if(members.length!==2)return '<p>Compartilhe o convite pelo menu para formar um casal.</p>'
 const other=members.find(m=>m.user_id!==uid()).user_id
 const shared=currentExpenses().filter(x=>x.nd_split)
 let net=sum(shared,x=>x.author_id===uid()?x.nd_split[other]||0:-(x.nd_split[uid()]||0))
 const payments=rows('settle').filter(x=>x.info.month===monthKey())
 net+=sum(payments,x=>x.info.cents*(x.user_id===uid()?1:-1))
 return line(net>0?'Você recebe':net<0?'Você deve':'Tudo em dia',cash(Math.abs(net)),'Só gastos com divisão deste mês')+(net<0?btn('Confirmar repasse',`repay(${-net})`):'')+shared.map(x=>line(x.name,money(x.value),'Pago por '+memberName(x.author_id)+' · sua parte '+money(itemShare(x,uid())))).join('')+payments.map(x=>line('Repasse de '+memberName(x.user_id),cash(x.info.cents),'',del(x))).join('')
}
function repay(cents){if(confirm('Você já transferiu '+cash(cents)+'? Isto só registra o acerto.'))action(async()=>{await add('settle',{month:monthKey(),cents},true);await loadCloud()})}
function agenda(){
 const all=dues(),list=all.filter(x=>x.date.startsWith(cursor)),late=all.filter(x=>x.date<monthKey()+'-01')
 const show=x=>line(x.name,cash(x.cents),br(x.date)+(x.card?' · '+findPlan(x.card)?.info.name:'')+(x.date<dateKey()?' · vencida':''),btn('Pagar',`settleBill('${x.ref}')`))
 return '<div class="turn">'+btn('‹ Anterior','turn(-1)')+esc(monthLongLabel(cursor))+btn('Próximo ›','turn(1)')+'</div>'+line('Em aberto',cash(sum(list,x=>x.cents)),list.length+' vencimento(s)')+calendarGrid(list)+list.map(show).join('')+(cursor===monthKey()&&late.length?'<h3>Meses anteriores</h3>'+late.map(show).join(''):'')
}
function turn(n){cursor=plus(cursor,n).slice(0,7);el('agenda').innerHTML=agenda();el('cards').innerHTML=cardPanel()}
function cardPanel(){
 return mine('card').map(p=>{
 const a=p.info,n=available(p.id),bills=dues().filter(x=>x.card===p.id&&x.date.startsWith(cursor))
 return '<div class="plastic">'+line(a.name,cash(n),'Livre de '+cash(a.cents)+' · fecha dia '+a.close+' · vence dia '+a.due)+meter(a.cents-n,a.cents)+line('Fatura aberta',cash(sum(bills,x=>x.cents)),monthLongLabel(cursor))+btn('＋ Compra',`schedule('${p.id}')`)+del(p)+'</div>'
 }).join('')||'<p>Controle o limite e as faturas sem informar dados bancários.</p>'
}
function planPanel(){
 if(!ready)return box('Planejamento indisponível','<p>Verifique a conexão e a instalação de ATIVAR_V15.sql. Os lançamentos básicos continuam disponíveis.</p>')
 return '<p>Cartões, agenda e limites são pessoais. Metas e acertos são compartilhados. Ao pagar, a despesa entra no espaço.</p><div class="columns"><div>'+
 box('Minha agenda',btn('＋ Agendar conta','schedule()')+'<div id="agenda">'+agenda()+'</div>')+
 box('Meus cartões',btn('＋ Cartão','newCard()')+'<div id="cards">'+cardPanel()+'</div>')+
 box('Programações',mine('bill').map(p=>line(p.info.name,cash(p.info.cents),p.info.count+(p.info.card?' parcelas · total':' meses · por mês'),del(p))).join('')||'<p>Suas compras e contas agendadas aparecerão aqui.</p>')+'</div><div>'+
 box('Metas em conjunto',btn('＋ Meta','newGoal()')+goalPanel())+
 box('Limites por categoria',btn('＋ Definir limite','budget()')+budgetPanel())+
 box('Acertos do casal',couple())+'</div></div>'
}
function metrics(){
 const t=totals(),now=new Date(),days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),own=viewMode===uid()
 const scheduled=own?sum(ownDues(),x=>x.cents)/100:0,free=t.free-scheduled
 const day=own?Number(localStorage.getItem('nd-day-'+uid())):0
 const next=day?plus(dateKey(),Number(plus(dateKey(),0,day)<=dateKey()),day):plus(dateKey(),1,1)
 const delta=Math.round((Date.parse(next)-Date.parse(dateKey()))/86400000)
 const reserve=day?sum(dues().filter(x=>x.date<next&&x.date.slice(0,7)>monthKey()),x=>x.cents)/100:0
 const before=sum(chartExpensesForMonth(plus(monthKey(),-1).slice(0,7)),x=>x.chart_value)
 return {...t,scheduled,free,before,day,next,daily:Math.max(0,free-reserve)/delta,forecast:free-t.spent*(days-now.getDate())/now.getDate()}
}
function dashboard(){
 const t=metrics()
 remaining.textContent=money(t.free);pending.textContent=money(t.pending+t.scheduled)
 heroKicker.textContent=viewMode===uid()?'Após pendências e agenda até o fim do mês':'Após pendências · sem agendas e gastos privados'
 el('today').innerHTML='<div class="tiles">'+[['Livre por dia',money(t.daily),t.day?'Até receber em '+br(t.next):'Até o fim do mês'],['Previsão de saldo',money(t.forecast),'Mantendo a média diária de gastos'],['Gastos do mês anterior',money(t.before),'Mês completo']].map(a=>'<div><small>'+a[0]+'</small><strong>'+a[1]+'</strong><small>'+a[2]+'</small></div>').join('')+'</div>'
 if(viewMode===uid())el('today').insertAdjacentHTML('beforeend','<div class="payday">'+btn(t.day?'Alterar dia de pagamento':'Definir dia do salário','payday()')+btn('Meu salário','openSalary()')+'</div>')
 sFree.textContent=money(t.free);sumFreeLabel.textContent='Disponível'
 const next=ownDues()[0]
 if(viewMode===uid()&&next)el('today').innerHTML+=box('Próximo pagamento',line(next.name,cash(next.cents),br(next.date)+(next.date<dateKey()?' · em atraso':''),btn('Ver agenda','goPlan()')))
 if(viewMode===uid()&&mine('limit').length)el('today').innerHTML+=box('Orçamento do mês',budgetPanel())
 el('plano').innerHTML=planPanel()
 if(el('ajuda').dataset.owner!==uid()+viewMode||hiddenValues){
 el('ajuda').innerHTML=assistantPanel();el('ajuda').dataset.owner=uid()+viewMode
 }
 document.querySelectorAll('.person-tab').forEach((b,i)=>{
 const src=rows('avatar').find(p=>p.user_id===members[i]?.user_id)?.info.src
 if(/^data:image\/jpeg;base64,/.test(src)){const pic=new Image();pic.src=src;pic.alt='';b.prepend(pic)}
 })
 el('planned').innerHTML=ready&&viewMode===uid()?box('Minha agenda',btn('Abrir planos','goPlan()')+ownDues().map(x=>line(x.name,cash(x.cents),br(x.date),btn('Pagar',`settleBill('${x.ref}')`))).join('')):''
 filterRows()
}
function goPlan(){document.querySelectorAll('.nav button')[5].click();window.scrollTo(0,0)}
el('contas').insertAdjacentHTML('afterbegin','<div id="planned"></div>')
el('gastos').insertAdjacentHTML('afterbegin',box('Extrato','<div class="filters"><input id="term" placeholder="Buscar lançamento" aria-label="Buscar"><select id="period" aria-label="Mês">'+sixMonths().reverse().map(m=>'<option value="'+m+'">'+monthLongLabel(m)+'</option>').join('')+'</select><select id="category" aria-label="Categoria"><option value="">Categorias</option>'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></div><div id="sub"></div>'+btn('Baixar CSV','downloadCSV()')+'<div id="entries"></div>'))
for(const id of ['term','period','category'])el(id).oninput=filterRows
function filterRows(){
 const m=el('period').value,q=el('term').value.trim().toLowerCase(),cat=el('category').value
 const match=x=>x.name.toLowerCase().includes(q)
 const costs=ledger().filter(x=>x.month===m&&(viewMode==='shared'||isShared(x)||x.owner_user_id===viewMode)&&(!cat||x.category===cat)&&match(x)).reverse()
 const inc=cat?[]:data.incomes.concat(data.settings.map(x=>({...x,name:'Salário',value:x.salary}))).filter(x=>x.month===m&&x.value&&(viewMode==='shared'||x.user_id===viewMode)&&match(x))
 el('entries').innerHTML=inc.map(x=>line(x.name,money(x.value),memberName(x.user_id))).join('')
 el('sub').innerHTML=line('Entradas filtradas',money(sum(inc,x=>x.value)))
 expenseTitle.textContent='Gastos · '+money(sum(costs,expenseValueForView))
 expenseList.innerHTML=costs.map(itemExpense).join('')||'<p>Nenhum gasto encontrado.</p>'
 return [...inc.map(x=>[m,x.name,'Entrada',x.value]),...costs.map(x=>[m,x.name,x.category,-expenseValueForView(x)])]
}
function downloadCSV(){
 if(hiddenValues)return alert('Mostre os valores para exportar.')
 const csv=[['Mês','Descrição','Categoria','Valor'],...filterRows()].map(r=>r.map(x=>'"'+(typeof x==='number'?x.toFixed(2).replace('.',','):String(x).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""'))+'"').join(';')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='extrato-'+el('period').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function assistantPanel(){
 return box('Consulte suas finanças',`<p>Visão de ${esc(viewName())} · mês atual. As consultas não alteram o saldo.</p>
 <div class="tags">${['Onde gastei mais?','Quanto gastei com gasolina?','Qual meu saldo?','Quanto posso gastar por dia?','Compare com o mês anterior'].map(q=>btn(q,'ask(this.textContent)')).join('')}</div>
 <form onsubmit="event.preventDefault();ask(el('question').value)"><input id="question" required maxlength="150" placeholder="Posso gastar 150 reais?" aria-label="Pergunta">
 <label class="opt"><input id="useAI" type="checkbox"> Usar IA para interpretar a pergunta</label><small>Opcional. Apenas o texto digitado será enviado à OpenAI. Evite informações pessoais. Consome créditos da API.</small>
 <button class="btn primary">Consultar</button></form><p role="status" id="answer"></p>`)
}
async function ask(q) {
  const node = el('answer');

  if (hiddenValues) {
    node.textContent = 'Mostre os valores para consultar.';
    return;
  }

  el('question').value = q;

  const t = metrics();
  const s = q.toLowerCase();
  const num = s.match(/\d+(?:[.,]\d+)?/);
  const v = Number(num?.[0].replace(',', '.') || 0);

  let type =
    /compar|anterior/.test(s) ? 'compare' :
    /por dia|diário/.test(s) ? 'daily' :
    /saldo|sobrou/.test(s) ? 'balance' :
    /mais|maior/.test(s) ? 'top' :
    /pagar|pendente/.test(s) ? 'pending' :
    /posso|comprar/.test(s) && v ? 'buy' :
    /economizar|juntar/.test(s) && v ? 'save' :
    'search';

  let term = s
    .split(/ com | em | de /)
    .pop()
    .replace(/[?.!]/g, '')
    .trim();

  if (el('useAI').checked) {
    node.textContent = 'Interpretando sua pergunta...';

    try {
      const r = await sb.functions.invoke(
        'super-processor',
        {
          body: { q }
        }
      );

      if (r.error || !r.data?.type) {
        throw r.error || new Error();
      }

      type = r.data.type;
      term = String(r.data.term || '');

    } catch (error) {
      const status = error?.context?.status;

      node.textContent =
        'IA indisponível' +
        (status ? ' (HTTP ' + status + ')' : '') +
        '. Confira os logs de super-processor ou desmarque a opção para consultar localmente.';

      return;
    }
  }

  const clean = x =>
    x.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const ex = filteredExpenses();

  const match = ex.filter(x =>
    clean(x.name + ' ' + x.category)
      .includes(clean(term))
  );

  const top = categories
    .map(c => [
      c,
      sum(
        ex.filter(x => x.category === c),
        expenseValueForView
      )
    ])
    .sort((a, b) => b[1] - a[1])[0];

  const answer = {

    compare:
      'Gastos até hoje: ' +
      money(t.spent) +
      '. Mês anterior completo: ' +
      money(t.before) + '.',

    balance:
      'Disponível após as contas: ' +
      money(t.free),

    daily:
      money(t.daily) +
      ' por dia até ' +
      br(t.next) + '.',

    pending:
      'Ainda a pagar: ' +
      money(t.pending + t.scheduled),

    top:
      top[1]
        ? top[0] +
          ' lidera os gastos com ' +
          money(top[1])
        : 'Sem gastos nas categorias do mês.',

    buy:
      v
        ? 'Depois dessa compra, o saldo livre ficaria em ' +
          money(t.free - v)
        : 'Informe o valor da compra.',

    save:
      v && t.daily
        ? 'Guardando todo o saldo livre atual por mês, seriam ' +
          Math.ceil(v / t.free) +
          ' meses.'
        : 'Informe uma meta e confira se há saldo disponível.',

    search:
      match.length
        ? match.length +
          ' lançamento(s) · ' +
          money(sum(match, expenseValueForView))
        : 'Nenhum gasto encontrado. Tente uma categoria ou descrição.'

  };

  node.textContent =
    answer[type] ||
    'Tente uma das perguntas acima.';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()})

function calendarGrid(list){
 const [year,month]=cursor.split('-').map(Number)
 const skip=new Date(year,month-1,1).getDay(),n=new Date(year,month,0).getDate()
 let html='<div class="cal">'+'DSTQQSS'.split('').map(c=>'<small>'+c+'</small>').join('')+'<span></span>'.repeat(skip)
 for(let d=1;d<=n;d++){
  const date=cursor+'-'+pad(d),items=list.filter(x=>x.date===date)
  html+=items.length?'<button class="'+(date<dateKey()?'late':'due')+'" onclick="dayInfo(this.value)" value="'+date+'" aria-label="'+br(date)+' com vencimentos">'+d+'</button>':'<span class="'+(date===dateKey()?'now':'')+'">'+d+'</span>'
 }
 return html+'</div>'
}
function dayInfo(date){
 openModal(br(date),dues().filter(x=>x.date===date).map(x=>line(x.name,cash(x.cents),x.cat)).join(''))
}
function payday(){
 form('Dia do salário',field('Dia do mês · use 0 para desativar','day','number','min="0" max="31" value="'+Number(localStorage.getItem('nd-day-'+uid()))+'"')+'<p>Preferência deste aparelho. O valor diário divide o saldo livre pelos dias até o próximo pagamento. Reserva também parcelas do mês seguinte que vencem antes da data.</p>',a=>localStorage.setItem('nd-day-'+uid(),a.day))
}
