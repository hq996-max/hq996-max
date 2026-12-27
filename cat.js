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
  let scale, width, height, pointer, frame, last;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    const amount = quiet.matches ? 1 : 1 - Math.exp(-Math.min(40, now - last || 16) / 65);
    last = now;
    const colors = dark.matches ? darkInk : lightInk;
    let moving = false;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(width/2,height/2);
    ctx.scale(scale,scale);
    ctx.translate(-530,-475);
    for (let i=0; i<layers.length; i++) {
      ctx.fillStyle = colors[i];
      const size = [2.5,3.1,3.9,4.9][i];
      for (const p of layers[i]) {
        let x=0, y=0;
        if (pointer && !quiet.matches) {
          const u=p.x-pointer.x, v=p.y-pointer.y;
          const q=(u*u+v*v)/(96*96);
          if (q<1) {
            // Smooth falloff, maximum shift 6.9 units in a 1160-unit field.
            const f=.25*(1-q)**2;
            x=u*f;
            y=v*f;
          }
        }
        if (Math.abs(x-p.dx)+Math.abs(y-p.dy)>.03) {
          p.dx+=(x-p.dx)*amount;
          p.dy+=(y-p.dy)*amount;
          moving=true;
        } else { p.dx=x; p.dy=y; }
        ctx.fillRect(p.x+p.dx,p.y+p.dy,size,size);
      }
    }
    ctx.restore();
    if (moving) schedule();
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
  canvas.addEventListener('pointerdown', nudge);
  canvas.addEventListener('pointerup', e=>{if (e.pointerType!=='mouse') timer=setTimeout(reset,115)});
  canvas.addEventListener('pointercancel', reset);
  canvas.addEventListener('pointerleave', e=>{if (e.pointerType!=='touch') reset()});
  window.addEventListener('blur', reset);
  quiet.addEventListener('change',reset);
  dark.addEventListener('change',schedule);
  new ResizeObserver(fit).observe(canvas);
  fit();
})();
