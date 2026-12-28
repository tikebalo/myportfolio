import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, PCFShadowMap, PerspectiveCamera, PointLight, Points, PointsMaterial, Scene, Vector3, WebGLRenderer } from "three";
import { Vox, island, night, rnd } from "./vox.js";
import { hare } from "./hare.js";
import { arena, awards, bottles, gate, plane, screen, stack, tower } from "./props.js";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t;
const DAY = new Color("#ebebe9"), NIGHT = new Color("#0a0a0a");

function make(canvas) {
	const r = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
	r.shadowMap.enabled = true;
	r.shadowMap.type = PCFShadowMap;
	return r;
}
function lights(scene, span) {
	const hemi = new HemisphereLight(0xffffff, 0xb4b4b8, 1), key = new DirectionalLight(0xffffff, 1);
	key.castShadow = true;
	key.shadow.mapSize.setScalar(touch ? 1024 : 2048);
	Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 220 });
	key.shadow.bias = -.0004; key.shadow.normalBias = .12; key.shadow.radius = 1.2;
	const rim = new DirectionalLight(0xffffff, .5), dir = new Vector3(-34, 62, 40).normalize(), side = new Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side), at = new Vector3(), step = v => Math.round(v / (span / 512)) * (span / 512);
	scene.add(hemi, key, key.target, rim, rim.target);
	return { hemi, key, rim, set(n) { hemi.intensity = mix(1.55, 1.05, n); key.intensity = mix(1.7, 2.6, n); rim.intensity = mix(.1, 1.5, n); }, at(v) { const x = v.dot(side), y = v.dot(up); at.copy(v).addScaledVector(side, step(x) - x).addScaledVector(up, step(y) - y); key.position.set(at.x - 34, at.y + 62, at.z + 40); key.target.position.copy(at); rim.position.set(v.x + 40, v.y + 24, v.z - 44); rim.target.position.copy(v); } };
}
function seen(el, cb) { let on = true; const io = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; if (on) cb?.(); }); io.observe(el); return { on: () => on && !document.hidden, stop: () => io.disconnect() }; }
function pointer(el) {
	const p = { x: 0, y: 0 }, mv = e => { const r = el.getBoundingClientRect(); p.x = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1, 1); p.y = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1, 1); };
	addEventListener("pointermove", mv, { passive: true });
	p.stop = () => removeEventListener("pointermove", mv);
	return p;
}
let act = 0;
for (const e of ["pointermove", "wheel", "touchmove", "keydown"]) addEventListener(e, () => { act = performance.now(); }, { passive: true, capture: true });
const lazy = (now, last) => !touch && last && now - last < 48 && !document.hasFocus() && now - act > 2500;
const theme = v => { let to = v, cur = v; return { set(n) { to = n; }, step(dt) { cur += clamp(to - cur, -dt * 1.5, dt * 1.5); night.value = smooth(cur); return night.value; }, get moving() { return Math.abs(to - cur) > .001; } }; };

const STOPS = [
	{ make: null, az: -0.3, d: 50, el: .24, fy: 6.5, tint: "#ffffff", pow: 0 },
	{ make: arena, fy: 8.5, tint: "#ffb27a", pow: .5, az: -0.22, d: 60, pd: 74, el: .42 },
	{ make: screen, tint: "#ff8a3a", az: -0.42, d: 66, el: .26 },
	{ make: awards, tint: "#ffc24a", az: -0.24, d: 72, el: .24 },
	{ make: gate, tint: "#ffffff", az: -0.4, d: 68, el: .28 },
	{ make: tower, tint: "#4a9cff", az: -0.2, d: 78, el: .22 },
	{ make: bottles, tint: "#ff8fc4", az: -0.38, d: 60, pd: 66, el: .3 },
	{ make: stack, px: 2.5, tint: "#5ac8e8", az: -0.24, d: 70, el: .22 },
	{ make: plane, fy: 10.5, tint: "#4a9cff", az: -0.34, d: 60, el: .26 },
];
const HOPS = 6;
const TRAIL = i => i === 0 ? [[-1.5, 4], [5.5, 12.5], [13.4, 8.4]] : i === STOPS.length - 1 ? [[-3, 5]] : [[-12, 8.5], [.5, 14.5], [12, 9]];
const ease = (k, dt) => 1 - Math.exp(-k * dt);

const touch = matchMedia("(pointer: coarse)").matches, DPR = touch ? [1.5, 1.25, 1, .75] : [1.75, 1.35, 1, .75];

