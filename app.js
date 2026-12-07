const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let cfg=Object.assign({work:30,brk:5,vol:.9,keep:true,wake:false,notify:false,vib:true,speak:true,name:'محمود',task:'',goal:8,warn:true,tips:true,lb:true,lbN:4,lbMin:15,ti:0,dp:{a:true,b:false,i:false},phrase:'',gon:true,gp:'مبارك، حققت هدفك اليومي',th:{f:['#7c5cff','#22d3ee'],b:['#34d399','#a3e635'],bg:'#0a0f1f',glow:'#1b2663',p:'#111a36',p2:'#17224a',t:'#e8ecff',m:'#93a0c8',wave:false}},LS('pomo_cfg',{}));
let st=Object.assign({running:false,startedAt:0,base:0},LS('pomo_st',{}));
const today=()=>new Date().toLocaleDateString('en-CA');
let day=LS('pomo_day',{d:today(),n:0,m:0});
if(day.d!==today())day={d:today(),n:0,m:0};
const el=()=>st.base+(st.running?Date.now()-st.startedAt:0);
function geo(){const W=cfg.work*6e4,B=cfg.brk*6e4,N=cfg.lb?Math.max(2,cfg.lbN):1,LB=cfg.lb?cfg.lbMin*6e4:B;return{W,B,N,LB,Lc:W+B,SL:(N-1)*(W+B)+W+LB}}
function der(){const g=geo(),e=el(),G=Math.floor(e/g.SL),r=e-G*g.SL,k=Math.min(g.N-1,Math.floor(r/g.Lc)),r2=r-k*g.Lc,lg=g.N>1&&k===g.N-1,Bk=lg?g.LB:g.B,c=G*g.N+k;
return r2<g.W?{ph:'work',left:g.W-r2,tot:g.W,c,bk:Bk,long:lg}:{ph:'brk',left:g.W+Bk-r2,tot:Bk,c,bk:Bk,long:lg}}
const pad=n=>String(n).padStart(2,'0');

