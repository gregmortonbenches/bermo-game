/* The neighbourhood's daily rhythm: shop opening hours, market days, how busy the streets are.
   Real clock and real calendar (DBGH / DBGDOW override them for tests). Hours are decimal (17.5 = 5.30pm).
   Market times from Southwark Council and the markets themselves: Maltby Street Fri 5.30-9pm, Sat 10-5, Sun 11-4;
   Bermondsey Square antiques Fri 6am-2pm; the Blue Market Mon-Sat 9-5; Spa Terminus traders mostly Saturdays. */
function lifeNow(){const d=new Date(),h=window.DBGH!=null?DBGH:d.getHours()+d.getMinutes()/60,dow=window.DBGDOW!=null?DBGDOW:d.getDay();return{h,dow,wk:dow==0?2:dow==6?1:0}}
/* [weekday, saturday, sunday] as [open,close] or null for shut */
const HRS={cafe:[[7,17],[8,17.5],[8.5,17]],bakery:[[7,17],[7,16],[8,15]],florist:[[8,17.5],[8,17],[9,15]],greengrocer:[[8,18],[8,18],[9,14]],butcher:[[7,17],[7,16],null],deli:[[9,18],[9,18],[10,16]],
 pub:[[11,23],[11,24],[12,22.5]],bar:[[16,24],[12,24],[13,22]],restaurant:[[12,22.5],[12,23],[12,21.5]],fast_food:[[10,23],[10,23.5],[11,22.5]],ice_cream:[[11,20],[11,21],[11,20]],
 convenience:[[6,23],[6,23],[7,22.5]],newsagent:[[6,19],[6.5,18],[7,17]],supermarket:[[7,22],[7,22],[10,16]],post_office:[[9,17.5],[9,12.5],null],pharmacy:[[9,18],[9,17.5],[11,16]],chemist:[[9,18],[9,17.5],[11,16]],
 hairdresser:[[9,18],[9,17],null],beauty:[[9.5,19],[9.5,18],null],books:[[10,18],[10,18],[11,17]],gift:[[10,18],[10,18],[11,17]],clothes:[[10,18],[10,18],[11,17]],toys:[[10,18],[10,18],[11,17]],pet:[[9,18],[9,17.5],[10,16]],
 bicycle:[[9,18],[9,17],[10,16]],laundry:[[7,21],[7,21],[8,20]],dry_cleaning:[[8,18],[8,16],null],library:[[9,17],[9,16],null],community_centre:[[9,21],[9,17],[10,16]],charity:[[10,17],[10,17],null],
 veterinary:[[8,19],[9,16],null],gallery:[[10,18],[10,18],[12,18]],museum:[[10,17.5],[10,17.5],[10,17.5]],art:[[10,18],[10,18],[12,18]],arts_centre:[[10,22],[10,22],[12,20]],cinema:[[11,23],[10,23.5],[10,22.5]],theatre:[[18,23],[14,23],[14,20]]};
