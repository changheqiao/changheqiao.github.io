// The header of the home page: agents multiply, arrange themselves into a team, and the team
// grows on its own into a double helix. Then it starts again.
(() => {
  const svg = document.getElementById('stage');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, parent) => parent.appendChild(document.createElementNS(NS, tag));
  const under = svg.querySelector('#links');
  const some = (n, tag) => Array.from({length: n}, () => make(tag, under));
  const strands = some(2, 'path');      // the two backbones of the helix
  const edges = some(7, 'line');        // the links of the tree
  const grown = some(4, 'line');        // the links the team adds to itself
  const rungs = some(8, 'line');        // one for each pair of the helix
  const dots = Array.from({length: 16}, () => make('circle', svg.querySelector('#dots')));
  const phase = svg.querySelector('#phase');
  const steps = [...document.querySelectorAll('.steps li')];
  const names = ['Scale', 'Organize', 'Improve'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const mix = (a, b, p) => a + (b - a) * p;
  const between = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];
  const ease = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
  // The point a share p of the way along a path through `points`.
  const along = (points, p) => {
    const at = Math.min(p, .999) * (points.length - 1), i = Math.floor(at);
    return between(points[i], points[i + 1], at - i);
  };

  const row = n => Array.from({length: n}, (_, i) => [340 - 20 * (n - 1) + 40 * i, 85]);
  const tree = [[340, 28], [240, 85], [440, 85], [180, 142], [240, 142], [300, 142], [400, 142], [480, 142]];
  const treeLinks = [[0, 1], [0, 2], [1, 3], [1, 4], [1, 5], [2, 6], [2, 7]];
  // A dot that a frame does not show waits on the dot it will split from.
  const frames = [
    {step: 0, at: row(1), hold: 700},
    {step: 0, at: row(2), hold: 800},
    {step: 0, at: row(4), hold: 800},
    {step: 0, at: row(8), hold: 1200},
    {step: 1, at: tree, links: true, lead: 0, hold: 2600},
  ];
  // The helix: each pair is a dot on either strand and their distance along the axis from the
  // middle. The first four pairs are the eight agents of the team; the others grow on at the ends.
  const pairs = [[1, 3, -66], [0, 4, -22], [2, 5, 22], [7, 6, 66], [8, 9, 110], [10, 11, -110], [12, 13, 154], [14, 15, -154]];
  const CX = 340, CY = 85, HEIGHT = 40, TURN = 2 * Math.PI / 280, FLAT = -Math.PI / 2, BODY = 82;
  // Untwisted, the helix is a ladder, and the tree becomes one without losing a link. The leaves
  // first join up in a chain (`joins`). Then the team settles into the ladder: the lead and the
  // two managers make the upper strand, and three of the tree's links slide their upper end
  // along it (`moved`: the link's index, and the agents its upper end passes on the way).
  const ladder = [];
  pairs.slice(0, 4).forEach(([a, b, dx]) => {
    ladder[a] = [CX + dx, CY - HEIGHT];
    ladder[b] = [CX + dx, CY + HEIGHT];
  });
  const joins = [[3, 4], [4, 5], [5, 6], [6, 7]];
  const moved = {3: [1, 0], 4: [1, 0, 2], 5: [2, 7]};
  const onStrand = new Set([0, 1, 6]);   // tree links that lie along the upper strand

  function mark(step) {
    phase.textContent = still ? '' : names[step];
    steps.forEach((s, i) => s.classList.toggle('on', !still && i === step));
  }
  function put(dot, x, y, r, shown) {
    dot.style.transform = `translate(${x}px,${y}px)`;
    dot.setAttribute('r', r);
    dot.style.opacity = shown ? 1 : 0;
  }
  function line(l, x1, y1, x2, y2, opacity) {
    l.setAttribute('x1', x1);
    l.setAttribute('y1', y1);
    l.setAttribute('x2', x2);
    l.setAttribute('y2', y2);
    l.style.opacity = opacity;
  }
  const hide = list => list.forEach(l => { l.style.opacity = 0; });
  let reveal;
  function show(f) {
    const n = f.at.length;
    dots.forEach((c, i) => {
      put(c, ...f.at[i % n], 7, i < n);
      c.classList.toggle('lead', f.lead === i);
    });
    [edges, grown, rungs, strands].forEach(hide);
    clearTimeout(reveal);
    if (f.links) reveal = setTimeout(() => treeLinks.forEach(([a, b], i) => line(edges[i], ...tree[a], ...tree[b], 1)), 820);
    mark(f.step);
  }
  // The helix turned by `angle` and twisted by `twist` (0 is a ladder, 1 the full helix), its
  // strands reaching `left` and `right` of the middle; shown(j) says how far pair j has
  // appeared, from 0 to 1.
  function helix(angle, twist, left, right, shown) {
    pairs.forEach(([a, b, dx], j) => {
      const turn = twist * TURN * dx + angle, up = HEIGHT * Math.sin(turn), near = Math.cos(turn), s = shown(j);
      put(dots[a], CX + dx, CY + up, 6 + 1.7 * near, s > 0);
      put(dots[b], CX + dx, CY - up, 6 - 1.7 * near, s > 0);
      line(rungs[j], CX + dx, CY + up, CX + dx, CY - up, s);
    });
    backbones(angle, twist, left, right, .5);
  }
  function backbones(angle, twist, left, right, opacity) {
    const xs = [];
    for (let x = -left; x < right; x += 6) xs.push(x);
    xs.push(right);
    strands.forEach((path, k) => {
      const side = k ? -1 : 1;
      path.setAttribute('d', xs.map((x, i) =>
        `${i ? 'L' : 'M'}${(CX + x).toFixed(1)} ${(CY + side * HEIGHT * Math.sin(twist * TURN * x + angle)).toFixed(1)}`).join(''));
      path.style.opacity = opacity;
    });
  }
  // Tree to helix without a break, as a picture of the time since it began: the leaves join up,
  // the team settles into a ladder, the ladder twists and turns, and new pairs grow on at both ends.
  const JOIN = 230, JOINED = joins.length * JOIN + 250, SETTLED = JOINED + 1500, STRANDS = SETTLED + 400,
        TWISTED = STRANDS + 1300, PAIR = 550, END = TWISTED + 4 * PAIR + 2400;
  function growAt(t) {
    dots[0].classList.toggle('lead', t < JOINED);
    if (t < STRANDS) {
      const p = ease((t - JOINED) / (SETTLED - JOINED));
      const at = tree.map((from, i) => between(from, ladder[i], p));
      const straight = 1 - ease((t - SETTLED) / (STRANDS - SETTLED));   // the straight sides give way to the strands
      at.forEach(([x, y], i) => put(dots[i], x, y, mix(7, 6, p), true));
      dots.slice(8).forEach(c => { c.style.opacity = 0; });
      treeLinks.forEach(([a, b], i) =>
        line(edges[i], ...(i in moved ? along(moved[i].map(k => at[k]), p) : at[a]), ...at[b], onStrand.has(i) ? straight : 1));
      joins.forEach(([a, b], i) => {
        const g = ease((t - i * JOIN) / JOIN);
        line(grown[i], ...at[a], ...between(at[a], at[b], g), g ? (i < 3 ? straight : 1) : 0);
      });
      hide(rungs);
      backbones(FLAT, 0, BODY, BODY, .5 * (1 - straight));
    } else {
      hide(edges);
      hide(grown);
      const u = Math.max(0, t - TWISTED) / 1000;                         // seconds of turning, with a gentle start
      const turned = u < .8 ? u * u / 1.6 : u - .4;
      const ahead = k => Math.min(44, Math.max(0, (t - TWISTED - k * PAIR) * .1));   // a strand runs on, then its pair appears
      helix(FLAT - turned * 2 * Math.PI / 5.2, ease((t - STRANDS) / (TWISTED - STRANDS)),
            BODY + ahead(1) + ahead(3), BODY + ahead(0) + ahead(2),
            j => j < 4 ? 1 : ease((t - TWISTED - (j - 4) * PAIR - 250) / 300));
    }
  }
  function grow() {
    mark(2);
    clearTimeout(reveal);
    svg.classList.add('spin');
    const began = performance.now();
    return new Promise(done => {
      const draw = now => {
        const t = now - began;
        growAt(Math.max(0, t));
        if (t < END) requestAnimationFrame(draw);
        else {
          svg.classList.remove('spin');
          done();
        }
      };
      requestAnimationFrame(draw);
    });
  }

  svg.classList.add('live');
  if (still) {
    helix(FLAT + .9, 1, 170, 170, () => 1);
    mark(2);
    return;
  }
  show(frames[0]);
  svg.getBoundingClientRect();
  svg.classList.add('run');
  (async () => {
    await wait(frames[0].hold);
    for (;;) {
      for (const f of frames.slice(1)) {
        while (document.hidden) await wait(500);
        show(f);
        await wait(f.hold);
      }
      await grow();
      show(frames[0]);
      await wait(frames[0].hold + 400);
    }
  })();
})();
