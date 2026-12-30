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
const modal=document.querySelector('dialog'),board=$('board'),ctx=board.getContext('2d');
const vectors=[[1,0],[0,1],[-1,0],[0,-1]],arrows=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
const speeds=[520,370,260],pace=['Медленно','Обычно','Быстро'];
let selected=0,speed=0,mode='menu',deck=[],score=0,body=[],target,dir=0,queue=[],bombs=[],age=0;
let cols,rows,unit,elapsed=0,frame,last,swipe,hit,flash=0,moveTime=1;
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
for(const d of [2,3,1,0]){
 const b=document.createElement('button');b.className='round';
 b.ariaLabel=['Вправо','Вниз','Влево','Вверх'][d];
 b.innerHTML='<svg style="transform:rotate('+d*90+'deg)" viewBox="0 0 24 24"><path d="M3 12H21M14 5l7 7-7 7"/></svg>';
 b.onclick=()=>turn(d);$('pad').append(b);
}
function shuffle(a){
 a=a.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const eq=(p,q)=>p.x===q.x&&p.y===q.y;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function ahead(p,d){
 const [dx,dy]=vectors[d];return {x:(p.x+dx+cols)%cols,y:(p.y+dy+rows)%rows}
}
function cells(m){
 const all=[];
 for(let x=m;x<cols-m;x++)for(let y=m;y<rows-m;y++)all.push({x,y});
 return shuffle(all)
}
function newTarget(){
 const clear=cells(1).filter(p=>p.y<rows-2&&bombs.every(b=>dist(b,p)>2.1));
 const open=clear.filter(p=>body.every(q=>dist(p,q)>1.85));
 const choices=(open.length?open:clear.filter(p=>!body.some(q=>eq(p,q)))).sort((a,b)=>dist(b,body[0])-dist(a,body[0]));
 target=choices[Math.floor(Math.random()*Math.max(1,choices.length*.54))];
 if(!target){bombs=[];target=cells(1).find(p=>body.every(q=>!eq(q,p)))}
 graphic(deck[score].src);
}
function newBombs(){
 const previous=bombs;
 bombs=[];age=0;
 const n=score>=8?5:score>=4?4:3;
 const forward=[];
 let p=body[0];
 for(let i=0;i<5;i++){p=ahead(p,dir);forward.push(p)}
 for(const p of cells(1)){
  if(bombs.length===n)break;
  if((p.y>=rows-2&&Math.abs(p.x-cols/2)<3)||dist(p,target)<2.45||dist(p,body[0])<3||body.some(q=>dist(p,q)<1.6)||
   forward.some(q=>eq(p,q))||bombs.some(b=>dist(b,p)<2.9)||previous.some(q=>eq(p,q)))continue;
  bombs.push(p)
 }
}
function fit(reset=false){
 const wrap=$('available'),rim=parseFloat(getComputedStyle($('tray')).paddingLeft);
 const w=Math.max(1,wrap.clientWidth-2*rim),h=Math.max(1,wrap.clientHeight-2*rim);
 const ratio=w/h;
 const nc=ratio>=1?Math.min(23,Math.max(13,Math.round(9*ratio))):10;
 const nr=ratio>=1?Math.max(9,Math.round(nc/ratio)):Math.max(12,Math.min(20,Math.round(10/ratio)));
 const changed=nc!==cols||nr!==rows;
 cols=nc;rows=nr;
 const cell=Math.min(w/cols,h/rows);
 $('tray').style.width=cell*cols+2*rim+'px';
 $('tray').style.height=cell*rows+2*rim+'px';
 unit=Math.max(2,Math.round(cell*Math.min(2.2,devicePixelRatio*1.5)));
 layer.width=board.width=unit*cols;layer.height=board.height=unit*rows;
 if(reset||changed){
  // Start with the silhouette of the toy on the title screen.
  const long=cols>=15;
  const y=Math.floor(rows/2),x=Math.max(long?10:7,Math.floor(cols*.61));
  const neck=long?2:1,span=long?4:3,tail=long?4:3;
  body=[{x,y}];
  const extend=(d,n)=>{for(let i=0;i<n;i++)body.push(ahead(body.at(-1),d))};
  extend(2,neck);extend(1,2);extend(2,span);extend(3,4);extend(2,tail);
  for(let i=0;i<score;i++)body.push(ahead(body.at(-1),i<y-2?3:0));
  dir=0;queue=[];elapsed=0;moveTime=1;hit=null;
  bombs=[];if(score<deck.length){newTarget();newBombs()}
  if(mode==='run')ready()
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
 const points=body.slice();
 if(moveTime<1&&moveTime>0&&dist(body[0],body[1])===1){
  const p=body[0],q=body[1];points[0]={x:q.x+(p.x-q.x)*moveTime,y:q.y+(p.y-q.y)*moveTime}
 }
 pen.clearRect(0,0,w,h);
 pen.save();pen.translate(u/2,u/2);
 paint.trail(pen,points,u,dir,cols,rows);pen.restore();
 c.save();c.shadowBlur=u*.145;c.shadowColor='#59270097';c.shadowOffsetY=.17*u;c.shadowOffsetX=-u*.055;
 c.drawImage(layer,-u/2,-u/2);c.restore();
 for(const b of bombs)paint.bomb(c,b.x*u,b.y*u,u,b===hit?5+flash:age);
 c.restore();
}
function stop(){
 cancelAnimationFrame(frame);last=null;swipe=null;queue=[];
}
function ready(){
 stop();mode='ready';$('promptStart').hidden=false;last=null;moveTime=1;elapsed=0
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
function turn(d){
 if(mode==='ready'){

  dir=d;mode='run';$('promptStart').hidden=true;last=null;
  frame=requestAnimationFrame(loop);
 }else if(mode==='run'){
  const previous=queue.length?queue.at(-1):dir;
  if(previous!==d&&queue.length<2)queue.push(d)
 }
}
function move(){
 if(queue.length)dir=queue.shift();
 const cell=ahead(body[0],dir);
 body.unshift(cell);moveTime=0;
 if(dist(cell,target)<=1.01){
  score++;$('total').value=score+' / '+deck.length;moveTime=1;
  if(custom)nextWord();else pronounce();
 }else body.pop();
}
function tick(dt){
 if(mode==='hit'){
  flash+=dt/1000;
  if(flash>=.69)finish(false);
  return
 }
 if(mode!=='run')return;
 age+=dt/1000;
 if(age>=5.7)newBombs();
 elapsed+=dt;
 if(elapsed>=speeds[speed]){
  elapsed-=speeds[speed];move()
 }
 moveTime=Math.min(1,moveTime+dt/Math.min(150,speeds[speed]*.42));
 if(mode==='run'&&age>=1&&age<5){
  hit=bombs.find(b=>eq(b,body[0]));
  if(hit){mode='hit';flash=0;moveTime=1}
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
$('help').onclick=()=>show('help','Как играть','Выбери направление стрелкой, касанием поля или свайпом. Змейка поползёт сама. Собирай фигурки и называй их вслух.\n\nЧерез край можно перейти на другую сторону. Хвост безопасен. Обходи бомбочки! Каждые 5 секунд они взрываются и меняют место.','Понятно',home);
$('speed').textContent=pace[speed];
$('speed').onclick=()=>{const progress=elapsed/speeds[speed];speed=(speed+1)%3;elapsed=progress*speeds[speed];$('speed').textContent=pace[speed]};
modal.oncancel=e=>{e.preventDefault();if(mode==='pause')$('next').click();else if(mode!=='word')home()};
window.addEventListener('keydown',e=>{
 const d=arrows.indexOf(e.key);
 if(d>=0&&(mode==='ready'||mode==='run')){e.preventDefault();if(!e.repeat)turn(d)}
 if((e.key==='Escape'||e.code==='Space')&&(mode==='ready'||mode==='run')){e.preventDefault();if(!e.repeat)pause()}
});
board.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 board.setPointerCapture(e.pointerId);swipe={x:e.clientX,y:e.clientY}
};
board.onpointercancel=()=>swipe=null;
board.onpointerup=e=>{
 if(!swipe||!e.isPrimary)return;
 let dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
 if(Math.hypot(dx,dy)<12){
  const r=board.getBoundingClientRect();dx=(e.clientX-r.left)/r.width*cols-body[0].x-.5;
  dy=(e.clientY-r.top)/r.height*rows-body[0].y-.5;
  if(mode==='run'&&Math.abs(dx)>.45&&Math.abs(dy)>.45){if(dir%2)dy=0;else dx=0}
 }
 turn(Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3)
};
window.addEventListener('blur',()=>{if(mode==='run')pause()});
document.onvisibilitychange=()=>{if(document.hidden&&mode==='run')pause()};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{$('full').hidden=true}
};
document.onfullscreenchange=()=>{$('full').ariaLabel=$('full').title=document.fullscreenElement?'Свернуть':'На весь экран'};
new ResizeObserver(()=>{if(!$('game').hidden&&$('available').clientWidth)fit()}).observe($('available'));
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('hashchange',()=>location.reload());