function shopHrs(t){const r=HRS[t];if(!r)return null;const{h,wk,dow}=lifeNow();let x=r[wk];/* galleries and museums rest on Mondays */if(dow==1&&(t=='gallery'||t=='museum'||t=='art'))x=null;return x}
/* places with no entry (churches, markets, the lot) never shut */
function shopOpen(sh){const t=sh[4];if(!HRS[t])return true;const x=shopHrs(t);if(!x)return false;const h=lifeNow().h;return h>=x[0]&&h<(x[1]>=24?24.01:x[1])}
function fmtH(h){h=h%24;const m=Math.round((h%1)*60),hh=Math.floor(h),ap=hh>=12?'pm':'am',h12=hh%12||12;return h12+(m?':'+String(m).padStart(2,'0'):'')+ap}
function shopClosedLine(sh){const x=shopHrs(sh[4]),{wk}=lifeNow();if(!x)return wk==2?"Shut on Sundays.":"Shut today.";const h=lifeNow().h;return h<x[0]?'Opens at '+fmtH(x[0])+'.':'Shut for the day. Back at '+fmtH(x[0])+(wk==0?'':' tomorrow')+'.'}
function shopOpenLine(sh){const x=shopHrs(sh[4]);return x?'Open until '+(x[1]>=24?'midnight':fmtH(x[1]))+'.':''}
/* which markets are trading right now */
/* pad = hours either side, for stalls that go up before and come down after trading */
function marketsOn(pad=0){const{h:h0,dow}=lifeNow(),w=(d,a,b)=>dow==d&&h0>=a-pad&&h0<b+pad;return{maltby:w(5,17.5,21)||w(6,10,17)||w(0,11,16),antiques:w(5,6,14),blue:[1,2,3,4,5,6].some(d=>w(d,9,17)),spa:w(6,9,16)}}
const anyMarket=()=>{const m=marketsOn();return m.maltby||m.antiques||m.blue||m.spa};
/* how many pedestrians the streets should hold: quiet nights, commutes, busy weekend afternoons */
function crowdTarget(){const{h,wk}=lifeNow();let n=h<5?7:h<7?12:h<9.5?(wk?18:36):h<16?(wk?34:28):h<19?(wk?30:38):h<22?26:h<24?16:7;if(anyMarket())n+=4;return Math.round(n*PERF.q.crowd)}
/* and how many cars are on the move */
function trafficTarget(){const{h,wk}=lifeNow();return Math.round(PERF.q.crowd*(h<5?7:h<7?12:h<9.5?(wk?14:30):h<16?(wk?24:22):h<19?(wk?22:32):h<22?18:h<24?12:7))}


/* ---- weather: live London conditions from Open-Meteo (free, no key). Falls back to the old date-based rain if the request is blocked or fails. ----
   WX.rain 0..1 (intensity), cloud 0..1, fog 0..1, wet = it has rained in the last few hours. Tests can set window.DBGWX={rain,cloud,fog,wet}. */
const WX={rain:0,cloud:.3,fog:0,wet:false,snow:false,temp:null,wind:0,desc:'',src:'none',ts:0};
function wxFromCode(c){/* [rain, cloud, fog, words] for the WMO codes Open-Meteo uses */
  const T={0:[0,.08,0,'clear'],1:[0,.25,0,'mostly clear'],2:[0,.55,0,'partly cloudy'],3:[0,.92,0,'overcast'],45:[0,.95,.8,'foggy'],48:[0,.95,.9,'freezing fog'],51:[.25,.9,0,'light drizzle'],53:[.4,.92,0,'drizzle'],55:[.55,.95,0,'heavy drizzle'],56:[.4,.92,0,'freezing drizzle'],57:[.55,.95,0,'freezing drizzle'],
   61:[.45,.92,0,'light rain'],63:[.7,.95,0,'rain'],65:[1,1,0,'heavy rain'],66:[.7,.95,0,'freezing rain'],67:[1,1,0,'freezing rain'],71:[.3,.95,0,'light snow'],73:[.5,.95,0,'snow'],75:[.7,1,0,'heavy snow'],77:[.3,.95,0,'snow grains'],
   80:[.5,.85,0,'showers'],81:[.75,.92,0,'heavy showers'],82:[1,1,0,'violent showers'],85:[.4,.9,0,'snow showers'],86:[.7,.95,0,'snow showers'],95:[.9,1,0,'thunderstorm'],96:[1,1,0,'thunderstorm'],99:[1,1,0,'thunderstorm']};
  return T[c]||[0,.4,0,'']}