/* audio: pre-rendered WAV played through <audio> (works with iOS silent switch and in background) */
let ctx=null,snd={},wk=null,schedAt=Infinity;
function wav(R,n,fn){const u=new Uint8Array(44+n*2),dv=new DataView(u.buffer),w=(o,s)=>[...s].forEach((c,i)=>u[o+i]=c.charCodeAt(0));
w(0,'RIFF');dv.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,R,true);dv.setUint32(28,R*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*2,true);
for(let i=0;i<n;i++)dv.setInt16(44+i*2,Math.max(-1,Math.min(1,fn(i/R)))*32767,true);
let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return'data:audio/wav;base64,'+btoa(s)}
function synth(ev,len){const R=22050;return wav(R,Math.floor(len*R),t=>{let v=0;for(const e of ev){const x=t-e.t;if(x<0||x>e.d)continue;
const env=Math.min(1,x/.01)*Math.pow(1-x/e.d,2),p=2*Math.PI*e.f*x;v+=(e.q?(Math.sin(p)>0?.6:-.6):Math.sin(p)+.35*Math.sin(2*p))*env*e.g}return Math.tanh(v*1.2)})}
function mk(k){const ev=[];
if(k==='work'){[0,.8].forEach(o=>[1046.5,1318.5,1568,2093].forEach((f,i)=>ev.push({t:o+i*.15,f,d:1,g:.5})));return synth(ev,2.6)}
if(k==='brk'){[0,.6,1.2].forEach(o=>{ev.push({t:o,f:1760,d:.18,g:.4,q:1},{t:o+.22,f:2349,d:.3,g:.4,q:1})});return synth(ev,2)}
return synth([{t:0,f:880,d:.3,g:.5}],.4)}
function fb(k){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume();const n=k==='brk'?[1760,2349,1760,2349]:[1046,1318,1568,2093];
n.forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.2;o.type=k==='brk'?'square':'triangle';o.frequency.value=f;g.gain.setValueAtTime(cfg.vol*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.55)})}catch(e){}}
function say(ok){const e=$('#snd');if(e)e.textContent=ok?'الصوت يعمل ✓':'الصوت محجوب من المتصفح، اضغط «تجربة» في الإعدادات'}
function play(k){const a=new Audio(snd[k]||(snd[k]=mk(k)));a.volume=cfg.vol;const p=a.play();
if(p&&p.then)p.then(()=>say(1)).catch(()=>{say(0);fb(k)});return a}
const ac=()=>{},cancel=()=>{},sched=()=>queue(),test=k=>speak(said(k));
function runW(){try{if(wk)return;const b=new Blob(['setInterval(()=>postMessage(0),500)'],{type:'text/javascript'});wk=new Worker(URL.createObjectURL(b));wk.onmessage=()=>tick()}catch(e){wk=null}}
function stopW(){try{wk&&wk.terminate()}catch(e){}wk=null}
let ael=null,chainOn=false;
function evs(k){const ev=[];if(k==='work'){[0,.8].forEach(o=>[1046.5,1318.5,1568,2093].forEach((f,i)=>ev.push({t:o+i*.15,f,d:1,g:.5})));return{ev,len:2.6}}
[0,.6,1.2].forEach(o=>ev.push({t:o,f:1760,d:.18,g:.4,q:1},{t:o+.22,f:2349,d:.3,g:.4,q:1}));return{ev,len:2}}
function tv(ev,t){let v=0;for(const e of ev){const x=t-e.t;if(x<0||x>e.d)continue;const env=Math.min(1,x/.01)*Math.pow(1-x/e.d,2),p=2*Math.PI*e.f*x;v+=(e.q?(Math.sin(p)>0?.6:-.6):Math.sin(p)+.35*Math.sin(2*p))*env*e.g}return Math.tanh(v*1.2)}
/* one audio chunk = silence until the boundary (max 60s) + the alarm tone; the browser plays it on its own clock, so it works in background tabs */
function chunk(ms,k){const R=11025,sec=ms/1000,T=k?evs(k):{ev:[],len:0},n=Math.floor((sec+T.len)*R),u=new Uint8Array(44+n),dv=new DataView(u.buffer),w=(o,x)=>[...x].forEach((c,i)=>u[o+i]=c.charCodeAt(0));
w(0,'RIFF');dv.setUint32(4,36+n,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,R,true);dv.setUint32(28,R,true);dv.setUint16(32,1,true);dv.setUint16(34,8,true);w(36,'data');dv.setUint32(40,n,true);
for(let i=0;i<n;i++){const t=i/R,v=t<sec?(i%R===0?.008:0):tv(T.ev,t-sec);u[44+i]=128+Math.round(127*Math.max(-1,Math.min(1,v)))}
let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return'data:audio/wav;base64,'+btoa(s)}
function queue(){if(!st.running||!ael||!cfg.keep)return;const d=der(),last=d.left<=6e4;
ael.src=chunk(Math.min(d.left,6e4),null);ael.volume=cfg.vol;
ael.play().then(()=>{chainOn=true;waCancel()}).catch(()=>{chainOn=false})}
function keepOn(){if(!cfg.keep)return;try{if(!ael){ael=new Audio();ael.onended=()=>{queue();tick()};ael.onerror=()=>{chainOn=false}}queue();
if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:'مؤقت بومودورو',artist:'يعمل في الخلفية'});
navigator.mediaSession.setActionHandler('play',()=>{if(!st.running)start()});navigator.mediaSession.setActionHandler('pause',()=>{if(st.running)pause()})}}catch(e){}}
function keepOff(){try{ael&&ael.pause()}catch(e){}chainOn=false}
let wl=null;
async function wake(){try{if(cfg.wake&&st.running&&'wakeLock'in navigator&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}}catch(e){}}
function unwake(){if(wl){wl.release().catch(()=>{});wl=null}}


