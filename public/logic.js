export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const words = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twenty:20,thirty:30,forty:40,fifty:50,hundred:100,thousand:1000,ek:1,do:2,teen:3,chaar:4,char:4,paanch:5,cheh:6,che:6,saat:7,aath:8,nau:9,das:10,bees:20,tees:30,pachaas:50,sau:100,hazaar:1000,एक:1,दो:2,तीन:3,चार:4,पांच:5,पाँच:5,छह:6,सात:7,आठ:8,नौ:9,दस:10,सौ:100,हजार:1000,हज़ार:1000};
const payment = /advance|paid|payment|received|mila|mile|diya|diye|jama|मिला|मिले|दिया|दिये|एडवांस|भुगतान/i;
const work = /work|worked|shift|earned|wage|salary|kaam|kamaya|mazdoori|काम|कमाया|मजदूरी|दिहाड़ी/i;
const question = /how much|balance|owed|baaki|baki|kitna|कितना|बाकी|हिसाब/i;
const todayISO = (d=new Date()) => new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
export function parseSpeech(input, today=new Date()) {
  const raw = input.trim(); if (!raw) return {intent:'empty'};
  if (question.test(raw) && !work.test(raw) && !payment.test(raw)) return {intent:'balance'};
  let normalized = raw.toLowerCase().replace(/₹|rs\.?|rupees?|rupaye|rupiya|रुपये|रुपया/gi,' ');
  const items = [];
  for (const m of normalized.matchAll(/\b\d[\d,]*(?:\.\d+)?\b/g)) items.push({value:Number(m[0].replaceAll(',','')),index:m.index});
  const tokens = [...normalized.matchAll(/[\p{L}]+/gu)];
  for (let i=0;i<tokens.length;i++) {
    const w=tokens[i][0]; if (!(w in words)) continue;
    let value=words[w], end=i;
    if (i+1<tokens.length && words[tokens[i+1][0]]>=100) { value*=words[tokens[i+1][0]]; end=i+1; }
    if (end+1<tokens.length && words[tokens[end+1][0]]<100) { value+=words[tokens[end+1][0]]; end++; }
    items.push({value,index:tokens[i].index}); i=end;
  }
  items.sort((a,b)=>a.index-b.index);
  const date = /yesterday|kal\b|कल/.test(normalized) ? todayISO(new Date(today.getTime()-86400000)) : todayISO(today);
  const hasWork=work.test(raw), hasPayment=payment.test(raw);
  if (!hasWork && !hasPayment) return {intent:'unclear',raw};
  const labelAt=index=>{
    const left=normalized.slice(Math.max(0,index-35),index);
    const right=normalized.slice(index,index+35);
    if (payment.test(left.slice(-20)) || payment.test(right.slice(0,18))) return 'payment';
    if (work.test(left.slice(-20)) || work.test(right.slice(0,18))) return 'work';
    return null;
  };
  const tagged=items.map(x=>({...x,tag:labelAt(x.index)}));
  const amounts=tagged.filter(x=>x.value>0 && x.value<=10000000);
  if (!amounts.length) return {intent:'needs_amount',date,raw};
  if (amounts.length>2) return {intent:'unclear_amounts',date,raw};
  if (hasWork && hasPayment && amounts.length===1) return {intent:'unclear_amounts',date,raw};
  if (hasWork && hasPayment && amounts.length===2) {
    const a=amounts.find(x=>x.tag==='work'), b=amounts.find(x=>x.tag==='payment');
    if (!a || !b || a===b) return {intent:'unclear_amounts',date,raw};
    return {intent:'both',date,earned:a.value,received:b.value,raw};
  }
  if (amounts.length!==1) return {intent:'unclear_amounts',date,raw};
  return {intent:hasPayment?'payment':'work',date,amount:amounts[0].value,raw};
}
export function totals(entries) { return entries.reduce((a,e)=>{ a.earned += Number(e.earned||0); a.received += Number(e.received||0); a.owed=a.earned-a.received; return a; },{earned:0,received:0,owed:0}); }
export function statement(entries,from,to) { const selected=entries.filter(e=>e.date>=from&&e.date<=to).sort((a,b)=>a.date.localeCompare(b.date)); const t=totals(selected); return `BolHisaab — worker's personal record\nPeriod: ${from} to ${to}\n\n${selected.map(e=>`${e.date} | Earned ${money(e.earned)} | Received ${money(e.received)}${e.note?' | '+e.note:''}`).join('\n')||'No entries'}\n\nEarned: ${money(t.earned)}\nReceived: ${money(t.received)}\nBalance: ${money(t.owed)}\n\nThis is the worker's record; amounts have not been verified by the employer.`; }
