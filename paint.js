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
 function face(c,x,y,u,dir){
  c.save();c.translate(x,y);c.scale(u/100,u/100);shadow(c,u/100);
  const mirror=dir===2?-1:1;
  dot(c,0,0,61,grad(c,-19,-27,65,['#ffdbac','#f2bb81','#df9255','#9a5026']),51);c.shadowColor='transparent';
  grain(c);c.scale(mirror,1);c.rotate(dir===1?.16:dir===3?-.16:0);
  const offset=dir%2?0:10;
  c.translate(offset,dir===3?-6:1);
  for(const side of [-1,1]){
   dot(c,side*33,13,9,'#c35035ac',7);
   dot(c,side*20,-5,6.9,ink);dot(c,side*20+1,-7.4,1.9,'#fff5da');
  }
  line(c,ink,3.5,'M-12 17 Q-1 30 12 17');
  c.restore();
 }
 function segment(c,x,y,u,a,b,n){
  c.save();c.translate(x,y);c.scale(u/100,u/100);
  c.rotate(a*pi/2);
  const turn=(b-a+4)%4;
  if(turn===3)c.scale(1,-1);
  const bent=turn%2;
  if(turn===0){dot(c,2,0,40,'#b97036');c.restore();return}
  const path=bent?'M51 0 L39 0 Q0 0 0 39 L0 51':'M51 0H-51';
  c.lineCap='butt';
  const stroke=(color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))};
  stroke('#995124',82);
  if(bent){
   const g=c.createRadialGradient(45,45,3,45,45,88);
   ['#89431d','#b76a35','#c58450','#d99760','#85431f'].forEach((s,i)=>g.addColorStop(i/4,s));stroke(g,79)
  }else{
   const g=c.createLinearGradient(0,-41,0,41);
   const colors=['#8c411d','#d69051','#d79a65','#c9814b','#b66c35','#793919'];
   if(a===2)colors.reverse();
   colors.forEach((s,i)=>g.addColorStop(i/5,s));stroke(g,79);
  }
  c.beginPath();
  if(bent){
   c.moveTo(51,-40);c.quadraticCurveTo(-40,-40,-40,51);c.lineTo(40,51);c.quadraticCurveTo(40,40,51,40);c.closePath();
  }else c.rect(-50,-40,100,80);
  grain(c);
  const cream='#ffe1a4bb';
  if(bent||n%3===1){
   line(c,cream,4,'M-20 22Q-6 3 22 -14');dot(c,-4,-11,6,cream,10);dot(c,12,9,11,cream,5);dot(c,25,-19,4,cream)
  }else if(n%3===2){
   line(c,cream,5,'M-32 23 Q-17 -6 0 9 T31 -5');
   dot(c,-16,-17,4.6,cream);dot(c,3,-15,3,cream)
  }else{
   line(c,cream,6,'M-32 -24 Q0 11 32 -24');dot(c,0,17,5,cream);dot(c,-19,12,3,cream);dot(c,19,12,3,cream)
  }
  c.fillStyle='#6e341644';c.fillRect(48,-40,2.5,80);c.fillStyle='#ffdeb36e';c.fillRect(45,-38,2,76);
  c.restore()
 }
 function trail(c,points,u,dir,cols=999,rows=999){
  const direction=(p,q)=>{
   const dx=q.x-p.x,dy=q.y-p.y;
   if(dx)return (dx>0)===(Math.abs(dx)<cols/2)?0:2;
   return (dy>0)===(Math.abs(dy)<rows/2)?1:3;
  };
  c.save();const k=u/100;
  for(let i=points.length-1;i>0;i--){
   const p=points[i],a=direction(p,points[i-1]),b=points[i+1]?direction(p,points[i+1]):(a+2)%4;
   const x=p.x*u,y=p.y*u;
   if(i===points.length-1){
    c.save();c.translate(x,y);c.rotate(a*pi/2);c.scale(k,k);
    c.beginPath();c.moveTo(52,-41);c.bezierCurveTo(-69,-42,-65,41,52,41);c.closePath();
    c.fillStyle=grad(c,7,-17,66,['#edb782','#cd8952','#ad6331','#7b391b']);c.fill();grain(c);
    dot(c,3,2,5,'#efd2a4');dot(c,-14,-7,3.5,'#efd2a4');c.restore();
   }else segment(c,x,y,u,a,b,i)
  }
  face(c,points[0].x*u,points[0].y*u,u,dir);
  c.restore()
 }
 function hero(){
  const c=document.getElementById('mascot').getContext('2d');c.clearRect(0,0,1400,300);
  const coords=[[13,0],[12,0],[11,0],[11,1],[11,2],[10,2],[9,2],[8,2],[8,1],[8,0],[7,0],[6,0],[5,0],[5,1],[5,2],[4,2],[3,2],[2,2],[2,1],[2,0],[1,0],[0,0]];
  c.save();c.translate(91,58);trail(c,coords.map(([x,y])=>({x,y})),93,0);c.restore();
 }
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
 return {hero,trail,bomb,texture};
})();
