// Records the preview takes from the built pages in docs/, timed to the lines in video/SCRIPT.md.
// Usage: NODE_PATH=<dir with playwright> node video/record.cjs <out dir> [take prefixes, e.g. 2,4]
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'docs');
const BASE = '/leaf-or-lunch/';
const OUT = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'leaf-video'));
const WPM = 150;
const LEAD = 0.7;
const TAIL = 0.6;
const SLOW = 4;
const DUR = process.env.DUR ? JSON.parse(fs.readFileSync(process.env.DUR, 'utf8')) : {};
const DECK = { width: 1536, scale: 1.25 };
const TOOL = { width: 1440, scale: 4 / 3 };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

function serve() {
  return new Promise(ok => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.startsWith(BASE)) p = '/' + p.slice(BASE.length);
      if (p.endsWith('/')) p += 'index.html';
      fs.readFile(path.join(ROOT, p), (err, body) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
        res.end(body);
      });
    }).listen(0, () => ok(server));
  });
}

function readScript() {
  const text = fs.readFileSync(path.join(__dirname, process.env.SCRIPT || 'SCRIPT.md'), 'utf8');
  const lines = {};
  for (const m of text.matchAll(/^\*\*(\w+)\*\* \[[^\]]*\] (.+)$/gm)) lines[m[1]] = m[2].trim();
  return lines;
}

const sleep = ms => new Promise(r => setTimeout(r, ms * SLOW));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function curve(a, b, c) {
  return t => {
    const u = ease(t), v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
  };
}

