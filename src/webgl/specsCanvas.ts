// Interactive 3D Rotating Anatomical Boot-Last Wireframe in Cerulean Blue & Warm Gold
export function initSpecsCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0.45;
  const targetSpeed = 0.0065;
  let hoverBoost = 0;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onEnter = () => {
    hoverBoost = 0.016;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const sections = [
    { y: 0.85, rx: 0.28, rz: 0.30, xOff: -0.18, highlight: false },
    { y: 0.56, rx: 0.26, rz: 0.29, xOff: -0.17, highlight: false },
    { y: 0.26, rx: 0.30, rz: 0.36, xOff: -0.12, highlight: true },
    { y: -0.02, rx: 0.33, rz: 0.48, xOff: 0.02, highlight: true },
    { y: -0.32, rx: 0.42, rz: 0.64, xOff: 0.22, highlight: true },
    { y: -0.56, rx: 0.36, rz: 0.72, xOff: 0.36, highlight: false },
    { y: -0.72, rx: 0.37, rz: 0.74, xOff: 0.34, highlight: false },
  ];

  const draw = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const strokeSky = 'rgba(26, 90, 150, 0.26)';
    const strokeGold = 'rgba(186, 138, 24, 0.72)';
    const strokeAzure = 'rgba(26, 90, 150, 0.78)';

    const cx = w * 0.68;
    const cy = h * 0.46;
    const scale = Math.min(w, h) * 0.38;

    if (!prefersReduced) {
      angle += targetSpeed + hoverBoost;
    }

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    ctx.lineWidth = Math.max(1.15, w / 440);

    const ringPoints: { x: number; y: number }[][] = [];
    const steps = 24;

    for (let s = 0; s < sections.length; s++) {
      const sec = sections[s];
      const pts: { x: number; y: number }[] = [];
      ctx.beginPath();
      ctx.strokeStyle = sec.highlight ? strokeGold : strokeSky;

      for (let k = 0; k <= steps; k++) {
        const theta = (k / steps) * Math.PI * 2;
        const lx = sec.xOff + Math.cos(theta) * sec.rz;
        const lz = Math.sin(theta) * sec.rx;

        const rx3d = lx * cosA - lz * sinA;
        const rz3d = lx * sinA + lz * cosA;
        const px = cx + rx3d * scale;
        const py = cy - sec.y * scale + rz3d * scale * 0.26;

        pts.push({ x: px, y: py });
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ringPoints.push(pts);
    }

    for (let k = 0; k < steps; k += 2) {
      ctx.beginPath();
      ctx.strokeStyle = k % 6 === 0 ? strokeAzure : strokeSky;
      for (let s = 0; s < ringPoints.length; s++) {
        const pt = ringPoints[s][k];
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    parent?.removeEventListener('pointerenter', onEnter);
    parent?.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', resize);
  };
}