function wxApply(j){try{const c=j.current,[r,cl,fg,w]=wxFromCode(c.weather_code);WX.rain=Math.max(r,Math.min(1,(c.precipitation||0)/4));WX.cloud=Math.max(cl*.6,(c.cloud_cover||0)/100)*(r>0?1:1);if(r>0)WX.cloud=Math.max(WX.cloud,cl);
  const vis=c.visibility;WX.fog=Math.max(fg,typeof vis=='number'&&vis<2000?Math.min(.85,(2000-vis)/1800):0);WX.temp=Math.round(c.temperature_2m);WX.wind=c.wind_speed_10m||0;WX.desc=w;WX.snow=c.weather_code>=71&&c.weather_code<=77||c.weather_code==85||c.weather_code==86;
  const h=(j.hourly&&j.hourly.precipitation)||[];WX.wet=WX.rain>.1||h.reduce((a,b)=>a+(b||0),0)>.3;WX.src='live';WX.ts=Date.now();return true}catch(e){return false}}
function wxFallback(){const r=new Date().getDate()%3==0;WX.rain=r?.6:0;WX.cloud=r?.9:.3;WX.fog=0;WX.wet=r;WX.snow=false;WX.temp=null;WX.desc=r?'rain':'';WX.src='date'}
async function wxLoad(){
  try{const c=JSON.parse(localStorage.getItem('gtab-wx')||'null');if(c&&Date.now()-c.t<20*60e3&&wxApply(c.j))return}catch(e){}
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),3500);
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=51.499&longitude=-0.073&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,visibility&hourly=precipitation&past_hours=3&forecast_hours=1&timezone=Europe%2FLondon',{signal:ac.signal});clearTimeout(to);
    const j=await r.json();if(wxApply(j)){try{localStorage.setItem('gtab-wx',JSON.stringify({t:Date.now(),j}))}catch(e){}return}}catch(e){}
  try{const c=JSON.parse(localStorage.getItem('gtab-wx')||'null');if(c&&Date.now()-c.t<6*3600e3&&wxApply(c.j)){WX.src='old';return}}catch(e){}
  if(WX.src=='none')wxFallback()}
const WXREADY=wxLoad();setInterval(()=>wxLoad(),15*60e3);
/* what the renderer and sound read each frame (DBGWX overrides for tests) */
function wxNow(){return window.DBGWX?Object.assign({},WX,window.DBGWX):WX}
const rainy=()=>wxNow().rain>.1;
function wxLine(){const w=wxNow();return w.src=='live'||w.src=='old'?'London: '+(w.temp!=null?w.temp+'°C, ':'')+(w.desc||'dry')+(w.src=='old'?' (a bit old)':''):'Weather: guessing (no live feed)'}

/* ---- daily routines: the school run and the commute ----
   Real schools and stations come from the building data (type 'school' / 'train_station'). Weekdays only; schools skip the holidays. */
let LSITES=null;
/* a walkable spot near (x,y), searching wider than nearWalk because station and school buildings are big */
function nw(x,y){for(let r=0;r<260;r+=3)for(let a=0;a<20;a++){const X=x+Math.cos(a*PI/10)*r,Y=y+Math.sin(a*PI/10)*r;if(walkable(tAt(X,Y))&&!hit(X,Y,2)&&!hitW(X,Y))return{x:X,y:Y}}return{x,y}}
function lifeSites(){if(LSITES)return LSITES;const raw={school:[],station:[]};
  for(const b of WD.b){const t=b[5];if(t!='school'&&t!='train_station')continue;const P=b[0];let sx=0,sy=0,A=0;const n=P.length/2;for(let i=0;i<P.length;i+=2){sx+=P[i];sy+=P[i+1];const j=(i+2)%P.length;A+=P[i]*P[j+1]-P[j]*P[i+1]}
    (t=='school'?raw.school:raw.station).push({x:sx/n,y:sy/n,A:Math.abs(A/2),n:b[4]})}
  const merge=(L,r,minA)=>{const out=[];for(const s of L.sort((a,b)=>b.A-a.A)){if(s.A<minA)continue;if(out.some(o=>hyp(o.x-s.x,o.y-s.y)<r))continue;const g=nw(s.x,s.y);out.push({x:g.x,y:g.y})}return out};
  const stn=merge(raw.station,120,0);{const g=nw(2540,2789);stn.push({x:g.x,y:g.y})}/* South Bermondsey rail station, from the bus-stop data */
  LSITES={schools:merge(raw.school,90,700),stations:stn};return LSITES}
