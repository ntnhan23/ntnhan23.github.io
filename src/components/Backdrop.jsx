// Whole-page sky behind the blog pages: drifting clouds by day, stars, falling snow and
// a rare shooting star by night. Fixed to the viewport, faded where the text column sits,
// and switched off for readers who ask for reduced motion.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const W = 1600, H = 1000;

function cloud(x, y, k) {
  const w = 120 * k;
  return `M${x} ${y}h${w.toFixed(0)}M${(x + 10 * k).toFixed(0)} ${y}q${(2 * k).toFixed(1)} ${(-20 * k).toFixed(1)} ${(25 * k).toFixed(1)} ${(-15 * k).toFixed(1)}q${(10 * k).toFixed(1)} ${(-20 * k).toFixed(1)} ${(32 * k).toFixed(1)} ${(-5 * k).toFixed(1)}q${(22 * k).toFixed(1)} ${(-8 * k).toFixed(1)} ${(28 * k).toFixed(1)} ${(20 * k).toFixed(1)}`;
}

function build() {
  const r = rng(20261216);
  const out = [];
  // day: clouds spread over the full height, mostly in the side margins
  const spots = [[70, 120], [250, 330], [120, 560], [300, 820], [1270, 160], [1430, 420], [1300, 700], [1460, 900], [820, 60]];
  out.push('<g class="d">');
  spots.forEach(([x, y], i) => {
    const k = 0.6 + r() * 0.7;
    out.push(`<g class="bc" style="--du:${(70 + r() * 60).toFixed(0)}s;--de:${(-r() * 60).toFixed(0)}s;--bx:${(30 + r() * 50).toFixed(0)}px"><path d="${cloud(x, y, k)}" class="s"/></g>`);
    if (i % 3 === 1) {
      const bx = x + 60, by = y - 70;
      out.push(`<path d="M${bx} ${by}q6 -6 12 0q6 -6 12 0" class="s bb" style="--de:${(-r() * 20).toFixed(1)}s"/>`);
    }
  });
  out.push('</g><g class="n">');
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H, rad = [0.8, 1, 1.3, 1.6][Math.floor(r() * 4)];
    out.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad}" class="st" style="animation-delay:-${(r() * 5).toFixed(1)}s"/>`);
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * W, rad = (0.9 + r() * 1.4).toFixed(1);
    out.push(`<circle cx="${x.toFixed(0)}" cy="0" r="${rad}" class="sn" style="--du:${(16 + r() * 14).toFixed(1)}s;--de:-${(r() * 30).toFixed(1)}s;--dx:${(-50 + r() * 70).toFixed(0)}px;--fall:${H + 40}px"/>`);
  }
  [[1470, 110, 0], [330, 190, -9], [1520, 520, -17]].forEach(([x, y, d], i) => {
    out.push(`<linearGradient id="bss${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x + 120}" y2="${y - 70}"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".25" stop-color="#FFD27A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></linearGradient>`);
    out.push(`<g class="ss" style="--de:${d}s"><line x1="${x}" y1="${y}" x2="${x + 120}" y2="${y - 70}" stroke="url(#bss${i})"/><circle cx="${x}" cy="${y}" r="1.8" class="sh"/></g>`);
  });
  out.push('</g>');
  return out.join('');
}

const svg = `<svg class="sc bsky-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${build()}</svg>`;

export default function Backdrop() {
  return <div className="bsky" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}
