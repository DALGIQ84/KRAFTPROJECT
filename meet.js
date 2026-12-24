/* СРЕЩИ — замервания, срещи и монтажи с напомняне. Записват се на ръка или с глас (български).
   Данните са в това устройство (localStorage). Известия:
   1) KRAFTPROJECT показва известие, докато е отворен (и наваксва пропуснатите, щом се отвори);
   2) „Добави в календара на телефона“ записва срещата и в календара — тогава телефонът напомня сам, дори програмата да е затворена.
   Когато данните минат на QNAP, тук може да се добави истинско Web Push известие от сървъра. */
(function(){
const KEY='kraftproject-meetings',$=s=>document.querySelector(s);
const TYPES=[['measure','Замерване'],['meet','Среща'],['mont','Монтаж'],['other','Друго']];
const REMS=[['d1','ден преди',1440],['h1','1 час преди',60],['m15','15 мин',15],['am','сутринта в 8',null]];
const WD=['неделя','понеделник','вторник','сряда','четвъртък','петък','събота'];
const MO=['януари','февруари','март','април','май','юни','юли','август','септември','октомври','ноември','декември'];
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const isAndroid=/Android/i.test(navigator.userAgent),isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

let list=[];try{list=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){list=[]}
const save=()=>{localStorage.setItem(KEY,JSON.stringify(list));render();badge()};
const start=m=>new Date(m.date+'T'+(m.time||'09:00'));
const typeName=t=>(TYPES.find(x=>x[0]===t)||TYPES[3])[1];
function remTime(m,r){const s=start(m);if(r==='am'){const d=new Date(s);d.setHours(8,0,0,0);return d}
  const x=REMS.find(q=>q[0]===r);return new Date(s.getTime()-x[2]*60000)}
function untilText(ms){const mn=Math.round(ms/60000);if(mn<=1)return 'сега';if(mn<60)return 'след '+mn+' мин';
  const h=Math.round(mn/60);if(h<24)return 'след '+h+(h===1?' час':' часа');const d=Math.round(h/24);return 'след '+d+(d===1?' ден':' дни')}
function dayTitle(ds){const d=new Date(ds+'T12:00'),t=new Date();t.setHours(12,0,0,0);const diff=Math.round((d-t)/864e5);
  const base=WD[d.getDay()]+' '+d.getDate()+' '+MO[d.getMonth()].slice(0,3);
  return diff===0?'Днес · '+base:diff===1?'Утре · '+base:diff===-1?'Вчера · '+base:base+(d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():'')}

/* ---------- изглед ---------- */
const host=document.createElement('section');host.id='meet';
host.innerHTML=`<div class="wrap"><div class="hd"><h2>Срещи</h2><span class="cnt"></span></div><div class="warnbox"></div><div class="lst"></div>
  <button class="past" type="button"></button>
  <div class="bk"><button type="button" class="exp">⬇ Изнеси срещите</button><button type="button" class="imp">⬆ Внеси срещи</button><input type="file" accept=".json,application/json" hidden></div></div>
  <div class="fab"><button class="mic" type="button" title="Кажи срещата с глас">🎤</button><button class="plus" type="button">＋ Нова среща</button></div>`;
$('#frames').appendChild(host);
const form=document.createElement('div');form.id='mform';
form.innerHTML=`<form autocomplete="off"><div class="top"><h3>Нова среща</h3><button type="button" class="cls">✕ Затвори</button></div>
  <div class="voice"><div class="q">🎤 КАЗАХТЕ:</div><div class="said"></div><div class="noday" hidden>Не разбрах деня, избери дата.</div></div>
  <label class="lb">Вид</label><div class="ch one typ">${TYPES.map(t=>`<button type="button" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
  <label class="lb" for="m-who">Клиент</label><input id="m-who" name="who" placeholder="Име на клиента">
  <div class="two"><div><label class="lb" for="m-date">Дата</label><input id="m-date" type="date" name="date" required></div>
    <div><label class="lb" for="m-time">Час</label><input id="m-time" type="time" name="time" required></div></div>
  <label class="lb" for="m-place">Адрес</label><input id="m-place" name="place" placeholder="Град, улица, номер">
  <label class="lb" for="m-phone">Телефон</label><input id="m-phone" name="phone" type="tel" inputmode="tel" placeholder="08…">
  <label class="lb" for="m-note">Бележка</label><textarea id="m-note" name="note" placeholder="Кухня, баня, гардероб…"></textarea>
  <label class="lb">Напомни ми</label><div class="ch many rem">${REMS.map(r=>`<button type="button" data-v="${r[0]}">${r[1]}</button>`).join('')}</div>
  <button type="submit" class="btn y">Запиши</button>
  <button type="button" class="btn o cal">📲 Запиши и добави в календара на телефона</button>
  <div class="hint calhint"></div>
  <button type="button" class="btn del">Изтрий срещата</button></form>`;
document.body.appendChild(form);
const F=form.querySelector('form');
form.querySelector('.calhint').textContent=isAndroid?'Отваря Google Календар с попълнена среща — натисни „Запазване“ там. Напомнянето е според настройката на календара (може да го смениш там).'
  :isIOS?'Отваря се събитие за календара на iPhone с избраните напомняния — натисни „Добави“.'
  :'Изтегля файл .ics — отвори го и срещата влиза в календара (Outlook, Google, iPhone) с избраните напомняния.';

let showPast=false,editId=null;
function render(){
  const now=new Date(),today=ymd(now);
  const up=list.filter(m=>m.date>=today).sort((a,b)=>start(a)-start(b));
  const past=list.filter(m=>m.date<today).sort((a,b)=>start(b)-start(a));
  host.querySelector('.cnt').textContent=up.filter(m=>!m.done).length?'предстоящи · '+up.filter(m=>!m.done).length:'';
  const show=showPast?past:up;let h='',last='';
  show.forEach(m=>{if(m.date!==last){h+=`<div class="day">${dayTitle(m.date)}</div>`;last=m.date}
    const nx=!m.done&&(m.rem||[]).map(r=>remTime(m,r)).filter(t=>t>now).sort((a,b)=>a-b)[0];
    const bell=m.done?'':nx?'🔔 '+(ymd(nx)===m.date?pad(nx.getHours())+':'+pad(nx.getMinutes()):'ден преди'):(m.rem||[]).length?'':'🔕';
    h+=`<div class="ap t-${m.type}${m.done?' done':''}" data-id="${m.id}"><div class="tm">${esc(m.time)}</div><div class="bd">
      <div class="ty">${typeName(m.type)}${m.done?' ✓':''}</div><div class="nm">${esc(m.who)||'—'}</div>
      ${m.place?`<div class="ad">📍 ${esc(m.place)}</div>`:''}${m.note?`<div class="ad">${esc(m.note)}</div>`:''}${m.phone?`<div class="ad">📞 ${esc(m.phone)}</div>`:''}
      <div class="acts">${m.phone?`<a href="tel:${esc(m.phone.replace(/[^\d+]/g,''))}">📞 Обади се</a>`:''}${m.place?`<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.place)}">🧭 Карта</a>`:''}
      <button type="button" data-a="done">${m.done?'↺ Не е готово':'✓ Готово'}</button></div></div>
      <div class="bell">${bell}</div></div>`});
  if(!show.length)h=`<div class="empty">${showPast?'Няма минали срещи.':'Няма записани срещи.<br>Натисни <b>＋ Нова среща</b> или 🎤 и кажи например:<br>„Замерване утре в 5 и половина при Мария Георгиева, Асеновград“'}</div>`;
  host.querySelector('.lst').innerHTML=h;
  const pb=host.querySelector('.past');pb.textContent=showPast?'← Към предстоящите':past.length?'Минали срещи ('+past.length+')':'';pb.hidden=!showPast&&!past.length;
  warn();
}
host.querySelector('.past').onclick=()=>{showPast=!showPast;render();host.scrollTop=0};
host.querySelector('.lst').onclick=e=>{const ap=e.target.closest('.ap');if(!ap)return;const m=list.find(x=>x.id===ap.dataset.id);if(!m)return;
  if(e.target.closest('a'))return;
  if(e.target.dataset.a==='done'){m.done=!m.done;save();return}
  openForm(m)};
host.querySelector('.plus').onclick=()=>openForm();
host.querySelector('.mic').onclick=()=>listen();

function warn(){const b=host.querySelector('.warnbox');
  if(!('Notification' in window)){b.innerHTML='';return}
  if(Notification.permission==='default'&&list.length)b.innerHTML='<div class="warn">🔔 Разреши известията, за да ти напомня, докато KRAFTPROJECT е отворен.<button type="button">Разреши</button></div>';
  else if(Notification.permission==='denied'&&list.length)b.innerHTML='<div class="warn">🔕 Известията са спрени за този сайт. Пусни ги от настройките на браузъра, или ползвай „Добави в календара на телефона“.</div>';
  else b.innerHTML='';
  const k=b.querySelector('button');if(k)k.onclick=()=>Notification.requestPermission().then(warn)}

/* ---------- форма ---------- */
const chOne=form.querySelector('.typ'),chMany=form.querySelector('.rem');
chOne.onclick=e=>{const b=e.target.closest('button');if(!b)return;chOne.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
chMany.onclick=e=>{const b=e.target.closest('button');if(b)b.classList.toggle('on')};
function openForm(m,said){editId=m&&m.id||null;const d=m||{};
  form.querySelector('h3').textContent=editId?'Промени срещата':'Нова среща';
  const tom=new Date();tom.setDate(tom.getDate()+1);
  F.who.value=d.who||'';F.date.value=d.date||(said?'':ymd(tom)); /* от глас без разпознат ден — празно, за да не мине „утре“ незабелязано */
  const nd=!!said&&!d.date;form.querySelector('.noday').hidden=!nd;F.date.classList.toggle('miss',nd);F.time.value=d.time||'';F.place.value=d.place||'';F.phone.value=d.phone||'';F.note.value=d.note||'';
  const ty=d.type||'measure';chOne.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===ty));
  const rem=d.rem||['d1','h1'];chMany.querySelectorAll('button').forEach(x=>x.classList.toggle('on',rem.includes(x.dataset.v)));
  const v=form.querySelector('.voice');v.classList.toggle('on',!!said);form.querySelector('.said').textContent=said?'„'+said+'“':'';
  form.querySelector('.del').hidden=!editId;
  form.classList.add('on');form.scrollTop=0;
  if(!m&&!said)setTimeout(()=>F.who.focus(),50);
}
F.date.addEventListener('input',()=>{if(F.date.value){form.querySelector('.noday').hidden=true;F.date.classList.remove('miss')}});
const closeForm=()=>form.classList.remove('on');
form.querySelector('.cls').onclick=closeForm;
form.addEventListener('keydown',e=>{if(e.key==='Escape')closeForm()});
function collect(){if(!F.reportValidity())return null;
  const o={id:editId||Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    type:(chOne.querySelector('.on')||{dataset:{v:'other'}}).dataset.v,who:F.who.value.trim(),date:F.date.value,time:F.time.value,
    place:F.place.value.trim(),phone:F.phone.value.trim(),note:F.note.value.trim(),
    rem:[...chMany.querySelectorAll('.on')].map(b=>b.dataset.v)};
  const old=list.find(x=>x.id===editId);
  o.done=old?old.done:false;
  /* ако датата/часът/напомнянията са сменени — известията ще дойдат наново */
  o.sent=old&&old.date===o.date&&old.time===o.time?(old.sent||{}):{};
  list=list.filter(x=>x.id!==o.id).concat(o);save();
  if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().then(warn);
  return o}
F.onsubmit=e=>{e.preventDefault();const o=collect();if(!o)return;closeForm();window.toast&&toast('Записано: '+typeName(o.type).toLowerCase()+' '+dayTitle(o.date).toLowerCase()+' в '+o.time)};
form.querySelector('.cal').onclick=()=>{const o=collect();if(!o)return;closeForm();toCalendar(o)};
form.querySelector('.del').onclick=()=>{if(!editId||!confirm('Да изтрия ли тази среща?'))return;list=list.filter(x=>x.id!==editId);save();closeForm()};

/* ---------- календар на телефона ---------- */
const utc=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
function evText(m){return{title:typeName(m.type)+(m.who?' – '+m.who:''),
  desc:[m.note,m.phone?'Тел.: '+m.phone:''].filter(Boolean).join('\n')+'\n(KRAFTPROJECT)'}}
function toCalendar(m){const s=start(m),e=new Date(s.getTime()+3600000),t=evText(m);
  if(isAndroid){
    const u='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(t.title)+'&dates='+utc(s)+'/'+utc(e)
      +'&details='+encodeURIComponent(t.desc)+'&location='+encodeURIComponent(m.place||'');
    window.open(u,'_blank');return}
  const icsEsc=x=>String(x||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c);
  const al=(m.rem||[]).map(r=>{const mins=Math.max(0,Math.round((s-remTime(m,r))/60000));
    return['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(t.title),'TRIGGER:-PT'+mins+'M','END:VALARM']}).flat();
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//M Plus Mebeli//KRAFTPROJECT//BG','METHOD:PUBLISH','BEGIN:VEVENT',
    'UID:'+m.id+'@kraftproject','DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(s),'DTEND:'+utc(e),
    'SUMMARY:'+icsEsc(t.title),'DESCRIPTION:'+icsEsc(t.desc),'LOCATION:'+icsEsc(m.place),...al,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=(t.title.replace(/[\\/:*?"<>|]/g,'')||'sreshta')+'.ics';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  window.toast&&toast(isIOS?'Натисни „Добави“, за да влезе в календара.':'Отвори изтегления файл, за да влезе срещата в календара.',6000)}

/* ---------- известия, докато е отворен ---------- */
async function notify(title,body,tag){
  if(!('Notification' in window)||Notification.permission!=='granted'){window.toast&&toast('🔔 '+title+' — '+body,10000);return}
  const opt={body,tag,icon:'icons/kraftproject-192.png',badge:'icons/kraftproject-192.png',requireInteraction:true,data:{url:'./?app=meet'}};
  try{const r=await navigator.serviceWorker.getRegistration();if(r){await r.showNotification(title,opt);return}}catch(e){}
  try{new Notification(title,opt)}catch(e){window.toast&&toast('🔔 '+title+' — '+body,10000)}}
function tick(){const now=new Date();let ch=false;
  list.forEach(m=>{if(m.done)return;const s=start(m);if(s<now-30*60000)return; /* стари — без известие */
    m.sent=m.sent||{};
    (m.rem||[]).forEach(r=>{if(m.sent[r])return;const t=remTime(m,r);if(t>now)return;
      m.sent[r]=1;ch=true;
      if(Object.keys(m.sent).length>1&&now-t>30*60000)return; /* вече е напомнено с по-ново известие */
      notify(typeName(m.type)+' '+untilText(s-now)+' · '+m.time,[m.who,m.place].filter(Boolean).join(' · ')||'KRAFTPROJECT',m.id+'-'+r)})});
  if(ch)localStorage.setItem(KEY,JSON.stringify(list));
  badge();if(host.classList.contains('on'))render()}
function badge(){const b=document.querySelector('.tab[data-id="meet"] .badge');if(!b)return;
  const t=ymd(new Date()),n=list.filter(m=>m.date===t&&!m.done&&start(m)>Date.now()-3600000).length;
  b.textContent=n;b.classList.toggle('on',n>0);b.title=n?'Срещи днес: '+n:''}
addEventListener('storage',e=>{if(e.key===KEY){try{list=JSON.parse(e.newValue)||[]}catch(x){}render();badge()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
setInterval(tick,30000);

/* ---------- глас ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
function listen(){
  if(!SR){toast('Този браузър не поддържа гласово въвеждане. На телефона ползвай микрофона на клавиатурата в полетата.',7000);openForm();return}
  const mic=host.querySelector('.mic');if(rec){rec.stop();return}
  rec=new SR();rec.lang='bg-BG';rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
  mic.classList.add('rec');toast('Слушам… кажи вид, ден, час, клиент и адрес.',6000);
  let got='';
  rec.onresult=e=>{got=[...e.results].map(r=>r[0].transcript).join(' ')};
  rec.onerror=e=>{toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'Микрофонът не е разрешен за този сайт.':e.error==='no-speech'?'Не чух нищо — опитай пак.':'Гласът не сработи ('+e.error+').',6000)};
  rec.onend=()=>{mic.classList.remove('rec');rec=null;if(got){const p=parse(got);openForm(p,got)}};
  try{rec.start()}catch(e){mic.classList.remove('rec');rec=null}
}
const NUM={'нула':0,'един':1,'една':1,'едно':1,'два':2,'две':2,'три':3,'четири':4,'пет':5,'шест':6,'седем':7,'осем':8,'девет':9,'десет':10,
  'единайсет':11,'единадесет':11,'дванайсет':12,'дванадесет':12,'тринайсет':13,'тринадесет':13,'четиринайсет':14,'четиринадесет':14,
  'петнайсет':15,'петнадесет':15,'шестнайсет':16,'шестнадесет':16,'седемнайсет':17,'седемнадесет':17,'осемнайсет':18,'осемнадесет':18,
  'деветнайсет':19,'деветнадесет':19,'двайсет':20,'двадесет':20,'двайсет и един':21,'двадесет и един':21,'двайсет и два':22,'двадесет и два':22,
  'двайсет и три':23,'двадесет и три':23,'трийсет':30,'тридесет':30,'четирийсет':40,'четиридесет':40,'петдесет':50};
for(const b of [['двайсет',20],['двадесет',20],['трийсет',30],['тридесет',30]])['един','два','три','четири','пет','шест','седем','осем','девет'].forEach((w,i)=>{if(b[1]+i<31)NUM[b[0]+' и '+w]=b[1]+i+1});
/* редни числа за дати: „пети“, „двайсет и пети“ */
const ORD={'първи':1,'втори':2,'трети':3,'четвърти':4,'пети':5,'шести':6,'седми':7,'осми':8,'девети':9,'десети':10};
for(const w of Object.keys(NUM)){const n=NUM[w];if(n>10&&(n<20||n===20||n===30))ORD[w+'и']=n}
for(const b of [['двайсет',20],['двадесет',20],['трийсет',30],['тридесет',30]])['първи','втори','трети','четвърти','пети','шести','седми','осми','девети'].forEach((w,i)=>{if(b[1]+i<31)ORD[b[0]+' и '+w]=b[1]+i+1});
const DW=Object.keys({...NUM,...ORD}).sort((a,b)=>b.length-a.length).join('|'),dnum=s=>ORD[s]||num(s);
const NW=Object.keys(NUM).sort((a,b)=>b.length-a.length).join('|');
const NUMRE='(\\d{1,2}|'+NW+')';
const num=s=>s==null?null:/^\d+$/.test(s)?+s:NUM[s];
function parse(text){
  let t=' '+text.toLowerCase().replace(/[„“"]/g,'').replace(/\s+/g,' ')+' ';const o={rem:['d1','h1']};const cut=re=>{t=t.replace(re,' ')};
  /* вид */
  if(/замер|размер|мерене|огле/.test(t))o.type='measure';else if(/монтаж/.test(t))o.type='mont';else if(/среща/.test(t))o.type='meet';
  cut(/(?<![а-яА-Яa-z0-9])(за )?(замерване|замер|взимане на размери|вземане на размери|огледа?|монтаж|среща)(?![а-яА-Яa-z0-9])/);
  /* телефон */
  const ph=t.match(/(?:телефон|тел\.?|номер)?\s*((?:\+?359|0)[\d ]{8,13}\d)/);if(ph){o.phone=ph[1].replace(/\s+/g,' ').trim();cut(ph[0])}
  /* дата */
  const now=new Date();let d=null;
  if(/(?<![а-яА-Яa-z0-9])вдругиден(?![а-яА-Яa-z0-9])/.test(t)){d=new Date(now);d.setDate(d.getDate()+2);cut(/(?<![а-яА-Яa-z0-9])вдругиден(?![а-яА-Яa-z0-9])/)}
  else if(/(?<![а-яА-Яa-z0-9])утре(?![а-яА-Яa-z0-9])/.test(t)){d=new Date(now);d.setDate(d.getDate()+1);cut(/(?<![а-яА-Яa-z0-9])утре(?![а-яА-Яa-z0-9])/)}
  else if(/(?<![а-яА-Яa-z0-9])днес(?![а-яА-Яa-z0-9])/.test(t)){d=new Date(now);cut(/(?<![а-яА-Яa-z0-9])днес(?![а-яА-Яa-z0-9])/)}
  let m=t.match(new RegExp('(?<![а-яa-z0-9])след (?:('+NUMRE.slice(1,-1)+') )?(дни|ден|седмици|седмица)(?![а-я])'));
  if(m&&(m[1]||/ден|седмица/.test(m[2]))){d=new Date(now);d.setDate(d.getDate()+(m[1]?num(m[1]):1)*(/^сед/.test(m[2])?7:1));cut(m[0])}
  else if((m=t.match(new RegExp('(?<![а-яa-z0-9])(?:на )?(\\d{1,2}|'+DW+')(?:-?(?:ти|ви|ри|ми))?\\.? ('+MO.join('|')+')')))&&dnum(m[1])){
    const n=dnum(m[1]),mo=MO.indexOf(m[2]);d=new Date(now.getFullYear(),mo,n);if(d<new Date(now.getFullYear(),now.getMonth(),now.getDate()))d=new Date(now.getFullYear()+1,mo,n);if(d.getMonth()!==mo)d=null;cut(m[0])}
  else if((m=t.match(/(?:на )?(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/))&&!/\d{1,2}[:.]\d{2}\s*(ч|$)/.test(m[0])&&+m[2]<=12&&+m[2]>0){
    let y=m[3]?+m[3]:now.getFullYear();if(y<100)y+=2000;d=new Date(y,+m[2]-1,+m[1]);if(!m[3]&&d<new Date(now.getFullYear(),now.getMonth(),now.getDate()))d.setFullYear(y+1);cut(m[0])}
  else if((m=t.match(/(?:в |във |на )?(?:(следващ(?:ия|ата)?|другия|другата) )?(понеделник|вторник|сряда|четвъртък|петък|събота|неделя)/))){
    const w=WD.indexOf(m[2]);d=new Date(now);let add=(w-now.getDay()+7)%7;if(add===0)add=7;d.setDate(d.getDate()+add);cut(m[0])}
  if(d)o.date=ymd(d);
  /* час */
  let h=null,mi=0;
  if((m=t.match(/(?:в |от )?(\d{1,2})[:.](\d{2})(?: ?ч(?:аса|\.)?)?/))){h=+m[1];mi=+m[2];cut(m[0])}
  else if((m=t.match(new RegExp('(?:в |от |към )'+NUMRE+'(?: ?ч(?:аса|\\.)?)?(?: и (половина|четвърт|'+NUMRE.slice(1,-1)+')(?: минути)?| без (четвърт|'+NUMRE.slice(1,-1)+')(?: минути)?)?(?=\\s|$)')))&&num(m[1])!=null){
    h=num(m[1]);if(m[2])mi=m[2]==='половина'?30:m[2]==='четвърт'?15:num(m[2])||0;if(m[3]){const b=m[3]==='четвърт'?15:num(m[3])||0;h-=1;mi=60-b}cut(m[0])}
  else if(/(?<![а-яА-Яa-z0-9])на обед(?![а-яА-Яa-z0-9])|(?<![а-яА-Яa-z0-9])по обед(?![а-яА-Яa-z0-9])/.test(t)){h=12;cut(/(?<![а-яА-Яa-z0-9])(на|по) обед(?![а-яА-Яa-z0-9])/)}
  if(h!=null){
    if(/сутрин/.test(t)){if(h===12)h=0}else if(/(следобед|вечер)/.test(t)){if(h<12)h+=12}else if(h>=1&&h<=7)h+=12; /* „в пет“ = 17:00 */
    cut(/(?<![а-яА-Яa-z0-9])(сутринта|сутрин|следобед|вечерта|вечер)(?![а-яА-Яa-z0-9])/);if(h>=0&&h<24&&mi>=0&&mi<60)o.time=pad(h)+':'+pad(mi)}
  /* клиент: „при Иван Петров“, „с Мария“ */
  const orig=' '+text.replace(/[„“"]/g,'').replace(/\s+/g,' ')+' ';
  if((m=t.match(/ (?:при|със|с|за|на) ((?:[^\s,.]+)(?: [^\s,.]+)?)/))){
    const words=m[1].split(' ').filter(w=>!/^(адрес|улица|ул|град|в|във|на|и|кухня|баня|гардероб|антре|спалня)$/.test(w));
    if(words.length){const i=orig.toLowerCase().indexOf(' '+words.join(' '));o.who=(i>=0?orig.substr(i+1,words.join(' ').length):words.join(' ')).replace(/(^|\s)\S/g,c=>c.toUpperCase());t=t.replace(m[0],' '+m[1].split(' ').filter(w=>!words.includes(w)).join(' ')+' ')}}
  /* адрес и бележка: след „адрес“ всичко е адрес; иначе думи като кухня/баня отиват в бележката, градове/улици — в адреса */
  t=t.replace(/\s+/g,' ').trim();
  const pick=x=>{x=x.trim();const i=orig.toLowerCase().indexOf(x);return i>=0?orig.substr(i,x.length):x};
  const FURN=/^(кухн|бан|гардероб|антре|спалн|шкаф|детск|хол|офис|дрешник|плот|вграден|мостр|цех|да |за )/;
  let rest=t,place=[],note=[];const am=rest.match(/(?:на )?адрес\s*(.+)$/);
  if(am){place.push(am[1]);rest=rest.slice(0,am.index)}
  rest.split(',').map(x=>x.trim().replace(/^(и|в|във|на|при)\s+/,'')).filter(x=>x.length>1).forEach(x=>{
    const u=x.search(new RegExp('(?<![а-яА-Яa-z0-9])(ул\.?|улица|бул\.?|булевард|кв\.?|ж\.?к\.?|бл\.?|блок)(?![а-яА-Яa-z0-9])'));
    if(u>0){const pre=x.slice(0,u).trim().split(' ');const city=pre.pop();if(pre.length)note.push(pre.join(' '));place.push(city+' '+x.slice(u))}
    else if(u===0)place.push(x);
    else if(FURN.test(x)||x.includes(' '))note.push(x);else place.push(x)});
  if(place.length)o.place=place.map(pick).join(', ').replace(/(^|\s)(\S)/g,(q,b,c)=>b+c.toUpperCase()).replace(/(^|\s)(Ул|Бул|Кв|Бл)(\.|(?=\s))/g,(q,b,c)=>b+c.toLowerCase()+'.').replace(/\.\./g,'.');
  if(note.length)o.note=note.map(pick).join(', ');
  return o}
/* ---------- резервно копие ---------- */
host.querySelector('.exp').onclick=()=>{if(!list.length){toast('Няма срещи за изнасяне.');return}
  const u=URL.createObjectURL(new Blob([JSON.stringify({app:'KRAFTPROJECT-sreshti',v:1,saved:new Date().toISOString(),meetings:list},null,1)],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download='KRAFT-sreshti-'+ymd(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  toast('Изнесени срещи: '+list.length+'. Запази файла на сигурно място.')};
const bkIn=host.querySelector('.bk input');host.querySelector('.imp').onclick=()=>bkIn.click();
bkIn.onchange=async()=>{const f=bkIn.files[0];bkIn.value='';if(!f)return;
  let d=null;try{d=JSON.parse(await f.text())}catch(e){}
  if(!d||d.app!=='KRAFTPROJECT-sreshti'||!Array.isArray(d.meetings)){toast('Това не е файл със срещи от KRAFTPROJECT.');return}
  const str=v=>typeof v==='string'?v:'',have=new Set(list.map(m=>m.id)),add=[];let same=0,bad=0;
  for(const m of d.meetings){
    if(!m||!/^[\w-]{1,40}$/.test(m.id)||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||!/^\d{2}:\d{2}$/.test(m.time)){bad++;continue}
    if(have.has(m.id)){same++;continue}have.add(m.id);
    add.push({id:m.id,type:TYPES.some(x=>x[0]===m.type)?m.type:'other',who:str(m.who),date:m.date,time:m.time,place:str(m.place),phone:str(m.phone),note:str(m.note),
      rem:(Array.isArray(m.rem)?m.rem:[]).filter(r=>REMS.some(x=>x[0]===r)),done:!!m.done,sent:m.sent&&typeof m.sent==='object'?m.sent:{}})}
  if(add.length){list=list.concat(add);save()}
  toast('Добавени: '+add.length+(same?' · вече ги има: '+same:'')+(bad?' · повредени: '+bad:''),6000)};
window.Meet={render,badge,tick,parse};
render();badge();setTimeout(tick,1500);
})();
