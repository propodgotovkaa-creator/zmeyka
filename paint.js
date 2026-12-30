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
 const planks=[[166,20,119,104],[284,19,122,106],[406,18,107,108],[511,19,119,108],
  [810,465,148,113],[958,467,119,111],[1076,469,118,109]];
 function piece(c,box,x,y,w,h){
  const [sx,sy,sw,sh,shape]=box;
  c.save();
  c.translate(x,y);c.scale(w/sw,h/sh);c.translate(-sx,-sy);
  if(shape)c.clip(shape);
  c.drawImage(atlas,sx/3,sy/3,sw/3,sh/3,sx,sy,sw,sh);
  c.restore();
 }
 function face(c,x,y,u,right,tilt){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(right?u:-u,u);
  shadow(c,u/150);
  // Shadow underneath the wooden head, including where it overlaps the neck.
  dot(c,-.035,.018,.59,'#753c1f',.52);
  c.shadowColor='transparent';
  piece(c,[1289,216,209,180,profile],-.715,-.607,1.43,1.214);
  c.restore()
 }
 // Rounded ends overlap at pivots so the wooden pieces can turn freely.
 function joint(c,p,q,i){
  const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
  if(d<.002)return;
  c.save();c.translate(p.x,p.y);
  let angle=Math.atan2(dy,dx);
  if(Math.cos(angle)<0){c.translate(dx,dy);angle+=pi}
  c.rotate(angle);
  c.beginPath();c.roundRect(-.365,-.389,d+.73,.778,.363);c.clip();
  const panel=planks[(3*i+1)%planks.length];
  piece(c,panel,-.39,-.407,d+.78,.814);
  c.fillStyle='#53260825';c.fillRect(-.36,-.39,.055,.78);
  c.restore()
 }
 function trail(c,points,u,right,tilt){
  if(!atlas.naturalWidth)return;
  const last=points.length-1;
  c.save();c.scale(u,u);
  for(let i=last;i>=1;i--){
   const p=points[i],q=points[i-1];
   if(i===last){
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
    piece(c,[23,17,146,110,tip],-.46,-.397,1.39,.794);
    c.restore()
   }else joint(c,p,q,i)
  }
  c.restore();
  face(c,points[0].x*u,points[0].y*u,u,right,tilt)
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
