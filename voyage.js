{
// The ship follows the reader down the dotted route between the islands.
const sea = document.querySelector('.voyage'), svg = sea.querySelector('.route');
const plan = svg.querySelector('.plan'), wake = svg.querySelector('.wake');
const ship = sea.querySelector('.ship'), hull = ship.querySelector('img');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const sails = [0, 1, 2, 3, 4].map(k => `/img/ship${k}.webp`);
sails.forEach(src => { new Image().src = src; });
let marks = [], at = 0, running = false, face = '';

function chart() {
  const box = sea.getBoundingClientRect();
  const lanes = [...sea.querySelectorAll('.isle i')].map(e => e.getBoundingClientRect());
  if (!lanes.length || !box.width) return;
  // Down each island's own lane, and across only in the open water between two islands.
  const spots = lanes.flatMap((r, k) => [k ? r.top + 40 : r.top + r.height * .12, r.bottom + 14].map(y => ({x: r.left + r.width / 2 - box.left, y: y - box.top})));
  const end = lanes[lanes.length - 1];
  spots.push({x: box.width / 2, y: Math.min(end.bottom - box.top + 130, box.height - 24)});
  const d = spots.map((p, k) => {
    if (!k) return `M${p.x} ${p.y}`;
    const o = spots[k - 1], m = (o.y + p.y) / 2;
    return `C${o.x} ${m} ${p.x} ${m} ${p.x} ${p.y}`;
  }).join('');
  plan.setAttribute('d', d); wake.setAttribute('d', d);
  const total = plan.getTotalLength(), n = Math.ceil(total / 10);
  marks = Array.from({length: n + 1}, (_, k) => {
    const l = total * k / n, p = plan.getPointAtLength(l);
    return {x: p.x, y: p.y, l};
  });
  at = goal(); draw(1);
}
function goal() {
  const y = innerHeight * .56 - sea.getBoundingClientRect().top;
  return Math.max(marks[0].y, Math.min(marks[marks.length - 1].y, y));
}
function draw(way) {
  let a = 0, b = marks.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (marks[m].y <= at) a = m; else b = m; }
  const p = marks[a], q = marks[b], t = q.y > p.y ? (at - p.y) / (q.y - p.y) : 0;
  const x = p.x + (q.x - p.x) * t;
  ship.style.transform = `translate(${x}px,${at}px)`;
  const near = marks[Math.max(0, a - 4)], far = marks[Math.min(marks.length - 1, b + 4)];
  const dx = (far.x - near.x) * way, dy = (far.y - near.y) * way;
  const k = Math.round(Math.atan2(Math.abs(dx), -dy) / (Math.PI / 4)), left = dx < -1;
  const next = k + (left ? 'l' : 'r');
  if (next !== face) { face = next; hull.src = sails[k]; ship.classList.toggle('left', left); }
  wake.style.strokeDasharray = `${p.l + (q.l - p.l) * t} 99999`;
}
function step() {
  const to = goal(), gap = to - at;
  if (Math.abs(gap) < .6 || still.matches) { at = to; draw(1); running = false; return; }
  at += gap * .075;
  draw(gap > 0 ? 1 : -1);
  requestAnimationFrame(step);
}
addEventListener('scroll', () => { if (!running && marks.length) { running = true; requestAnimationFrame(step); } }, {passive: true});
new ResizeObserver(chart).observe(sea);
}