function beeps(dest,t0,k){const n=k==='brk'?[1760,2349,1760,2349,1760,2349]:[1046,1318,1568,2093,1568,2093];
n.forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+i*.22;o.type=k==='brk'?'square':'triangle';o.frequency.value=f;
g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.7,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g);g.connect(dest);o.start(t);o.stop(t+.55)})}
let wbus=null,waOn=false;
function waCancel(){try{wbus&&wbus.disconnect()}catch(e){}wbus=null;waOn=false}
function waPlan(){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume();waCancel();wbus=ctx.createGain();wbus.gain.value=cfg.vol;wbus.connect(ctx.destination);
const W=cfg.work*6e4,Lc=W+cfg.brk*6e4,e=el();let n=0;
for(let c=Math.floor(e/Lc);n<12;c++)for(const [t,k] of [[c*Lc+W,'work'],[(c+1)*Lc,'brk']])if(t>e&&n<12){beeps(wbus,ctx.currentTime+(t-e)/1000,k);n++}waOn=true}catch(e){waOn=false}}
function speak(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';const v=speechSynthesis.getVoices().find(x=>/^ar/i.test(x.lang));if(v)u.voice=v;u.volume=cfg.vol;speechSynthesis.cancel();speechSynthesis.speak(u);return 1}catch(e){return 0}}

/* controls */
const save=()=>SV('pomo_st',st);
function start(){runW();st.running=true;st.startedAt=Date.now();lastDn=der().c+(der().ph==='brk'?1:0);save();sched();keepOn();wake();ui()}
function pause(){waCancel();stopW();st.base=el();st.running=false;save();cancel();keepOff();unwake();ui()}
function restart(){st.base=0;st.startedAt=Date.now();lastDn=0;lastKey=null;save();if(st.running)sched();render()}
function skip(){const d=der();st.base=el()+d.left;st.startedAt=Date.now();save();if(st.running)sched();tick()}
function ui(){$('#goi').setAttribute('href',st.running?'#i-pause':'#i-play');$('#got').textContent=st.running?'إيقاف مؤقت':(el()>0?'متابعة':'ابدأ');render()}
$('#go').onclick=()=>st.running?pause():start();
$('#skip').onclick=skip;
$('#rst').onclick=()=>{pause();st.base=0;lastDn=0;lastKey=null;save();ui()};

/* render + tick */
let lastDn=0,lastKey=null,warnKey=null;
const C=703.7;
function render(){const d=der(),s=Math.ceil(d.left/1000),t=pad(Math.floor(s/60))+':'+pad(s%60),w=d.ph==='work';
$('#time').textContent=t;$('#ring').setAttribute('stroke-dashoffset',C*(1-d.left/d.tot));
document.body.classList.toggle('brk',!w);ringStops(w);
$('#phase').innerHTML='<svg class="i"><use href="#'+(w?'i-clock':'i-cup')+'"/></svg>'+(w?'وقت التركيز':'وقت الاستراحة');
$('#info').textContent='الدورة '+(d.c+1)+' • القادم: '+(w?(d.long?'استراحة طويلة ':'استراحة ')+Math.round(d.bk/6e4)+' دقيقة':'تركيز '+cfg.work+' دقيقة');
$('#sc').textContent=d.c+1;document.title=(st.running?t+' · ':'')+(w?'تركيز':'استراحة');return d}
function notice(msg){const b=$('#bn');b.textContent=msg;b.style.display='block';clearTimeout(notice.t);notice.t=setTimeout(()=>b.style.display='none',10000);
try{navigator.mediaSession.metadata=new MediaMetadata({title:msg,artist:'مؤقت بومودورو'})}catch(e){}
if(cfg.notify&&'Notification'in window&&Notification.permission==='granted'){
try{new Notification(msg,{tag:'pomo',renotify:true})}catch(e){try{navigator.serviceWorker.getRegistration().then(r=>r&&r.showNotification(msg))}catch(x){}}}}
const TIPS=['قم وامشِ قليلاً','اشرب كوباً من الماء','ارفع نظرك عن الشاشة وانظر بعيداً','مدّد ظهرك وكتفيك','خذ نفساً عميقاً وببطء','حرّك قدميك وقم من مكانك','أغمض عينيك قليلاً','ابتعد عن الهاتف والشاشة','تناول شيئاً خفيفاً'];
if(!Array.isArray(cfg.tl)){cfg.tl=TIPS.map(t=>({t,o:t,c:false}));SV('pomo_cfg',cfg)}
const nextI=()=>{const L=cfg.tl;for(let k=0;k<L.length;k++){const i=(cfg.ti+k)%L.length;if(L[i].t.trim()&&!L[i].off)return i}return -1};
function markNext(){const n=nextI();$$('#tl .tp').forEach((r,i)=>r.classList.toggle('nx',i===n))}
function tip(){const i=nextI();if(i<0)return'';cfg.ti=(i+1)%cfg.tl.length;SV('pomo_cfg',cfg);markNext();return cfg.tl[i].t.trim()}
function renderTips(){const el=$('#tl');el.innerHTML='';cfg.tl.forEach((x,i)=>{const r=document.createElement('div');r.className='tp'+(x.c?' ed':'')+(x.off?' off':'');
r.innerHTML='<label class="sw s" title="تشغيل / إيقاف مؤقت"><input type="checkbox"><span></span></label><input type="text" maxlength="90"><span class="nxl">القادمة</span><button class="btn gh" title="حذف">×</button>';
const inp=r.querySelector('input[type=text]'),cb=r.querySelector('input[type=checkbox]');inp.value=x.t;cb.checked=!x.off;
inp.oninput=()=>{x.t=inp.value;x.c=x.t!==x.o;r.classList.toggle('ed',x.c);SV('pomo_cfg',cfg);markNext()};
cb.onchange=()=>{x.off=!cb.checked;r.classList.toggle('off',x.off);SV('pomo_cfg',cfg);markNext()};
r.querySelector('button').onclick=()=>{cfg.tl.splice(i,1);if(cfg.ti>=cfg.tl.length)cfg.ti=0;SV('pomo_cfg',cfg);renderTips()};el.appendChild(r)});markNext()}
const PH=['كل دقيقة تركيز تقرّبك من هدفك','اجتهد اليوم لتفخر بنفسك غداً','أنت أقوى مما تظن، كمّل!','النجاح يبدأ بجلسة واحدة','الإنجاز الكبير يُبنى من جلسات صغيرة','ابدأ الآن ولا تنتظر الحماس','كل جلسة تنهيها انتصار صغير','اليوم فرصتك لتتفوّق على نفسك','تعب اليوم راحة الغد','ركّز الآن وارتح بعدها، أنت قادر!'];
let dpc='';
function dpChips(){$$('#dpp .chip').forEach(c=>c.classList.toggle('on',c.dataset.p==='n'?!cfg.dp.a&&!cfg.dp.b&&!cfg.dp.i:!!cfg.dp[c.dataset.p]))}
function dpRender(){const d=new Date(),ds=d.toLocaleDateString('ar-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),ph=cfg.phrase||PH[doy%PH.length],k=ds+ph+JSON.stringify(cfg.dp);
if(k===dpc)return;dpc=k;[['a','#dpa'],['b','#dpb'],['i','#dpi']].forEach(([f,id])=>{const e=$(id);e.textContent='';if(!cfg.dp[f])return;const b=document.createElement('b'),sp=document.createElement('span');b.textContent=ds;sp.textContent=ph;e.append(b,sp)})}
function tick(){const d=render(),dn=d.c+(d.ph==='brk'?1:0),key=d.c+d.ph;let goalHit=false;
if(day.d!==today()){day={d:today(),n:0,m:0};saveDay();stats();dpRender()}
if(st.running&&dn>lastDn){const b=day.n;day.n+=dn-lastDn;day.m+=(dn-lastDn)*cfg.work;saveDay();stats();goalHit=b<cfg.goal&&day.n>=cfg.goal}
lastDn=dn;
if(st.running&&cfg.warn&&d.ph==='work'&&d.left<=6e4&&d.tot>12e4&&warnKey!==key&&lastKey===key){warnKey=key;if(cfg.speak)speak('باقي دقيقة'+(cfg.name?' يا '+cfg.name:''))}
if(st.running&&lastKey&&key!==lastKey){const w=d.ph==='work',mins=Math.round(d.tot/6e4);
if(cfg.vib&&navigator.vibrate)navigator.vibrate([300,100,300,100,300]);
let m=said(w?'brk':'work'),t=w?'انتهت الاستراحة، حان وقت التركيز'+(cfg.task?': '+cfg.task:''):(d.long?'استراحة طويلة '+mins+' دقيقة':'أحسنت! خذ استراحة '+mins+' دقائق');
if(!w){if(d.long)m+='. أحسنت، أكملت '+cfg.lbN+' جلسات، خذ استراحة طويلة '+mins+' دقيقة';else if(cfg.tips){const p=tip();if(p){m+='. '+p;t+=' - '+p}}}
if(goalHit&&cfg.gon){m+='. '+(cfg.gp||'مبارك، حققت هدفك اليومي');t+=' 🎯'}
notice(t);if(cfg.speak)speak(m)}
lastKey=key;
}
setInterval(tick,250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(st.running){sched();wake()}tick()}});
document.addEventListener('pointerdown',()=>{if(st.running&&ael&&ael.paused)queue()},{passive:true});

