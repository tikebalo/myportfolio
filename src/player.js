import { Color, Group, Mesh } from "three";
import { lit, pack } from "./vox.js";
import plate from "./img/netherite-1.png";
import pants from "./img/netherite-2.png";

const SWORD = [
	".............LLM", "............LMMD", "...........LMMD.", "..........LMMD..", ".........LMMD...", "........LMMD....", ".......LMMD.....", "..GG..LMMD......",
	"..GKGLMMD.......", "...GKGMD........", "...GKKG.........", "....GKKG........", "..WB.GGKG.......", ".WB....GG.......", "KGB.............", "KK..............",
];
const STEEL = { L: "#8d8287", M: "#5a4f53", D: "#332c2f", G: "#6b6065", K: "#2a2426", W: "#6d5230", B: "#46341d" };
const cache = new Map(), tint = new Color();

function pixels(bytes) {
	if (!cache.has(bytes)) cache.set(bytes, createImageBitmap(new Blob([bytes], { type: "image/png" })).then(b => {
		const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
		c.width = b.width; c.height = b.height; x.drawImage(b, 0, 0);
		return x.getImageData(0, 0, b.width, b.height);
	}));
	return cache.get(bytes);
}

const SIDES = [
	[0, 1, [2, 1]], [0, -1, [2, 1]], [1, 1, [0, 2]], [1, -1, [0, 2]], [2, 1, [0, 1]], [2, -1, [0, 1]],
];
class Bricks {
	constructor() { this.p = []; this.n = []; this.a = []; this.b = []; this.i = []; }
	add(lo, hi, color, skip = []) {
		const day = color, dark = color.clone().multiplyScalar(1.25);
		for (const [ax, s, [u, v]] of SIDES) {
			if (skip.includes(ax * 2 + (s > 0 ? 0 : 1))) continue;
			const base = this.p.length / 3, c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const q = [0, 0, 0]; q[ax] = s > 0 ? hi[ax] : lo[ax]; q[u] = i ? hi[u] : lo[u]; q[v] = j ? hi[v] : lo[v]; return q; }), n = [0, 0, 0];
			n[ax] = s;
			for (const q of c) { this.p.push(...q); this.n.push(...n); this.a.push(day.r, day.g, day.b); this.b.push(dark.r, dark.g, dark.b); }
			const flip = (ax === 2) === (s > 0);
			this.i.push(...(flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => base + k));
		}
	}
	mesh() {
		const m = new Mesh(pack(this.p, this.n, this.a, this.b, this.i), lit);
		m.castShadow = m.receiveShadow = true;
		return m;
	}
}

async function part(group, w, h, d, center, layers) {
	const out = new Bricks(), half = [w / 2, h / 2, d / 2];
	for (const [src, u, v, puff, mirror] of layers) {
		const img = await pixels(src), t = puff || .02;
		const at = (x, y) => (y * img.width + x) * 4, px = o => tint.setRGB(img.data[o] / 255, img.data[o + 1] / 255, img.data[o + 2] / 255, "srgb");
		const X = i => mirror ? w - 1 - i : i, L = k => mirror ? u + d + w + d - 1 - k : u + k, R = k => mirror ? u + k : u + d + w + d - 1 - k, Y = j => v + d + h - 1 - j, size = [w, h, d];
		for (const [ax, s, a, b, x, y] of [
			[2, 1, 0, 1, i => u + d + X(i), Y], [2, -1, 0, 1, i => u + 2 * d + w + X(w - 1 - i), Y], [0, -1, 2, 1, L, Y], [0, 1, 2, 1, R, Y],
			[1, 1, 0, 2, i => u + d + X(i), k => v + k], [1, -1, 0, 2, i => u + d + w + X(i), k => v + k],
		]) {
			const full = (i, j) => i >= 0 && j >= 0 && i < size[a] && j < size[b] && img.data[at(x(i), y(j)) + 3] >= 128;
			for (let j = 0; j < size[b]; j++) for (let i = 0; i < size[a]; i++) {
				if (!full(i, j)) continue;
				const lo = [0, 0, 0], hi = [0, 0, 0], wide = ax === 2 ? t : 0;
				lo[ax] = s > 0 ? half[ax] : -half[ax] - t; hi[ax] = s > 0 ? half[ax] + t : -half[ax];
				lo[a] = i - half[a] - (i === 0 ? wide : 0); hi[a] = i + 1 - half[a] + (i === size[a] - 1 ? wide : 0);
				lo[b] = j - half[b]; hi[b] = j + 1 - half[b];
				out.add(lo.map((q, k) => q + center[k]), hi.map((q, k) => q + center[k]), px(at(x(i), y(j))), [ax * 2 + (s > 0 ? 1 : 0), full(i + 1, j) && a * 2, full(i - 1, j) && a * 2 + 1, full(i, j + 1) && b * 2, full(i, j - 1) && b * 2 + 1]);
			}
		}
	}
	group.add(out.mesh());
}

function sword() {
	const out = new Bricks(), g = new Group();
	const full = (x, y) => STEEL[SWORD[y]?.[x]];
	SWORD.forEach((r, y) => [...r].forEach((c, x) => { if (STEEL[c]) out.add([x - 2, 13 - y, -.5], [x - 1, 14 - y, .5], new Color(STEEL[c]), [full(x + 1, y) && 0, full(x - 1, y) && 1, full(x, y - 1) && 2, full(x, y + 1) && 3]); }));
	const m = out.mesh();
	m.rotation.z = Math.PI / 4;
	g.add(m);
	return g;
}

export function player(skin, slim) {
	const root = new Group(), body = new Group(), head = new Group(), arms = [], legs = [];
	body.position.y = 12; head.position.y = 12; root.add(body); body.add(head);
	part(body, 8, 12, 4, [0, 6, 0], [[skin, 16, 16, 0], [skin, 16, 32, .25], [pants, 16, 16, .4], [plate, 16, 16, .75]]);
	part(head, 8, 8, 8, [0, 4, 0], [[skin, 0, 0, 0], [skin, 32, 0, .5]]);
	for (const s of [-1, 1]) {
		const arm = new Group(), leg = new Group(), right = s < 0;
		arm.position.set(s * 6.5, 10, 0); body.add(arm); arms.push(arm);
		part(arm, slim ? 3 : 4, 12, 4, [s * (slim ? .5 : 1), -4, 0], [[skin, right ? 40 : 32, right ? 16 : 48, 0]]);
		part(arm, 4, 12, 4, [s, -4, 0], [[plate, 40, 16, .75, !right]]);
		leg.position.set(s * 2.3, 12, 0); root.add(leg); legs.push(leg);
		part(leg, 4, 12, 4, [0, -6, 0], [[skin, right ? 0 : 16, right ? 16 : 48, 0], [skin, 0, right ? 32 : 48, .25], [pants, 0, 16, .3, !right], [plate, 0, 16, .55, !right]]);
	}
	const blade = sword();
	blade.position.set(-1, -9.4, 0); blade.rotation.set(Math.PI / 2 - .15, 0, 0); blade.rotateY(Math.PI / 2);
	arms[0].add(blade);
	return { root, body, head, arms, legs };
}
