// src/atlas/lighting/bucketFill/maskOutline.ts
function e(e, t, n) {
	let r = null;
	for (let i = 0; i < n && !r; i++) for (let n = 0; n < t && !r; n++) e(n, i) && (r = {
		x: n,
		y: i
	});
	if (!r) return null;
	let i = (r, i) => r >= 0 && i >= 0 && r < t && i < n && e(r, i), [a, o, s, c] = [
		r.x,
		r.y,
		1,
		0
	], l = [];
	do {
		a += s, o += c;
		let [e, t] = [-c, s], n = i(Math.floor(a + (s + e) / 2), Math.floor(o + (c + t) / 2)), r = i(Math.floor(a + (s - e) / 2), Math.floor(o + (c - t) / 2)), [u, d] = n ? r ? [-e, -t] : [s, c] : [e, t];
		(u !== s || d !== c) && l.push({
			x: a,
			y: o
		}), [s, c] = [u, d];
	} while (a !== r.x || o !== r.y || s !== 1 || c !== 0);
	return l;
}
// src/atlas/vision/visionGeometry.ts
function t(e, t) {
	let n = e.x - t.x, r = e.y - t.y;
	return n * n + r * r;
}
function n(e, n, r) {
	let i = r.x - n.x, a = r.y - n.y, o = i * i + a * a, s = o === 0 ? 0 : Math.max(0, Math.min(1, ((e.x - n.x) * i + (e.y - n.y) * a) / o));
	return t(e, {
		x: n.x + s * i,
		y: n.y + s * a
	});
}
// src/atlas/pixi/lighting/wallEdits.ts
function r(e, t) {
	if (e.length <= 2) return [...e];
	let i = e[0], a = e[e.length - 1], o = 0, s = 0;
	for (let t = 1; t < e.length - 1; t++) {
		let r = Math.sqrt(n(e[t], i, a));
		r > o && (o = r, s = t);
	}
	if (o <= t) return [i, a];
	let c = r(e.slice(0, s + 1), t), l = r(e.slice(s), t);
	return [...c.slice(0, -1), ...l];
}
function i(e, t, n, r) {
	let i = new Uint32Array(t * n), a = new Uint32Array(i.length), o = [], s = (t) => e[t * 4 + 3] >= r;
	for (let e = 0; e < i.length; e++) {
		if (i[e]) continue;
		let n = e + 1, r = s(e), c = 0, l = !1, u = (e) => {
			i[e] || s(e) !== r || (a[c++] = e, i[e] = n);
		};
		u(e);
		for (let e = 0; e < c; e++) {
			let n = a[e], r = n % t;
			(!r || r === t - 1 || n < t || n >= i.length - t) && (l = !0), r > 0 && u(n - 1), r < t - 1 && u(n + 1), n >= t && u(n - t), n < i.length - t && u(n + t);
		}
		(r || !l) && o.push({
			label: n,
			size: c,
			solid: r
		});
	}
	return o.sort((e, t) => t.size - e.size), {
		labels: i,
		parts: o
	};
}
function a(e, t, n) {
	let i = Math.ceil(e.length / 1024), a = e.filter((e, t) => t % i === 0);
	a.push(a[0]);
	let o = Math.max(t, n) * .008, s = r(a, o).slice(0, -1);
	for (; s.length > 24;) o *= 1.15, s = r(a, o).slice(0, -1);
	if (s.length < 3 && (s = r(a, .25).slice(0, -1), s.length > 24)) {
		let e = a.map((e) => e.x), t = a.map((e) => e.y), n = Math.min(...e), r = Math.min(...t), i = Math.max(...e), o = Math.max(...t);
		s = [
			{
				x: n,
				y: r
			},
			{
				x: i,
				y: r
			},
			{
				x: i,
				y: o
			},
			{
				x: n,
				y: o
			}
		];
	}
	return s.map(({ x: e, y: r }) => ({
		x: e / t,
		y: r / n
	}));
}
function o(t, n, r) {
	let o = 0;
	for (let e = 3; e < t.length; e += 4) o = Math.max(o, t[e]);
	if (!o) throw Error("La imagen es completamente transparente.");
	let { labels: s, parts: c } = i(t, n, r, Math.min(64, o)), l = c.find((e) => e.solid), u = [];
	for (let t of [l, ...c.filter((e) => e !== l && e.size >= Math.max(4, l.size * .01))].slice(0, 4)) {
		let i = e((e, r) => s[r * n + e] === t.label, n, r);
		i && u.push(a(i, n, r));
	}
	return u;
}
async function s(e) {
	let t = new Image(), n = typeof e == "string" ? e : URL.createObjectURL(e);
	try {
		t.crossOrigin = "anonymous", t.src = n, await t.decode();
		let { naturalWidth: e, naturalHeight: r } = t;
		if (!e || !r) throw Error("La imagen no tiene dimensiones.");
		let i = Math.min(1, 192 / Math.max(e, r)), a = document.createElement("canvas"), s = a.width = Math.max(1, Math.round(e * i)), c = a.height = Math.max(1, Math.round(r * i)), l = a.getContext("2d");
		if (!l) throw Error("No se pudo leer la silueta.");
		l.imageSmoothingQuality = "high", l.drawImage(t, 0, 0, s, c);
		let u = o(l.getImageData(0, 0, s, c).data, s, c);
		return {
			version: 1,
			aspect: e / r,
			rings: u
		};
	} finally {
		typeof e != "string" && URL.revokeObjectURL(n);
	}
}
export { s as silhouetteOf, o as traceContours };