/* settings */
const hist=()=>LS('pomo_hist',{});
function saveDay(){SV('pomo_day',day);const h=hist();h[day.d]={n:day.n,m:day.m};const ks=Object.keys(h).sort();while(ks.length>60)delete h[ks.shift()];SV('pomo_hist',h)}
const dk=i=>{const d=new Date();d.setDate(d.getDate()-i);return d};
function stats(){$('#sn').textContent=day.n;$('#sm').textContent=day.m;
const p=Math.min(100,Math.round(day.n/cfg.goal*100)),t='هدف اليوم: '+day.n+' / '+cfg.goal+(day.n>=cfg.goal?' ✓':'');
['#pgb','#pgb2'].forEach(x=>$(x).style.width=p+'%');['#gl','#gl2'].forEach(x=>$(x).textContent=t);
const h=hist();h[day.d]={n:day.n,m:day.m};const ds=[];for(let i=6;i>=0;i--){const d=dk(i);ds.push({n:(h[d.toLocaleDateString('en-CA')]||{}).n||0,l:d.toLocaleDateString('ar',{weekday:'short'})})}
const mx=Math.max(cfg.goal,...ds.map(x=>x.n));
$('#wk').innerHTML=ds.map(x=>'<div><b>'+x.n+'</b><i style="height:'+Math.max(3,Math.round(x.n/mx*100))+'px"></i>'+x.l+'</div>').join('');
let s=0,i=day.n>0?0:1;for(;i<400;i++){if(((h[dk(i).toLocaleDateString('en-CA')]||{}).n||0)>0)s++;else break}
$('#streak').textContent='سلسلة الأيام المتتالية: '+s+(s===1?' يوم':' أيام')}
const said=k=>(k==='work'?'انتهى وقت التركيز':'انتهى وقت الاستراحة')+(cfg.name?' يا '+cfg.name:'')+(k==='work'&&cfg.task?'، أنجزت '+cfg.task:'');
function bind(){$('#nm').value=cfg.name;$('#phr').value=cfg.phrase;dpChips();$('#goal').value=cfg.goal;$('#lbn').value=cfg.lbN;$('#lbm').value=cfg.lbMin;$('#task').value=cfg.task;['warn','tips','lb'].forEach(k=>$('#'+k).checked=cfg[k]);$('#cw').value=cfg.work;$('#cb').value=cfg.brk;$('#vol').value=cfg.vol;['keep','wake','notify','vib','speak'].forEach(k=>$('#'+k).checked=cfg[k])}
const sv=()=>SV('pomo_cfg',cfg);
$('#cw').onchange=e=>{cfg.work=Math.max(1,Math.min(180,+e.target.value||30));sv();bind();restart()};
$('#cb').onchange=e=>{cfg.brk=Math.max(1,Math.min(60,+e.target.value||5));sv();bind();restart()};
$('#vol').oninput=e=>{cfg.vol=+e.target.value;sv();if(ael)ael.volume=cfg.vol};
$('#keep').onchange=e=>{cfg.keep=e.target.checked;sv();st.running&&(cfg.keep?keepOn():keepOff())};
$('#wake').onchange=e=>{cfg.wake=e.target.checked;sv();cfg.wake?wake():unwake()};
$('#speak').onchange=e=>{cfg.speak=e.target.checked;sv();if(cfg.speak)speak('تم تفعيل الإعلان الصوتي')};
$('#nm').oninput=e=>{cfg.name=e.target.value.trim();sv()};
$('#goal').onchange=e=>{cfg.goal=Math.max(1,Math.min(40,+e.target.value||8));sv();bind();stats()};
['warn','tips'].forEach(k=>$('#'+k).onchange=e=>{cfg[k]=e.target.checked;sv()});
$('#lb').onchange=e=>{cfg.lb=e.target.checked;sv();restart()};
$('#lbn').onchange=e=>{cfg.lbN=Math.max(2,Math.min(10,+e.target.value||4));sv();bind();restart()};
$('#lbm').onchange=e=>{cfg.lbMin=Math.max(1,Math.min(90,+e.target.value||15));sv();bind();restart()};
$('#task').oninput=e=>{cfg.task=e.target.value.trim();sv()};
$$('#dpp .chip').forEach(c=>c.onclick=()=>{cfg.dp={a:false,b:false,i:false};if(c.dataset.p!=='n')cfg.dp[c.dataset.p]=true;sv();dpChips();dpRender()});
['#setacc','#help'].forEach(g=>$$(g+'>details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)$$(g+'>details').forEach(o=>{if(o!==d)o.open=false})})));
$('#phr').oninput=e=>{cfg.phrase=e.target.value.trim();sv();dpRender()};
$('#toff').onclick=()=>{cfg.tl.forEach(x=>x.off=true);SV('pomo_cfg',cfg);renderTips()};
$('#ton').onclick=()=>{cfg.tl.forEach(x=>x.off=false);SV('pomo_cfg',cfg);renderTips()};
$('#tadd').onclick=()=>{cfg.tl.push({t:'',o:'',c:true});SV('pomo_cfg',cfg);renderTips();const L=$$('#tl input[type=text]');L[L.length-1].focus()};
$('#trst').onclick=e=>{const b=e.target;if(b.dataset.s){delete b.dataset.s;b.textContent='استرجاع الجمل الافتراضية';cfg.tl=TIPS.map(t=>({t,o:t,c:false}));cfg.ti=0;SV('pomo_cfg',cfg);renderTips()}else{b.dataset.s=1;b.textContent='اضغط مرة ثانية للتأكيد';setTimeout(()=>{delete b.dataset.s;b.textContent='استرجاع الجمل الافتراضية'},4000)}};
function enterFs(){$('#timer').classList.add('fs');try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}
function exitFs(){$('#timer').classList.remove('fs');try{document.fullscreenElement&&document.exitFullscreen().catch(()=>{})}catch(e){}}
$('#fsb').onclick=enterFs;$('#fsx').onclick=exitFs;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)$('#timer').classList.remove('fs')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')exitFs()});
$('#vib').onchange=e=>{cfg.vib=e.target.checked;sv()};
$('#notify').onchange=async e=>{const m=$('#nmsg'),bad=t=>{cfg.notify=false;e.target.checked=false;m.textContent=t;sv()};cfg.notify=e.target.checked;
if(cfg.notify){if(!('Notification'in window))return bad('هذا المتصفح لا يدعم الإشعارات هنا. سيظهر تنبيه داخل الصفحة وعلى شاشة القفل.');
let r=Notification.permission;if(r==='default'){try{r=await Notification.requestPermission()}catch(x){r='error'}}
if(r==='granted'){m.textContent='تم التفعيل ✓';try{new Notification('مؤقت بومودورو',{body:'الإشعارات تعمل'})}catch(x){}}
else bad(r==='denied'?'الإشعارات محظورة لهذا الموقع. فعّلها من رمز القفل بجانب العنوان في المتصفح.':'المتصفح لا يسمح بطلب الإشعارات من داخل هذه الصفحة المضمّنة. افتح الملف المحمّل أو الرابط في تبويب مستقل. التنبيه داخل الصفحة وعلى شاشة القفل يعمل دائماً.')}
sv()};
$$('[data-test]').forEach(b=>b.onclick=()=>test(b.dataset.test));
$$('#presets .chip').forEach(b=>b.onclick=()=>{cfg.work=+b.dataset.w;cfg.brk=+b.dataset.b;sv();bind();restart()});
$('#clr').onclick=()=>{day={d:today(),n:0,m:0};saveDay();stats()};
$$('#nav button').forEach(b=>b.onclick=()=>{$$('#nav button').forEach(x=>x.classList.toggle('on',x===b));$$('.tab').forEach(t=>t.classList.toggle('on',t.id===b.dataset.t))});

/* install as app (PWA) */
let ip=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('#inst').hidden=false});
$('#inst').onclick=async()=>{if(!ip)return;ip.prompt();try{await ip.userChoice}catch(e){}ip=null;$('#inst').hidden=true};
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});


