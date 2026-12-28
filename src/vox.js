import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, ShaderMaterial, UniformsLib, UniformsUtils } from "three";

export const night = { value: 1 };

export const PAL = {
	top: ["#f6f6f5", "#333336"], turf: ["#e4e4e2", "#28282a"], soil: ["#cfcfcd", "#1e1e20"], rock: ["#b4b4b2", "#161618"],
	stone: ["#d9d9d7", "#48484c"], stone2: ["#bdbdbb", "#35353a"], coal: ["#3a3a3d", "#0f0f10"], bone: ["#ffffff", "#e9e7e2"],
	fur: ["#212124", "#f7f5f1"], fur2: ["#151517", "#dcd9d3"], furIn: ["#e79aa6", "#e79aa6"], eye: ["#ffffff", "#111113"], shine: ["#1a1a1c", "#ffffff"], nose: ["#f08c9c", "#f08c9c"],
	g0: ["#7a4a10", "#7a4a10"], g1: ["#b5741c", "#b5741c"], g2: ["#e0a12e", "#e0a12e"], g3: ["#f7c94c", "#f7c94c"], g4: ["#ffe58a", "#ffe58a"], g5: ["#fff6cf", "#fff6cf"],
	or: ["#ff7a1a", "#ff7a1a"], or2: ["#c9500a", "#c9500a"], pk: ["#ef8fbd", "#ef8fbd"], pk2: ["#d96aa1", "#d96aa1"], pk3: ["#ffc4de", "#ffc4de"],
	bl: ["#3f8cff", "#4a9cff"], bl2: ["#2264c9", "#2a6fd6"], glass: ["#f4f4f6", "#cfcfd6"], wood: ["#8d8d8b", "#454548"],
	go: ["#33c3e0", "#33c3e0"], php: ["#8a8fd0", "#8a8fd0"], java: ["#f0883a", "#f0883a"], ink: ["#0f0f10", "#f5f5f5"], paper: ["#f5f5f5", "#0f0f10"],
	gr: ["#35c26e", "#3ccf7a"],
};

