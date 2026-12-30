'use strict';
const $ = id => document.getElementById(id);
const menu=$('menu'), game=$('game'), field=$('field'), snake=$('snake');
const target=$('target'), pointer=$('pointer'), dialog=document.querySelector('dialog');
const names=['В начале','В середине','В конце'];
const decks=[
  'роза рога ракушка ракетка рыба рак робот радуга ручка рысь',
  'перо ворона гитара баран корова помидоры пирамидка муравьи барабан кукуруза',
  'топор забор сыр мухомор повар помидор костёр комар самовар зефир'
].map((line,row)=>line.split(' ').map((word,col)=>({word,row,col})));
const custom=readCustom();
const preload=['art/head.webp','art/field.webp','assets/game-bomb.svg','assets/bomb-explosion.svg'].map(src=>{
  const img=new Image();
  img.src=src;
  return img;
});
let selected=0, deck=[], count=0, state='menu', frame=0, last=0;
let width,height,unit,goal,bombs=[],parts=[],trail=[],aim=null,finger=null,delay=0;
let lastInput='';
const keys=new Set();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(x,y)=>({x,y});
const place=(el,p)=>{el.style.left=p.x+'px';el.style.top=p.y+'px'};
function element(parent,cls){
  const el=document.createElement('div');
  el.className=cls;
  parent.append(el);
  return el;
}
function readCustom(){
  if(!location.hash.startsWith('#edit='))return null;
  try{
    const data=JSON.parse(decodeURIComponent(location.hash.slice(6)));
    for(const k of ['startTitle','startText','startButton','winTitle','winText','loseTitle','loseText','restartButton'])
      if(typeof data[k]!=='string')return null;
    data.images=data.images.filter(x=>typeof x==='string'&&/^https:\/\//i.test(x)).slice(0,15);
    return data;
  }catch{return null}
}
function showCard(container,card){
  container.replaceChildren();
  if(card.url){
    const img=new Image();
    img.alt='Картинка';
    img.className='custom';
    img.onerror=()=>showCard(container,decks[0][6]);
    img.src=card.url;
    container.append(img);
    return;
  }
  const img=element(container,'card');
  img.style.backgroundImage='url(art/'+card.row+'.webp)';
  img.style.setProperty('--x',card.col*100/9+'%');
  img.role='img';
  img.ariaLabel=card.word;
}
function choose(i){
  selected=i;
  [...$('choices').children].forEach((el,n)=>el.setAttribute('aria-pressed',i===n));
}
names.forEach((name,i)=>{
  const button=document.createElement('button');
  button.className='option';
  showCard(button,decks[i][[0,4,2][i]]);
  button.insertAdjacentHTML('beforeend','<span>'+name+'</span><span class="chosen"><svg><use href="#check"/></svg></span>');
  button.onclick=()=>choose(i);
  $('choices').append(button);
});
choose(0);
if(custom){
  menu.classList.add('customMenu');
  const title=document.querySelector('h1');
  title.textContent=custom.startTitle;
  title.style.cssText='font-size:1.1em;line-height:1.1;overflow-wrap:anywhere;transform:none';
  title.ariaLabel=custom.startTitle;
  $('prompt').textContent=custom.startText;
  $('start').lastElementChild.textContent=custom.startButton;
  $('choices').hidden=true;
  document.title=custom.startTitle;
}
for(let i=0;i<22;i++){
  const dot=document.createElement('i');
  dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;--d:'+(Math.random()*.45+.24)+'vmin;animation-delay:-'+Math.random()*10+'s';
  $('lights').append(dot);
}
function shuffle(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function stop(){
  cancelAnimationFrame(frame);
  clearTimeout(delay);
  aim=finger=null;
  keys.clear();
  pointer.hidden=true;
  last=0;
}
function changeScreen(home){
  stop();
  dialog.close();
  menu.hidden=!home;
  game.hidden=home;
  $('help').hidden=!home;
  $('pauseBtn').hidden=$('menuBtn').hidden=home;
  if(home)state='menu';
}
function measure(){
  width=field.clientWidth;
  height=field.clientHeight;
  unit=Math.min(width,height)/6.65;
  game.style.setProperty('--u',unit+'px');
}
function start(){
  changeScreen(false);
  deck=shuffle(custom?(custom.images.length?custom.images.map(url=>({url})):decks[0]):decks[selected]);
  count=0;
  $('mode').textContent=custom?'Собери картинки':'Р '+names[selected].toLowerCase();
  measure();
  resetSnake();
  round();
}
function resetSnake(){
  snake.replaceChildren();
  parts=[];
  for(let i=0;i<8+Math.min(count,5);i++)grow(point(width*.46-i*.24*unit,height*.55));
  trail=parts.map(p=>point(p.x,p.y));
  draw();
}
function grow(p){
  const el=document.createElement('div');
  el.className=parts.length?'part':'part head';
  snake.prepend(el);
  parts.push({...point(p.x,p.y),el});
}
function draw(){
  parts.forEach((p,i)=>{
    if(i)p.el.style.setProperty('--scale',Math.min(.69,.22+.115*(parts.length-i)));
    place(p.el,p);
  });
  const h=parts[0],dx=h.x-parts[1].x,dy=h.y-parts[1].y;
  if(Math.abs(dx)>.02*unit)h.el.style.setProperty('--face',dx>0?-1:1);
  h.el.style.setProperty('--tilt',clamp(dy/unit*78,-20,20)*(dx>=0?1:-1)+'deg');
}
// Свободные коридоры у стен и между бомбами шире головы змейки.
function layout(){
  const candidates=[];
  for(let x=1.16;x<width/unit-1.05;x+=.42)
    for(let y=1.16;y<height/unit-1.05;y+=.42)candidates.push(point(x*unit,y*unit));
  const far=shuffle(candidates).sort((a,b)=>distance(b,parts[0])-distance(a,parts[0]));
  const n=Math.max(1,Math.ceil(far.length*.4));
  goal=shuffle(far.slice(0,n)).find(p=>parts.every(q=>distance(p,q)>1.4*unit))||far[0];
  place(target,goal);
  bombs=[];
  $('obstacles').replaceChildren();
  const limit=Math.min(4+Math.floor(count/3),Math.floor(width*height/(unit*unit*12)));
  for(const p of shuffle(candidates)){
    if(bombs.length>=limit)break;
    if(Math.min(p.x,width-p.x,p.y,height-p.y)<1.61*unit ||
      distance(p,goal)<1.77*unit || parts.some(q=>distance(p,q)<1.56*unit) ||
      bombs.some(b=>distance(p,b)<2.04*unit))continue;
    const el=element($('obstacles'),'bomb');
    place(el,p);
    bombs.push({...p,el});
  }
}
function round(){
  $('score').value=count+' / '+deck.length;
  target.hidden=false;
  showCard(target,deck[count]);
  layout();
  resume();
}
function resume(){
  stop();
  dialog.close();
  state='play';
  frame=requestAnimationFrame(loop);
}
// Запоминаем путь головы по расстоянию, независимо от частоты кадров.
function followTrail(){
  const h=parts[0], gap=unit*.26;
  if(distance(h,trail[0])>gap*.10)trail.unshift(point(h.x,h.y));
  let from=h,offset=0,j=0;
  for(let i=1;i<parts.length;i++){
    while(j<trail.length && offset+distance(from,trail[j])<=i*gap){
      offset+=distance(from,trail[j]);
      from=trail[j++];
    }
    const to=trail[j]||from;
    const ratio=(i*gap-offset)/(distance(from,to)||1);
    parts[i].x=from.x+(to.x-from.x)*ratio;
    parts[i].y=from.y+(to.y-from.y)*ratio;
  }
  trail.length=Math.min(j+2,trail.length);
}
function step(dt){
  const h=parts[0];
  let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
  let dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
  if(keys.size){dx*=unit;dy*=unit}
  else if(aim){dx=aim.x-h.x;dy=aim.y-h.y}
  const length=Math.hypot(dx,dy);
  if(length<.01)return;
  const k=Math.min(1,dt*unit*3.25/length);
  h.x=clamp(h.x+dx*k,.46*unit,width-.46*unit);
  h.y=clamp(h.y+dy*k,.46*unit,height-.46*unit);
  followTrail();
  draw();
  const hit=bombs.find(b=>distance(h,b)<unit*.73);
  if(hit){
    stop();
    state='hit';
    hit.el.className='boom';
    delay=setTimeout(lose,380);
  }else if(distance(h,goal)<unit*.96){
    stop();
    target.hidden=true;
    grow(parts.at(-1));
    $('score').value=++count+' / '+deck.length;
    if(custom)advance();
    else pronounce();
  }
}
function loop(t){
  if(state!=='play')return;
  const dt=last?Math.min((t-last)/1000,.045):0;
  last=t;
  step(dt);
  if(state==='play'&&last===t)frame=requestAnimationFrame(loop);
}
function panel(type,title,msg,label,action,alt,alternate,icon){
  stop();
  state=type;
  dialog.className=type;
  $('heading').textContent=title;
  $('message').textContent=msg;
  $('next').textContent=label;
  $('next').onclick=action;
  $('other').hidden=!alt;
  $('other').textContent=alt||'';
  $('other').onclick=alternate||null;
  $('dismiss').hidden=type!=='help';
  const picture=$('picture');
  picture.replaceChildren();
  if(icon){
    const img=new Image();
    img.className='custom';
    img.src=icon;
    picture.append(img);
  }
  if(!dialog.open)dialog.showModal();
  $('next').focus({preventScroll:true});
}
function pronounce(){
  const card=deck[count-1];
  panel('word','Назови картинку','','Дальше',advance);
  showCard($('picture'),card);
  for(const letter of card.word){
    if(letter!=='р')$('message').append(letter);
    else{
      const mark=document.createElement('mark');
      mark.textContent=letter;
      $('message').append(mark);
    }
  }
}
function advance(){
  if(count<deck.length){round();return}
  panel('win',custom?.winTitle||'Отлично!',custom?.winText||'Все картинки собраны! '+count+' из '+deck.length,
    custom?.restartButton||'Играть ещё',start,'В меню',home,'art/head.webp');
}
function lose(){
  panel('lose',custom?.loseTitle||'Ой, бомбочка!',custom?.loseText||'Собрано '+count+' из '+deck.length+'. Попробуешь ещё раз?',
    custom?.restartButton||'Играть снова',start,'В меню',home,'assets/game-bomb.svg');
}
function home(){changeScreen(true)}
function pause(){
  if(state==='play')panel('paused','Пауза','Собрано '+count+' из '+deck.length,'Продолжить',resume,'В меню',home,'art/head.webp');
}
function help(){
  panel('help','Как играть',custom?.startText||'Веди змейку мышкой, пальцем или стрелками. Собери 10 картинок и назови каждую вслух.\n\nСтенок и хвоста касаться можно. Берегись бомбочек!','Понятно',home);
}
function steer(e){
  lastInput=e.pointerType;
  const rect=field.getBoundingClientRect();
  aim=point(clamp(e.clientX-rect.left,.46*unit,width-.46*unit),clamp(e.clientY-rect.top,.46*unit,height-.46*unit));
  place(pointer,aim);
  pointer.hidden=false;
}
game.onpointerdown=e=>{
  if(state!=='play'||!e.isPrimary||e.button!==0)return;
  finger=e.pointerId;
  game.setPointerCapture(finger);
  steer(e);
};
game.onpointermove=e=>{
  if(state==='play'&&e.isPrimary&&(e.pointerType==='mouse'||finger===e.pointerId))steer(e);
};
game.onpointerup=e=>{if(finger===e.pointerId)finger=null};
game.onpointercancel=()=>{aim=finger=null;pointer.hidden=true};
game.onpointerleave=e=>{if(e.pointerType==='mouse'&&lastInput==='mouse'&&finger===null){aim=null;pointer.hidden=true}};
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&state==='play'){e.preventDefault();pause();return}
  if(e.code==='Space'&&(state==='play'||state==='paused')&&!$('full').matches(':focus-visible')){
    e.preventDefault();
    if(!e.repeat)(state==='play'?pause:resume)();
    return;
  }
  if(state==='play'&&e.key.startsWith('Arrow')){
    e.preventDefault();
    keys.add(e.key);
    aim=null;
    pointer.hidden=true;
  }
});
window.addEventListener('keyup',e=>keys.delete(e.key));
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
dialog.oncancel=e=>{
  e.preventDefault();
  if(state==='paused')resume();
  else if(state==='help')home();
};
new ResizeObserver(()=>{
  if(game.hidden||!field.clientWidth||!field.clientHeight||
    (field.clientWidth===width&&field.clientHeight===height))return;
  const w=width,h=height;
  measure();
  aim=finger=null;
  pointer.hidden=true;
  for(const p of parts){
    p.x=clamp(p.x*width/w,.46*unit,width-.46*unit);
    p.y=clamp(p.y*height/h,.46*unit,height-.46*unit);
  }
  trail=parts.map(p=>point(p.x,p.y));
  followTrail();
  draw();
  if(state==='play'||state==='paused')layout();
}).observe(field);
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{$('full').hidden=true}
};
document.onfullscreenchange=()=>{
  const full=!!document.fullscreenElement;
  $('full').title=$('full').ariaLabel=full?'Свернуть':'На весь экран';
  $('full').querySelector('use').setAttribute('href',full?'#shrink':'#expand');
};
$('start').onclick=start;
$('menuBtn').onclick=home;
$('pauseBtn').onclick=pause;
$('help').onclick=help;
$('dismiss').onclick=home;
window.addEventListener('hashchange',()=>location.reload());