/* theme */
const PRE={def:{f:['#7c5cff','#22d3ee'],b:['#34d399','#a3e635'],bg:'#0a0f1f',glow:'#1b2663',p:'#111a36',p2:'#17224a',t:'#e8ecff',m:'#93a0c8'},
sunset:{f:['#ff7a59','#ff3d81','#8b5cf6'],b:['#34d399','#22d3ee'],bg:'#140b16',glow:'#4a1d3a',p:'#201225',p2:'#2c1a33',t:'#fff1f5',m:'#c9a3b5'},
ocean:{f:['#38bdf8','#6366f1'],b:['#2dd4bf','#a3e635'],bg:'#06121c',glow:'#0c3a52',p:'#0b1f2e',p2:'#112b3f',t:'#e6f6ff',m:'#8fb3c7'}};
const grad=a=>a.length>1?'linear-gradient(135deg,'+a.join(',')+')':a[0];
let ringK='';
function ringStops(w){if(w===undefined)w=!document.body.classList.contains('brk');const L=w?cfg.th.f:cfg.th.b,k=(w?'f':'b')+L.join()+cfg.th.wave;if(k===ringK)return;ringK=k;
$('#gr').innerHTML=L.map((c,i)=>'<stop offset="'+(L.length>1?i/(L.length-1):0)+'" stop-color="'+c+'"/>').join('')+(cfg.th.wave?'<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="6s" repeatCount="indefinite"/>':'')}
function applyTheme(){const T=cfg.th,r=document.documentElement.style,set=(k,v)=>r.setProperty(k,v);
set('--bg',T.bg);set('--glow',T.glow);set('--p',T.p);set('--p2',T.p2);set('--t',T.t);set('--m',T.m);
set('--f1',T.f[0]);set('--f2',T.f[T.f.length-1]);set('--gradF',grad(T.f));set('--b1',T.b[0]);set('--b2',T.b[T.b.length-1]);set('--gradB',grad(T.b));
set('--a',T.f[0]);set('--b',T.f[T.f.length-1]);document.body.classList.toggle('wave',!!T.wave);ringK='';ringStops()}
const thSave=()=>{SV('pomo_cfg',cfg);applyTheme();$('#pvF').style.background=grad(cfg.th.f);$('#pvB').style.background=grad(cfg.th.b)};
function stopsEd(key,box){box.innerHTML='';const L=cfg.th[key];
L.forEach((c,i)=>{const w=document.createElement('div');w.className='cs';const inp=document.createElement('input');inp.type='color';inp.value=c;inp.oninput=()=>{L[i]=inp.value;thSave()};
const x=document.createElement('button');x.className='btn gh';x.textContent='×';x.title='حذف هذا اللون';x.disabled=L.length<=2;x.onclick=()=>{L.splice(i,1);renderTheme();thSave()};w.append(inp,x);box.append(w)});
if(L.length<5){const a=document.createElement('button');a.className='btn gh';a.textContent='+ لون';a.onclick=()=>{L.push(L[L.length-1]);renderTheme();thSave()};box.append(a)}}
function renderTheme(){stopsEd('f',$('#edF'));stopsEd('b',$('#edB'));$$('[data-k]').forEach(i=>i.value=cfg.th[i.dataset.k]);$('#wave').checked=!!cfg.th.wave;$('#pvF').style.background=grad(cfg.th.f);$('#pvB').style.background=grad(cfg.th.b)}
$$('[data-k]').forEach(i=>i.oninput=()=>{cfg.th[i.dataset.k]=i.value;thSave()});
$('#wave').onchange=e=>{cfg.th.wave=e.target.checked;thSave()};
$$('#thp .chip').forEach(c=>c.onclick=()=>{Object.assign(cfg.th,JSON.parse(JSON.stringify(PRE[c.dataset.th])));renderTheme();thSave()});
$('#gon').checked=cfg.gon;$('#gp').value=cfg.gp;
$('#gon').onchange=e=>{cfg.gon=e.target.checked;sv()};$('#gp').oninput=e=>{cfg.gp=e.target.value.trim();sv()};

