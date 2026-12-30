'use strict';
const paint=(()=>{
 const texture=new Image();
 texture.src='toys/beech.webp';
 const pi=Math.PI,ink='#372318';
 function dot(c,x,y,r,fill,h=r){
  c.beginPath();c.ellipse(x,y,r,h,0,0,pi*2);c.fillStyle=fill;c.fill();
 }
 function line(c,color,w,d){
  c.lineWidth=w;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d));
 }
 function grad(c,x,y,r,cols){
  const g=c.createRadialGradient(x,y,0,0,0,r);
  cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g
 }
 function grain(c){
  if(!texture.naturalWidth)return;
  c.save();c.clip();c.globalCompositeOperation='multiply';c.globalAlpha=.6;
  c.drawImage(texture,-200,-63,504,126);c.restore();
 }
 function shadow(c,k){
  c.shadowColor='#4e260a80';c.shadowOffsetY=7*k;c.shadowOffsetX=-2*k;c.shadowBlur=6*k;
 }
 // The original wooden sketch doubles as a sprite atlas. Coordinates below
 // are in a 1512 x 600 design space so the silhouettes keep their soft edges.
 const atlas=new Image();
 atlas.src=typeof embedded==='undefined'?'toys/juniper.webp':embedded['toys/juniper.webp'];
 const silhouette=new Path2D('M24 76 Q24 21 152 19 L272 19 Q325 13 505 17 L623 17 Q712 17 745 46 Q774 70 774 125 L774 448 Q790 450 791 463 L1074 466 Q1138 468 1140 438 L1141 358 Q1144 249 1304 252 C1361 193 1495 215 1495 309 C1495 392 1375 422 1304 365 Q1262 358 1262 400 L1262 474 Q1262 580 1154 580 L757 580 Q652 577 652 488 L652 159 Q652 130 621 130 L419 127 L169 125 Q24 128 24 76Z');
 const profile=new Path2D('M1291 309 C1291 252 1329 218 1381 218 C1449 218 1496 254 1496 307 C1496 356 1449 394 1387 394 C1324 394 1291 355 1291 309Z');
 const tip=new Path2D('M24 76 Q24 19 166 19 L169 125 Q24 128 24 76Z');
 // Keep original illumination for each of the four different corner pieces.
 const corners={
  '03':[653,447,142,132,'M653 447H775 Q775 465 795 465V579H758Q653 579 653 487Z'],
  '23':[1122,441,140,139,'M1122 465Q1141 464 1141 441H1262V478Q1262 580 1154 580H1122Z'],
  '12':[629,18,145,125,'M629 18Q774 17 774 116V143H651Q651 132 629 130Z'],
  '01':[1141,253,145,120,'M1141 373V360Q1142 253 1286 253V365Q1265 364 1262 373Z']
 };
 for(const v of Object.values(corners))v[4]=new Path2D(v[4]);
 const planks=[[166,20,119,104],[284,19,122,106],[406,18,107,108],[511,19,119,108],
  [810,465,148,113],[958,467,119,111],[1076,469,118,109]];
 const upright=[[653,139,120,101],[653,238,120,99],[653,310,120,104],[1142,359,118,101]];
 function piece(c,box,x,y,w,h){
  const [sx,sy,sw,sh,shape]=box;
  c.save();
  c.translate(x,y);c.scale(w/sw,h/sh);c.translate(-sx,-sy);
  if(shape)c.clip(shape);
  c.drawImage(atlas,sx/3,sy/3,sw/3,sh/3,sx,sy,sw,sh);
  c.restore();
 }
 function face(c,x,y,u,dir){
  c.save();c.translate(x,y);c.scale(dir===2?-u:u,u);
  c.rotate(dir===1?.23:dir===3?-.23:0);
  shadow(c,u/150);
  // Shadow underneath the wooden head, including where it overlaps the neck.
  dot(c,-.035,.018,.59,'#753c1f',.52);
  c.shadowColor='transparent';
  piece(c,[1289,216,209,180,profile],-.715,-.607,1.43,1.214);
  c.restore()
 }
 function segment(c,x,y,u,a,b,n){
  c.save();c.translate(x,y);c.scale(u,u);
  const key=''+Math.min(a,b)+Math.max(a,b);
  if(a===b){
   c.rotate(a*pi/2);
   piece(c,[22,17,148,111,tip],-.46,-.415,1,.83)
  }else if(key==='02'){
   piece(c,planks[(n*3+1)%planks.length],-.512,-.408,1.024,.816);
   c.fillStyle='#5c260b4f';c.fillRect(-.501,-.4,.022,.8);
  }else if(key==='13'){
   piece(c,upright[n%upright.length],-.408,-.513,.816,1.026);
   c.fillStyle='#5c260b54';c.fillRect(-.406,-.502,.812,.022);
  }else{
   const east=key.includes('0'),south=key.includes('1');
   piece(c,corners[key],east?-.405:-.524,south?-.405:-.524,.929,.929);
  }
  c.restore()
 }
 function trail(c,points,u,dir,cols,rows){
  if(!atlas.naturalWidth)return;
  const direction=(p,q)=>{
   const dx=q.x-p.x,dy=q.y-p.y;
   if(dx)return (dx>0)===(Math.abs(dx)<cols/2)?0:2;
   return (dy>0)===(Math.abs(dy)<rows/2)?1:3;
  };
  for(let i=points.length-1;i>0;i--){
   const p=points[i],a=direction(p,points[i-1]);
   if(i===points.length-1){
    c.save();c.translate(p.x*u,p.y*u);c.rotate(a*pi/2);c.scale(u,u);
    piece(c,[23,17,146,110,tip],-.473,-.416,1,.832);
    c.restore();
   }else segment(c,p.x*u,p.y*u,u,a,direction(p,points[i+1]),i)
  }
  // Inset only the artwork. The collision cell and wrap remain unchanged.
  const hx=Math.max(.245,Math.min(cols-1.245,points[0].x));
  const hy=Math.max(.165,Math.min(rows-1.165,points[0].y));
  face(c,hx*u,hy*u,u,dir)
 }
 function hero(){
  if(!atlas.naturalWidth)return;
  const canvas=document.getElementById('mascot'),c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  piece(c,[0,0,1512,600,silhouette],0,0,canvas.width,canvas.height)
 }
 atlas.onload=()=>{
  hero();
  if(!document.getElementById('game').hidden)render()
 };
 function bomb(c,x,y,u,t){
  c.save();c.translate(x,y);const k=u/100;
  if(t>=5){
   const q=Math.min(1,(t-5)/.7);
   c.scale(k,k);c.globalAlpha=Math.min(1,(1-q)*2.1);
   for(let i=0;i<12;i++){
    c.rotate(pi/6);dot(c,0,(30+q*99)*(i%2?.86:1),7-q*4,i%2?'#fff4ba':'#d96d29');
   }
   c.beginPath();c.arc(0,0,26+q*83,0,pi*2);c.lineWidth=5;c.strokeStyle='#fff0ae';c.stroke();
   c.scale(.4+Math.sin(q*pi)*.77,.4+Math.sin(q*pi)*.77);
   c.beginPath();for(let i=0;i<20;i++){const a=i*pi/10,r=i%2?43:81;c.lineTo(r*Math.sin(a),r*Math.cos(a))}c.closePath();
   c.fillStyle=grad(c,0,0,82,['#fffbe9','#ffe193','#ff9833','#ba4524']);c.fill();c.restore();return;
  }
  if(t<1)c.globalAlpha=.48;
  const pulse=t>4?1+.09*Math.sin(t*22):1;
  c.scale(k*pulse,k*pulse);shadow(c,k);dot(c,0,0,42,grad(c,-16,-22,44,['#796a5a','#514639','#392f28','#241d18']));
  c.shadowColor='transparent';grain(c);
  line(c,'#372518',10,'M3 -38Q4 -65 34 -56');
  line(c,'#c19869',5,'M3 -38Q4 -65 34 -56');
  dot(c,3,-38,10,'#413126',6);dot(c,34,-54,14,t>4?'#ed6128':'#e49941',9);
  c.translate(34,-54);c.rotate(t*3);
  for(let i=0;i<4;i++){c.rotate(pi/4);line(c,'#ffbb48',4,'M0 -17V17')}
  dot(c,0,0,7,'#fff3c4');c.restore()
 }
 texture.onload=hero;
 return {hero,trail,bomb,texture,atlas};
})();