function termTime(){const d=new Date(),m=d.getMonth(),dy=d.getDate();return !(m==7||(m==11&&dy>=20)||(m==0&&dy<=3)||(m==3&&dy<=12)||(m==9&&dy>=26&&dy<=30))}
let RT={t:0};
function routineStep(f){RT.t+=f;if(RT.t<30)return;RT.t=0;if(pl.car&&pl.car.type=='heli')return;
  const{h,dow}=lifeNow();if(dow<1||dow>5)return;const p=pos(),S2=lifeSites();
  const nrt=peds.filter(q=>q.rt).length;if(nrt>=9||R()>.3)return;
  const schoolIn=h>=8&&h<9&&termTime(),schoolOut=h>=15&&h<16&&termTime(),comIn=h>=7&&h<9.5,comOut=h>=17&&h<19;
  const near=L=>L.filter(s=>{const d=hyp(s.x-p.x,s.y-p.y);return d<420}).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y));
  const walkTo=(x,y,tg,o)=>{const q=mkPed({x,y});q.want=null;q.dog=null;Object.assign(q,o,{rt:{tx:tg.x,ty:tg.y,vanish:!!o.vanish,stuck:0}});delete q.vanish;peds.push(q);return q};
  const ring=(c,r0,r1)=>{for(let i=0;i<30;i++){const a=R()*PI*2,d=r0+R()*(r1-r0),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;if(walkable(tAt(x,y))&&!hit(x,y,2)&&!hitW(x,y))return{x,y}}return null};
  const kid=(x,y,tg,v)=>walkTo(x,y,tg,{kid:1,col:'#2a4a8a',trs:'#25252d',acc:'backpack',accc:'#c83a3a',hat:null,vanish:v,line:v?'"Can\'t chat, we\'ll be late for school!"':'"Home time! Mum says I can have a biscuit."'});
  const pickS=(schoolIn||schoolOut)&&(!(comIn||comOut)||R()<.5);
  if(pickS){const L=near(S2.schools);if(L.length){const s=L[R()*Math.min(L.length,3)|0];
    if(schoolIn){const sp=ring(p,50,220);if(sp&&hyp(sp.x-s.x,sp.y-s.y)>40){kid(sp.x,sp.y,s,true);if(R()<.6){const a=walkTo(sp.x+3,sp.y+2,s,{vanish:true,line:'"Come on, no dawdling. Where\'s your book bag?"'});a.rt.slow=1}}}
    else if(hyp(s.x-p.x,s.y-p.y)<260){const sp=ring(s,2,8);const tg=ring(s,120,220);if(sp&&tg){kid(sp.x,sp.y,tg,false);if(R()<.5)kid(sp.x+2,sp.y+1,tg,false)}}}}
  else if(comIn||comOut){const L=near(S2.stations);if(L.length){const s=L[0];
    if(comIn){const sp=ring(p,50,220);if(sp&&hyp(sp.x-s.x,sp.y-s.y)>60)walkTo(sp.x,sp.y,s,{vanish:true,fast:1,line:['"Can\'t stop, the 8:12 is due!"','"Sorry, running late. Coffee first, then train."','"Mornin\'. London Bridge, here I come."'][R()*3|0]})}
    else if(hyp(s.x-p.x,s.y-p.y)<260){const sp=ring(s,2,10),tg=ring(s,150,300);if(sp&&tg)walkTo(sp.x,sp.y,tg,{fast:1,line:['"Home, dinner, sofa."','"Long day. Pub or sofa? Sofa."','"Evening! Is it Friday yet?"'][R()*3|0]})}}}}
