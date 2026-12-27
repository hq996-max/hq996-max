(() => {
  const canvas = document.getElementById('cat');
  const ctx = canvas.getContext('2d');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const lightInk = ['#87b3ff','#5289fc','#275bea','#0b38c5'];
  const darkInk = ['#265fd8','#4a8aff','#71acff','#c1e5ff'];
  const layers = lightInk.map(() => []);
  const points = window.cloud;
  for (let i = 0; i < points.length; i += 3) {
    layers[points[i+2]].push({x:points[i], y:points[i+1], dx:0, dy:0});
  }
  let scale, width, height, pointer, frame, last, pulse=-1000, visible=true;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (!visible) return;
    if (!quiet.matches && now-last < (pointer ? 15 : 32)) { schedule(); return; }
    const amount = quiet.matches ? 1 : 1 - Math.exp(-Math.min(40, now - last || 16) / 65);
    last = now;
    const colors = dark.matches ? darkInk : lightInk;
    const t=now*.001;
    const strength=.076+.053*Math.exp(-(now-pulse)/210);
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(width/2,height/2);
    ctx.scale(scale,scale);
    ctx.translate(-530,-475);
    for (let i=0; i<layers.length; i++) {
      ctx.fillStyle = colors[i];
      const size = [2.5,3.1,3.9,4.9][i];
      const drift=quiet.matches ? 0 : [1.42,1.13,.85,.65][i];
      for (const p of layers[i]) {
        let x=0, y=0;
        if (pointer && !quiet.matches) {
          const u=p.x-pointer.x, v=p.y-pointer.y;
          // A tiny rotation preserves density even in the center of the face.
          const q=(u*u+v*v)/(85*85);
          if (q<1) {
            const f=strength*(1-q)**2;
            x=-v*f;
            y=u*f;
          }
        }
        p.dx+=(x-p.dx)*amount;
        p.dy+=(y-p.dy)*amount;
        const ax=drift*.6*Math.sin(t*1.07+p.y*.019+p.x*.008+i);
        const ay=drift*.8*Math.cos(t*1.31+p.x*.014-p.y*.009+i);
        ctx.fillRect(p.x+p.dx+ax,p.y+p.dy+ay,size,size);
      }
    }
    ctx.restore();
    if (!quiet.matches) schedule();
  }
  function fit() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    scale=Math.min(width/1160,height/1080);
    reset();
  }
  function nudge(e) {
    clearTimeout(timer);
    if (quiet.matches || !scale) return;
    const rect=canvas.getBoundingClientRect();
    pointer={x:(e.clientX-rect.left-width/2)/scale+530,y:(e.clientY-rect.top-height/2)/scale+475};
    schedule();
  }
  let timer;
  function reset() {clearTimeout(timer); pointer=null; schedule()}
  canvas.addEventListener('pointermove', nudge);
  canvas.addEventListener('pointerdown', e=>{pulse=performance.now(); nudge(e)});
  canvas.addEventListener('pointerup', e=>{if (e.pointerType!=='mouse') timer=setTimeout(reset,115)});
  canvas.addEventListener('pointercancel', reset);
  canvas.addEventListener('pointerleave', e=>{if (e.pointerType!=='touch') reset()});
  window.addEventListener('blur', reset);
  quiet.addEventListener('change',reset);
  dark.addEventListener('change',schedule);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) schedule();
  }).observe(canvas);
  new ResizeObserver(fit).observe(canvas);
  fit();
})();
