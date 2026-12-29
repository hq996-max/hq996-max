(() => {
  'use strict';
  const canvas=document.querySelector('#cat'),ctx=canvas.getContext('2d');
  const dark=matchMedia('(prefers-color-scheme: dark)'),quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const cloud=window.cloud, hug=window.hug;
  if(hug.length*3!==cloud.length) throw Error('Portrait count mismatch');
  const buckets=Array.from({length:20},()=>[]);
  const light=['#87b3ff','#5289fc','#275bea','#0b38c5'],night=['#265fd8','#4a8aff','#71acff','#c1e5ff'];
  const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>t*t*(3-2*t);
  const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
  const palettes=[light.map(rgb),night.map(rgb)];
  const buttons=[...document.querySelectorAll('.switch button')];
  const mix=(a,b,t)=>a+(b-a)*t;
  for(let k=0;k<hug.length;k++){
    const i=k*3,x=cloud[i],y=cloud[i+1],v=hug[k],angle=i*2.399963;
    const body=clamp(Math.max((y-435)/150,(x-575)/160)),loose=body*(.12+.88*((i*.618034)%1)**3);
    const spread=loose*(x>680?33:24);
    const a=cloud[i+2],b=v%8;
    const x0=x+spread*Math.cos(angle),y0=y+spread*Math.sin(angle);
    const x1=(v>>14)-96,y1=((v>>3)&2047)-64;
    // Cache the spatial part of the two oscillators in both resting poses.
    const X=y0*.019+x0*.008+a,Y=x0*.014-y0*.009+a;
    const U=y1*.019+x1*.008+a,V=x1*.014-y1*.009+a;
    const gain=[3.8,3.1,2.25,1.65][a]*(1+2.25*loose);
    buckets[a*5+b].push({
      x:x0,y:y0,
      sx:gain*Math.sin(X),cx:gain*Math.cos(X),sy:gain*Math.sin(Y),cy:gain*Math.cos(Y),
      su:1.65*Math.sin(U),cu:1.65*Math.cos(U),sv:1.65*Math.sin(V),cv:1.65*Math.cos(V),
      u:(v>>14)-96,v:((v>>3)&2047)-64,loose,
      phase:Math.sin(angle),arc:Math.cos(angle*.37),
      delay:Math.min(.22,(x/1250)*.16+.06*((k*.8327)%1)),
      core:(i*.39137827)%1<.36,response:.12+(i*.754877666)%1,dx:0,dy:0
    });
  }
  let width,height,scale,frame=0,visible=true,last=0,goal=0,progress=0,pointer=null,pulse=-Infinity,timer;
  function schedule(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(paint)}
  function paint(now){
    frame=0;
    if(!visible)return;
    const dt=Math.min(48,now-last||16),reduced=quiet.matches;
    // Use every available display tick. The motion clock is independent of refresh rate.
    const sx=Math.sin(now*.00107),cx=Math.cos(now*.00107);
    const sy=Math.sin(now*.00131),cy=Math.cos(now*.00131);
    last=now;
    progress=reduced?goal:progress+Math.sign(goal-progress)*Math.min(dt/1040,Math.abs(goal-progress));
    const t=smooth(progress),turn=4*t*(1-t),colors=palettes[+dark.matches];
    const amt=reduced?1:1-Math.exp(-dt/(pointer?34:135));
    const strength=1+.38*Math.exp(-(now-pulse)/320);
    ctx.clearRect(0,0,width,height);
    ctx.save();ctx.translate(width/2,height/2);ctx.scale(scale,scale);ctx.translate(-530,-475);
    for(let j=0;j<20;j++){
      const a=Math.floor(j/5),b=j%5;
      const size=mix([2.5,3.1,3.9,4.9][a],[1.55,2.63,3.46,4.22,5.18][b],t);
      const drift=reduced?0:mix([3.8,3.1,2.25,1.65][a],1.65,t);
      const target=colors[[0,1,2,2,3][b]];
      ctx.fillStyle='rgb('+colors[a].map((v,i)=>Math.round(mix(v,target[i],t))).join(',')+')';
      ctx.globalAlpha=mix(1,[.13,.54,.74,.95,1][b],t);
      if(ctx.globalAlpha<.02)continue;
      for(const p of buckets[j]){
        let bx,by,ax,ay;
        if(turn){
          const f=smooth(clamp((progress-p.delay)/.78)),bend=4*f*(1-f);
          const px=mix(p.x,p.u,f),py=mix(p.y,p.v,f);
          bx=px+bend*(p.phase*64-(py-475)*.39);
          by=py+bend*(p.arc*52+(px-530)*.37);
          const sway=drift*(1+2.25*p.loose*(1-t));
          ax=sway*.6*Math.sin(now*.00107+by*.019+bx*.008+a);
          ay=sway*.8*Math.cos(now*.00131+bx*.014-by*.009+a);
        }else if(t===0){
          bx=p.x;by=p.y;
          ax=.6*(sx*p.cx+cx*p.sx);ay=.8*(cy*p.cy-sy*p.sy);
        }else{
          bx=p.u;by=p.v;
          ax=.6*(sx*p.cu+cx*p.su);ay=.8*(cy*p.cv-sy*p.sv);
        }
        if(reduced){ax=ay=0}
        if(!pointer&&Math.abs(p.dx)+Math.abs(p.dy)<.015){
          ctx.fillRect(bx+ax,by+ay,size,size);
          continue;
        }
        let x=0,y=0;
        if(pointer&&!reduced){
          const u=bx-pointer.x,v=by-pointer.y,q=(u*u+v*v)/63504;
          if(q<1){
            const falloff=(1-q)**2,r=Math.max(.01,Math.sqrt(u*u+v*v));
            const push=(p.core ? .055*r : 48+55*p.response)*strength*falloff;
            const theta=(p.core ? .67 : .32)*strength*p.response*falloff;
            const expansion=1+push/r,sin=expansion*Math.sin(theta),cos=expansion*Math.cos(theta)-1;
            x=u*cos-v*sin;y=u*sin+v*cos;
          }
        }
        p.dx+=(x-p.dx)*amt;p.dy+=(y-p.dy)*amt;
        ctx.fillRect(bx+p.dx+ax,by+p.dy+ay,size,size);
      }
    }
    ctx.restore();
    if(!reduced)schedule();
  }
  function reset(){clearTimeout(timer);pointer=null;schedule()}
  function change(n){
    goal=n;
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(n===i)));
    canvas.setAttribute('aria-label',n?'A winking girl in a cat hood opens her arms for a hug.':'A cat in mid-leap, drawn with blue particles.');
    reset();
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>change(i)));
  function fit(){
    const dpr=Math.min(2,devicePixelRatio||1);
    width=canvas.clientWidth;height=canvas.clientHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    scale=Math.min(width/1160,height/1080);reset();
  }
  function move(e){
    clearTimeout(timer);
    if(!scale||quiet.matches)return;
    const r=canvas.getBoundingClientRect();
    pointer={x:(e.clientX-r.left-width/2)/scale+530,y:(e.clientY-r.top-height/2)/scale+475};schedule();
  }
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerdown',e=>{pulse=performance.now();move(e)});
  canvas.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')timer=setTimeout(reset,210)});
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')reset()});
  canvas.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);frame=0;pointer=null}
    else{last=performance.now();schedule()}
  });
  quiet.addEventListener('change',reset);dark.addEventListener('change',schedule);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
  new ResizeObserver(fit).observe(canvas);fit();
})();