/* one step of a goal-directed walker; returns true when it should be removed */
function routineMove(q,f){const r=q.rt,dx=r.tx-q.x,dy=r.ty-q.y,d=hyp(dx,dy);if(d<9){if(r.vanish)return true;delete q.rt;return false}
  const want=Math.atan2(dy,dx),sp=(q.fast?.062:r.slow?.045:.05)*f;
  for(const o of [0,.45,-.45,.9,-.9,1.5,-1.5]){const a=want+o,nx=q.x+Math.cos(a)*sp,ny=q.y+Math.sin(a)*sp;if(walkable(tAt(nx,ny))&&!hit(nx,ny,2)&&!hitW(nx,ny)){q.x=nx;q.y=ny;q.a+=Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a))*Math.min(1,.25*f);q.walk+=f;r.stuck=0;return false}}
  r.stuck+=f;return r.stuck>240}

/* ---------- neighbours with something to do: stopping for a chat, sitting on a bench, checking their phone ---------- */
let SOCT=0;
const socDry=()=>window.DBGRAIN!=null?!(window.DBGRAIN>0):!rainy();
const socFree=q=>!q.rt&&!q.postie&&!q.chat&&!q.sit&&!q.go&&!(q.talk>0)&&!(q.startle>0)&&!(q.dodge>0)&&!(q.phone>0)&&!(q.social>0);
const socOk=(x,y)=>walkable(tAt(x,y))&&!hit(x,y,1);
function socialEnd(q){const m=q.chat?q.chat.mate:q.go&&(q.go.mate||q.go.wait);for(const o of[q,m]){if(!o)continue;if(o!==q&&!(o.chat&&o.chat.mate===q)&&!(o.go&&(o.go.mate===q||o.go.wait===q)))continue;delete o.chat;delete o.go;o.social=900;o.t=0}}
/* a free seat on a bench (two to a bench), with somewhere to stand in front of it */
function benchSeat(x,y,r0,r1){const L=(window.R3&&R3.benches)||[],out=[];for(const b of L){const d=hyp(b.x-x,b.y-y);if(d<r0||d>r1)continue;const fx=Math.cos(b.a),fy=Math.sin(b.a),front=[[1.5,0],[1,0],[.3,2],[.3,-2]].map(([f,s])=>({x:b.x+fx*f-fy*s,y:b.y+fy*f+fx*s})).find(o=>socOk(o.x,o.y));if(!front)continue;
    for(const s of[-.58,.58]){const sx=b.x-fy*s+fx*.1,sy=b.y+fx*s+fy*.1;if(!peds.some(q=>{const t=q.sit||q.go&&q.go.seat;return t&&hyp(t.x-sx,t.y-sy)<.7}))out.push({x:sx,y:sy,a:b.a,front,d})}}
  return out.length?out[R()*out.length|0]:null}
function sitDown(q,s,t){delete q.go;q.sit={x:s.x,y:s.y,a:s.a,front:s.front,t};q.x=s.x;q.y=s.y;q.a=s.a;q.mv=false}
function startChat(a,b){delete a.go;delete b.go;const t=60*(8+R()*18);a.chat={mate:b,lead:1,say:1,turn:90,t};b.chat={mate:a,say:0,t};a.mv=b.mv=false}
/* some people are already sitting, or already deep in conversation, when you come across them */
function socialSpawn(q){if(q.rt||q.postie)return;const p=pos(),r=R();
  if(r<.16&&socDry()&&peds.filter(o=>o.sit).length<5){const s=benchSeat(p.x,p.y,30,230);if(s){q.dog=null;sitDown(q,s,60*(30+R()*90))}}
  else if(r<.32&&peds.length<crowdTarget()){const a=R()*PI*2,x=q.x+Math.cos(a)*2.1,y=q.y+Math.sin(a)*2.1;if(socOk(x,y)){const m=mkPed({x,y});m.dog=null;peds.push(m);q.a=a;m.a=a+PI;startChat(q,m)}}}
