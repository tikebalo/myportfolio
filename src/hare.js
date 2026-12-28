import { Group } from "three";
import { Vox } from "./vox.js";

const ease = (k, dt) => 1 - Math.exp(-k * dt);

export function hare() {
	const root = new Group(), body = new Group(), torso = new Group(), head = new Group(), hind = new Group(), fore = new Group(), ears = [new Group(), new Group()];
	const shade = y0 => (x, y) => y < y0 ? "fur2" : "fur", b = new Vox(.03);
	b.ell(0, 6.2, -1.5, 5.4, 5.6, 6.6, shade(3)).ell(0, 8, 2, 4.4, 5, 3.6, "fur").ell(0, 6, -9, 2.4, 2.4, 2, "bone");
	for (const [x, y, z] of [...b.m.values()]) if (y < 2) b.del(x, y, z);
	torso.add(b.mesh());
	const legs = new Vox(.03), paws = new Vox(.03);
	for (const s of [-1, 1]) {
		legs.ell(s * 4, 4.2, -3.6, 2.7, 4, 4.2, shade(2)).box(s > 0 ? 3 : -5, 0, -2, 3, 2, 6, "fur");
		paws.box(s > 0 ? 1 : -3, 0, 3, 3, 5, 3, "fur");
	}
	const lm = legs.mesh(1.015), pm = paws.mesh(1.015);
	lm.position.set(0, -4, 4); hind.add(lm); hind.position.set(0, 4, -4);
	pm.position.set(0, -5, -4); fore.add(pm); fore.position.set(0, 5, 4);
	const h = new Vox(.03);
	h.ell(0, 3.6, 1, 5, 4.6, 5, shade(1)).ell(0, 1.8, 5, 2.6, 2, 1.8, "fur");
	h.set(0, 3, 7, "nose").set(-1, 3, 7, "nose").set(1, 3, 7, "nose").set(0, 2, 7, "nose");
	for (const s of [-1, 1]) {
		for (const [x, y, z] of [...h.m.values()].map(q => q.slice(0, 3))) {
			if (Math.sign(x) !== s || Math.abs(x) < 3 || y < 4 || y > 6 || z < 3 || z > 5) continue;
			h.set(x, y, z, "eye");
		}
		const f = [...h.m.values()].filter(q => Math.sign(q[0]) === s && q[3] === "eye" && q[1] === 6).sort((a, c) => c[2] - a[2] || Math.abs(c[0]) - Math.abs(a[0]))[0];
		if (f) h.set(f[0], f[1], f[2], "shine");
	}
	head.add(h.mesh());
	head.position.set(0, 12, 3);
	ears.forEach((e, i) => {
		const s = i ? 1 : -1, v = new Vox(.03);
		v.box(-1, 0, 0, 3, 11, 1, "fur").box(-1, 1, 1, 1, 9, 1, "fur").box(1, 1, 1, 1, 9, 1, "fur").box(0, 0, 1, 1, 10, 1, "furIn").box(0, 10, 1, 1, 1, 1, "fur").box(0, 11, 0, 1, 1, 1, "fur");
		e.add(v.mesh());
		e.position.set(s * 2.4, 7.4, -.5);
		e.rotation.set(-.12, 0, -s * .16);
		head.add(e);
	});
	body.add(torso, hind, fore, head);
	root.add(body);
	const st = { next: 2, twitch: 0, side: 0, sy: 1, vy: 0 };
	const turn = (o, k, to, r) => { o.rotation[k] += (to - o.rotation[k]) * r; };
	return {
		root,
		push(v) { st.vy += v; },
		pose(dt, t, air, f, look) {
			const steps = Math.max(1, Math.ceil(dt / .008)), h = dt / steps, rest = air ? 1 : 1 + Math.sin(t * 2.4) * .012;
			for (let i = 0; i < steps; i++) { st.vy += ((rest - st.sy) * 300 - st.vy * 22) * h; st.sy += st.vy * h; }
			const sy = Math.max(.72, Math.min(1.2, st.sy)), sx = 1 / Math.sqrt(sy);
			body.scale.set(sx, sy, sx);
			if (t > st.next) { st.next = t + 1.8 + Math.random() * 3; st.twitch = 1; st.side = Math.random() > .5 ? 1 : 0; }
			st.twitch *= Math.exp(-dt * 7);
			const up = air ? Math.cos(f * Math.PI) : 0, high = air ? Math.sin(f * Math.PI) : 0, r = ease(air ? 16 : 11, dt), q = ease(6, dt);
			turn(body, "x", -up * .3 * Math.min(1, high * 2.5), r);
			turn(hind, "x", air ? up * .75 * Math.min(1, high * 2) + high * .25 : 0, r);
			turn(fore, "x", air ? -high * .75 : 0, r);
			turn(head, "x", air ? up * .2 : look[1] * .3, air ? r : q);
			turn(head, "y", air ? 0 : look[0] * .65, q);
			ears.forEach((e, i) => {
				turn(e, "x", air ? -.2 - .75 * high : -.12 + Math.sin(t * 1.3 + i) * .035 - (st.side === i ? st.twitch * .35 * Math.sin(t * 22) : 0), ease(air ? 12 : 9, dt));
				turn(e, "z", -(i ? 1 : -1) * (.16 + high * .1), r);
			});
		},
	};
}
