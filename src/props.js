import { AdditiveBlending, BoxGeometry, Color, ConeGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, SRGBColorSpace, CanvasTexture } from "three";
import { Vox, night, rnd } from "./vox.js";
import siteShot from "./img/fightmc-s.webp";
import { player } from "./player.js";
import boy from "./img/skin-boy.png";
import girl from "./img/skin-girl.png";

const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

function decode(bytes) { return createImageBitmap(new Blob([bytes], { type: "image/webp" })); }

export function arena() {
	const root = new Group(), v = new Vox(.05);
	v.cyl(0, 1, 0, 11, 1, (x, y, z) => (x + z) & 1 ? "stone" : "stone2");
	for (const [x, z] of [[-10, -7], [10, -7], [-10, 7], [10, 7]]) {
		const tall = z < 0 ? 13 : 5;
		v.box(x - 1, 1, z - 1, 3, tall, 3, "stone").box(x - 2, 1, z - 2, 5, 1, 5, "stone2").box(x - 2, 1 + tall, z - 2, 5, 1, 5, "stone2").box(x - 1, 2 + tall, z - 1, 3, 2, 3, "*or").box(x, 4 + tall, z, 1, 1, 1, "*g3");
	}
	root.add(v.mesh());
	const P = [player(boy, true), player(girl, false)], lo = th => 12.55 * Math.cos(th) + 2.55 * Math.sin(Math.abs(th));
	P.forEach((p, i) => { p.root.rotation.y = i ? -1.2 : 1.2; p.root.scale.setScalar(.4); root.add(p.root); });
	const swing = u => u < .3 ? { arm: mix(-.75, -2.5, ease(u / .3)), step: 0 } : u < .48 ? { arm: mix(-2.5, -.55, ease((u - .3) / .18)), step: ease((u - .3) / .18) } : { arm: mix(-.55, -.75, ease((u - .48) / .52)), step: 1 - ease((u - .48) / .52) };
	return {
		root, h: 19,
		update(t) {
			P.forEach((p, i) => {
				const u = (t * .62 + i * .5) % 1, s = swing(u), hit = swing((u + .5) % 1).step, side = i ? 1 : -1, stride = .22 + s.step * .34, back = .24 + s.step * .12;
				p.body.rotation.x = .06 + s.step * .2 - hit * .1;
				p.arms[0].rotation.x = s.arm - p.body.rotation.x; p.arms[0].rotation.y = -.15 * s.step;
				p.arms[1].rotation.x = .25 - s.step * .5; p.head.rotation.x = -p.body.rotation.x * .6;
				p.legs[0].rotation.x = back; p.legs[1].rotation.x = -stride;
				p.root.position.set(side * (6.3 - s.step * 1 + hit * .5), 1.5 - (12 - Math.max(lo(stride), lo(back))) * .4 + Math.sin(t * 2.6 + i) * .04, 0);
			});
		},
	};
}

