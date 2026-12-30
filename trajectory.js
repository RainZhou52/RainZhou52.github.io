// Each recorded sample contains the camera center and its forward direction.
// Web exports use camera coordinates with Y down. Keep all paths in the same frame.
function drawTrajectory(canvas, ids) {
  const ctx = canvas.getContext('2d');
  const tracks = ids.map(id => catalog.paths[id]);
  const points = tracks.flat();
  const center = [0, 1, 2].map(i => {
    const values = points.map(p => p[i]);
    return (Math.max(...values) + Math.min(...values)) / 2;
  });
  const radius = Math.max(...points.map(p => Math.hypot(...center.map((c, i) => p[i] - c))));
  const span = radius < 0.0001 ? 1 : radius;
  const positions = tracks.map(t => t.map(p => center.map((c, i) => (p[i] - c) / span)));
  let yaw = .55, tilt = .52, zoom = 1, time = 0;
  const target = tracks.length - 1;
  const cos = Math.cos, sin = Math.sin;
  function paint(fraction = time) {
    time = fraction;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = ctx.lineJoin = 'round';
    const cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
    const size = Math.min(w,h)*.385 * zoom;
    function project([x,y,z]) {
      return [w/2 + size*(x*cy+z*sy), h/2 + size*(y*ct + (x*sy-z*cy)*st)];
    }
    function line(ps, color, width, fill) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ps.forEach(p => ctx.lineTo(...project(p)));
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    }
    const floor = Math.max(...positions.flat().map(p => p[1]))+.08;
    for (let i=-6; i<=6; i++) {
      line([[-1.5,floor,i/4],[1.5,floor,i/4]], '#cedeeb', 1);
      line([[i/4,floor,-1.5],[i/4,floor,1.5]], '#cedeeb', 1);
    }
    positions.forEach((path, k) => {
      const active = k === target;
      const color = active ? '#007e86' : '#3864a7';
      const index = Math.round(fraction*(path.length-1));
      const p = path[index];
      line(path, color+'60', active ? 2.5 : 1.5);
      line(path.slice(0, index+1), color, active ? 2.8 : 1.6);
      // A stationary pan changes orientation without moving the camera center.
      if (active && radius < .0001) {
        const gaze = tracks[k].map(s => s.slice(3).map(v => v*.95));
        line(gaze, color+'50', 2);
        line(gaze.slice(0,index+1), color, 2.5);
        line([p,gaze[index]],color,1.5);
      }
      const [x,y,z] = tracks[k][index].slice(3);
      const norm = Math.hypot(x,z) || 1;
      const right = [z/norm,0,-x/norm];
      const down = [-x*y/norm,norm,-z*y/norm];
      const depth = (active ? .31 : .21) * Math.max(1, 115/h);
      const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) =>
        p.map((a,i) => a+depth*([x,y,z][i]+.61*u*right[i]+.38*v*down[i])));
      corners.forEach(q => line([p,q], color, active ? 1.6 : 1));
      line([...corners,corners[0]],color,1.5,color+'35');
      ctx.beginPath();
      ctx.arc(...project(p),active ? 4 : 3,0,2*Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }
  canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw += e.movementX*.015;
    tilt = Math.max(-1.55,Math.min(1.55,tilt+e.movementY*.015));
    paint();
  };
  canvas.onwheel = e => {
    e.preventDefault();
    zoom = Math.max(.45,Math.min(4,zoom*Math.exp(-e.deltaY*.0015)));
    paint();
  };
  canvas.parentElement.querySelector('.reset').onclick = () => {
    yaw = .55; tilt = .52; zoom = 1; paint();
  };
  canvas.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    yaw += (e.key === 'ArrowRight')*.15 - (e.key === 'ArrowLeft')*.15;
    tilt += (e.key === 'ArrowDown')*.15 - (e.key === 'ArrowUp')*.15;
    paint();
  };
  paint();
  return paint;
}
