import { money, parseSpeech, totals, statement } from './logic.js';
const $=id=>document.getElementById(id);
const storageKey='bolhisaab-v1';
let entries=[]; try { const saved=JSON.parse(localStorage.getItem(storageKey)||'[]'); if(Array.isArray(saved)) entries=saved; } catch {}
let draft=null, editing=null, hindi=false, recognition=null;
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist(){localStorage.setItem(storageKey,JSON.stringify(entries));render();}
function say(message){$('status').textContent=message; if(!('speechSynthesis' in window))return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(message); u.lang=hindi?'hi-IN':'en-IN'; u.rate=.92; speechSynthesis.speak(u);}
function render(){const t=totals(entries); $('earned').textContent=money(t.earned);$('received').textContent=money(t.received);$('owed').textContent=money(t.owed); const box=$('entries');box.innerHTML=entries.length?entries.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(e=>`<div class="entry"><div class="entry-main"><strong>${esc(e.note|| (e.earned?'Work recorded':'Payment received'))}</strong><small>${esc(e.date)}</small></div><div><div class="entry-amount ${e.earned?'work':'payment'}">${e.earned?'+ '+money(e.earned):'- '+money(e.received)}</div><div class="entry-actions"><button data-edit="${e.id}">Edit</button><button data-delete="${e.id}">Delete</button></div></div></div>`).join(''):'<div class="empty">No entries yet.<br>Try a phrase or load sample entries.</div>';
  box.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editEntry(Number(b.dataset.edit)));
  box.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{if(confirm('Delete this entry? This changes your totals.')){entries=entries.filter(e=>e.id!==Number(b.dataset.delete));persist();say('Entry deleted. Balance updated.');}});
}
function showDraft(d){draft=d;$('review').classList.remove('hidden');const kind=d.intent==='both'?'Work and payment':d.intent==='payment'?'Payment':'Work';$('reviewMessage').textContent=`Heard: “${d.raw||'Manual edit'}”. Review ${kind.toLowerCase()} details before saving.`; $('reviewFields').innerHTML=`<label>Date<input id="draftDate" type="date" value="${esc(d.date||today())}"></label><label>Earned (₹)<input id="draftEarned" type="number" min="0" step="1" value="${d.earned??(d.intent==='work'?d.amount:0)??0}"></label><label>Received (₹)<input id="draftReceived" type="number" min="0" step="1" value="${d.received??(d.intent==='payment'?d.amount:0)??0}"></label><label>Note<input id="draftNote" maxlength="100" value="${esc(d.note||'')}"></label>`; $('review').scrollIntoView({behavior:'smooth',block:'nearest'});say(`Please confirm: ${money(d.earned??(d.intent==='work'?d.amount:0))} earned and ${money(d.received??(d.intent==='payment'?d.amount:0))} received.`);}
function process(raw){
  const command=raw.trim().toLowerCase();
  if(draft && /^(yes|save|confirm|haan|ha|हाँ|हां)$/.test(command)){$('saveBtn').click();return;}
  if(draft && /^(cancel|no|nahin|नहीं|रद्द)$/.test(command)){$('cancelBtn').click();return;}
  if(draft && /^(change|correct|badlo|बदलो)/.test(command)){
    const parsed=parseSpeech(raw);const amount=parsed.amount||parsed.earned||parsed.received||Number(raw.match(/\d+/)?.[0]);
    if(amount>0){const field=/advance|payment|received|mila|एडवांस|भुगतान/.test(command)?'draftReceived':'draftEarned';$(field).value=amount;say(`Changed to ${money(amount)}. Please confirm before saving.`);return;}
  }
  const p=parseSpeech(raw);
  if(p.intent==='balance'){const t=totals(entries);say(`You earned ${money(t.earned)}, received ${money(t.received)}, and are still owed ${money(t.owed)}.`);return;}
  if(p.intent==='empty'){say('Please speak or type a phrase.');return;}
  if(['unclear','needs_amount','unclear_amounts'].includes(p.intent)){draft={intent:'both',date:p.date||today(),earned:0,received:0,raw:p.raw};showDraft(draft);$('reviewMessage').textContent=p.intent==='unclear_amounts'?'I could not safely tell which amount was earned and which was received. Please enter the correct amounts.':'I could not identify a clear entry. Please correct the fields before saving.';return;}
  showDraft(p);
}
function editEntry(id){const e=entries.find(x=>x.id===id);if(!e)return;editing=id;showDraft({intent:'both',date:e.date,earned:e.earned,received:e.received,note:e.note,raw:'saved entry'});$('saveBtn').textContent='Save changes';}
$('interpretBtn').onclick=()=>process($('utterance').value);
$('utterance').onkeydown=e=>{if(e.key==='Enter')process(e.target.value)};
document.querySelectorAll('[data-phrase]').forEach(b=>b.onclick=()=>{$('utterance').value=b.dataset.phrase;process(b.dataset.phrase)});
$('saveBtn').onclick=()=>{const date=$('draftDate').value,earned=Number($('draftEarned').value),received=Number($('draftReceived').value),note=$('draftNote').value.trim();if(!date||!Number.isFinite(earned)||!Number.isFinite(received)||earned<0||received<0||(!earned&&!received)){say('Enter a date and at least one positive amount before saving.');return;}const e={id:editing||Date.now(),date,earned,received,note};if(editing)entries=entries.map(x=>x.id===editing?e:x);else entries.push(e);const wasEditing=!!editing;editing=null;draft=null;$('review').classList.add('hidden');$('saveBtn').textContent='Confirm & save';$('utterance').value='';persist();const t=totals(entries);say(`${wasEditing?'Entry updated':'Entry saved'}. Your balance is ${money(t.owed)}.`);};
$('cancelBtn').onclick=()=>{draft=null;editing=null;$('review').classList.add('hidden');$('saveBtn').textContent='Confirm & save';$('status').textContent='Cancelled. Nothing was saved.';};
$('demoBtn').onclick=()=>{if(entries.length&&!confirm('Add three sample entries to your existing ledger?'))return;const d=today();entries.push({id:Date.now(),date:d,earned:700,received:0,note:'Construction shift'},{id:Date.now()+1,date:d,earned:700,received:0,note:'Construction shift'},{id:Date.now()+2,date:d,earned:0,received:200,note:'Advance received'});persist();say('Sample entries loaded. You are still owed ₹1,200.');};
$('clearBtn').onclick=()=>{if(!entries.length)return;if(confirm('Delete all entries stored on this device?')){entries=[];persist();$('statement').textContent='Your payday statement will appear here.';say('All entries deleted.');}};
$('fromDate').value=new Date(Date.now()-30*86400000-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);$('toDate').value=today();
$('summaryBtn').onclick=()=>{const from=$('fromDate').value,to=$('toDate').value;if(!from||!to||from>to){say('Choose a valid date range.');return;}const text=statement(entries,from,to);$('statement').textContent=text;$('copyBtn').disabled=false;$('shareBtn').disabled=false;say('Payday summary ready to share.');};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('statement').textContent);say('Summary copied.')}catch{say('Copy unavailable. Select the summary text instead.')}};
$('shareBtn').onclick=async()=>{const text=$('statement').textContent;if(navigator.share){try{await navigator.share({title:'BolHisaab payday summary',text});}catch{}}else $('copyBtn').click();};
$('languageBtn').onclick=()=>{hindi=!hindi;$('languageBtn').textContent=hindi?'English / हिंदी':'हिंदी / English';say(hindi?'हिंदी आवाज़ चुनी गई।':'English voice selected.');};
$('micBtn').onclick=()=>{const API=window.SpeechRecognition||window.webkitSpeechRecognition;if(!API){say('Speech recognition is unavailable in this browser. Type your phrase or tap a sample instead.');$('utterance').focus();return;}if(recognition){recognition.stop();return;}recognition=new API();recognition.lang=hindi?'hi-IN':'en-IN';recognition.interimResults=true;recognition.maxAlternatives=1;$('micBtn').classList.add('listening');$('micLabel').textContent='Listening…';$('status').textContent='Speak now. Tap again to stop.';recognition.onresult=e=>{const result=e.results[e.results.length-1];$('utterance').value=result[0].transcript;if(result.isFinal)process(result[0].transcript);};recognition.onerror=e=>{$('status').textContent=`Could not hear clearly (${e.error}). Please retry or type.`;};recognition.onend=()=>{recognition=null;$('micBtn').classList.remove('listening');$('micLabel').textContent='Tap to speak';};try{recognition.start()}catch{recognition=null;$('status').textContent='Microphone could not start. Please type instead.';}};
render();
