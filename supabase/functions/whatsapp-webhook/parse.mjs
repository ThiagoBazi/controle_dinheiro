export const cats=['Alimentação','Transporte','Casa','Lazer','Saúde','Compras','Outros']
const rules=[/mercado|almo[cç]o|pizza|lanche|janta|comida|restaurante/i,/gasolina|combustível|uber|ônibus|diesel|etanol/i,/aluguel|internet|luz|água/i,/cinema|festa/i,/farmácia|médico/i,/roupa|tênis/i]
export async function parse(raw,ai){
 const s=raw.trim().replace(/[.!?]+$/,'').trim()
 const help={op:'help'}
 if(/^vincular$/i.test(s))return {op:'link'}
 if(/^desvincular$/i.test(s))return {op:'unlink'}
 if(/^(saldo|quanto (ainda )?posso gastar|qual (é )?(o )?meu saldo)$/i.test(s))return {op:'balance'}
 if(raw.includes('?')||s.length>160||/\b(não|nao|se|ontem|estornar|cancelar|apagar|acho|talvez|vou|parcelas|exemplo|corrigir|paguei a conta)\b/i.test(s)||/[<>+\-]/.test(s))return help
 const nums=s.match(/\d+(?:[,.]\d+)*/g)||[]
 if(nums.length!==1||!/^\d{1,7}([,.]\d{1,2})?$/.test(nums[0]))return help
 const amount=Number(nums[0].replace(',','.'))
 if(!amount)return help
 const match=s.match(/^(gastei|coloquei|paguei|comprei|abasteci|recebi|ganhei|a pagar|tenho (que|q) pagar|preciso pagar|despesa|entrada)\s+/i)
 let descr=s.replace(match?.[0]||'','').replace(/(r\$\s*)?\d+([,.]\d+)?\s*(reais|real|pila[s]?)?/i,' ').trim().replace(/^(com|no|na|em|de|do|da|por|para)\s+/i,'').replace(/\s+(hoje|por|de)$/i,'').trim()
 if(!descr||descr.length>80||/^(de|em|no|na|hoje)$/i.test(descr))return help
 let op=match?(/pagar/i.test(match[0])?'pending':/recebi|ganhei|entrada/i.test(match[0])?'income':'expense'):null
 let cat=cats[rules.findIndex(r=>r.test(descr))]||'Outros'
 if(ai){
  const result=await ai(s)
  if(!['expense','pending','income'].includes(result.op)||op&&result.op!==op)return help
  op=result.op
  if(cats.includes(result.cat))cat=result.cat
  if(typeof result.descr==='string'&&/^[\p{L} .&]{2,60}$/u.test(result.descr)&&s.toLowerCase().includes(result.descr.toLowerCase()))descr=result.descr
 }
 if(!op)return help
 return {op,descr:descr[0].toUpperCase()+descr.slice(1),amount,cat}
}
