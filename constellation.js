const field = document.querySelector("canvas");
const sky = field.getContext("2d");

if (sky) {
  startConstellation();
}

function startConstellation() {
  const scene = field.parentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, present: false };
  let intensity = 0;
  let frame = null;
  let width;
  let height;
  let stars;
  let edges;

  function measure() {
    ({ width, height } = field.getBoundingClientRect());
    const ratio = Math.min(devicePixelRatio || 1, 2);
    field.width = Math.round(width * ratio);
    field.height = Math.round(height * ratio);
    sky.setTransform(ratio, 0, 0, ratio, 0, 0);

    const spacing = Math.max(53, Math.sqrt(width * height / 420));
    const columns = Math.ceil(width / spacing);
    const rows = Math.ceil(height / spacing);
    stars = [];
    edges = [];

    // Keep the star pattern stable when the viewport changes size.
    let seed = 49;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const star = {
          x: (column + 0.12 + random() * 0.76) * width / columns,
          y: (row + 0.12 + random() * 0.76) * height / rows,
          radius: 0.45 + random() * 0.75,
          brightness: 0.13 + random() * 0.24,
          light: 0
        };
        for (const neighbor of stars) {
          const distance = Math.hypot(star.x - neighbor.x, star.y - neighbor.y);
          if (distance < spacing * 1.55) {
            edges.push({ star, neighbor, strength: 1 - distance / (spacing * 1.55) });
          }
        }
        stars.push(star);
      }
    }
    requestPaint();
  }

  function paint() {
    frame = null;
    const target = Number(pointer.present);
    intensity = reducedMotion.matches ? target : intensity + (target - intensity) * 0.23;
    if (Math.abs(target - intensity) < 0.006) intensity = target;

    sky.clearRect(0, 0, width, height);
    const radius = Math.min(240, Math.max(115, width * 0.24));
    if (intensity > 0) {
      const halo = sky.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
      halo.addColorStop(0, `rgba(156, 155, 255, ${intensity * 0.15})`);
      halo.addColorStop(1, "rgba(156, 155, 255, 0)");
      sky.fillStyle = halo;
      sky.fillRect(pointer.x - radius, pointer.y - radius, 2 * radius, 2 * radius);
    }

    for (const star of stars) {
      const distance = Math.hypot(star.x - pointer.x, star.y - pointer.y);
      star.light = Math.max(0, 1 - distance / radius) * intensity;
    }

    sky.lineWidth = 0.85;
    for (const { star, neighbor, strength } of edges) {
      const light = Math.min(star.light, neighbor.light);
      if (light <= 0) continue;
      sky.strokeStyle = `rgba(243, 245, 255, ${light * (0.35 + 0.65 * strength)})`;
      sky.beginPath();
      sky.moveTo(star.x, star.y);
      sky.lineTo(neighbor.x, neighbor.y);
      sky.stroke();
    }

    for (const star of stars) {
      sky.fillStyle = `rgba(238, 240, 255, ${star.brightness + star.light * 0.65})`;
      sky.beginPath();
      sky.arc(star.x, star.y, star.radius + star.light * 1.3, 0, 2 * Math.PI);
      sky.fill();
    }

    if (intensity !== target) requestPaint();
  }

  function requestPaint() {
    if (frame === null) frame = requestAnimationFrame(paint);
  }

  function lightUp(event) {
    const bounds = field.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.present = true;
    requestPaint();
  }

  function fadeOut() {
    pointer.present = false;
    requestPaint();
  }

  scene.addEventListener("pointermove", lightUp);
  scene.addEventListener("pointerdown", lightUp);
  scene.addEventListener("pointerleave", fadeOut);
  scene.addEventListener("pointercancel", fadeOut);
  scene.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") fadeOut();
  });
  window.addEventListener("blur", fadeOut);
  new ResizeObserver(measure).observe(scene);
  measure();
}