export function screen() {
	const root = new Group(), v = new Vox(.04), W = 25, H = 16;
	v.box(-13, 5, -2, W + 2, H + 3, 2, "stone2").box(-13, 5, 0, W + 2, 1, 1, "stone").box(-13, 5 + H + 1, 0, W + 2, 2, 1, "stone").box(-13, 5, 0, 1, H + 3, 1, "stone").box(W - 12, 5, 0, 1, H + 3, 1, "stone");
	v.box(-11, 5 + H + 2, 1, 1, 1, 1, "*or").box(-9, 5 + H + 2, 1, 1, 1, 1, "*g3").box(-7, 5 + H + 2, 1, 1, 1, 1, "*gr");
	v.box(-3, 1, -2, 7, 4, 2, "stone2").box(-8, 1, -4, 17, 1, 7, "stone");
	root.add(v.mesh());
	const m = new MeshBasicMaterial({ color: 0x111111 }), p = new Mesh(new PlaneGeometry(W, H), m);
	p.position.set(.5, 5.5 + H / 2, .02);
	root.add(p);
	decode(siteShot).then(b => { const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
	return { root, h: 24, update() {} };
}

const TW = 44, TH = 22, CX = 22, GR = ["g0", "g0", "g1", "g2", "g3", "g4", "g5"];
function trophyGrid() {
	const g = Array.from({ length: TH }, () => Array(TW).fill(null)), put = (x, y, i) => { if (x >= 0 && x < TW && y >= 0 && y < TH) g[y][x] = GR[Math.max(0, Math.min(6, Math.round(i)))]; };
	const sh = (u, base, top) => { let v = base + (1 - Math.abs(u + .35) * 1.1) * top; if (Math.abs(u) > .85) v -= 1; return v; };
	const row = (y, hw, base, top) => { for (let x = 0; x < TW; x++) { const d = x + .5 - CX; if (Math.abs(d) < hw) put(x, y, sh(d / hw, base, top)); } };
	const cup = y => 8.6 - Math.pow((y - 3) / 8, 1.7) * 5;
	for (const s of [-1, 1]) for (const [y, o1, o2, b] of [[3, cup(3) - .5, 10.5, .6], [4, 9.5, 11.5, .3], [5, 10, 11.8, 0], [6, 10, 11.8, 0], [7, 10, 11.8, 0], [8, 10, 11.8, 0], [9, 10, 11.8, 0], [10, 10, 11.8, 0], [11, 10, 11.8, 0], [12, 10, 11.8, 0], [13, 9.2, 11.6, 0], [14, 1, 11, .5], [15, 1, 10.2, -.6]])
		for (let x = 0; x < TW; x++) { const o = (x + .5 - CX) * s; if (o >= o1 && o <= o2) put(x, y, (s < 0 ? 3.8 : 2) + b + (o > o2 - 1 ? -.8 : 0)); }
	row(1, 8.6, 2.6, 3.4); row(2, 9, 1.3, 3);
	for (let y = 3; y <= 11; y++) row(y, cup(y), 1, 4.6);
	row(12, 2.9, .8, 4); row(13, 2.1, .8, 4); for (const y of [14, 15, 17, 18, 19]) row(y, 1.6, .7, 4);
	row(16, 2.6, 1.4, 4); row(20, 3.6, 1.4, 4); row(21, 5.1, .8, 3.6);
	return g;
}

export function awards() {
	const root = new Group(), v = new Vox(.05);
	v.box(-12, 1, -5, 25, 2, 11, "stone2").box(-8, 3, -4, 17, 2, 9, "stone").box(-5, 5, -3, 11, 2, 7, "coal");
	root.add(v.mesh());
	const c = new Vox(.02);
	trophyGrid().forEach((r, y) => r.forEach((n, x) => { if (n) for (let k = -1; k <= 1; k++) c.set(x - CX, TH - 1 - y, k, n); }));
	const cup = c.mesh(.82), spin = new Group();
	spin.add(cup); spin.position.set(.5, 7, 0); root.add(spin);
	const N = 220, fw = new InstancedMesh(new BoxGeometry(.5, .5, .5), new MeshBasicMaterial({ transparent: true, depthWrite: false }), N), tmp = new Object3D(), R = rnd(5), P = [];
	const cols = ["#f7c94c", "#ffffff", "#ffe58a", "#e0a12e"].map(x => new Color(x));
	for (let i = 0; i < N; i++) { const b = i % 4, a = R() * 6.283, e = Math.acos(2 * R() - 1), s = 6 + (i % 3) * 2.4; P.push([b, Math.sin(e) * Math.cos(a) * s, Math.cos(e) * s, Math.sin(e) * Math.sin(a) * s]); fw.setColorAt(i, cols[(b + (i % 3 ? 0 : 1)) % 4]); }
	const C = [[-17, 24, -8], [17, 28, -10], [-8, 33, -14], [21, 18, -6]];
	fw.frustumCulled = false; root.add(fw);
	return {
		root, h: 26,
		update(t) {
			spin.rotation.y = Math.sin(t * .7) * .45;
			for (let i = 0; i < N; i++) {
				const [b, x, y, z] = P[i], f = ((t * .42 + b * .27) % 1), e = 1 - (1 - f) ** 3, s = Math.max(0, (1 - f) * (f < .06 ? f / .06 : 1));
				tmp.position.set(C[b][0] + x * e, C[b][1] + y * e - f * f * 5, C[b][2] + z * e); tmp.scale.setScalar(s * 1.2 + .001); tmp.updateMatrix(); fw.setMatrixAt(i, tmp.matrix);
			}
			fw.instanceMatrix.needsUpdate = true;
			fw.material.opacity = .35 + night.value * .65;
		},
	};
}

const KEY = ["..KKKKKK..........", ".KKKKKKKK.........", "KKK....KKK........", "KK......KKKKKKKKKK", "KK......KKKKKKKKKK", "KKK....KKK..KK.KKK", ".KKKKKKKK...KK..KK", "..KKKKKK....KK...."];

export function gate() {
	const root = new Group(), v = new Vox(.06);
	v.box(-13, 1, -3, 27, 1, 9, "stone2");
	for (const s of [-1, 1]) { const x = s > 0 ? 7 : -11; v.box(x, 2, -3, 5, 19, 5, "stone").box(x - 1, 21, -4, 7, 2, 7, "stone2"); for (const o of [-1, 2, 5]) v.box(x + o - (o === 5 ? 1 : 0), 23, -4, 1, 2, 7, "stone2"); v.box(x + 2, 12, 2, 1, 3, 1, "*g3"); }
	v.box(-6, 17, -2, 13, 4, 3, "stone").box(-6, 16, -2, 2, 1, 3, "stone2").box(5, 16, -2, 2, 1, 3, "stone2");
	v.box(-6, 2, -3, 13, 15, 1, "*bone");
	root.add(v.mesh());
	const doors = [-1, 1].map(s => { const d = new Vox(.05), p = new Group(); d.box(0, 0, 0, 6, 15, 1, (i, j) => i === 0 || i === 5 || j === 0 || j === 14 || j === 7 ? "coal" : "wood"); const m = d.mesh(); m.position.x = s < 0 ? .5 : -5.5; p.add(m); p.position.set(s < 0 ? -6 : 7, 2, 0); root.add(p); return p; });
	const k = new Vox(.02); KEY.forEach((r, j) => [...r].forEach((c, i) => { if (c === "K") for (let z = 0; z < 2; z++) k.set(i - 9, 7 - j - 4, z, j < 2 ? "g4" : j > 5 ? "g1" : "g3"); }));
	const key = new Group(), km = k.mesh(.5); key.add(km); key.position.set(.5, 9, 9); root.add(key);
	return {
		root, h: 25,
		update(t, f = 1) {
			const o = f * f * (3 - 2 * f) * 1.35; doors[0].rotation.y = -o; doors[1].rotation.y = o;
			key.rotation.y = t * .9; key.position.y = 9.5 + Math.sin(t * 1.6) * .7;
		},
	};
}

export function tower() {
	const root = new Group(), v = new Vox(.06);
	v.cyl(0, 1, 0, 8, 1, "stone2").cyl(0, 2, 0, 6, 2, "stone").cyl(0, 4, 0, 4.6, 14, (x, y, z) => y % 5 === 0 ? "stone2" : "stone").cyl(0, 18, 0, 6.3, 1, "stone2").cyl(0, 19, 0, 6.3, 1, "coal");
	for (let y = 19; y < 20; y++) v.cyl(0, y, 0, 5, 1, "stone2");
	for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) v.box(x, 20, z, 1, 6, 1, "stone");
	v.cyl(0, 26, 0, 6.3, 1, "stone2").cyl(0, 27, 0, 4.6, 1, "coal").cyl(0, 28, 0, 2.6, 1, "coal").box(0, 29, 0, 1, 3, 1, "stone");
	for (const y of [8, 13]) v.box(-1, y, 4, 3, 3, 1, "*bl");
	v.box(-1, 2, 6, 3, 1, 1, "stone2").box(-1, 3, 5, 3, 4, 1, "coal").cyl(0, 20, 0, 1.5, 1, "coal").cyl(0, 25, 0, 1.5, 1, "coal");
	root.add(v.mesh());
	const lens = new Vox(0); lens.ell(0, 0, 0, 2.6, 2.1, 2.6, "*bl"); const lm = lens.mesh(); lm.position.y = 23; root.add(lm);
	const mat = new MeshBasicMaterial({ color: 0x4a9cff, transparent: true, opacity: .2, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
	const gc = document.createElement("canvas"); gc.width = 4; gc.height = 128; const gx = gc.getContext("2d"), gr = gx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#fff"); gr.addColorStop(.5, "#444"); gr.addColorStop(1, "#000"); gx.fillStyle = gr; gx.fillRect(0, 0, 4, 128); mat.map = new CanvasTexture(gc);
	const beams = new Group(); beams.position.y = 23;
	for (const s of [-1, 1]) for (const [r, o] of [[6.5, 1], [3.2, 1]]) { const c = new Mesh(new ConeGeometry(r, 46, 28, 1, true), mat); c.rotation.z = s * Math.PI / 2; c.position.x = s * 24.5; beams.add(c); }
	root.add(beams);
	return { root, h: 32, update(t) { beams.rotation.y = t * .7; mat.opacity = night.value * .38; beams.visible = night.value > .02; lm.rotation.y = t; } };
}

function bottle(col, dark, light) {
	const v = new Vox(.02);
	v.cyl(0, 0, 0, 4.6, 1, dark).cyl(0, 1, 0, 5.2, 8, (x) => x < -2 ? light : x > 3 ? dark : col).cyl(0, 9, 0, 4.4, 1, light).cyl(0, 10, 0, 2, 1, "glass").cyl(0, 11, 0, 2.7, 11, x => x > 1 ? "glass" : "bone").cyl(0, 22, 0, 2, 1, "bone");
	return v;
}

export function bottles() {
	const root = new Group(), v = new Vox(.03);
	v.cyl(0, 1, 0, 13.2, 1, "stone").cyl(0, 2, 0, 12, 1, "bone");
	root.add(v.mesh());
	const B = [["pk", "pk2", "pk3", 0, 2, .82], ["pk3", "pk", "bone", -7.4, -3.2, .58], ["pk2", "pk2", "pk", 7.6, -3, .66]].map(([a, b, c, x, z, s]) => { const m = bottle(a, b, c).mesh(s); m.position.set(x, 2.9, z); root.add(m); return m; });
	const d = new Vox(.02); d.ell(0, 0, 0, 2.4, 2.4, 2.4, x => x < 0 ? "pk3" : "pk").box(-1, 2, -1, 2, 2, 2, "pk").set(0, 4, 0, "pk").set(0, 5, 0, "pk3");
	const drop = d.mesh(.8); drop.position.set(6.5, 18, 5); root.add(drop);
	return { root, h: 21, update(t) { drop.position.y = 19 + Math.sin(t * 1.7) * 1.1; drop.rotation.y = t * .8; B.forEach((m, i) => { m.rotation.y = Math.sin(t * .6 + i) * .22; }); } };
}

const GL = {
	G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"], o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
	P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"], H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
	J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"], a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"], v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
};
function word(w, c, y0, z0, dark) {
	const v = new Vox(.03), n = w.length * 6 - 1, half = Math.floor((n + 4) / 2);
	v.box(-half, y0, z0 - 5, n + 4, 11, 6, dark);
	[...w].forEach((ch, i) => GL[ch].forEach((r, j) => [...r].forEach((b, k) => { if (b === "1") v.set(-half + 2 + i * 6 + k, y0 + 8 - j, z0 + 1, c); })));
	return v;
}
export function stack() {
	const root = new Group(), W = [["Java", "*java", 0], ["PHP", "*php", 11], ["Go", "*go", 22]].map(([w, c, y], i) => { const g = new Group(), m = word(w, c, 0, 0, i & 1 ? "stone" : "stone2").mesh(.86); g.add(m); g.position.y = 1 + y * .86; root.add(g); return g; });
	return { root, h: 30, update(t) { W.forEach((g, i) => { g.rotation.y = Math.sin(t * .8 + i * 1.1) * .22; }); } };
}

export function plane() {
	const root = new Group(), v = new Vox(.03), g = new Group();
	for (let i = 0; i < 22; i++) { const w = Math.round((i / 21) * 8); for (let x = -w; x <= w; x++) v.set(x, Math.round(Math.abs(x) * .35), 11 - i, Math.abs(x) < 2 ? "bl2" : "*bl"); if (i > 5) v.box(0, -Math.round(i / 6), 11 - i, 1, Math.round(i / 6), 1, "bl2"); }
	g.add(v.mesh(.8)); root.add(g);
	return { root, h: 20, update(t) { g.position.set(Math.sin(t * .5) * 6, 21 + Math.sin(t * 1.3) * 1.4, -6 + Math.cos(t * .5) * 3); g.rotation.set(-.25 + Math.sin(t * 1.1) * .08, -.9 + Math.cos(t * .5) * .3, Math.sin(t * .5) * .25); } };
}
