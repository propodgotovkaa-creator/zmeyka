// Сечение объёмного тела со светом сверху слева и кремовым брюшком.
// Цвета рассчитываются один раз, независимо от размера экрана.
function createSnakeArtist(root){
  const body=document.createElement('canvas');
  const ctx=body.getContext('2d');
  const head=document.createElement('div');
  head.className='part head';
  root.replaceChildren(body,head);
  let face=1,tilt=0,scale=1,pixels,depth,colors;
  const palette=new Uint32Array(256*256);
  const mix=(a,b,t)=>a+(b-a)*Math.min(1,Math.max(0,t));
  for(let row=0;row<256;row++){
    for(let col=0;col<256;col++){
      const x=col/127.5-1,y=row/127.5-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
      const sun=Math.max(0,.58*z-.81*y-.09*x);
      const shine=Math.pow(Math.max(0,.68*z-.73*y-.06*x),17);
      const rim=Math.pow(1-z,3);
      const belly=(y-.46)*14;
      const r=mix(102+104*sun+40*shine+12*rim,199+62*z,belly);
      const g=mix(29+91*sun+76*shine+7*rim,91+139*z,belly);
      const b=mix(166+90*sun+30*shine+27*rim,120+63*z,belly);
      palette[row*256+col]=Math.min(255,r)|(Math.min(255,g)<<8)|(Math.min(255,b)<<16);
    }
  }
  function resize(w,h){
    scale=Math.min(2,Math.max(1.5,devicePixelRatio),135/Math.min(w,h)*6.65);
    body.width=Math.round(w*scale);
    body.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    pixels=null;
  }
  // Растеризуем только прямоугольник вокруг змейки. Для каждого пикселя
  // выбираем ближайшую точку оси с учётом сужения тела к хвосту.
  function skin(spine,unit){
    const u=unit*scale;
    const path=spine.map((p,i)=>{
      const t=i/(spine.length-1);
      return {x:p.x*scale,y:p.y*scale,r:u*(.034+(.287+.064*Math.sin(t*Math.PI))*(1-Math.pow(t,3.5)))};
    });
    path.forEach((p,i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const factor=1/Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y));
      p.tx=(b.x-a.x)*factor;
      p.ty=(b.y-a.y)*factor;
    });
    const left=Math.floor(Math.min(...path.map(p=>p.x-p.r))-2);
    const top=Math.floor(Math.min(...path.map(p=>p.y-p.r))-2);
    const w=Math.ceil(Math.max(...path.map(p=>p.x+p.r))-left)+3;
    const h=Math.ceil(Math.max(...path.map(p=>p.y+p.r))-top)+3;
    if(!pixels||pixels.width<w||pixels.height<h){
      pixels=ctx.createImageData(Math.ceil(w/128)*128,Math.ceil(h/128)*128);
      colors=new Uint32Array(pixels.data.buffer);
      depth=new Float32Array(colors.length);
    }
    const stride=pixels.width;
    colors.fill(0,0,stride*h);
    depth.fill(2,0,stride*h);
    for(let i=path.length-1;i>0;i--){
      const a=path[i],b=path[i-1],dx=b.x-a.x,dy=b.y-a.y;
      const inv=1/(dx*dx+dy*dy||1),dr=b.r-a.r;
      const x0=Math.floor(Math.min(a.x-a.r,b.x-b.r))-1,x1=Math.ceil(Math.max(a.x+a.r,b.x+b.r))+1;
      const y0=Math.floor(Math.min(a.y-a.r,b.y-b.r))-1,y1=Math.ceil(Math.max(a.y+a.r,b.y+b.r))+1;
      for(let y=y0;y<=y1;y++){
        let k=(y-top)*stride+x0-left;
        const v=y-a.y;
        for(let x=x0;x<=x1;x++,k++){
          const s=x-a.x,t=Math.max(0,Math.min(1,(s*dx+v*dy)*inv));
          const r=a.r+t*dr,nx=(s-t*dx)/r,ny=(v-t*dy)/r;
          const d=nx*nx+ny*ny;
          if(d>depth[k]||d>1.5)continue;
          const alpha=Math.min(255,128+(1-d)*r*115);
          if(alpha<=0)continue;
          depth[k]=d;
          // Интерполируем нормали на стыках, чтобы блик не распадался на полосы.
          const tx=a.tx+(b.tx-a.tx)*t,ty=a.ty+(b.ty-a.ty)*t;
          const along=(nx*tx+ny*ty)*.95;
          const edge=(t===0&&i===path.length-1)||(t===1&&i===1);
          const col=Math.max(0,Math.min(255,128+(edge?nx:nx-along*tx)*127))|0;
          const row=Math.max(0,Math.min(255,128+(edge?ny:ny-along*ty)*127))|0;
          colors[k]=palette[row*256+col]|(alpha<<24);
        }
      }
    }
    ctx.putImageData(pixels,left,top,0,0,w,h);
    ctx.globalCompositeOperation='source-atop';
    const dot=(x,y,w,h,fill,angle=0)=>{
      ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fill();
    };
    for(let i=5;i<path.length-2;i+=4){
      const p=spine[i],a=spine[i-1],b=spine[i+1],r=path[i].r/scale;
      const angle=Math.atan2(b.y-a.y,b.x-a.x);
      const x=p.x,y=p.y-r*.1;
      dot(x,y,r*.38,r*.26,'#671ab889',angle);
      dot(x-r*.36,y-r*.28,r*.145,r*.12,'#8837ccbd',angle);
      dot(x+r*.29,y-r*.32,r*.094,r*.09,'#ffe5ffe3');
      dot(x-r*.05,y-r*.51,r*.21,r*.07,'#ffffff6b',angle);
    }
    ctx.globalCompositeOperation='source-over';
  }
  function paint(parts,unit,phase,dt){
    const h=parts[0],dx=h.x-parts[1].x,dy=h.y-parts[1].y;
    if(Math.abs(dx)>.055*unit)face=dx>0?1:-1;
    const angle=face*Math.max(-29,Math.min(29,Math.atan2(dy,Math.abs(dx))*30));
    tilt+=(angle-tilt)*(1-Math.exp(-dt*15));
    head.style.left=h.x+'px';
    head.style.top=h.y+'px';
    head.style.transform='translate(-50%,-50%) rotate('+tilt+'deg) scaleX('+face+')';
    ctx.clearRect(0,0,body.width/scale,body.height/scale);
    const end=parts.length-1;
    const spine=parts.map((p,i)=>{
      const a=parts[Math.max(0,i-1)],b=parts[Math.min(end,i+1)];
      const tx=b.x-a.x,ty=b.y-a.y;
      const amp=Math.min(1,i/4)*unit*(.135+.085*i/end)*Math.sin(i*.56-phase);
      const k=amp/Math.max(unit*.23,Math.hypot(tx,ty));
      return {x:(a.x+2*p.x+b.x)/4-ty*k,y:(a.y+2*p.y+b.y)/4+tx*k};
    });
    const smooth=[];
    for(let i=0;i<end;i++){
      const a=spine[Math.max(0,i-1)],b=spine[i],c=spine[i+1],d=spine[Math.min(end,i+2)];
      smooth.push(b,{x:(9*(b.x+c.x)-a.x-d.x)/16,y:(9*(b.y+c.y)-a.y-d.y)/16});
    }
    smooth.push(spine[end]);
    skin(smooth,unit);
  }
  return {resize,paint};
}
