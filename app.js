const root = document.documentElement;
const stage = document.querySelector("#stage");
const stops = [...document.querySelectorAll("section")];
const cards = stops.map(s => s.firstElementChild);
const links = [...document.querySelectorAll("nav a")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const spin = { last: 0, lock: 0, avg: 0, peak: 0, sum: 0, done: false };
let tops = [], world = null, flat = false, paged = false, cur = -1, aim = -1, timer = 0;

function measure() {
	tops = stops.map(s => s.offsetTop);
	paged = !flat && stops.every(s => s.offsetHeight <= innerHeight + 2);
	root.classList.toggle("paged", paged);
	sync();
}

function place() {
	const y = scrollY;
	let i = tops.length - 1;
	while (i > 0 && tops[i] > y) i--;
	const next = tops[i + 1];
	return next === undefined ? i : i + Math.max(0, y - tops[i]) / (next - tops[i]);
}

function sync() {
	const p = place(), now = Math.round(p);
	world?.go(p);
	cards.forEach((c, i) => {
		const o = flat ? "1" : Math.max(0, Math.min(1, 1.5 - Math.abs(p - i) * 3.4)).toFixed(2);
		if (c.dataset.o !== o) c.style.opacity = c.dataset.o = o;
	});
	if (now === cur) return;
	links[cur]?.removeAttribute("aria-current");
	links[now].setAttribute("aria-current", "true");
	cur = now;
}

function settle() {
	const near = Math.round(place());
	aim = -1;
	history.replaceState(null, "", near ? "#" + stops[near].id : location.pathname + location.search);
}

function step(dir) {
	const from = aim < 0 ? Math.round(place()) : aim, to = Math.max(0, Math.min(tops.length - 1, from + dir));
	if (to === from) return;
	aim = to;
	scrollTo({ top: tops[to], behavior: calm.matches ? "instant" : "smooth" });
}

function turn(e) {
	if (!paged || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
	e.preventDefault();
	const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), size = Math.abs(d), now = e.timeStamp;
	if (now - spin.last > 180 || d * spin.sum < 0) Object.assign(spin, { avg: size, peak: 0, sum: 0, done: false });
	else if (spin.done && now > spin.lock && (size > spin.avg * 1.8 + 8 || (now > spin.lock + 450 && size > spin.peak * .8))) Object.assign(spin, { sum: 0, done: false });
	spin.last = now;
	spin.avg = spin.avg * .7 + size * .3;
	spin.peak = Math.max(spin.peak, size);
	spin.sum += d;
	if (spin.done || now < spin.lock || Math.abs(spin.sum) < 24) return;
	spin.done = true;
	spin.lock = now + 350;
	step(Math.sign(d));
}

function press(e) {
	const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key];
	if (!dir || !paged || e.ctrlKey || e.altKey || e.metaKey || (e.key === " " && e.target.closest("a, button"))) return;
	e.preventDefault();
	if (e.repeat && e.timeStamp < spin.lock + 350) return;
	spin.lock = e.timeStamp + 350;
	step(dir);
}

function paint(theme) {
	root.dataset.theme = theme;
	document.querySelector('meta[name="theme-color"]').content = theme === "light" ? "#ebebe9" : "#0a0a0a";
	document.querySelector("#theme").setAttribute("aria-label", theme === "light" ? "Тёмная тема" : "Светлая тема");
	world?.dark(theme === "dark");
	if (flat) stops.forEach((s, i) => s.style.setProperty("--poster", `url(img/${theme}-${i}.webp)`));
}

function still() {
	world?.stop();
	world = null;
	flat = true;
	root.classList.add("flat");
	paint(root.dataset.theme);
	measure();
}

document.querySelector("#theme").addEventListener("click", () => {
	const theme = root.dataset.theme === "dark" ? "light" : "dark";
	try { localStorage.theme = theme; } catch {}
	paint(theme);
});
addEventListener("scroll", () => {
	sync();
	clearTimeout(timer);
	timer = setTimeout(settle, 160);
}, { passive: true });
addEventListener("wheel", turn, { passive: false });
addEventListener("keydown", press);
addEventListener("touchstart", () => { aim = -1; }, { passive: true });
document.addEventListener("click", e => {
	const id = e.target.closest('a[href^="#"]')?.hash.slice(1);
	if (id) aim = stops.findIndex(s => s.id === id);
});
addEventListener("resize", measure);
addEventListener("pointermove", e => { root.style.cursor = e.pointerType === "mouse" && !e.target.closest("a, button") && world?.hit(e.clientX, e.clientY) ? "pointer" : ""; }, { passive: true });
addEventListener("click", e => { if (!e.target.closest("a, button") && world?.hit(e.clientX, e.clientY)) world.hop(); });

paint(root.dataset.theme);
measure();
document.fonts.ready.then(measure);
requestAnimationFrame(() => root.classList.add("ready"));

import("./world.js").then(async m => {
	world = await m.world(stage, { dark: root.dataset.theme === "dark", at: place(), ready: () => root.classList.add("on"), slow: still });
	world.dark(root.dataset.theme === "dark");
	sync();
}).catch(e => {
	console.warn(e);
	still();
});
