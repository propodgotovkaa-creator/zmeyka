'use strict';
const $=id=>document.getElementById(id);
const labels=['В начале','В середине','В конце','В стечениях'];
const lists=[
 'рыба ракета роза радуга робот рак ракушка рысь ромашка руль',
 'баран корова гитара пирамидка корона перо барабан ворона кукуруза гора',
 'сыр топор забор помидор мухомор повар самовар комар шар светофор',
 'груша краб кружка кран дрова труба трава ведро круг зебра'
].map((s,i)=>s.split(' ').map((word,n)=>({word,src:'toys/'+(i*10+n)+'.webp'})));
const icons=[1,11,24,30];
const layer=document.createElement('canvas'),pen=layer.getContext('2d');
const modal=$('popup'),board=$('board'),ctx=board.getContext('2d');
const arrows=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
const speeds=[4.4,5.9,7.6],pace=['Медленно','Обычно','Быстро'];
const keys=new Set(),gap=.83;
let selected=0,speed=0,mode='menu',deck=[],score=0,body=[],target,bombs=[],age=0;
let cols,rows,unit,frame,last,hit,flash=0,aim=null,finger=null,historyLine=[],faceRight=true,tilt=0;
let custom=null;
if(location.hash.startsWith('#edit=')){
 try{
  const cfg=JSON.parse(decodeURIComponent(location.hash.slice(6)));
  if(Array.isArray(cfg.images)){
   const images=cfg.images.filter(x=>typeof x==='string'&&/^https:\/\//i.test(x)).slice(0,15);
   custom={...cfg,images};
  }
 }catch{}
}
const imageMap=new Map();
function graphic(src){
 if(!imageMap.has(src)){
  const img=new Image();img.onload=()=>{if(!$('game').hidden)render()};
  img.onerror=()=>{if(src.startsWith('https://'))img.src=lists[0][0].src};
  img.src=src;imageMap.set(src,img);
 }
 return imageMap.get(src)
}
function choose(i){
 selected=i;
 [...$('modes').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
}
labels.forEach((name,i)=>{
 const b=document.createElement('button');b.className='mode';
 b.innerHTML='<img src="toys/'+icons[i]+'.webp" alt="">'+name;
 b.onclick=()=>choose(i);$('modes').append(b)
});
choose(0);paint.hero();
if(custom){
 $('modes').hidden=true;
 $('prompt').textContent=custom.startText||'Собери фигурки';
 document.querySelector('h1').textContent=custom.startTitle||'Змейка';
 $('start').lastElementChild.textContent=custom.startButton||'Играть';
 $('menu').classList.add('personal');
}
function shuffle(a){
 a=a.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const inside=(x,y)=>({x:clamp(x,.25,cols-1.25),y:clamp(y,.18,rows-1.18)});
function cells(m){
 const all=[];
 for(let x=m;x<cols-m;x++)for(let y=m;y<rows-m;y++)all.push({x,y});
 return shuffle(all)
}
function newTarget(){
 const clear=cells(1).filter(p=>p.y<rows-2&&bombs.every(b=>dist(b,p)>2.12));
 const open=clear.filter(p=>body.every(q=>dist(p,q)>1.88));
 const choices=(open.length?open:clear).sort((a,b)=>dist(b,body[0])-dist(a,body[0]));
 target=choices[Math.floor(Math.random()*Math.ceil(choices.length*.52))];
 if(!target||dist(body[0],target)<2.2){
  target=cells(1).sort((a,b)=>dist(b,body[0])-dist(a,body[0]))[0];
  newBombs()
 }
 graphic(deck[score].src)
}
function newBombs(){
 const previous=bombs;
 bombs=[];age=0;
 const n=score>=8?5:score>=4?4:3;
 const candidates=[];
 for(let x=1.46;x<cols-2.38;x+=.45)
  for(let y=1.46;y<rows-2.38;y+=.45)candidates.push({x,y});
 // Leave space to steer along the frame, past other bombs and around the toy.
 for(const p of shuffle(candidates)){
  if(bombs.length===n)break;
  if(dist(p,target)<2.28||dist(p,body[0])<2.65||body.some(q=>dist(p,q)<1.45)||
     bombs.some(b=>dist(b,p)<2.4)||previous.some(q=>dist(p,q)<.5))continue;
  bombs.push(p)
 }
 if(!bombs.length){
  const p=candidates.find(p=>dist(p,target)>2.25&&dist(p,body[0])>2.5&&body.every(q=>dist(p,q)>1.22));
  if(p)bombs.push(p);
 }
}
// Each wooden link follows the head's actual route, sampled by distance.
function follow(){
 const h=body[0];
 if(dist(h,historyLine[0])>.045)historyLine.unshift({...h});
 let p=h,j=0,travelled=0;
 for(let i=1;i<body.length;i++){
  const offset=gap*i;
  while(j<historyLine.length&&travelled+dist(p,historyLine[j])<=offset){
   travelled+=dist(p,historyLine[j]);p=historyLine[j++]
  }
  const q=historyLine[j]||p,t=(offset-travelled)/(dist(p,q)||1);
  body[i]={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};
 }
 historyLine.length=Math.min(j+2,historyLine.length)
}
function arrange(){
 const x=cols*.615,y=(rows-1)/2;
 const length=Math.min(8.8,x-.55);
 const points=[];
 for(let i=0;i<=160;i++){
  const t=i/160;
  points.push({x:x-length*t,y:y+1.42*Math.sin(2*Math.PI*t)*Math.sin(Math.PI*(.2+.72*t))})
 }
 historyLine=points;
 body=[{...points[0]}];
 const total=points.slice(1).reduce((sum,p,i)=>sum+dist(p,points[i]),0);
 const links=Math.floor(total/gap)+1+score;
 while(body.length<links)body.push({...points.at(-1)});
 faceRight=true;tilt=0;follow()
}
function fit(reset=false){
 const wrap=$('available'),rim=parseFloat(getComputedStyle($('tray')).paddingLeft);
 const w=Math.max(1,wrap.clientWidth-2*rim),h=Math.max(1,wrap.clientHeight-2*rim);
 const ratio=w/h;
 const nc=ratio>=1?Math.min(23,Math.max(13,Math.round(9*ratio))):10;
 const nr=ratio>=1?Math.max(9,Math.round(nc/ratio)):Math.max(12,Math.min(20,Math.round(10/ratio)));
 const ow=cols,oh=rows,changed=nc!==cols||nr!==rows;
 cols=nc;rows=nr;
 const cell=Math.min(w/cols,h/rows);
 $('tray').style.width=cell*cols+2*rim+'px';
 $('tray').style.height=cell*rows+2*rim+'px';
 unit=Math.max(2,Math.round(cell*Math.min(2.2,devicePixelRatio*1.5)));
 layer.width=board.width=unit*cols;layer.height=board.height=unit*rows;
 if(reset){
  arrange();hit=null;bombs=[];newTarget();newBombs()
 }else if(changed&&body.length){
  const scale=p=>inside((p.x+.5)*cols/ow-.5,(p.y+.5)*rows/oh-.5);
  body[0]=scale(body[0]);historyLine=historyLine.map(scale);follow();
  target=scale(target);
  target.x=clamp(target.x,1,cols-2);target.y=clamp(target.y,1,rows-2);
  if(mode!=='hit'&&mode!=='lose'){
   bombs=[];
   if(score<deck.length&&dist(body[0],target)<1.7)newTarget();
   newBombs();
   if(mode==='run')ready()
  }
 }
 render()
}
function render(){
 if(!cols||!target||!body.length)return;
 const c=ctx,u=unit,w=board.width,h=board.height;
 c.clearRect(0,0,w,h);
 for(let j=0;j<2;j++){
  c.beginPath();const a=j*1.5;
  for(let x=1;x<cols;x++){c.moveTo(x*u+a,0);c.lineTo(x*u+a,h)}
  for(let y=1;y<rows;y++){c.moveTo(0,y*u+a);c.lineTo(w,y*u+a)}
  c.strokeStyle=j?'#ffefca9e':'#92461370';c.lineWidth=Math.max(1,u*.018);c.stroke();
 }
 c.save();c.translate(u/2,u/2);
 if(deck[score]&&mode!=='word'){
  const img=graphic(deck[score].src);
  if(img.naturalWidth){
   c.save();c.shadowColor='#602d0d86';c.shadowBlur=.08*u;c.shadowOffsetY=.1*u;
   const s=2.28*u/Math.max(img.naturalWidth,img.naturalHeight);
   const wi=img.naturalWidth*s,he=img.naturalHeight*s;
   c.drawImage(img,target.x*u-wi/2,target.y*u-he/2,wi,he);c.restore();
  }
 }
 pen.clearRect(0,0,w,h);
 pen.save();pen.translate(u/2,u/2);
 paint.trail(pen,body,u,faceRight,tilt);pen.restore();
 c.save();c.shadowBlur=u*.145;c.shadowColor='#59270097';c.shadowOffsetY=.17*u;c.shadowOffsetX=-u*.055;
 c.drawImage(layer,-u/2,-u/2);c.restore();
 for(const b of bombs)paint.bomb(c,b.x*u,b.y*u,u,b===hit?5+flash:age);
 c.restore();
}
function stop(){
 cancelAnimationFrame(frame);last=null;finger=null;aim=null;keys.clear()
}
function ready(){
 stop();mode='ready';
 $('promptStart').hidden=false;
 $('promptStart').textContent=matchMedia('(pointer:coarse)').matches?'Веди змейку пальцем':'Веди змейку мышкой'
}
function run(){
 if(mode!=='ready')return;
 mode='run';$('promptStart').hidden=true;last=null;frame=requestAnimationFrame(loop)
}
function start(){
 stop();modal.close();$('game').hidden=false;$('menu').hidden=true;$('help').hidden=true;
 $('mode').textContent=custom?'Фигурки':'Р '+labels[selected].toLowerCase();
 deck=shuffle(custom?.images.length?custom.images.map(src=>({src})):lists[selected]);
 deck.forEach(card=>graphic(card.src));
 score=0;flash=0;hit=null;
 $('total').value='0 / '+deck.length;
 ready();fit(true);
}
function move(dt){
 const head=body[0];
 let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
 let dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
 if(!keys.size&&aim){dx=aim.x-head.x;dy=aim.y-head.y}
 const distance=Math.hypot(dx,dy);
 if(distance<.001)return;
 const step=Math.min(distance,dt*speeds[speed]);
 const next=inside(head.x+step*dx/distance,head.y+step*dy/distance);
 if(dist(next,head)<.00001)return;
 if(Math.abs(dx)>.09*distance)faceRight=dx>0;
 const angle=(faceRight?1:-1)*.39*dy/distance;
 tilt+=(angle-tilt)*(1-Math.exp(-dt*16));
 body[0]=next;follow()
}
function tick(ms){
 if(mode==='hit'){
  flash+=ms/1000;
  if(flash>=.69)finish(false);
  return
 }
 // Short substeps keep collisions reliable at any frame rate and speed.
 const steps=Math.max(1,Math.ceil(ms*90/1000)),dt=ms/1000/steps;
 for(let i=0;i<steps&&mode==='run';i++){
  age+=dt;
  if(age>=5.7)newBombs();
  move(dt);
  if(age>=1&&age<5){
   hit=bombs.find(b=>dist(b,body[0])<.87);
   if(hit){mode='hit';flash=0;return}
  }
  if(dist(body[0],target)<1.25){
   body.push({...body.at(-1)});
   score++;$('total').value=score+' / '+deck.length;
   if(custom)nextWord();else pronounce();
   return
  }
 }
}
function loop(now){
 if(mode!=='run'&&mode!=='hit')return;
 const dt=last===null?0:Math.min(180,Math.max(0,now-last));last=now;
 tick(dt);render();
 if(mode==='run'||mode==='hit')frame=requestAnimationFrame(loop)
}
function show(type,title,message,button,action,img=''){
 stop();mode=type;modal.className=type;
 $('title').textContent=title;$('message').textContent=message;
 $('next').textContent=button;$('next').onclick=action;
 $('picture').hidden=!img;
 if(img)$('picture').src=img;
 $('back').hidden=type==='word'||type==='help';
 if(!modal.open)modal.showModal();
 $('next').focus({preventScroll:true})
}
function pronounce(){
 const card=deck[score-1];
 show('word','Назови фигурку','','Дальше',nextWord,card.src);
 const i=card.word.indexOf('р'),msg=$('message');
 msg.append(card.word.slice(0,selected===3?i-1:i));
 const group=document.createElement('span');
 if(selected===3){group.className='cluster';group.append(card.word[i-1])}
 const mark=document.createElement('mark');mark.textContent='р';group.append(mark);
 msg.append(group,card.word.slice(i+1));
}
function nextWord(){
 if(score>=deck.length){finish(true);return}
 modal.close();newTarget();ready();render()
}
function finish(win){
 const title=win?custom?.winTitle||'Молодец!':custom?.loseTitle||'Ой, бомбочка!';
 show(win?'win':'lose',title,win?custom?.winText||'Собраны все '+score+' фигурок!':custom?.loseText||'Собрано '+score+' из '+deck.length,custom?.restartButton||'Играть снова',start,win?'toys/14.webp':'');
}
function home(){
 stop();modal.close();mode='menu';$('menu').hidden=false;$('game').hidden=true;$('help').hidden=false;
}
function pause(){
 if(mode==='run'||mode==='ready')show('pause','Пауза','Собрано '+score+' из '+deck.length,'Продолжить',()=>{modal.close();ready();render()})
}
$('start').onclick=start;$('home').onclick=home;$('pause').onclick=pause;$('back').onclick=home;
$('help').onclick=()=>show('help','Как играть','Веди змейку мышкой без нажатия кнопок или пальцем по экрану. Можно двигаться в любую сторону. Собирай фигурки и называй их вслух.\n\nСтенки и хвост безопасны. Обходи бомбочки! Каждые 5 секунд они взрываются и меняют место.','Понятно',home);
$('speed').textContent=pace[speed];
$('speed').onclick=()=>{speed=(speed+1)%3;$('speed').textContent=pace[speed]};
modal.oncancel=e=>{e.preventDefault();if(mode==='pause')$('next').click();else if(mode!=='word')home()};
window.addEventListener('keydown',e=>{
 if($('screenInfo').open||(mode!=='ready'&&mode!=='run')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(arrows.includes(e.key)){e.preventDefault();keys.add(e.key);aim=null;run()}
 if(e.key==='Escape'||e.code==='Space'){e.preventDefault();if(!e.repeat)pause()}
});
window.addEventListener('keyup',e=>keys.delete(e.key));
const tray=$('tray');
function steer(e){
 if(mode!=='ready'&&mode!=='run')return;
 const r=board.getBoundingClientRect();
 aim=inside((e.clientX-r.left)*cols/r.width-.5,(e.clientY-r.top)*rows/r.height-.5);
 keys.clear();run()
}
tray.onpointermove=e=>{
 if(!e.isPrimary)return;
 if(e.pointerType==='mouse'||e.pointerType==='pen'||e.pointerId===finger)steer(e)
};
tray.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||(mode!=='ready'&&mode!=='run'))return;
 if(e.pointerType!=='mouse'){finger=e.pointerId;tray.setPointerCapture(finger)}
 steer(e)
};
tray.onpointerup=e=>{if(finger===e.pointerId)finger=null};
tray.onpointercancel=()=>{aim=null;finger=null};
tray.onpointerleave=e=>{if(e.pointerType!=='touch'&&finger===null)aim=null};
window.addEventListener('blur',()=>{if(mode==='run')pause()});
document.onvisibilitychange=()=>{if(document.hidden&&mode==='run')pause()};
const screenRoot=document.documentElement;
function fullscreenActive(){
 return !!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen)
}
function syncScreen(){
 const active=fullscreenActive(),label=active?'Свернуть':'На весь экран';
 $('full').setAttribute('aria-pressed',String(active));
 $('full').ariaLabel=$('full').title=label;
 $('full').querySelector('span').textContent=label;
 $('full').querySelector('path').setAttribute('d',active?
   'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5':
   'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5');
 if($('screenInfo').open)$('screenInfo').close()
}
function screenUnavailable(){
 const framed=window.self!==window.top;
 if(mode==='run')pause();
 $('screenAdvice').textContent=framed?
  'Здесь браузер не разрешил развернуть игру. Открой её в отдельной вкладке и нажми «На весь экран».':
  'Браузер не разрешил развернуть игру. Попробуй включить полный экран через меню браузера.';
 $('openAlone').hidden=!framed;
 if(framed)$('openAlone').href=location.href;
 if(!$('screenInfo').open)$('screenInfo').showModal()
}
$('closeInfo').onclick=()=>$('screenInfo').close();
$('full').onclick=async()=>{
 const active=fullscreenActive();
 const toggle=active?(document.exitFullscreen||document.webkitExitFullscreen):
   (screenRoot.requestFullscreen||screenRoot.webkitRequestFullscreen);
 if(!toggle){screenUnavailable();return}
 try{
  await toggle.call(active?document:screenRoot);
  syncScreen()
 }catch{screenUnavailable()}
};
document.addEventListener('fullscreenchange',syncScreen);
document.addEventListener('webkitfullscreenchange',syncScreen);
document.addEventListener('webkitfullscreenerror',screenUnavailable);
syncScreen();
new ResizeObserver(()=>{if(!$('game').hidden&&$('available').clientWidth)fit()}).observe($('available'));
window.addEventListener('hashchange',()=>location.reload());
