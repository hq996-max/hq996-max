/* Atmospheric layer for the lab. Coordinates and input are local to the stage. */
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const cyan = '89,228,255', lilac = '176,128,255', blue = '95,136,255';
  const active = new WeakMap();
  window.startOrbit = function startOrbit(canvas) {
    active.get(canvas)?.();
    const stage = canvas.parentElement, ctx = canvas.getContext('2d');
    if (!stage || !ctx) return () => {};
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width=0, height=0, cx=0, cy=0, ratio=1, size=0;
    let request=0, prev=0, t=0, targetX=0, targetY=0, mx=0, my=0;
    let burst=-10, bx=0, by=0, visible=true, stopped=false;
    let seed=170219;
    function random() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed/4294967296;
    }
    const colors=[cyan,lilac,blue];
    const haze = colors.map(c => {
      const tex=document.createElement('canvas');
      tex.width=tex.height=128;
      const x=tex.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
      for (const [p,a] of [[0,1],[.08,.75],[.24,.32],[.55,.085],[1,0]]) g.addColorStop(p,'rgba('+c+','+a+')');
      x.fillStyle=g; x.fillRect(0,0,128,128);
      return tex;
    });
    const stars=Array.from({length:500},()=>({
      x:random(),y:random(),r:.32+Math.pow(random(),5)*1.24,
      z:.3+.7*random(), phase:random()*tau, col:Math.floor(3*random())
    }));
    function glow(x,y,r,color,alpha) {
      ctx.globalAlpha=alpha;
      ctx.drawImage(haze[color],x-r,y-r,r*2,r*2);
    }
    function draw() {
      if (!width || !height || stopped) return;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      const age=t-burst, pulse=Math.exp(-age*1.7);
      const q=Math.max(.72,Math.min(1.28,size/700));
      const n=Math.min(500,Math.max(55,Math.ceil(width*height/4100)));
      for(let i=0;i<n;i++){
        const s=stars[i],z=s.z*s.z,near=s.r>1.34;
        const dx=s.x*width-bx,dy=s.y*height-by,d=Math.hypot(dx,dy)+1;
        const p=pulse*(1-Math.exp(-age*10))*Math.exp(-d/340)*70*z;
        const x=s.x*width-mx*16*z+5*Math.sin(s.phase+t*.16)+dx/d*p;
        const y=((s.y*height-t*(.38+1.1*z)+height)%height+height)%height-my*11*z+dy/d*p;
        const edge=Math.max(0,Math.min(1,(width-x)/32,x/32,(height-y)/32,y/32));
        const intensity=(.4+.21*Math.sin(s.phase+t*s.z*1.18))*(.46+.54*s.z)*edge;
        if(near) glow(x,y,q*s.r*(5+z*3),s.col,intensity*.5);
        else {
          ctx.fillStyle=i%4?'#a0ceff':'#b7b0ff';
          ctx.globalAlpha=intensity*.84;
          ctx.beginPath();ctx.arc(x,y,s.r*q,0,tau);ctx.fill();
        }
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    function tick(now) {
      request=0;
      if (stopped || document.hidden || !visible) return;
      if (reduced.matches) {draw();return;}
      const delta=now-prev;
      if(!prev || delta>=(width<630?32:22)) {
        const dt=prev?Math.min(.075,delta/1000):0;prev=now;t+=dt;
        const f=1-Math.exp(-dt*6);
        mx+=(targetX-mx)*f;my+=(targetY-my)*f;
        draw();
      }
      request=requestAnimationFrame(tick);
    }
    function schedule(){
      if (request) cancelAnimationFrame(request);
      prev=request=0;
      if(reduced.matches){targetX=targetY=mx=my=0;burst=-10;}
      if(visible && !document.hidden && !stopped) request=requestAnimationFrame(tick);
    }
    function resize(){
      const box=canvas.getBoundingClientRect();
      width=box.width;height=box.height;
      if (!width || !height) return;
      ratio=Math.min(devicePixelRatio || 1,1.75,Math.sqrt(3300000/(width*height)));
      const w=Math.round(width*ratio),h=Math.round(height*ratio);
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      cx=width*.5;cy=height*.5;size=Math.min(width,height);

      schedule();
    }
    function move(e){
      if (reduced.matches) return;
      const b=canvas.getBoundingClientRect();
      if (!b.width || !b.height) return;
      targetX=Math.max(-1,Math.min(1,2*(e.clientX-b.left)/b.width-1));
      targetY=Math.max(-1,Math.min(1,2*(e.clientY-b.top)/b.height-1));
    }
    function leave(){targetX=targetY=0;}
    function click(e){
      if(reduced.matches || e.button>0)return;
      move(e);bx=(targetX+1)*cx;by=(targetY+1)*cy;burst=t;
    }
    if (!canvas.style.width && !canvas.style.height && canvas.clientWidth===300 && canvas.clientHeight===150) {canvas.style.width='100%';canvas.style.height='100%';}
    const abort=new AbortController(), opts={passive:true,signal:abort.signal};
    stage.addEventListener('pointermove',move,opts);
    stage.addEventListener('pointerleave',leave,opts);
    stage.addEventListener('pointerdown',click,opts);
    stage.addEventListener('pointercancel',leave,opts);
    document.addEventListener('visibilitychange',schedule,opts);
    reduced.addEventListener('change',schedule,opts);
    window.addEventListener('resize',resize,opts);
    const ro=new ResizeObserver(resize);
    const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();});
    ro.observe(canvas);io.observe(canvas);
    resize();
    function stop(){
      if (stopped) return;
      stopped=true;cancelAnimationFrame(request);abort.abort();ro.disconnect();io.disconnect();
      ctx.clearRect(0,0,width,height);
      active.delete(canvas);
    }
    active.set(canvas,stop);
    return stop;
  };
})();