function socialStep(f){for(const q of peds){if(q.social>0)q.social-=f;if(q.startle>0||q.dodge>0){if(q.chat||q.go)socialEnd(q);if(q.sit){delete q.sit;q.social=900}q.phone=0}else if(q.talk>0){if(q.chat||q.go)socialEnd(q);q.phone=0}}
  if((SOCT+=f)<45)return;SOCT=0;const p=pos(),near=peds.filter(q=>socFree(q)&&hyp(q.x-p.x,q.y-p.y)<150);if(!near.length)return;const q=near[R()*near.length|0],r=R();
  if(r<.45){if(peds.filter(o=>o.chat||o.go&&(o.go.mate||o.go.wait)).length>=6)return;const m=near.find(o=>o!==q&&hyp(o.x-q.x,o.y-q.y)<30);if(m){q.go={mate:m,t:600};m.go={wait:q};m.mv=false}}
  else if(r<.68){if(socDry()&&peds.filter(o=>o.sit||o.go&&o.go.seat).length<5){const s=benchSeat(q.x,q.y,0,45);if(s&&!q.dog)q.go={seat:s,t:700}}}
  else if(r<.9&&peds.filter(o=>o.phone>0).length<3){q.phone=60*(4+R()*9);q.mv=false}}
/* true while someone is busy being sociable, so the ordinary wandering leaves them be */
function socialMove(q,f){const turn=a=>q.a+=Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a))*Math.min(1,.12*f),
    walk=(x,y)=>{const dx=x-q.x,dy=y-q.y,d=hyp(dx,dy),st=Math.min(d,.045*f),w=Math.atan2(dy,dx);for(const o of[0,.5,-.5,1.1,-1.1]){const nx=q.x+Math.cos(w+o)*st,ny=q.y+Math.sin(w+o)*st;if(socOk(nx,ny)){q.x=nx;q.y=ny;turn(w+o);q.walk+=f;q.mv=true;return true}}return false};
  const c=q.chat;if(c){const m=c.mate;if(!m.chat||m.chat.mate!==q||!peds.includes(m)){socialEnd(q);delete q.chat;return false}turn(Math.atan2(m.y-q.y,m.x-q.x));q.mv=false;
    if(c.lead){if((c.turn-=f)<=0){c.turn=60*(1.5+R()*3);c.say^=1;m.chat.say=c.say^1}if((c.t-=f)<=0){socialEnd(q);const a=Math.atan2(q.y-m.y,q.x-m.x);for(const[o,d]of[[q,a],[m,a+PI]]){o.a=d+(R()-.5);o.mv=true;o.t=150}}}return true}
  const g=q.go;if(g){q.mv=false;if(g.wait){const o=g.wait;if(!peds.includes(o)||!o.go||o.go.mate!==q){delete q.go;return false}turn(Math.atan2(o.y-q.y,o.x-q.x));return true}
    g.t-=f;if(g.mate){const m=g.mate;if(!peds.includes(m)||!m.go||m.go.wait!==q||g.t<0){socialEnd(q);return false}if(hyp(m.x-q.x,m.y-q.y)<=2.3){startChat(q,m);return true}if(!walk(m.x,m.y)){socialEnd(q);return false}return true}
    const s=g.seat;if(hyp(s.front.x-q.x,s.front.y-q.y)<.7){sitDown(q,s,60*(20+R()*60));return true}if(g.t<0||!walk(s.front.x,s.front.y)){delete q.go;q.social=900;return false}return true}
  const s=q.sit;if(s){q.mv=false;q.a=s.a;if((s.t-=f)<=0||!socDry()){delete q.sit;q.x=s.front.x;q.y=s.front.y;q.social=1200;q.mv=true;q.t=90}return true}
  if(q.phone>0){q.phone-=f;q.mv=false;if(q.phone<=0){q.social=900;q.t=0}return true}
  return false}

/* seasons and dog walkers */
const xmasOn=()=>!!window.DBGXMAS||(()=>{const d=new Date(),m=d.getMonth(),n=d.getDate();return m==11||(m==0&&n<=5)})();
/* more people have a dog out first thing and at the end of the working day */
function dogChance(){const h=lifeNow().h;return(h>=6.5&&h<9)||(h>=16&&h<19.5)?.5:.3}
