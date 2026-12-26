import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Work } from '@/content/works';
import { screenHtml } from '@/lib/screens';
import { isCompact } from './compact';

// The desk: every work is a chip. Picking one up lifts it off the desk, and the four screens that explain
// it rise out of the package. The camera never moves; on a phone the desk is taller than the screen and
// scrolls with the page, by shifting the view rather than the camera.

type Opts = {
  section: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  layer: HTMLElement;
  panel: HTMLElement;
  intro: HTMLElement;
  works: Work[];
  font: string;
  mono: string;
  reduced: boolean;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
  onClose: () => void;
  onStep: (step: number) => void;
};
export type Desk = { select: (id: string) => void; setOpen: (id: string | null) => void; focus: (step: number) => void; dispose: () => void };

const BIG = new Set(['epoch', 'error-feed', 'trajectdb', 'omega']);
/** Back row first. The big four sit in the middle of the desk. */
const ROWS = [
  ['lung-nodules', 'market-sentiment', 'nexus', 'conversation-analytics'],
  ['epoch', 'error-feed', 'trajectdb', 'omega'],
  ['agent-command-center', 'traceai', 'simulate', 'ai-evaluation'],
  ['agentcompass', 'speaker-diarization', 'synthetic-data', 'triggers'],
];
const PHONE_ROWS = [ROWS[1], ROWS[2], ROWS[3], ROWS[0]].flatMap(r => [r.slice(0, 2), r.slice(2)]);
/** Hues of each die: its own, so no two chips look alike. */
const HUES: Record<string, number[]> = {
  epoch: [38, 18, 190], 'error-feed': [325, 280, 20], trajectdb: [168, 195, 48], omega: [265, 220, 330],
  'agent-command-center': [205, 188, 260], traceai: [140, 175, 60], simulate: [38, 12, 190], 'ai-evaluation': [265, 220, 330],
  agentcompass: [352, 28, 265], 'speaker-diarization': [168, 195, 48], 'synthetic-data': [205, 188, 260], triggers: [280, 240, 330],
  'lung-nodules': [205, 188, 260], 'market-sentiment': [38, 18, 190], nexus: [140, 175, 60], 'conversation-analytics': [325, 280, 20],
}; // prettier-ignore

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export function createDesk(o: Opts): Desk {
  const { stage, canvas, section } = o;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.VSMShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color('#e4e7ea');
  const cam = new T.PerspectiveCamera(20, 1, 1, 400);
  const trash: { dispose: () => void }[] = [];
  const keep = <X extends { dispose: () => void }>(x: X) => (trash.push(x), x);

  // ── light: a softbox above, a window to the left, a dark card behind the viewer for contrast ──
  {
    const room = new T.Scene();
    const card = (w: number, h: number, c: string, k: number, p: [number, number, number]) => {
      const m = new T.Mesh(
        keep(new T.PlaneGeometry(w, h)),
        keep(new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.add(new T.Mesh(keep(new T.SphereGeometry(40, 24, 12)), keep(new T.MeshBasicMaterial({ color: '#9aa2ad', side: T.BackSide }))));
    card(26, 7, '#fff', 7, [4, 18, -16]);
    card(6, 22, '#fff', 5, [-20, 12, 2]);
    card(5, 20, '#dfeaff', 4, [20, 10, 6]);
    card(20, 14, '#14161b', 1, [0, 9, 22]);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = keep(pm.fromScene(room, 0.02)).texture;
    pm.dispose();
  }
  const sun = new T.DirectionalLight('#fff7ec', 2.7);
  sun.castShadow = true;
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 14;
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  // ── materials ──
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const draw = (w: number, h: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    f(c.getContext('2d')!, c.width, c.height);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  const grain = keep(
    draw(
      256,
      256,
      g => {
        const m = g.createImageData(256, 256);
        for (let i = 0; i < m.data.length; i += 4) {
          m.data[i] = m.data[i + 1] = m.data[i + 2] = 130 + rnd() * 125;
          m.data[i + 3] = 255;
        }
        g.putImageData(m, 0, 0);
      },
      false,
    ),
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(3, 3);
  const std = (p: T.MeshStandardMaterialParameters) => keep(new T.MeshStandardMaterial(p));
  const M = {
    epoxy: std({ color: '#17181b', roughness: 0.62, roughnessMap: grain, bumpMap: grain, bumpScale: 0.5 }),
    gold: std({ color: '#d8a545', metalness: 1, roughness: 0.28 }),
    tin: std({ color: '#c6ccd3', metalness: 1, roughness: 0.3 }),
    pit: std({ color: '#0a0b0d', roughness: 0.9 }),
    glass: keep(new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.13, roughness: 0.03, clearcoat: 1 })),
  };
  const ground = () => keep(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2));
  const floor = new T.Mesh(ground(), std({ color: '#e9ebee', roughness: 0.95, envMapIntensity: 0.75 }));
  floor.receiveShadow = true;
  // A sheet of the desk's own colour between the desk and the open chip: the rest of the desk fades back.
  const veil = new T.Mesh(
    ground(),
    keep(new T.MeshBasicMaterial({ color: '#eff1f4', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })),
  );
  veil.position.y = 0.95;
  scene.add(floor, veil);

  /** A silicon die drawn from the work's id: memory arrays, logic, bus lines and a ring of bond pads. */
  const die = (id: string, w: number, h: number) => {
    seed = ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483000, 17) % 2147483646) + 1;
    const hues = HUES[id] ?? [205, 188, 260];
    return draw(512, (512 * h) / w, (g, q, H) => {
      const col = (i: number, l: number, a = 1) => `hsla(${hues[i % hues.length]}, 78%, ${l}%, ${a})`;
      g.fillStyle = col(0, 22);
      g.fillRect(0, 0, q, H);
      const cut = (x: number, y: number, w: number, h: number, n: number) => {
        if (n && Math.max(w, h) > 60) {
          const t = 0.3 + rnd() * 0.4;
          const [aw, ah] = w > h ? [w * t, h] : [w, h * t];
          cut(x, y, aw, ah, n - 1);
          if (w > h) cut(x + aw, y, w - aw, h, n - 1);
          else cut(x, y + ah, w, h - ah, n - 1);
          return;
        }
        [x, y, w, h] = [x + 3, y + 3, w - 6, h - 6];
        const k = Math.floor(rnd() * 3);
        const kind = Math.floor(rnd() * 4);
        g.fillStyle = col(k, 34 + rnd() * 22);
        g.fillRect(x, y, w, h);
        if (kind === 0) {
          g.fillStyle = col(k + 1, 62, 0.55);
          for (let j = 0; j < h; j += 5) g.fillRect(x, y + j, w, 1.6);
          g.fillStyle = col(k, 18, 0.8);
          for (let i = 0; i < w; i += 22) g.fillRect(x + i, y, 2.4, h);
        } else if (kind === 1) {
          for (let i = 0; i < w; i += 4) {
            g.fillStyle = col(k + 2, 40 + rnd() * 34, 0.6);
            g.fillRect(x + i, y, 2, h);
          }
        } else {
          for (let i = 0; i < (w * h) / 26; i++) {
            g.fillStyle = col(Math.floor(rnd() * 3), 30 + rnd() * 48, 0.7);
            g.fillRect(x + rnd() * (w - 5), y + rnd() * (h - 3), 2 + rnd() * 6, 1.6);
          }
        }
      };
      cut(26, 26, q - 52, H - 52, 6);
      g.fillStyle = '#f3d99a';
      for (const y of [7, H - 19]) for (let i = 12; i < q - 14; i += 21) g.fillRect(i, y, 12, 12);
      for (const x of [7, q - 19]) for (let i = 28; i < H - 28; i += 21) g.fillRect(x, i, 12, 12);
    });
  };
  /** The name printed on the package. */
  const label = (w: Work, tw: number, d: number, big: boolean, phone: boolean) =>
    draw(tw * 150, d * 150, (g, cw, ch) => {
      const pad = big ? 46 : 38;
      const lines = (px: number) => {
        g.font = `560 ${px}px ${o.font}`;
        const L = [''];
        for (const t of w.name.split(' ')) {
          const n = `${L[L.length - 1]} ${t}`.trim();
          if (L[L.length - 1] && g.measureText(n).width > cw - pad * 1.6) L.push(t);
          else L[L.length - 1] = n;
        }
        return L;
      };
      let px = big ? (phone ? 92 : 74) : phone ? 76 : 60;
      let L = lines(px);
      while (px > 24 && (L.length > (big ? 1 : 3) || L.some(l => g.measureText(l).width > cw - pad * 1.6))) L = lines((px -= 2));
      g.fillStyle = '#e4e7ec';
      const y = big ? ch - (phone ? 50 : 84) : pad + px * 0.8;
      L.forEach((l, i) => g.fillText(l, pad, y + i * px * 1.02));
      if (phone) return;
      g.fillStyle = '#9ba3ae';
      g.font = `500 ${big ? 27 : 24}px ${o.mono}`;
      g.fillText(w.place, pad, big ? ch - 42 : ch - pad * 0.9);
    });
  const lead = (() => {
    const pts = [[0, 0.2], [0.13, 0.2], [0.2, 0.05], [0.4, 0.05], [0.4, 0], [0.16, 0], [0.1, 0.15], [0, 0.15]]; // prettier-ignore
    return keep(
      new T.ExtrudeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
    );
  })();

  // ── chips ──
  type Card = { at: T.Object3D; el: HTMLElement; f: number; a: number };
  type Chip = {
    id: string;
    g: T.Group;
    hit: T.Mesh;
    die: T.MeshPhysicalMaterial;
    home: T.Vector3;
    w: number;
    d: number;
    k: number;
    t: number;
    cards?: Card[];
  };
  let chips: Chip[] = [];
  let built: { dispose: () => void }[] = [];
  const world = new T.Group();
  scene.add(world);

  function makeChip(w: Work, x: number, z: number, cw: number, cd: number, big: boolean, phone: boolean): Chip {
    const own = <X extends { dispose: () => void }>(v: X) => (built.push(v), v);
    const g = new T.Group();
    const h = 0.34;
    const top = 0.1 + h;
    const add = (geo: T.BufferGeometry, mat: T.Material, px: number, py: number, pz: number) => {
      const m = new T.Mesh(own(geo), mat);
      m.position.set(px, py, pz);
      g.add(m);
      return m;
    };
    const flat = (pw: number, pd: number) => new T.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2);
    const body = add(new RoundedBoxGeometry(cw, h, cd, 3, 0.05), M.epoxy, 0, 0.1 + h / 2, 0);
    body.castShadow = body.receiveShadow = true;
    // What a pointer has to hit: the package, its pins and half the gap around it.
    const hit = add(new T.BoxGeometry(cw + 0.65, h, cd + 1.15), M.pit, 0, 0.1 + h / 2, 0);
    hit.visible = false;
    hit.userData.id = w.id;
    const s = big ? cw * 0.5 : cd * (phone ? 0.46 : 0.56);
    const dx = big ? 0 : cw / 2 - s * 0.75;
    const dz = big ? -cd * 0.12 : 0;
    add(new RoundedBoxGeometry(s + 0.16, 0.05, s + 0.16, 2, 0.02), M.gold, dx, top + 0.012, dz).castShadow = true;
    add(flat(s, s), M.pit, dx, top + 0.04, dz);
    const map = own(die(w.id, s, s));
    const mat = own(
      new T.MeshPhysicalMaterial({
        map,
        metalness: 0.55,
        roughness: 0.3,
        iridescence: 0.7,
        iridescenceIOR: 1.7,
        emissive: '#fff',
        emissiveMap: map,
        emissiveIntensity: 0.3,
      }),
    );
    add(flat(s * 0.86, s * 0.86), mat, dx, top + 0.046, dz);
    add(flat(s, s), M.glass, dx, top + 0.07, dz);
    const tw = big ? cw : cw - s * 1.25 - 0.1;
    const face = own(new T.MeshStandardMaterial({ transparent: true, roughness: 0.7, map: own(label(w, tw, cd, big, phone)) }));
    add(flat(tw, cd), face, -(cw - tw) / 2, top + 0.006, 0);
    // leads: all round for the big four, two sides for the rest
    const at: [number, number, number][] = [];
    const run = (len: number, pitch: number, f: (a: number) => void) => {
      const n = Math.floor(len / pitch);
      for (let i = 0; i < n; i++) f(((i - (n - 1) / 2) * (len - 0.5)) / (n - 1));
    };
    run(cw, big ? 0.27 : 0.46, a => at.push([a, cd / 2 - 0.02, -Math.PI / 2], [a, -cd / 2 + 0.02, Math.PI / 2]));
    if (big) run(cd, 0.27, a => at.push([cw / 2 - 0.02, a, 0], [-cw / 2 + 0.02, a, Math.PI]));
    const leads = own(new T.InstancedMesh(lead, big ? M.tin : M.gold, at.length));
    const tmp = new T.Object3D();
    at.forEach(([a, b, r], i) => {
      tmp.position.set(a, 0.02, b);
      tmp.rotation.set(0, r, 0);
      tmp.scale.set(1, 1.2, big ? 0.13 : 0.2);
      tmp.updateMatrix();
      leads.setMatrixAt(i, tmp.matrix);
    });
    leads.castShadow = true;
    g.add(leads);
    g.position.set(x + cw / 2, 0, z + cd / 2);
    world.add(g);
    return { id: w.id, g, hit, die: mat, home: g.position.clone(), w: cw, d: cd, k: 0, t: 0 };
  }

  // ── framing ──
  let W = 0;
  let H = 0;
  let phone = false;
  let mode = '';
  let D = 47;
  let yaw0 = -0.42;
  let tilt0 = 0.86;
  let off = { x: 0, y: 0 };
  let extra = 0; // how far a phone's desk scrolls, in px
  const FOV = Math.tan((10 * Math.PI) / 180) * 2;
  const aim = (yaw: number, tilt: number, dist = D) => {
    cam.position.set(Math.sin(yaw) * Math.sin(tilt) * dist, Math.cos(tilt) * dist, Math.cos(yaw) * Math.sin(tilt) * dist);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
  };
  const pan = () => clamp(-section.getBoundingClientRect().top, 0, extra);
  const view = () => {
    cam.setViewOffset(W, H, off.x, off.y + pan(), W, H);
  };
  function layout() {
    phone = isCompact();
    const next = phone ? 'phone' : 'desk';
    if (mode !== next) {
      mode = next;
      clearCards();
      built.forEach(b => b.dispose());
      built = [];
      world.clear();
      chips = [];
      yaw0 = phone ? -0.3 : -0.42;
      tilt0 = phone ? 0.7 : 0.86;
      let z = 0;
      const by = new Map(o.works.map(w => [w.id, w]));
      for (const r of phone ? PHONE_ROWS : ROWS) {
        const big = BIG.has(r[0]);
        const d = big ? 4.7 : phone ? 3 : 2.7;
        // each row steps left as it comes forward, so the rows line up on the screen and not on the desk
        r.forEach((id, i) => chips.push(makeChip(by.get(id)!, i * 6 - z * Math.tan(-yaw0) + (big ? 0.3 : 0), z, big ? 4.7 : 5.3, d, big, phone)));
        z += d + 1.2;
      }
      const box = new T.Box3();
      chips.forEach(c => box.expandByPoint(c.home));
      const mid = box.getCenter(V());
      world.position.set(-mid.x, 0, -mid.z);
      const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 7;
      sun.position.set(-9, 17, -8).multiplyScalar(phone ? 2 : 1.4);
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.mapSize.setScalar(phone ? 2048 : 3072);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    W = stage.clientWidth;
    H = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    cam.clearViewOffset();
    // Fit the whole desk into the room beside the text (or, on a phone, to the width of the screen).
    const introBox = o.intro.getBoundingClientRect();
    const free = phone
      ? { l: -4, r: W + 4, t: o.intro.offsetTop + introBox.height + 26, b: 1e6 }
      : { l: Math.min(W * 0.3, introBox.right + 14), r: W - 14, t: H * 0.035, b: H * 0.985 };
    let box = { x0: 0, x1: 0, y0: 0, y1: 0 };
    const p = V();
    for (let i = 0; i < 6; i++) {
      aim(yaw0, tilt0);
      cam.updateProjectionMatrix();
      box = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      for (const c of chips)
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            p.set(c.home.x + sx * (c.w / 2 + 0.3), 0.3, c.home.z + sz * (c.d / 2 + 0.35))
              .add(world.position)
              .project(cam);
            const x = ((p.x + 1) / 2) * W;
            const y = ((1 - p.y) / 2) * H;
            box = { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) };
          }
      D *= Math.max((box.x1 - box.x0) / (free.r - free.l), phone ? 0 : (box.y1 - box.y0) / (free.b - free.t));
    }
    const h = box.y1 - box.y0;
    off = { x: (box.x0 + box.x1) / 2 - (free.l + free.r) / 2, y: phone ? box.y0 - free.t : (box.y0 + box.y1) / 2 - (free.t + free.b) / 2 };
    extra = phone ? Math.max(0, free.t + h + 30 - H) : 0;
    section.style.height = phone ? `${H + extra}px` : '';
    plan();
    // The desk was rebuilt for the other layout while a chip was open: open the new one where it stood.
    const c = open ? chips.find(x => x.id === open) : undefined;
    if (c && !c.cards) {
      c.k = c.t = 1;
      makeCards(c);
    }
    wake();
  }

  const flat = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  // ── where things go when a chip is open: a spot on the screen, and a height above the desk ──
  const spot = { chip: V(), cards: [V(), V(), V(), V()], read: V(), size: 1, grow: 1.3 };
  let cardW = 620;
  let cardH = 420;
  function plan() {
    const shift = [0, 0, 0, 0];
    view();
    aim(yaw0, tilt0);
    const ray = new T.Raycaster();
    const u = D / 47;
    const hit = (x: number, y: number, up: number, out: T.Vector3) => {
      ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam);
      ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -up * u), out);
      return H / (FOV * cam.position.distanceTo(out)); // px per unit there
    };
    if (phone) {
      const bottom = o.panel.getBoundingClientRect().top - stage.getBoundingClientRect().top;
      cardW = Math.min(W - 40, 560);
      cardH = clamp(bottom - 28, 190, cardW * 0.86);
      hit(0.3, clamp((bottom - 44) / H, 0.2, 0.8), 1.4, spot.chip);
      const px = hit(0.5, (14 + cardH / 2) / H, 5, spot.read);
      spot.cards.forEach(c => c.copy(spot.read));
      spot.size = 1 / px;
      spot.grow = 1;
      return;
    }
    cardW = 620;
    cardH = 420;
    // The stack was composed for a wide window: on a narrow one, squeeze it into what the text leaves.
    const text = Math.max(0.375, (o.panel.offsetLeft + o.panel.offsetWidth + 24) / W);
    const at = (x: number) => text + ((x - 0.375) / 0.625) * (1 - text);
    hit(at(0.452), 0.8, 1.6, spot.chip);
    const px = hit(at(0.576), 0.672, 3.4, spot.cards[0]);
    hit(at(0.652), 0.53, 5.2, spot.cards[1]);
    hit(at(0.728), 0.388, 7, spot.cards[2]);
    hit(at(0.804), 0.246, 8.8, spot.cards[3]);
    const near = hit(at(0.69), 0.43, 8.6, spot.read);
    const want = Math.min(W * 0.32, H * 0.52);
    spot.size = want / px / cardW;
    spot.grow = clamp(Math.min(W * 0.42, H * 0.7, 700) / (near * spot.size * cardW), 1, 1.6);
    // The last screen is the closest to the edge: pull the whole stack in until its corners clear it.
    const p = V();
    const up = new T.Quaternion().setFromEuler(new T.Euler(0.14, yaw0 * 0.3, 0)).multiply(flat);
    for (let i = 0; i < 5; i++) {
      let edge = 0;
      for (const s of [-1, 1]) {
        p.set((cardW / 2) * spot.size, (s * cardH * spot.size) / 2, 0)
          .applyQuaternion(up)
          .add(spot.cards[3])
          .project(cam);
        edge = Math.max(edge, ((p.x + 1) / 2) * W);
      }
      const over = edge - (W - 34);
      if (over <= 0) break;
      [0.576, 0.652, 0.728, 0.804].forEach(
        (x, k) => (shift[k] += (over / W) * ((k + 1) / 4)) && hit(at(x) - shift[k], [0.672, 0.53, 0.388, 0.246][k], 3.4 + k * 1.8, spot.cards[k]),
      );
    }
  }
  function makeCards(c: Chip) {
    const w = o.works.find(x => x.id === c.id)!;
    c.cards = w.steps.map((s, i) => {
      const el = document.createElement('div');
      el.className = `screen${s.screen.key ? ' key' : ''}${cardW < 440 ? ' small' : ''}`;
      el.style.setProperty('--c', w.color);
      el.style.width = `${cardW}px`;
      el.style.height = `${cardH}px`;
      el.dataset.step = String(i);
      el.innerHTML = screenHtml(s.screen);
      el.style.visibility = 'hidden';
      o.layer.append(el);
      return { at: new T.Object3D(), el, f: 0, a: phone && i ? 0 : 1 };
    });
  }
  /** Where a screen lands in the picture, as one matrix. The perspective is worked out here rather than left to
   *  nested CSS 3D layers, so every browser gets the same flat transform to apply. */
  const M4 = new T.Matrix4();
  function project(at: T.Object3D) {
    at.updateMatrix();
    const e = M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(at.matrix).elements;
    // For each clip row: how it changes along the screen's x, along its y (down), and its value at the top left.
    const row = (k: number) => [e[k], -e[k + 4], e[k + 12] - (cardW / 2) * e[k] + (cardH / 2) * e[k + 4]];
    const [x, y, w] = [row(0), row(1), row(3)];
    const col = (i: number) => [((x[i] + w[i]) * W) / 2, ((w[i] - y[i]) * H) / 2, 0, w[i]];
    return `matrix3d(${[...col(0), ...col(1), 0, 0, w[2], 0, ...col(2)].map(v => v / w[2]).join()})`;
  }
  function clearCards(c?: Chip) {
    for (const x of c ? [c] : chips) {
      x.cards?.forEach(k => k.el.remove());
      x.cards = undefined;
    }
  }

  // ── state, pushed in from React ──
  let on = '';
  let open: string | null = null;
  let step = -1;
  let hot = 0;
  const wake = (ms = 1600) => (hot = Math.max(hot, performance.now() + ms));

  // ── pointer ──
  const m = new T.Vector2();
  const sway = V();
  const ray = new T.Raycaster();
  const under = (e: PointerEvent | MouseEvent) => {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    return ray.intersectObjects(chips.map(c => c.hit))[0]?.object.userData.id as string | undefined;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    m.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    wake();
  };
  const hover = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || open) return void (canvas.style.cursor = '');
    const id = under(e);
    if (id && id !== on) o.onSelect(id);
    canvas.style.cursor = id ? 'pointer' : '';
  };
  const click = (e: MouseEvent) => {
    const id = under(e);
    if (!open) return id && o.onOpen(id);
    if (id !== open) o.onClose();
  };
  // A click on a screen brings it forward; a second click puts it back in the stack.
  const read = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-step]');
    const i = Number(el?.dataset.step ?? -1);
    if (el) o.onStep(phone ? (i + 1) % 4 : i === step ? -1 : i);
  };
  const scroll = () => (phone || hot > performance.now()) && wake(300);
  addEventListener('pointermove', move, { passive: true });
  addEventListener('scroll', scroll, { passive: true });
  canvas.addEventListener('pointermove', hover);
  canvas.addEventListener('click', click);
  o.layer.addEventListener('click', read);

  // ── the frame ──
  const from = V();
  const E = new T.Euler();
  const Q = new T.Quaternion();
  let last = performance.now();
  let raf = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (now > hot) return;
    const near = (rate: number) => Math.min(1, dt * rate);
    if (!o.reduced) {
      sway.x += (clamp(m.x, -1, 1) - sway.x) * near(2);
      sway.y += (clamp(m.y, -1, 1) - sway.y) * near(2);
    }
    const yaw = yaw0 + sway.x * 0.05;
    view();
    aim(yaw, tilt0 + sway.y * 0.03);
    let most = 0;
    let moving = Math.abs(clamp(m.x, -1, 1) - sway.x) + Math.abs(clamp(m.y, -1, 1) - sway.y) > 0.004 && !o.reduced;
    for (const c of chips) {
      const mine = c.id === open;
      const up = c.id === on && (!phone || mine);
      c.k = o.reduced ? +up : c.k + (+up - c.k) * near(7);
      c.t = o.reduced ? +mine : clamp(c.t + (mine ? dt / 1.5 : -dt / 0.8));
      most = Math.max(most, c.t);
      moving ||= Math.abs(+up - c.k) > 0.002 || c.t !== +mine;
      const g = ease(clamp(c.t / 0.5));
      from.copy(spot.chip).sub(world.position);
      c.g.position.set(
        c.home.x + (from.x - c.home.x) * g,
        c.k * 1.5 * (1 - g) + from.y * g + Math.sin(g * Math.PI) * 2.2,
        c.home.z + (from.z - c.home.z) * g,
      );
      c.g.rotation.x = c.k * 0.24 * (1 - g * 0.4);
      c.g.rotation.y = c.k * yaw * 0.55;
      c.die.emissiveIntensity = 0.3 + c.k * 0.5;
      if (!c.cards) continue;
      if (!mine && c.t === 0) {
        clearCards(c);
        continue;
      }
      from.copy(c.g.position).add(world.position);
      from.y += 0.5;
      c.cards.forEach((l, i) => {
        const p = ease(clamp((c.t - 0.34 - (phone ? 0 : i * 0.07)) / 0.42));
        l.el.style.visibility = p > 0 ? '' : 'hidden';
        if (!p) return;
        const is = step === i;
        const some = step >= 0 && mine;
        const alpha = phone ? +(is || (!mine && l.a > 0.5)) : +(!some || is);
        l.f = o.reduced ? +(some && is) : l.f + (+(some && is) - l.f) * near(8);
        l.a = o.reduced ? alpha : l.a + (alpha - l.a) * near(9);
        moving ||= Math.abs(alpha - l.a) + Math.abs(+(some && is) - l.f) > 0.004;
        l.at.position.lerpVectors(from, spot.cards[i], p).lerp(spot.read, l.f * p);
        l.at.scale.setScalar(spot.size * (0.18 + 0.82 * p) * (1 + l.f * (spot.grow - 1)));
        Q.setFromEuler(E.set(0.14, yaw * 0.3, 0)).multiply(flat);
        l.at.quaternion.copy(Q).slerp(cam.quaternion, phone ? 0.9 * p : l.f * 0.42);
        l.el.style.transform = project(l.at);
        l.el.style.zIndex = String(some && is ? 9 : i);
        l.el.style.opacity = (clamp(p * 5) * l.a).toFixed(3);
        l.el.style.pointerEvents = mine && p > 0.9 && l.a > 0.2 ? 'auto' : 'none';
      });
    }
    veil.material.opacity = ease(clamp(most * 1.6)) * (phone ? 0.93 : 0.85);
    veil.visible = most > 0;
    renderer.render(scene, cam);
    section.dataset.ready = '';
    if (moving) wake(120); // a slow machine takes longer: run until everything has settled
  }
  const start = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    wake();
    raf = requestAnimationFrame(frame);
  };
  const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : cancelAnimationFrame(raf)));
  let lastSize = '';
  const resized = new ResizeObserver(() => {
    const size = `${stage.clientWidth}x${stage.clientHeight}`;
    if (size === lastSize) return;
    lastSize = size;
    layout();
  });

  layout();
  lastSize = `${stage.clientWidth}x${stage.clientHeight}`;
  seen.observe(stage);
  resized.observe(stage);

  return {
    select(id) {
      on = id;
      wake();
    },
    setOpen(id) {
      if (id === open) return;
      open = id;
      step = phone && id ? 0 : -1;
      plan();
      const c = chips.find(x => x.id === id);
      if (c && !c.cards) makeCards(c);
      wake(3000);
    },
    focus(i) {
      step = i;
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      seen.disconnect();
      resized.disconnect();
      removeEventListener('pointermove', move);
      removeEventListener('scroll', scroll);
      canvas.removeEventListener('pointermove', hover);
      canvas.removeEventListener('click', click);
      o.layer.removeEventListener('click', read);
      clearCards();
      [...built, ...trash].forEach(b => b.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
      o.layer.replaceChildren();
      section.style.height = '';
      delete section.dataset.ready;
    },
  };
}