function overlay([scale, slow]) {
  const now = performance.now.bind(performance), d0 = Date.now(), date = Date.now;
  performance.now = () => now() / slow;
  Date.now = () => d0 + (date() - d0) / slow;
  const timeout = setTimeout.bind(window), interval = setInterval.bind(window);
  window.setTimeout = (cb, ms, ...a) => timeout(cb, (ms || 0) * slow, ...a);
  window.setInterval = (cb, ms, ...a) => interval(cb, (ms || 0) * slow, ...a);
  const make = () => {
    if (document.getElementById('__cursor')) return;
    const el = document.createElement('div');
    el.id = '__cursor';
    el.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform;`;
    el.innerHTML = `<div style="zoom:${1 / scale};position:relative">`
      + '<i style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;border:3px solid rgba(255,255,255,.95);box-shadow:0 0 18px rgba(42,29,20,.45);opacity:0;transform:scale(.3)"></i>'
      + '<svg width="34" height="40" viewBox="0 0 30 36" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45));transition:transform .12s"><path d="M3 2 L3 28 L10 21.5 L14.5 32 L19 30 L14.6 19.8 L24 19.8 Z" fill="#fff" stroke="#2a1d14" stroke-width="2" stroke-linejoin="round"/></svg></div>';
    document.documentElement.appendChild(el);
    const ring = el.firstChild.firstChild, arrow = el.firstChild.lastChild;
    const set = p => { el.style.transform = `translate(${p[0]}px,${p[1]}px)`; };
    set([720, 400]);
    window.__cur = {
      set,
      glide(a, b, c, ms) {
        const f = t => {
          const u = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, v = 1 - u;
          return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
        };
        return new Promise(done => {
          const t0 = performance.now();
          const step = () => {
            const t = Math.min(1, (performance.now() - t0) / ms);
            set(f(t));
            if (t < 1) requestAnimationFrame(step); else done();
          };
          requestAnimationFrame(step);
        });
      },
      press(down) {
        arrow.style.transform = down ? 'scale(.86)' : '';
        if (!down) return;
        ring.animate([{ opacity: 0.9, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      },
    };
    window.__scroll = (y, speed) => new Promise(done => {
      const from = scrollY, to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
      const d = Math.abs(to - from), ms = Math.max(650, Math.min(2600, (d / speed) * 1000));
      const t0 = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / ms), u = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        scrollTo({ top: from + (to - from) * u, behavior: 'instant' });
        if (t < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', make); else make();
}

class Take {
  constructor(page, cdp, dir, cursor, scale) {
    Object.assign(this, { page, cdp, dir, cursor, scale, frames: [], lines: [], zooms: [], bend: 0.12 });
  }

  now() { return Date.now() / 1000 / SLOW; }

  async start() {
    fs.mkdirSync(this.dir, { recursive: true });
    await this.page.evaluate(p => window.__cur.set(p), this.cursor);
    await this.page.mouse.move(...this.cursor);
    const size = this.page.viewportSize();
    this.capturing = (async () => {
      for (let n = 0; !this.done; n++) {
        const a = this.now();
        const y = await this.page.evaluate(() => scrollY).catch(() => 0);
        const clip = { x: 0, y, ...size, scale: this.scale };
        const shot = await this.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip }).catch(() => null);
        if (!shot) { n--; continue; }
        const { data } = shot;
        const file = `${String(n).padStart(5, '0')}.jpg`;
        fs.writeFile(path.join(this.dir, file), Buffer.from(data, 'base64'), () => {});
        this.frames.push([file, (a + this.now()) / 2]);
      }
    })();
    await sleep(200);
    this.t0 = this.now();
    await sleep(LEAD * 1000);
  }

  async stop() {
    const settled = Math.max(0, ...this.zooms.map(z => z.t + z.in + z.hold + z.out + 0.9));
    await sleep(Math.max(TAIL, settled - this.now()) * 1000);
    this.t1 = this.now();
    await sleep(150);
    this.done = true;
    await this.capturing;
    const rel = t => +(t - this.t0).toFixed(3);
    fs.writeFileSync(path.join(this.dir, 'take.json'), JSON.stringify({
      duration: rel(this.t1),
      frames: this.frames.map(([f, t]) => [f, rel(t)]),
      lines: this.lines.map(l => ({ ...l, t: rel(l.t) })),
      zooms: this.zooms.map(z => ({ ...z, t: rel(z.t) })),
    }));
    return this.cursor;
  }

  async say(id, text, action) {
    const t = this.now();
    const dur = DUR[id];
    this.lines.push({ id, text, t, ...(dur && { dur }) });
    await action?.();
    const left = (dur ?? (text.split(/\s+/).length / WPM) * 60) + 0.35 - (this.now() - t);
    if (left > 0) await sleep(left * 1000);
    else console.warn(`${id}: action ran ${(-left).toFixed(1)} s past the line`);
  }

  async glide(x, y, ms, bend = this.bend) {
    const a = this.cursor, b = [x, y];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (dist < 1) return;
    ms ??= Math.max(450, Math.min(1300, 380 + dist * 0.7));
    if (bend === this.bend) this.bend = -this.bend;
    const c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend];
    const f = curve(a, b, c);
    const done = this.page.evaluate(([a, b, c, ms]) => window.__cur.glide(a, b, c, ms), [a, b, c, ms]);
    const t0 = this.now() * 1000;
    while (this.now() * 1000 - t0 < ms) {
      await this.page.mouse.move(...f((this.now() * 1000 - t0) / ms));
      await sleep(12);
    }
    await done;
    await this.page.mouse.move(...b);
    this.cursor = b;
  }

  async click(x, y) {
    if (x != null) { await this.glide(x, y); await sleep(250); }
    await this.page.evaluate(() => window.__cur.press(true));
    await this.page.mouse.down();
    await sleep(110);
    await this.page.mouse.up();
    await this.page.evaluate(() => window.__cur.press(false));
  }

  async clickOn(selector, fx = 0.5, fy = 0.5) {
    const b = await box(this.page, selector);
    await this.click(b.x + b.width * fx, b.y + b.height * fy);
  }

  async drag(x, y, ms) {
    await this.page.evaluate(() => window.__cur.press(true));
    await this.page.mouse.down();
    await sleep(180);
    await this.glide(x, y, ms, 0);
    await sleep(150);
    await this.page.mouse.up();
    await this.page.evaluate(() => window.__cur.press(false));
  }

  async scroll(y, speed = 700) {
    await this.page.evaluate(([y, s]) => window.__scroll(y, s), [y, speed]);
    await sleep(250);
  }

  zoom(b, scale, ms = { in: 1.4, hold: 3, out: 1.2 }) {
    const k = this.scale;
    this.zooms.push({ t: this.now(), cx: (b.x + b.width / 2) * k, cy: (b.y + b.height / 2) * k, scale, ...ms });
  }
}

const box = (page, target) => (typeof target === 'string' ? page.locator(target) : target).first().boundingBox();

const pageTop = (page, selector) => page.evaluate(s => document.querySelector(s).getBoundingClientRect().top + scrollY, selector);

async function districtPoint(page, id) {
  return page.evaluate(async id => {
    const geo = await (await fetch('/leaf-or-lunch/data/geo.json')).json();
    const ids = geo.features.map(f => f.properties.id);
    const selected = document.querySelector('select').value;
    const order = [...ids.filter(x => x !== selected), selected];
    const el = document.querySelectorAll('section[aria-label=Map] svg path')[order.indexOf(id)];
    const bb = el.getBBox(), r = el.getBoundingClientRect(), pt = el.ownerSVGElement.createSVGPoint();
    for (let ring = 0; ring < 12; ring++) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * Math.PI, d = ring / 24;
        pt.x = bb.x + bb.width * (0.5 + d * Math.cos(a));
        pt.y = bb.y + bb.height * (0.5 + d * Math.sin(a));
        if (el.isPointInFill(pt)) return [r.x + ((pt.x - bb.x) / bb.width) * r.width, r.y + ((pt.y - bb.y) / bb.height) * r.height];
      }
    }
    return [r.x + r.width / 2, r.y + r.height / 2];
  }, id);
}

async function nextSlide(t) {
  await t.clickOn('button[aria-label="Next slide"]');
  await sleep(500);
}

const TAKES = [
  {
    name: '1-deck-open',
    url: 'deck.html',
    async prep(page) {
      await page.keyboard.press('ArrowRight');
      await sleep(900);
      await page.keyboard.press('ArrowLeft');
      await sleep(250);
    },
    async run(t, L) {
      await t.say('B1', L.B1, async () => {
        await sleep(5200);
        const next = await box(t.page, 'button[aria-label="Next slide"]');
        await t.glide(next.x + next.width / 2, next.y + next.height / 2, 1500);
      });
      await t.say('B2', L.B2, () => nextSlide(t));
      await t.say('B3', L.B3, async () => {
        await nextSlide(t);
        await sleep(2600);
        const card = await box(t.page, t.page.getByText('1.2', { exact: true }));
        await t.glide(card.x + card.width * 0.6, card.y + card.height * 0.9, 1400);
        await sleep(2200);
        const si = await box(t.page, t.page.getByText('4.6', { exact: true }));
        await t.glide(si.x + si.width * 0.6, si.y + si.height * 0.9, 1100);
      });
    },
  },
  {
    name: '2-tool-month',
    url: '',
    async run(t, L) {
      await t.say('B4', L.B4, async () => {
        await sleep(900);
        await t.scroll(255, 500);
        const bin = await box(t.page, 'section[aria-label="District result"] svg');
        await t.glide(bin.x + bin.width * 0.55, bin.y + bin.height * 0.45, 1200);
        await sleep(900);
        const pct = await box(t.page, 'section[aria-label="District result"] p.text-7xl');
        await t.glide(pct.x + pct.width * 0.6, pct.y + pct.height * 0.8, 900);
        await sleep(700);
        const range = await box(t.page, t.page.getByText(/^Range /));
        await t.glide(range.x + range.width * 0.85, range.y + range.height * 0.6, 800);
      });
      await t.say('B5', L.B5, async () => {
        const s = await box(t.page, '[role=slider]');
        const n = await t.page.locator('[role=slider]').getAttribute('aria-valuemax');
        const y = s.y + s.height / 2;
        await t.glide(s.x + s.width - 3, y, 1100);
        await sleep(300);
        await t.drag(s.x + s.width * (37 / Number(n)), y, 2600);
        const v = await t.page.locator('[role=slider]').getAttribute('aria-valuenow');
        if (Number(v) !== 37) throw new Error(`slider landed on ${v}`);
        await sleep(600);
        const bin = await box(t.page, 'section[aria-label="District result"] svg');
        await t.glide(bin.x + bin.width * 0.6, bin.y + bin.height * 0.35, 1100);
        await sleep(1200);
        const map = await box(t.page, 'section[aria-label=Map]');
        await t.glide(map.x + map.width * 0.62, map.y + map.height * 0.42, 1300);
      });
      await t.say('B6', L.B6, async () => {
        const bar = await box(t.page, 'button[aria-label^="January 2026"]');
        const history = await box(t.page, 'div[aria-label="Monthly tons for this district"]');
        await t.click(bar.x + bar.width / 2, history.y + history.height - 12);
        await sleep(900);
        const why = await box(t.page, t.page.locator('p', { hasText: 'No split given' }).locator('xpath=following-sibling::p[1]'));
        await t.glide(why.x + why.width * 0.7, why.y + why.height + 14, 1100);
      });
    },
  },
  {
    name: '3-deck-method',
    url: 'deck.html',
    async prep(page) {
      for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowRight'); await sleep(700); }
      await sleep(1500);
    },
    async run(t, L) {
      await t.say('B7', L.B7, async () => {
        await sleep(600);
        for (const n of ['1', '2', '3']) {
          const b = await box(t.page, t.page.locator('p.text-5xl', { hasText: new RegExp(`^${n}$`) }));
          await t.glide(b.x + 70, b.y + 140, 1100);
          await sleep(n === '3' ? 1000 : 1900);
        }
        const next = await box(t.page, 'button[aria-label="Next slide"]');
        await t.glide(next.x + next.width / 2, next.y + next.height / 2, 1300);
      });
      await t.say('B8', L.B8, async () => {
        await nextSlide(t);
        await sleep(1800);
        const row = await box(t.page, 'li:has-text("263 months")');
        await t.glide(row.x + row.width * 0.75, row.y + row.height * 0.6, 1200);
        await sleep(1300);
        const next = await box(t.page, 'button[aria-label="Next slide"]');
        await t.glide(next.x + next.width / 2, next.y + next.height / 2, 1300);
      });
      await t.say('B9', L.B9, async () => {
        await nextSlide(t);
        await sleep(3200);
        const base = await box(t.page, 'tr:has-text("Baseline: February") td >> nth=1');
        await t.glide(base.x + base.width * 0.5, base.y + base.height * 0.85, 1300);
        await sleep(1600);
        const model = await box(t.page, 'tr:has-text("Model, chosen") td >> nth=1');
        await t.glide(model.x + model.width * 0.5, model.y + model.height * 0.85, 900);
      });
    },
  },
  {
    name: '4-tool-map',
    url: '',
    async run(t, L) {
      await t.say('B10', L.B10, async () => {
        await sleep(500);
        const [x, y] = await districtPoint(t.page, 'QN07');
        await t.click(x, y);
        await sleep(900);
        const pct = await box(t.page, 'section[aria-label="District result"] p.text-7xl');
        await t.glide(pct.x + pct.width * 0.6, pct.y + pct.height * 0.8, 1300);
        await sleep(1500);
        await t.scroll((await pageTop(t.page, '#method')) - 120, 450);
        const p = await box(t.page, '#method p');
        await t.glide(p.x + p.width * 0.45, p.y + p.height * 0.86, 1300);
      });
    },
  },
  {
    name: '5-deck-close',
    url: 'deck.html',
    async prep(page) {
      for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowRight'); await sleep(700); }
      await sleep(1500);
    },
    async run(t, L) {
      await t.say('B11', L.B11, async () => {
        await sleep(1200);
        const p = await box(t.page, 'p:has-text("citywide food share")');
        await t.glide(p.x + p.width * 0.5, p.y + p.height * 0.4, 1400);
        await sleep(5200);
        const a = await box(t.page, 'a:has-text("Open the tool")');
        await t.glide(a.x + a.width * 0.7, a.y + a.height * 0.6, 1400);
      });
    },
  },
];

(async () => {
  const L = readScript();
  const only = process.argv[3]?.split(',');
  const server = await serve();
  const base = `http://localhost:${server.address().port}${BASE}`;
  const browser = await chromium.launch({ channel: 'msedge' });
  let cursor = [1150, 600];
  for (const spec of TAKES) {
    const done = path.join(OUT, spec.name, 'take.json');
    if (only && !only.some(o => spec.name.startsWith(o))) {
      if (fs.existsSync(done)) cursor = JSON.parse(fs.readFileSync(done, 'utf8')).cursor ?? cursor;
      continue;
    }
    const tool = !spec.url.startsWith('deck');
    const view = tool ? TOOL : DECK;
    const context = await browser.newContext({ viewport: { width: view.width, height: Math.round(view.width * 9 / 16) }, deviceScaleFactor: view.scale });
    await context.addInitScript(overlay, [view.scale, SLOW]);
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Animation.enable');
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });
    await page.goto(base + spec.url);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector(tool ? '[role=slider]' : '[aria-roledescription=slide] h1');
    await sleep(tool ? 1500 : 3000);
    await spec.prep?.(page);
    fs.rmSync(path.join(OUT, spec.name), { recursive: true, force: true });
    const take = new Take(page, cdp, path.join(OUT, spec.name), cursor.map(c => c / view.scale), view.scale);
    await take.start();
    await spec.run(take, L);
    cursor = (await take.stop()).map(c => c * view.scale);
    const meta = JSON.parse(fs.readFileSync(done, 'utf8'));
    fs.writeFileSync(done, JSON.stringify({ ...meta, cursor }));
    console.log(`${spec.name}: ${take.frames.length} frames, ${(take.t1 - take.t0).toFixed(1)} s`);
    await context.close();
  }
  await browser.close();
  server.close();
})();