const DIR = [
	[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
	[[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
	[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];
const AO = [.5, .7, .86, 1];
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 911); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

export const lit = new ShaderMaterial({
	lights: true, fog: true, uniforms: UniformsUtils.merge([UniformsLib.lights, UniformsLib.fog]),
	vertexShader: `
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
struct Sun { vec3 direction; vec3 color; };
struct Lamp { vec3 position; vec3 color; float distance; float decay; };
struct Sky { vec3 direction; vec3 skyColor; vec3 groundColor; };
uniform Sun directionalLights[NUM_DIR_LIGHTS];
uniform Lamp pointLights[NUM_POINT_LIGHTS];
uniform Sky hemisphereLights[NUM_HEMI_LIGHTS];
attribute vec4 tint;
attribute vec4 tintB;
uniform float uNight;
varying vec3 vBase;
varying vec3 vKey;
void main() {
	#include <beginnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
	vec3 n = normalize(transformedNormal), c = mix(tint.rgb * tint.rgb, tintB.rgb * tintB.rgb, uNight) * RECIPROCAL_PI;
	vec3 way = pointLights[0].position - mvPosition.xyz;
	float far = length(way), fade = pow2(saturate(1. - pow4(far / pointLights[0].distance))) / max(pow(far, pointLights[0].decay), .01);
	vec3 sum = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5 * dot(n, hemisphereLights[0].direction) + .5);
	sum += max(dot(n, directionalLights[1].direction), 0.) * directionalLights[1].color;
	sum += max(dot(n, way / far), 0.) * fade * pointLights[0].color;
	vBase = sum * c;
	vKey = max(dot(n, directionalLights[0].direction), 0.) * directionalLights[0].color * c;
}`,
	fragmentShader: `
#include <common>
#include <fog_pars_fragment>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vBase;
varying vec3 vKey;
void main() {
	gl_FragColor = vec4(vBase + vKey * getShadowMask(), 1.);
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,
});
lit.uniforms.uNight = night;
export function pack(P, N, A, B, I) {
	const g = new BufferGeometry(), n = P.length / 3, side = new Int8Array(n * 4), a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), byte = v => Math.round(Math.sqrt(Math.min(1, v)) * 255);
	for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { side[i * 4 + k] = N[i * 3 + k] * 127; a[i * 4 + k] = byte(A[i * 3 + k]); b[i * 4 + k] = byte(B[i * 3 + k]); }
	g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
	g.setAttribute("normal", new BufferAttribute(side, 4, true));
	g.setAttribute("tint", new BufferAttribute(a, 4, true));
	g.setAttribute("tintB", new BufferAttribute(b, 4, true));
	g.setIndex(I);
	return g;
}
const glow = new MeshBasicMaterial({ vertexColors: true });
const cache = new Map();
const rgb = n => { if (!cache.has(n)) cache.set(n, PAL[n].map(h => new Color(h))); return cache.get(n); };

export class Vox {
	constructor(jitter = .05) { this.m = new Map(); this.j = jitter; }
	key(x, y, z) { return (x + 512) | ((y + 512) << 10) | ((z + 512) << 20); }
	set(x, y, z, c) { this.m.set(this.key(x, y, z), [x, y, z, c]); return this; }
	del(x, y, z) { this.m.delete(this.key(x, y, z)); return this; }
	has(x, y, z) { return this.m.has(this.key(x, y, z)); }
	box(x, y, z, w, h, d, c) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, typeof c === "function" ? c(i, j, k) : c); return this; }
	ell(cx, cy, cz, rx, ry, rz, c) {
		for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) {
			const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
			if (q <= 1) this.set(x, y, z, typeof c === "function" ? c(x, y, z, q) : c);
		}
		return this;
	}
	cyl(cx, y, cz, r, h, c) { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r) for (let j = 0; j < h; j++) this.set(x, y + j, z, typeof c === "function" ? c(x, y + j, z) : c); return this; }
	art(rows, map, x0, y0, z0, d = 2) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (map[ch]) for (let k = 0; k < d; k++) this.set(x0 + i, y0 + rows.length - 1 - j, z0 + k, map[ch]); })); return this; }
	geo(want, pick, seen) {
		const P = [], N = [], A = [], B = [], I = [];
		for (const [x, y, z, name] of this.m.values()) {
			const isGlow = name[0] === "*";
			if (isGlow !== want || (pick && !pick(y))) continue;
			const [ca, cb] = rgb(isGlow ? name.slice(1) : name), sh = isGlow ? 1 : 1 + (hash(x, y, z) - .5) * 2 * this.j;
			for (const [n, u, v] of DIR) {
				if ((seen && (n[1] < 0 || n[2] < 0)) || this.has(x + n[0], y + n[1], z + n[2])) continue;
				const dim = seen && y < 0 && this.shaded(x + n[0], y + n[1], z + n[2]) ? .66 : 1;
				const occ = (a, b) => this.has(x + n[0] + u[0] * a + v[0] * b, y + n[1] + u[1] * a + v[1] * b, z + n[2] + u[2] * a + v[2] * b) ? 1 : 0;
				const base = P.length / 3, ao = [];
				for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
					const s1 = occ(a, 0), s2 = occ(0, b), c = occ(a, b), o = isGlow ? 3 : s1 && s2 ? 0 : 3 - s1 - s2 - c;
					ao.push(o);
					for (let i = 0; i < 3; i++) P.push([x, y, z][i] + n[i] * .5 + u[i] * a * .5 + v[i] * b * .5);
					N.push(...n);
					const k = AO[o] * sh * dim;
					A.push(ca.r * k, ca.g * k, ca.b * k);
					B.push(cb.r * k, cb.g * k, cb.b * k);
				}
				if (ao[0] + ao[2] > ao[1] + ao[3]) I.push(base, base + 1, base + 2, base, base + 2, base + 3);
				else I.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
			}
		}
		if (!I.length) return null;
		if (!want) return pack(P, N, A, B, I);
		const g = new BufferGeometry();
		g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
		g.setAttribute("color", new BufferAttribute(new Float32Array(A), 3));
		g.setIndex(I);
		return g;
	}
	shaded(x, y, z) {
		for (let i = 1; i < 9; i++) if (this.has(Math.round(x - i * .45), Math.round(y + i * .82), Math.round(z + i * .53))) return true;
		return false;
	}
	ground() {
		const out = new Group(), a = new Mesh(this.geo(false, y => y <= 0, true), lit), b = this.geo(false, y => y > 0);
		a.receiveShadow = true;
		out.add(a);
		if (b) { const m = new Mesh(b, lit); m.castShadow = m.receiveShadow = true; out.add(m); }
		return out;
	}
	mesh(scale = 1) {
		const out = new Group(), a = this.geo(false), b = this.geo(true);
		if (a) { const m = new Mesh(a, lit); m.castShadow = m.receiveShadow = true; out.add(m); }
		if (b) out.add(new Mesh(b, glow));
		out.scale.setScalar(scale);
		return out;
	}
}

export function rnd(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function island(r, seed, hole) {
	const v = new Vox(.07), R = rnd(seed), ph = [R() * 6, R() * 6, R() * 6];
	const edge = a => r * (1 + .05 * Math.sin(a * 3 + ph[0]) + .04 * Math.sin(a * 5 + ph[1]) + .03 * Math.sin(a * 9 + ph[2]));
	for (let x = -r - 4; x <= r + 4; x++) for (let z = -r - 4; z <= r + 4; z++) {
		const d = Math.hypot(x, z), e = edge(Math.atan2(z, x));
		if (d > e) continue;
		const q = 1 - d / e, depth = Math.max(2, Math.round(2 + q * r * .85 + (hash(x >> 1, 7, z >> 1) - .5) * 5 * Math.min(1, q * 4)));
		for (let y = 0; y < depth; y++) {
			if (hole && y < 7 && Math.hypot(x - hole[0], z - hole[1]) < 5.2 - y * .1) { if (y === 6) v.set(x, -y, z, "coal"); continue; }
			v.set(x, -y, z, y === 0 ? (hash(x, 3, z) > .86 ? "turf" : "top") : y < 2 ? "turf" : y < 5 ? "soil" : "rock");
		}
	}
	if (hole) for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2, x = Math.round(hole[0] + Math.cos(t) * 5.8), z = Math.round(hole[1] + Math.sin(t) * 5.8); v.set(x, 1, z, "turf"); if (hash(a, 1, 2) > .55) v.set(x, 2, z, "soil"); }
	for (let i = 0; i < r * 2.4; i++) {
		const a = R() * 6.283, d = (.72 + R() * .2) * r, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
		if (z > 1 || (hole && Math.hypot(x - hole[0], z - hole[1]) < 9)) continue;
		const h = R() > .7 ? 2 : 1;
		if (v.has(x, 0, z)) v.box(x, 1, z, 1, h, 1, R() > .5 ? "stone2" : "stone");
	}
	return v;
}