/* colors from an image */
const rgb2hsl=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]};
const hsl2hex=(h,s,l)=>{h=((h%360)+360)%360;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return'#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('')};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),hd=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d)};
function palette(img){const S=80,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,S,S);
const d=x.getImageData(0,0,S,S).data,P=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>128)P.push([d[i],d[i+1],d[i+2]]);if(!P.length)return null;
const K=8;P.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);let C=Array.from({length:K},(_,i)=>P[Math.floor((i+.5)*P.length/K)].slice()),N=[];
for(let it=0;it<8;it++){const sm=C.map(()=>[0,0,0,0]);for(const p of P){let b=0,bd=1e9;C.forEach((c,i)=>{const dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(dd<bd){bd=dd;b=i}});const q=sm[b];q[0]+=p[0];q[1]+=p[1];q[2]+=p[2];q[3]++}
C=C.map((c,i)=>sm[i][3]?[sm[i][0]/sm[i][3],sm[i][1]/sm[i][3],sm[i][2]/sm[i][3]]:c);N=sm.map(q=>q[3])}
return C.map((c,i)=>({rgb:c,w:N[i]/P.length,hsl:rgb2hsl(...c)})).filter(o=>o.w>.004)}
function themeFrom(pal){const dom=[...pal].sort((a,b)=>b.w-a.w)[0],H=dom.hsl[0],vivid=pal.filter(o=>o.hsl[1]>.3&&o.hsl[2]>.22&&o.hsl[2]<.82).sort((a,b)=>b.w*b.hsl[1]-a.w*a.hsl[1]),got=[];
for(const o of vivid)if(got.length<5&&!got.some(g=>hd(g[0],o.hsl[0])<28))got.push([o.hsl[0],o.hsl[1],o.hsl[2]]);
const sh=[0,40,160,200,120];while(got.length<4)got.push([H+sh[got.length],.7,.58]);
const hx=g=>hsl2hex(g[0],cl(g[1],.55,.95),cl(g[2],.5,.66)),f=got.slice(0,got.length>=5?3:2).map(hx),b=got.slice(f.length,f.length+2).map(hx),s=cl(dom.hsl[1],.2,.5);
return{f,b,bg:hsl2hex(H,s,.06),glow:hsl2hex(H,cl(s+.1,.3,.6),.2),p:hsl2hex(H,s,.11),p2:hsl2hex(H,s,.16),t:hsl2hex(H,.3,.95),m:hsl2hex(H,.18,.72),sw:pal.sort((a,b)=>b.w-a.w).slice(0,6).map(o=>'#'+o.rgb.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}}
$('#imgc').onchange=e=>{const f=e.target.files[0],m=$('#imgm');if(!f)return;m.textContent='جارٍ قراءة الألوان...';const r=new FileReader();
r.onload=()=>{const img=new Image();img.onload=()=>{try{const pal=palette(img);if(!pal)throw 0;const t=themeFrom(pal);Object.assign(cfg.th,{f:t.f,b:t.b,bg:t.bg,glow:t.glow,p:t.p,p2:t.p2,t:t.t,m:t.m});
$('#imgs').innerHTML=t.sw.map(c=>'<span style="width:26px;height:26px;border-radius:8px;background:'+c+';border:1px solid var(--ln)"></span>').join('');renderTheme();thSave();m.textContent='تم تطبيق ألوان الصورة. عدّل أي لون تشاء من الأسفل.'}catch(x){m.textContent='تعذّر أخذ الألوان من هذه الصورة'}};
img.onerror=()=>{m.textContent='تعذّر قراءة الصورة'};img.src=r.result};r.onerror=()=>{m.textContent='تعذّر قراءة الملف'};r.readAsDataURL(f);e.target.value=''};
applyTheme();renderTheme();
try{if((matchMedia('(pointer:coarse)').matches||innerWidth<700)&&!matchMedia('(display-mode: standalone)').matches&&!LS('pomo_hint',0))$('#hint').classList.add('on')}catch(e){}
$('#hok').onclick=()=>{$('#hint').classList.remove('on');SV('pomo_hint',1)};
bind();stats();renderTips();dpRender();ui();tick();
if(st.running){lastDn=der().c+(der().ph==='brk'?1:0);keepOn();wake();runW()}