const breathe = () => new Promise(done => setTimeout(done));

export async function world(canvas, { dark = true, at = 0, ready, slow: giveUp } = {}) {
	const r = make(canvas), scene = new Scene(), cam = new PerspectiveCamera(32, 1, 1, 600), L = lights(scene, 42), bg = new Color();
	scene.fog = new Fog(0, 82, 168);
	const T = theme(dark ? 1 : 0), ptr = pointer(canvas), vis = seen(canvas), lamp = new PointLight(0xffffff, 0, 60, 1.4), ca = new Color(), cn = new Color(); scene.add(lamp);
	const S = [];
	for (const [i, s] of STOPS.entries()) {
		await breathe();
		const g = new Group(), hole = i === 0 || i === STOPS.length - 1;
		g.position.set(i * 72, -i * 8, Math.sin(i * 1.9) * 10);
		const v = island(i === 0 ? 20 : 19, 11 + i * 7, i === 0 ? [7, -1] : hole ? [6, -4] : null);
		await breathe();
		g.add(hole ? v.mesh() : v.ground());
		await breathe();
		let prop = null;
		if (s.make) { prop = s.make(); prop.root.position.set(s.px ?? 0, 0, -4); g.add(prop.root); }
		scene.add(g);
		S.push({ ...s, g, prop, focus: new Vector3(g.position.x, g.position.y + (s.fy ?? (prop.h * .46)), g.position.z) });
	}
	await breathe();
	const land = [], slabs = [];
	S.forEach((s, i) => {
		const o = s.g.position, n = S[i + 1]?.g.position;
		for (const [x, z] of TRAIL(i)) land.push({ p: new Vector3(o.x + x, o.y + .5, o.z + z) });
		if (!n) return;
		const from = land[land.length - 1].p, [hx, hz] = TRAIL(i + 1)[0], to = new Vector3(n.x + hx, n.y + .5, n.z + hz), free = t => { const x = mix(from.x, to.x, t), z = mix(from.z, to.z, t); return Math.hypot(x - o.x, z - o.z) > 26.5 && Math.hypot(x - n.x, z - n.z) > 26.5; };
		let a = 0, b = 1;
		while (a < .5 && !free(a)) a += .01;
		while (b > .5 && !free(b)) b -= .01;
		for (let k = 0; k < 3; k++) {
			const v = new Vox(.07), p = from.clone().lerp(to, mix(a, b, k / 2));
			v.ell(0, 0, 0, 3.7, 2.6, 3.7, (x, y) => y >= 0 ? "top" : y > -2 ? "soil" : "rock");
			for (const q of [...v.m.values()]) if (q[1] > 0) v.del(q[0], q[1], q[2]);
			const m = v.ground(), slab = { m, y: p.y - .5, dip: 0, v: 0, ph: slabs.length * 1.7 };
			m.position.set(p.x, slab.y, p.z); scene.add(m); slabs.push(slab); land.push({ p, slab });
		}
	});
	await breathe();
	const H = hare(); H.root.scale.setScalar(.36); scene.add(H.root);
	const R = rnd(3), sp = [];
	for (let i = 0; i < 1100; i++) sp.push(R() * 960 - 190, R() * 300 - 190, -90 - R() * 150);
	const sg = new BufferGeometry(); sg.setAttribute("position", new BufferAttribute(new Float32Array(sp), 3));
	const stars = new Points(sg, new PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); scene.add(stars);
	const clouds = [];
	for (let i = 0; i < 15; i++) {
		const v = new Vox(.01), w = 5 + Math.floor(R() * 5);
		for (let k = 0; k < 4; k++) v.box(Math.floor(R() * w * 1.4), Math.floor(R() * 2), Math.floor(R() * 4), w, 2, 5, "top");
		const m = v.mesh(1.5); m.children.forEach(c => { c.castShadow = false; c.receiveShadow = false; }); m.position.set(i * 44 - 30, -i * 5 + R() * 44 - 14, -46 - R() * 40); scene.add(m); clouds.push(m);
	}
	let goal = at, p = at, vel = 0, W = 0, Hh = 0, raf = 0, last = 0, t = 0, dead = false, slow = 0, beat = 0, sum = 0, cnt = 0, level = 0, first = 0, fixed = false, stale = true, odd = false, px = 0, py = 0;
	const ro = new ResizeObserver(() => { stale = true; });
	ro.observe(canvas);
	L.key.shadow.autoUpdate = !touch;
	const f0 = new Vector3(), tmp = new Vector3(), spot = k => { const q = land[k]; tmp.copy(q.p); if (q.slab) tmp.y = q.slab.m.position.y + .5; return tmp; };
	let idx = Math.round(clamp(at, 0, S.length - 1)) * HOPS, air = null, hold = -1, yaw = 0;
	if (idx === 0 && !calm()) air = { from: new Vector3(S[0].g.position.x + 7, S[0].g.position.y - 14, S[0].g.position.z - 1), to: 0, f: -.45, T: .85, h: 17, spin: 0 };
	H.root.position.copy(air ? air.from : spot(idx));
	function jump(to, left = 1) {
		const from = H.root.position.clone(), far = Math.hypot(land[to].p.x - from.x, land[to].p.z - from.z);
		air = { from, to, f: 0, T: (.2 + far * .0095) / mix(1, 1.5, clamp((left - 1) / 4, 0, 1)), h: clamp(far * .5, 4.5, 7.5), spin: 0 };
		H.push(3.2);
	}
	function run(dt) {
		const way = goal - p, stop = clamp(Math.abs(way) < .01 ? Math.round(goal) : way > 0 ? Math.ceil(goal - .12) : Math.floor(goal + .12), 0, S.length - 1), end = stop * HOPS, mine = (idx + (air ? (air.to - idx) * clamp(air.f, 0, 1) : 0)) / HOPS, dir = Math.sign(end - idx), prev = stop - dir;
		if (calm()) { air = null; idx = end; }
		else if (Math.abs(stop - mine) > 1.1 && Math.abs(p - mine) > .95 && Math.abs(p - prev) > .95) { air = null; hold = 0; idx = prev * HOPS; H.root.position.copy(spot(idx)); }
		if (air) {
			air.f += dt / air.T;
			const f = clamp(air.f, 0, 1), to = spot(air.to), y = mix(air.from.y, to.y, f) + air.h * 4 * f * (1 - f);
			H.root.position.lerpVectors(air.from, to, f); H.root.position.y = y;
			if (air.f >= 1) {
				idx = air.to; air = null; hold = idx === end ? -1 : .03;
				H.push(-4.4);
				if (land[idx].slab) land[idx].slab.v -= 9;
			}
		} else {
			H.root.position.copy(spot(idx));
			if (idx !== end) {
				if (hold < 0) { hold = .09; H.push(-3.4); }
				else if ((hold -= dt) <= 0) jump(idx + dir, Math.abs(end - idx));
			}
		}
		const next = air ? land[air.to].p : idx !== end ? land[idx + dir].p : null, pos = H.root.position;
		const to = next && Math.hypot(next.x - pos.x, next.z - pos.z) > 1 ? Math.atan2(next.x - pos.x, next.z - pos.z) : air ? yaw : Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z) - .25;
		yaw += Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) * (calm() ? 1 : ease(next ? 13 : 7, dt));
		H.root.rotation.y = yaw + (air ? smooth(air.f) * air.spin : 0);
		H.pose(dt, calm() ? 0 : t, !!air, air ? clamp(air.f, 0, 1) : 0, [px, py]);
	}
	function size() {
		if (!stale) return;
		stale = false;
		const w = canvas.clientWidth, h = canvas.clientHeight;
		if (!w || !h || (w === W && h === Hh)) return;
		W = w; Hh = h; r.setPixelRatio(Math.min(devicePixelRatio || 1, DPR[level])); r.setSize(w, h, false); cam.aspect = w / h;
		r.setScissorTest(w < 760); r.setScissor(0, h * .2, w, h * .8);
	}
	function frame(dt, quiet) {
		size();
		if (touch) L.key.shadow.needsUpdate = !quiet || (odd = !odd);
		t += dt;
		px += (ptr.x - px) * ease(5, dt); py += (ptr.y - py) * ease(5, dt);
		if (calm()) p = goal;
		else { const w = 2 / .36, x = w * dt, q = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = p - goal, m = (vel + w * d) * dt; vel = (vel - w * m) * q; p = goal + (d + m) * q; }
		const n = T.step(calm() ? 9 : dt);
		bg.copy(DAY).lerp(NIGHT, n); scene.background = bg; scene.fog.color.copy(bg); L.set(n);
		stars.material.opacity = n * .75;
		const N = S.length - 1, i = Math.min(N - 1, Math.floor(clamp(p, 0, N))), u = clamp(p - i, 0, 1), e = u * u * (3 - 2 * u), a = S[i], b = S[i + 1];
		const phone = W < 760, az = mix(a.az, b.az, e) + (calm() ? 0 : px * .06), el = mix(a.el, b.el, e) + (calm() ? 0 : py * .03), lift = Math.sin(e * Math.PI) * 12;
		const d = (mix(phone && a.pd || a.d, phone && b.pd || b.d, e) + lift) * (phone ? Math.max(1.12, .72 / cam.aspect) : Math.max(1, 1.55 / cam.aspect));
		f0.copy(a.focus).lerp(b.focus, e); scene.fog.near = d * 1.28; scene.fog.far = d * 2.5;
		cam.position.set(f0.x + Math.sin(az) * Math.cos(el) * d, f0.y + Math.sin(el) * d, f0.z + Math.cos(az) * Math.cos(el) * d);
		cam.lookAt(f0);
		cam.setViewOffset(W, Hh, phone ? 0 : -W * .19, phone ? Hh * .175 : 0, W, Hh);
		L.at(f0);
		lamp.position.set(f0.x + 9, f0.y + 5, f0.z + 9); lamp.color.copy(ca.set(a.tint)).lerp(cn.set(b.tint), e); lamp.intensity = n * 80 * mix(a.pow ?? 1, b.pow ?? 1, e) * (.55 + .45 * Math.abs(1 - 2 * e));
		S.forEach((s, k) => { const near = Math.abs(p - k) < 1.6; s.g.visible = Math.abs(p - k) < 3.2; if (near && s.prop) s.prop.update(calm() ? 1 : t, clamp(1.35 - Math.abs(p - k) * 1.6, 0, 1)); });
		const sd = Math.min(dt, .04);
		for (const q of slabs) { q.v += (-q.dip * 90 - q.v * 9) * sd; q.dip += q.v * sd; q.m.position.y = q.y + q.dip + (calm() ? 0 : Math.sin(t * .9 + q.ph) * .25); }
		clouds.forEach((c, k) => { c.position.x += dt * (.5 + (k % 3) * .3); if (c.position.x > 640) c.position.x = -40; });
		run(dt);
		r.render(scene, cam);
		if (ready) { ready(); ready = null; }
	}
	function pace(ms) {
		if (fixed || ms < 4 || ms > 250 || t < .8 || !(touch || document.hasFocus())) return;
		sum += ms;
		if (++cnt < (touch ? 24 : 45)) return;
		const avg = sum / cnt;
		sum = cnt = 0;
		if (avg < (touch ? 19.5 : 24)) return;
		first ||= avg;
		if (level < DPR.length - 1) {
			level = Math.min(DPR.length - 1, level + (avg > 40 ? 2 : 1)); W = 0; stale = true;
			if (!touch && level > 1) { L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.map?.dispose(); L.key.shadow.map = null; }
		} else if (avg > 80) giveUp?.();
		else if (avg < 37 && avg > first * .9) { level = 0; W = 0; stale = true; fixed = true; }
	}
	function loop(now) {
		if (dead) return;
		raf = requestAnimationFrame(loop);
		if (!vis.on()) { last = beat = now; return; }
		if (beat) pace(now - beat);
		beat = now;
		if (dead || lazy(now, last)) return;
		const quiet = Math.abs(goal - p) < .0005 && !T.moving && t > .5 && !air && hold < 0;
		if (quiet && now - last < 13) return;
		if (quiet && calm() && !stale) { last = now; return; }
		slow = last && now - last > 140 ? slow + 1 : 0;
		if (slow > 2 && air) { idx = air.to; air = null; }
		const dt = last ? Math.min(.1, (now - last) / 1000) : .016;
		last = now;
		frame(dt, quiet);
	}
	raf = requestAnimationFrame(loop);
	return {
		go(x) { goal = x; },
		dark(x) { T.set(x ? 1 : 0); },
		hop() { if (!air && hold < 0 && !calm()) { jump(idx); Object.assign(air, { T: .72, h: 8, spin: Math.PI * 2 }); } },
		hit(x, y) {
			if (!W || air || hold >= 0) return false;
			tmp.copy(H.root.position); tmp.y += 5;
			const far = cam.position.distanceTo(tmp), size = 6 / (far * Math.tan(cam.fov * Math.PI / 360)) * Hh / 2;
			tmp.project(cam);
			return Math.hypot((tmp.x + 1) / 2 * W - x, (1 - tmp.y) / 2 * Hh - y) < size;
		},
		stop() { dead = true; cancelAnimationFrame(raf); vis.stop(); ptr.stop(); ro.disconnect(); r.dispose(); },
	};
}
