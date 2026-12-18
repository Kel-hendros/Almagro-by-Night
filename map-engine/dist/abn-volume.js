/*!
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

*/
var e = 1e3, t = 1001, n = 1002, r = 1003, i = 1006, a = 1008, o = 1009, s = 1010, c = 1011, l = 1012, u = 1013, d = 1014, f = 1015, p = 1016, m = 1020, h = 35902, g = 35899, _ = 1022, v = 1023, y = 1026, b = 1027, x = 1028, S = 1029, C = 1030, ee = 1031, te = 1033, ne = 33776, re = 33777, ie = 33778, ae = 33779, oe = 36196, se = 37492, ce = 37496, le = 37808, ue = 37809, de = 37810, fe = 37811, pe = 37812, me = 37813, he = 37814, ge = 37815, _e = 37816, ve = 37817, ye = 37818, be = 37819, xe = 37820, Se = 37821, Ce = 36492, we = 36283, Te = 36284, Ee = 36285, De = 36286, w = 2300, Oe = 2301, ke = 2302, Ae = 2400, je = 2401, Me = 2402, Ne = "srgb", Pe = "srgb-linear", Fe = "linear", Ie = 7680, Le = 35044, Re = 2e3, ze = {
	COMPUTE: "compute",
	RENDER: "render"
}, Be = class {
	addEventListener(e, t) {
		this._listeners === void 0 && (this._listeners = {});
		let n = this._listeners;
		n[e] === void 0 && (n[e] = []), n[e].indexOf(t) === -1 && n[e].push(t);
	}
	hasEventListener(e, t) {
		let n = this._listeners;
		return n !== void 0 && n[e] !== void 0 && n[e].indexOf(t) !== -1;
	}
	removeEventListener(e, t) {
		let n = this._listeners;
		if (n === void 0) return;
		let r = n[e];
		if (r !== void 0) {
			let e = r.indexOf(t);
			e !== -1 && r.splice(e, 1);
		}
	}
	dispatchEvent(e) {
		let t = this._listeners;
		if (t === void 0) return;
		let n = t[e.type];
		if (n !== void 0) {
			e.target = this;
			let t = n.slice(0);
			for (let n = 0, r = t.length; n < r; n++) t[n].call(this, e);
			e.target = null;
		}
	}
}, Ve = /* @__PURE__ */ "00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff".split("."), He = 1234567, Ue = Math.PI / 180, We = 180 / Math.PI;
function Ge() {
	let e = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0, r = Math.random() * 4294967295 | 0;
	return (Ve[e & 255] + Ve[e >> 8 & 255] + Ve[e >> 16 & 255] + Ve[e >> 24 & 255] + "-" + Ve[t & 255] + Ve[t >> 8 & 255] + "-" + Ve[t >> 16 & 15 | 64] + Ve[t >> 24 & 255] + "-" + Ve[n & 63 | 128] + Ve[n >> 8 & 255] + "-" + Ve[n >> 16 & 255] + Ve[n >> 24 & 255] + Ve[r & 255] + Ve[r >> 8 & 255] + Ve[r >> 16 & 255] + Ve[r >> 24 & 255]).toLowerCase();
}
function T(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function Ke(e, t) {
	return (e % t + t) % t;
}
function qe(e, t, n, r, i) {
	return r + (e - t) * (i - r) / (n - t);
}
function Je(e, t, n) {
	return e === t ? 0 : (n - e) / (t - e);
}
function Ye(e, t, n) {
	return (1 - n) * e + n * t;
}
function Xe(e, t, n, r) {
	return Ye(e, t, 1 - Math.exp(-n * r));
}
function Ze(e, t = 1) {
	return t - Math.abs(Ke(e, t * 2) - t);
}
function Qe(e, t, n) {
	return e <= t ? 0 : e >= n ? 1 : (e = (e - t) / (n - t), e * e * (3 - 2 * e));
}
function $e(e, t, n) {
	return e <= t ? 0 : e >= n ? 1 : (e = (e - t) / (n - t), e * e * e * (e * (e * 6 - 15) + 10));
}
function et(e, t) {
	return e + Math.floor(Math.random() * (t - e + 1));
}
function tt(e, t) {
	return e + Math.random() * (t - e);
}
function nt(e) {
	return e * (.5 - Math.random());
}
function rt(e) {
	e !== void 0 && (He = e);
	let t = He += 1831565813;
	return t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61), ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function it(e) {
	return e * Ue;
}
function at(e) {
	return e * We;
}
function ot(e) {
	return !(e & e - 1) && e !== 0;
}
function st(e) {
	return 2 ** Math.ceil(Math.log(e) / Math.LN2);
}
function ct(e) {
	return 2 ** Math.floor(Math.log(e) / Math.LN2);
}
function lt(e, t, n, r, i) {
	let a = Math.cos, o = Math.sin, s = a(n / 2), c = o(n / 2), l = a((t + r) / 2), u = o((t + r) / 2), d = a((t - r) / 2), f = o((t - r) / 2), p = a((r - t) / 2), m = o((r - t) / 2);
	switch (i) {
		case "XYX":
			e.set(s * u, c * d, c * f, s * l);
			break;
		case "YZY":
			e.set(c * f, s * u, c * d, s * l);
			break;
		case "ZXZ":
			e.set(c * d, c * f, s * u, s * l);
			break;
		case "XZX":
			e.set(s * u, c * m, c * p, s * l);
			break;
		case "YXY":
			e.set(c * p, s * u, c * m, s * l);
			break;
		case "ZYZ":
			e.set(c * m, c * p, s * u, s * l);
			break;
		default: console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: " + i);
	}
}
function ut(e, t) {
	switch (t.constructor) {
		case Float32Array: return e;
		case Uint32Array: return e / 4294967295;
		case Uint16Array: return e / 65535;
		case Uint8Array: return e / 255;
		case Int32Array: return Math.max(e / 2147483647, -1);
		case Int16Array: return Math.max(e / 32767, -1);
		case Int8Array: return Math.max(e / 127, -1);
		default: throw Error("Invalid component type.");
	}
}
function E(e, t) {
	switch (t.constructor) {
		case Float32Array: return e;
		case Uint32Array: return Math.round(e * 4294967295);
		case Uint16Array: return Math.round(e * 65535);
		case Uint8Array: return Math.round(e * 255);
		case Int32Array: return Math.round(e * 2147483647);
		case Int16Array: return Math.round(e * 32767);
		case Int8Array: return Math.round(e * 127);
		default: throw Error("Invalid component type.");
	}
}
var dt = {
	DEG2RAD: Ue,
	RAD2DEG: We,
	generateUUID: Ge,
	clamp: T,
	euclideanModulo: Ke,
	mapLinear: qe,
	inverseLerp: Je,
	lerp: Ye,
	damp: Xe,
	pingpong: Ze,
	smoothstep: Qe,
	smootherstep: $e,
	randInt: et,
	randFloat: tt,
	randFloatSpread: nt,
	seededRandom: rt,
	degToRad: it,
	radToDeg: at,
	isPowerOfTwo: ot,
	ceilPowerOfTwo: st,
	floorPowerOfTwo: ct,
	setQuaternionFromProperEuler: lt,
	normalize: E,
	denormalize: ut
}, D = class e {
	constructor(t = 0, n = 0) {
		e.prototype.isVector2 = !0, this.x = t, this.y = n;
	}
	get width() {
		return this.x;
	}
	set width(e) {
		this.x = e;
	}
	get height() {
		return this.y;
	}
	set height(e) {
		this.y = e;
	}
	set(e, t) {
		return this.x = e, this.y = t, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			default: throw Error("index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			default: throw Error("index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this;
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	applyMatrix3(e) {
		let t = this.x, n = this.y, r = e.elements;
		return this.x = r[0] * t + r[3] * n + r[6], this.y = r[1] * t + r[4] * n + r[7], this;
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this;
	}
	clamp(e, t) {
		return this.x = T(this.x, e.x, t.x), this.y = T(this.y, e.y, t.y), this;
	}
	clampScalar(e, t) {
		return this.x = T(this.x, e, t), this.y = T(this.y, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(T(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y;
	}
	cross(e) {
		return this.x * e.y - this.y * e.x;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	angle() {
		return Math.atan2(-this.y, -this.x) + Math.PI;
	}
	angleTo(e) {
		let t = Math.sqrt(this.lengthSq() * e.lengthSq());
		if (t === 0) return Math.PI / 2;
		let n = this.dot(e) / t;
		return Math.acos(T(n, -1, 1));
	}
	distanceTo(e) {
		return Math.sqrt(this.distanceToSquared(e));
	}
	distanceToSquared(e) {
		let t = this.x - e.x, n = this.y - e.y;
		return t * t + n * n;
	}
	manhattanDistanceTo(e) {
		return Math.abs(this.x - e.x) + Math.abs(this.y - e.y);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this;
	}
	rotateAround(e, t) {
		let n = Math.cos(t), r = Math.sin(t), i = this.x - e.x, a = this.y - e.y;
		return this.x = i * n - a * r + e.x, this.y = i * r + a * n + e.y, this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this;
	}
	*[Symbol.iterator]() {
		yield this.x, yield this.y;
	}
}, ft = class {
	constructor(e = 0, t = 0, n = 0, r = 1) {
		this.isQuaternion = !0, this._x = e, this._y = t, this._z = n, this._w = r;
	}
	static slerpFlat(e, t, n, r, i, a, o) {
		let s = n[r + 0], c = n[r + 1], l = n[r + 2], u = n[r + 3], d = i[a + 0], f = i[a + 1], p = i[a + 2], m = i[a + 3];
		if (o === 0) e[t + 0] = s, e[t + 1] = c, e[t + 2] = l, e[t + 3] = u;
		else if (o === 1) e[t + 0] = d, e[t + 1] = f, e[t + 2] = p, e[t + 3] = m;
		else {
			if (u !== m || s !== d || c !== f || l !== p) {
				let e = 1 - o, t = s * d + c * f + l * p + u * m, n = t >= 0 ? 1 : -1, r = 1 - t * t;
				if (r > 2 ** -52) {
					let i = Math.sqrt(r), a = Math.atan2(i, t * n);
					e = Math.sin(e * a) / i, o = Math.sin(o * a) / i;
				}
				let i = o * n;
				if (s = s * e + d * i, c = c * e + f * i, l = l * e + p * i, u = u * e + m * i, e === 1 - o) {
					let e = 1 / Math.sqrt(s * s + c * c + l * l + u * u);
					s *= e, c *= e, l *= e, u *= e;
				}
			}
			e[t] = s, e[t + 1] = c, e[t + 2] = l, e[t + 3] = u;
		}
	}
	static multiplyQuaternionsFlat(e, t, n, r, i, a) {
		let o = n[r], s = n[r + 1], c = n[r + 2], l = n[r + 3], u = i[a], d = i[a + 1], f = i[a + 2], p = i[a + 3];
		return e[t] = o * p + l * u + s * f - c * d, e[t + 1] = s * p + l * d + c * u - o * f, e[t + 2] = c * p + l * f + o * d - s * u, e[t + 3] = l * p - o * u - s * d - c * f, e;
	}
	get x() {
		return this._x;
	}
	set x(e) {
		this._x = e, this._onChangeCallback();
	}
	get y() {
		return this._y;
	}
	set y(e) {
		this._y = e, this._onChangeCallback();
	}
	get z() {
		return this._z;
	}
	set z(e) {
		this._z = e, this._onChangeCallback();
	}
	get w() {
		return this._w;
	}
	set w(e) {
		this._w = e, this._onChangeCallback();
	}
	set(e, t, n, r) {
		return this._x = e, this._y = t, this._z = n, this._w = r, this._onChangeCallback(), this;
	}
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._w);
	}
	copy(e) {
		return this._x = e.x, this._y = e.y, this._z = e.z, this._w = e.w, this._onChangeCallback(), this;
	}
	setFromEuler(e, t = !0) {
		let n = e._x, r = e._y, i = e._z, a = e._order, o = Math.cos, s = Math.sin, c = o(n / 2), l = o(r / 2), u = o(i / 2), d = s(n / 2), f = s(r / 2), p = s(i / 2);
		switch (a) {
			case "XYZ":
				this._x = d * l * u + c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "YXZ":
				this._x = d * l * u + c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u + d * f * p;
				break;
			case "ZXY":
				this._x = d * l * u - c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "ZYX":
				this._x = d * l * u - c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u + d * f * p;
				break;
			case "YZX":
				this._x = d * l * u + c * f * p, this._y = c * f * u + d * l * p, this._z = c * l * p - d * f * u, this._w = c * l * u - d * f * p;
				break;
			case "XZY":
				this._x = d * l * u - c * f * p, this._y = c * f * u - d * l * p, this._z = c * l * p + d * f * u, this._w = c * l * u + d * f * p;
				break;
			default: console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: " + a);
		}
		return t === !0 && this._onChangeCallback(), this;
	}
	setFromAxisAngle(e, t) {
		let n = t / 2, r = Math.sin(n);
		return this._x = e.x * r, this._y = e.y * r, this._z = e.z * r, this._w = Math.cos(n), this._onChangeCallback(), this;
	}
	setFromRotationMatrix(e) {
		let t = e.elements, n = t[0], r = t[4], i = t[8], a = t[1], o = t[5], s = t[9], c = t[2], l = t[6], u = t[10], d = n + o + u;
		if (d > 0) {
			let e = .5 / Math.sqrt(d + 1);
			this._w = .25 / e, this._x = (l - s) * e, this._y = (i - c) * e, this._z = (a - r) * e;
		} else if (n > o && n > u) {
			let e = 2 * Math.sqrt(1 + n - o - u);
			this._w = (l - s) / e, this._x = .25 * e, this._y = (r + a) / e, this._z = (i + c) / e;
		} else if (o > u) {
			let e = 2 * Math.sqrt(1 + o - n - u);
			this._w = (i - c) / e, this._x = (r + a) / e, this._y = .25 * e, this._z = (s + l) / e;
		} else {
			let e = 2 * Math.sqrt(1 + u - n - o);
			this._w = (a - r) / e, this._x = (i + c) / e, this._y = (s + l) / e, this._z = .25 * e;
		}
		return this._onChangeCallback(), this;
	}
	setFromUnitVectors(e, t) {
		let n = e.dot(t) + 1;
		return n < 1e-8 ? (n = 0, Math.abs(e.x) > Math.abs(e.z) ? (this._x = -e.y, this._y = e.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -e.z, this._z = e.y, this._w = n)) : (this._x = e.y * t.z - e.z * t.y, this._y = e.z * t.x - e.x * t.z, this._z = e.x * t.y - e.y * t.x, this._w = n), this.normalize();
	}
	angleTo(e) {
		return 2 * Math.acos(Math.abs(T(this.dot(e), -1, 1)));
	}
	rotateTowards(e, t) {
		let n = this.angleTo(e);
		if (n === 0) return this;
		let r = Math.min(1, t / n);
		return this.slerp(e, r), this;
	}
	identity() {
		return this.set(0, 0, 0, 1);
	}
	invert() {
		return this.conjugate();
	}
	conjugate() {
		return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
	}
	dot(e) {
		return this._x * e._x + this._y * e._y + this._z * e._z + this._w * e._w;
	}
	lengthSq() {
		return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
	}
	length() {
		return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
	}
	normalize() {
		let e = this.length();
		return e === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (e = 1 / e, this._x *= e, this._y *= e, this._z *= e, this._w *= e), this._onChangeCallback(), this;
	}
	multiply(e) {
		return this.multiplyQuaternions(this, e);
	}
	premultiply(e) {
		return this.multiplyQuaternions(e, this);
	}
	multiplyQuaternions(e, t) {
		let n = e._x, r = e._y, i = e._z, a = e._w, o = t._x, s = t._y, c = t._z, l = t._w;
		return this._x = n * l + a * o + r * c - i * s, this._y = r * l + a * s + i * o - n * c, this._z = i * l + a * c + n * s - r * o, this._w = a * l - n * o - r * s - i * c, this._onChangeCallback(), this;
	}
	slerp(e, t) {
		if (t === 0) return this;
		if (t === 1) return this.copy(e);
		let n = this._x, r = this._y, i = this._z, a = this._w, o = a * e._w + n * e._x + r * e._y + i * e._z;
		if (o < 0 ? (this._w = -e._w, this._x = -e._x, this._y = -e._y, this._z = -e._z, o = -o) : this.copy(e), o >= 1) return this._w = a, this._x = n, this._y = r, this._z = i, this;
		let s = 1 - o * o;
		if (s <= 2 ** -52) {
			let e = 1 - t;
			return this._w = e * a + t * this._w, this._x = e * n + t * this._x, this._y = e * r + t * this._y, this._z = e * i + t * this._z, this.normalize(), this;
		}
		let c = Math.sqrt(s), l = Math.atan2(c, o), u = Math.sin((1 - t) * l) / c, d = Math.sin(t * l) / c;
		return this._w = a * u + this._w * d, this._x = n * u + this._x * d, this._y = r * u + this._y * d, this._z = i * u + this._z * d, this._onChangeCallback(), this;
	}
	slerpQuaternions(e, t, n) {
		return this.copy(e).slerp(t, n);
	}
	random() {
		let e = 2 * Math.PI * Math.random(), t = 2 * Math.PI * Math.random(), n = Math.random(), r = Math.sqrt(1 - n), i = Math.sqrt(n);
		return this.set(r * Math.sin(e), r * Math.cos(e), i * Math.sin(t), i * Math.cos(t));
	}
	equals(e) {
		return e._x === this._x && e._y === this._y && e._z === this._z && e._w === this._w;
	}
	fromArray(e, t = 0) {
		return this._x = e[t], this._y = e[t + 1], this._z = e[t + 2], this._w = e[t + 3], this._onChangeCallback(), this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._w, e;
	}
	fromBufferAttribute(e, t) {
		return this._x = e.getX(t), this._y = e.getY(t), this._z = e.getZ(t), this._w = e.getW(t), this._onChangeCallback(), this;
	}
	toJSON() {
		return this.toArray();
	}
	_onChange(e) {
		return this._onChangeCallback = e, this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x, yield this._y, yield this._z, yield this._w;
	}
}, O = class e {
	constructor(t = 0, n = 0, r = 0) {
		e.prototype.isVector3 = !0, this.x = t, this.y = n, this.z = r;
	}
	set(e, t, n) {
		return n === void 0 && (n = this.z), this.x = e, this.y = t, this.z = n, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this.z = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setZ(e) {
		return this.z = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			case 2:
				this.z = t;
				break;
			default: throw Error("index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			default: throw Error("index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y, this.z);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this.z = e.z, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this.z += e.z, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this.z += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this.z -= e.z, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this.z -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this.z *= e.z, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this.z *= e, this;
	}
	multiplyVectors(e, t) {
		return this.x = e.x * t.x, this.y = e.y * t.y, this.z = e.z * t.z, this;
	}
	applyEuler(e) {
		return this.applyQuaternion(mt.setFromEuler(e));
	}
	applyAxisAngle(e, t) {
		return this.applyQuaternion(mt.setFromAxisAngle(e, t));
	}
	applyMatrix3(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements;
		return this.x = i[0] * t + i[3] * n + i[6] * r, this.y = i[1] * t + i[4] * n + i[7] * r, this.z = i[2] * t + i[5] * n + i[8] * r, this;
	}
	applyNormalMatrix(e) {
		return this.applyMatrix3(e).normalize();
	}
	applyMatrix4(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements, a = 1 / (i[3] * t + i[7] * n + i[11] * r + i[15]);
		return this.x = (i[0] * t + i[4] * n + i[8] * r + i[12]) * a, this.y = (i[1] * t + i[5] * n + i[9] * r + i[13]) * a, this.z = (i[2] * t + i[6] * n + i[10] * r + i[14]) * a, this;
	}
	applyQuaternion(e) {
		let t = this.x, n = this.y, r = this.z, i = e.x, a = e.y, o = e.z, s = e.w, c = 2 * (a * r - o * n), l = 2 * (o * t - i * r), u = 2 * (i * n - a * t);
		return this.x = t + s * c + a * u - o * l, this.y = n + s * l + o * c - i * u, this.z = r + s * u + i * l - a * c, this;
	}
	project(e) {
		return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix);
	}
	unproject(e) {
		return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld);
	}
	transformDirection(e) {
		let t = this.x, n = this.y, r = this.z, i = e.elements;
		return this.x = i[0] * t + i[4] * n + i[8] * r, this.y = i[1] * t + i[5] * n + i[9] * r, this.z = i[2] * t + i[6] * n + i[10] * r, this.normalize();
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this.z /= e.z, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this;
	}
	clamp(e, t) {
		return this.x = T(this.x, e.x, t.x), this.y = T(this.y, e.y, t.y), this.z = T(this.z, e.z, t.z), this;
	}
	clampScalar(e, t) {
		return this.x = T(this.x, e, t), this.y = T(this.y, e, t), this.z = T(this.z, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(T(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y + this.z * e.z;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this;
	}
	cross(e) {
		return this.crossVectors(this, e);
	}
	crossVectors(e, t) {
		let n = e.x, r = e.y, i = e.z, a = t.x, o = t.y, s = t.z;
		return this.x = r * s - i * o, this.y = i * a - n * s, this.z = n * o - r * a, this;
	}
	projectOnVector(e) {
		let t = e.lengthSq();
		if (t === 0) return this.set(0, 0, 0);
		let n = e.dot(this) / t;
		return this.copy(e).multiplyScalar(n);
	}
	projectOnPlane(e) {
		return pt.copy(this).projectOnVector(e), this.sub(pt);
	}
	reflect(e) {
		return this.sub(pt.copy(e).multiplyScalar(2 * this.dot(e)));
	}
	angleTo(e) {
		let t = Math.sqrt(this.lengthSq() * e.lengthSq());
		if (t === 0) return Math.PI / 2;
		let n = this.dot(e) / t;
		return Math.acos(T(n, -1, 1));
	}
	distanceTo(e) {
		return Math.sqrt(this.distanceToSquared(e));
	}
	distanceToSquared(e) {
		let t = this.x - e.x, n = this.y - e.y, r = this.z - e.z;
		return t * t + n * n + r * r;
	}
	manhattanDistanceTo(e) {
		return Math.abs(this.x - e.x) + Math.abs(this.y - e.y) + Math.abs(this.z - e.z);
	}
	setFromSpherical(e) {
		return this.setFromSphericalCoords(e.radius, e.phi, e.theta);
	}
	setFromSphericalCoords(e, t, n) {
		let r = Math.sin(t) * e;
		return this.x = r * Math.sin(n), this.y = Math.cos(t) * e, this.z = r * Math.cos(n), this;
	}
	setFromCylindrical(e) {
		return this.setFromCylindricalCoords(e.radius, e.theta, e.y);
	}
	setFromCylindricalCoords(e, t, n) {
		return this.x = e * Math.sin(t), this.y = n, this.z = e * Math.cos(t), this;
	}
	setFromMatrixPosition(e) {
		let t = e.elements;
		return this.x = t[12], this.y = t[13], this.z = t[14], this;
	}
	setFromMatrixScale(e) {
		let t = this.setFromMatrixColumn(e, 0).length(), n = this.setFromMatrixColumn(e, 1).length(), r = this.setFromMatrixColumn(e, 2).length();
		return this.x = t, this.y = n, this.z = r, this;
	}
	setFromMatrixColumn(e, t) {
		return this.fromArray(e.elements, t * 4);
	}
	setFromMatrix3Column(e, t) {
		return this.fromArray(e.elements, t * 3);
	}
	setFromEuler(e) {
		return this.x = e._x, this.y = e._y, this.z = e._z, this;
	}
	setFromColor(e) {
		return this.x = e.r, this.y = e.g, this.z = e.b, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y && e.z === this.z;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
	}
	randomDirection() {
		let e = Math.random() * Math.PI * 2, t = Math.random() * 2 - 1, n = Math.sqrt(1 - t * t);
		return this.x = n * Math.cos(e), this.y = t, this.z = n * Math.sin(e), this;
	}
	*[Symbol.iterator]() {
		yield this.x, yield this.y, yield this.z;
	}
}, pt = /*@__PURE__*/ new O(), mt = /*@__PURE__*/ new ft(), ht = class e {
	constructor(t, n, r, i, a, o, s, c, l) {
		e.prototype.isMatrix3 = !0, this.elements = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		], t !== void 0 && this.set(t, n, r, i, a, o, s, c, l);
	}
	set(e, t, n, r, i, a, o, s, c) {
		let l = this.elements;
		return l[0] = e, l[1] = r, l[2] = o, l[3] = t, l[4] = i, l[5] = s, l[6] = n, l[7] = a, l[8] = c, this;
	}
	identity() {
		return this.set(1, 0, 0, 0, 1, 0, 0, 0, 1), this;
	}
	copy(e) {
		let t = this.elements, n = e.elements;
		return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], this;
	}
	extractBasis(e, t, n) {
		return e.setFromMatrix3Column(this, 0), t.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
	}
	setFromMatrix4(e) {
		let t = e.elements;
		return this.set(t[0], t[4], t[8], t[1], t[5], t[9], t[2], t[6], t[10]), this;
	}
	multiply(e) {
		return this.multiplyMatrices(this, e);
	}
	premultiply(e) {
		return this.multiplyMatrices(e, this);
	}
	multiplyMatrices(e, t) {
		let n = e.elements, r = t.elements, i = this.elements, a = n[0], o = n[3], s = n[6], c = n[1], l = n[4], u = n[7], d = n[2], f = n[5], p = n[8], m = r[0], h = r[3], g = r[6], _ = r[1], v = r[4], y = r[7], b = r[2], x = r[5], S = r[8];
		return i[0] = a * m + o * _ + s * b, i[3] = a * h + o * v + s * x, i[6] = a * g + o * y + s * S, i[1] = c * m + l * _ + u * b, i[4] = c * h + l * v + u * x, i[7] = c * g + l * y + u * S, i[2] = d * m + f * _ + p * b, i[5] = d * h + f * v + p * x, i[8] = d * g + f * y + p * S, this;
	}
	multiplyScalar(e) {
		let t = this.elements;
		return t[0] *= e, t[3] *= e, t[6] *= e, t[1] *= e, t[4] *= e, t[7] *= e, t[2] *= e, t[5] *= e, t[8] *= e, this;
	}
	determinant() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8];
		return t * a * l - t * o * c - n * i * l + n * o * s + r * i * c - r * a * s;
	}
	invert() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8], u = l * a - o * c, d = o * s - l * i, f = c * i - a * s, p = t * u + n * d + r * f;
		if (p === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
		let m = 1 / p;
		return e[0] = u * m, e[1] = (r * c - l * n) * m, e[2] = (o * n - r * a) * m, e[3] = d * m, e[4] = (l * t - r * s) * m, e[5] = (r * i - o * t) * m, e[6] = f * m, e[7] = (n * s - c * t) * m, e[8] = (a * t - n * i) * m, this;
	}
	transpose() {
		let e, t = this.elements;
		return e = t[1], t[1] = t[3], t[3] = e, e = t[2], t[2] = t[6], t[6] = e, e = t[5], t[5] = t[7], t[7] = e, this;
	}
	getNormalMatrix(e) {
		return this.setFromMatrix4(e).invert().transpose();
	}
	transposeIntoArray(e) {
		let t = this.elements;
		return e[0] = t[0], e[1] = t[3], e[2] = t[6], e[3] = t[1], e[4] = t[4], e[5] = t[7], e[6] = t[2], e[7] = t[5], e[8] = t[8], this;
	}
	setUvTransform(e, t, n, r, i, a, o) {
		let s = Math.cos(i), c = Math.sin(i);
		return this.set(n * s, n * c, -n * (s * a + c * o) + a + e, -r * c, r * s, -r * (-c * a + s * o) + o + t, 0, 0, 1), this;
	}
	scale(e, t) {
		return this.premultiply(gt.makeScale(e, t)), this;
	}
	rotate(e) {
		return this.premultiply(gt.makeRotation(-e)), this;
	}
	translate(e, t) {
		return this.premultiply(gt.makeTranslation(e, t)), this;
	}
	makeTranslation(e, t) {
		return e.isVector2 ? this.set(1, 0, e.x, 0, 1, e.y, 0, 0, 1) : this.set(1, 0, e, 0, 1, t, 0, 0, 1), this;
	}
	makeRotation(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, -n, 0, n, t, 0, 0, 0, 1), this;
	}
	makeScale(e, t) {
		return this.set(e, 0, 0, 0, t, 0, 0, 0, 1), this;
	}
	equals(e) {
		let t = this.elements, n = e.elements;
		for (let e = 0; e < 9; e++) if (t[e] !== n[e]) return !1;
		return !0;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 9; n++) this.elements[n] = e[n + t];
		return this;
	}
	toArray(e = [], t = 0) {
		let n = this.elements;
		return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e;
	}
	clone() {
		return new this.constructor().fromArray(this.elements);
	}
}, gt = /*@__PURE__*/ new ht();
function _t(e) {
	for (let t = e.length - 1; t >= 0; --t) if (e[t] >= 65535) return !0;
	return !1;
}
function vt(e) {
	return document.createElementNS("http://www.w3.org/1999/xhtml", e);
}
function yt() {
	let e = vt("canvas");
	return e.style.display = "block", e;
}
var bt = {};
function xt(e) {
	e in bt || (bt[e] = !0, console.warn(e));
}
var St = /*@__PURE__*/ new ht().set(.4123908, .3575843, .1804808, .212639, .7151687, .0721923, .0193308, .1191948, .9505322), Ct = /*@__PURE__*/ new ht().set(3.2409699, -1.5373832, -.4986108, -.9692436, 1.8759675, .0415551, .0556301, -.203977, 1.0569715);
function wt() {
	let e = {
		enabled: !0,
		workingColorSpace: Pe,
		spaces: {},
		convert: function(e, t, n) {
			return this.enabled === !1 || t === n || !t || !n || (this.spaces[t].transfer === "srgb" && (e.r = Tt(e.r), e.g = Tt(e.g), e.b = Tt(e.b)), this.spaces[t].primaries !== this.spaces[n].primaries && (e.applyMatrix3(this.spaces[t].toXYZ), e.applyMatrix3(this.spaces[n].fromXYZ)), this.spaces[n].transfer === "srgb" && (e.r = Et(e.r), e.g = Et(e.g), e.b = Et(e.b))), e;
		},
		workingToColorSpace: function(e, t) {
			return this.convert(e, this.workingColorSpace, t);
		},
		colorSpaceToWorking: function(e, t) {
			return this.convert(e, t, this.workingColorSpace);
		},
		getPrimaries: function(e) {
			return this.spaces[e].primaries;
		},
		getTransfer: function(e) {
			return e === "" ? Fe : this.spaces[e].transfer;
		},
		getToneMappingMode: function(e) {
			return this.spaces[e].outputColorSpaceConfig.toneMappingMode || "standard";
		},
		getLuminanceCoefficients: function(e, t = this.workingColorSpace) {
			return e.fromArray(this.spaces[t].luminanceCoefficients);
		},
		define: function(e) {
			Object.assign(this.spaces, e);
		},
		_getMatrix: function(e, t, n) {
			return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ);
		},
		_getDrawingBufferColorSpace: function(e) {
			return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace;
		},
		_getUnpackColorSpace: function(e = this.workingColorSpace) {
			return this.spaces[e].workingColorSpaceConfig.unpackColorSpace;
		},
		fromWorkingColorSpace: function(t, n) {
			return xt("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."), e.workingToColorSpace(t, n);
		},
		toWorkingColorSpace: function(t, n) {
			return xt("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."), e.colorSpaceToWorking(t, n);
		}
	}, t = [
		.64,
		.33,
		.3,
		.6,
		.15,
		.06
	], n = [
		.2126,
		.7152,
		.0722
	], r = [.3127, .329];
	return e.define({
		[Pe]: {
			primaries: t,
			whitePoint: r,
			transfer: Fe,
			toXYZ: St,
			fromXYZ: Ct,
			luminanceCoefficients: n,
			workingColorSpaceConfig: { unpackColorSpace: Ne },
			outputColorSpaceConfig: { drawingBufferColorSpace: Ne }
		},
		[Ne]: {
			primaries: t,
			whitePoint: r,
			transfer: "srgb",
			toXYZ: St,
			fromXYZ: Ct,
			luminanceCoefficients: n,
			outputColorSpaceConfig: { drawingBufferColorSpace: Ne }
		}
	}), e;
}
var k = /*@__PURE__*/ wt();
function Tt(e) {
	return e < .04045 ? e * .0773993808 : (e * .9478672986 + .0521327014) ** 2.4;
}
function Et(e) {
	return e < .0031308 ? e * 12.92 : 1.055 * e ** .41666 - .055;
}
var Dt, Ot = class {
	static getDataURL(e, t = "image/png") {
		if (/^data:/i.test(e.src) || typeof HTMLCanvasElement > "u") return e.src;
		let n;
		if (e instanceof HTMLCanvasElement) n = e;
		else {
			Dt === void 0 && (Dt = vt("canvas")), Dt.width = e.width, Dt.height = e.height;
			let t = Dt.getContext("2d");
			e instanceof ImageData ? t.putImageData(e, 0, 0) : t.drawImage(e, 0, 0, e.width, e.height), n = Dt;
		}
		return n.toDataURL(t);
	}
	static sRGBToLinear(e) {
		if (typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap) {
			let t = vt("canvas");
			t.width = e.width, t.height = e.height;
			let n = t.getContext("2d");
			n.drawImage(e, 0, 0, e.width, e.height);
			let r = n.getImageData(0, 0, e.width, e.height), i = r.data;
			for (let e = 0; e < i.length; e++) i[e] = Tt(i[e] / 255) * 255;
			return n.putImageData(r, 0, 0), t;
		}
		if (e.data) {
			let t = e.data.slice(0);
			for (let e = 0; e < t.length; e++) t instanceof Uint8Array || t instanceof Uint8ClampedArray ? t[e] = Math.floor(Tt(t[e] / 255) * 255) : t[e] = Tt(t[e]);
			return {
				data: t,
				width: e.width,
				height: e.height
			};
		}
		return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), e;
	}
}, kt = 0, At = class {
	constructor(e = null) {
		this.isSource = !0, Object.defineProperty(this, "id", { value: kt++ }), this.uuid = Ge(), this.data = e, this.dataReady = !0, this.version = 0;
	}
	getSize(e) {
		let t = this.data;
		return typeof HTMLVideoElement < "u" && t instanceof HTMLVideoElement ? e.set(t.videoWidth, t.videoHeight, 0) : t instanceof VideoFrame ? e.set(t.displayHeight, t.displayWidth, 0) : t === null ? e.set(0, 0, 0) : e.set(t.width, t.height, t.depth || 0), e;
	}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		if (!t && e.images[this.uuid] !== void 0) return e.images[this.uuid];
		let n = {
			uuid: this.uuid,
			url: ""
		}, r = this.data;
		if (r !== null) {
			let e;
			if (Array.isArray(r)) {
				e = [];
				for (let t = 0, n = r.length; t < n; t++) r[t].isDataTexture ? e.push(jt(r[t].image)) : e.push(jt(r[t]));
			} else e = jt(r);
			n.url = e;
		}
		return t || (e.images[this.uuid] = n), n;
	}
};
function jt(e) {
	return typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap ? Ot.getDataURL(e) : e.data ? {
		data: Array.from(e.data),
		width: e.width,
		height: e.height,
		type: e.data.constructor.name
	} : (console.warn("THREE.Texture: Unable to serialize Texture."), {});
}
var Mt = 0, Nt = /*@__PURE__*/ new O(), Pt = class r extends Be {
	constructor(e = r.DEFAULT_IMAGE, n = r.DEFAULT_MAPPING, s = t, c = t, l = i, u = a, d = v, f = o, p = r.DEFAULT_ANISOTROPY, m = "") {
		super(), this.isTexture = !0, Object.defineProperty(this, "id", { value: Mt++ }), this.uuid = Ge(), this.name = "", this.source = new At(e), this.mipmaps = [], this.mapping = n, this.channel = 0, this.wrapS = s, this.wrapT = c, this.magFilter = l, this.minFilter = u, this.anisotropy = p, this.format = d, this.internalFormat = null, this.type = f, this.offset = new D(0, 0), this.repeat = new D(1, 1), this.center = new D(0, 0), this.rotation = 0, this.matrixAutoUpdate = !0, this.matrix = new ht(), this.generateMipmaps = !0, this.premultiplyAlpha = !1, this.flipY = !0, this.unpackAlignment = 4, this.colorSpace = m, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = !1, this.isArrayTexture = !!(e && e.depth && e.depth > 1), this.pmremVersion = 0;
	}
	get width() {
		return this.source.getSize(Nt).x;
	}
	get height() {
		return this.source.getSize(Nt).y;
	}
	get depth() {
		return this.source.getSize(Nt).z;
	}
	get image() {
		return this.source.data;
	}
	set image(e = null) {
		this.source.data = e;
	}
	updateMatrix() {
		this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
	}
	addUpdateRange(e, t) {
		this.updateRanges.push({
			start: e,
			count: t
		});
	}
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.name = e.name, this.source = e.source, this.mipmaps = e.mipmaps.slice(0), this.mapping = e.mapping, this.channel = e.channel, this.wrapS = e.wrapS, this.wrapT = e.wrapT, this.magFilter = e.magFilter, this.minFilter = e.minFilter, this.anisotropy = e.anisotropy, this.format = e.format, this.internalFormat = e.internalFormat, this.type = e.type, this.offset.copy(e.offset), this.repeat.copy(e.repeat), this.center.copy(e.center), this.rotation = e.rotation, this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrix.copy(e.matrix), this.generateMipmaps = e.generateMipmaps, this.premultiplyAlpha = e.premultiplyAlpha, this.flipY = e.flipY, this.unpackAlignment = e.unpackAlignment, this.colorSpace = e.colorSpace, this.renderTarget = e.renderTarget, this.isRenderTargetTexture = e.isRenderTargetTexture, this.isArrayTexture = e.isArrayTexture, this.userData = JSON.parse(JSON.stringify(e.userData)), this.needsUpdate = !0, this;
	}
	setValues(e) {
		for (let t in e) {
			let n = e[t];
			if (n === void 0) {
				console.warn(`THREE.Texture.setValues(): parameter '${t}' has value of undefined.`);
				continue;
			}
			let r = this[t];
			r === void 0 ? console.warn(`THREE.Texture.setValues(): property '${t}' does not exist.`) : r && n && r.isVector2 && n.isVector2 || r && n && r.isVector3 && n.isVector3 || r && n && r.isMatrix3 && n.isMatrix3 ? r.copy(n) : this[t] = n;
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		if (!t && e.textures[this.uuid] !== void 0) return e.textures[this.uuid];
		let n = {
			metadata: {
				version: 4.7,
				type: "Texture",
				generator: "Texture.toJSON"
			},
			uuid: this.uuid,
			name: this.name,
			image: this.source.toJSON(e).uuid,
			mapping: this.mapping,
			channel: this.channel,
			repeat: [this.repeat.x, this.repeat.y],
			offset: [this.offset.x, this.offset.y],
			center: [this.center.x, this.center.y],
			rotation: this.rotation,
			wrap: [this.wrapS, this.wrapT],
			format: this.format,
			internalFormat: this.internalFormat,
			type: this.type,
			colorSpace: this.colorSpace,
			minFilter: this.minFilter,
			magFilter: this.magFilter,
			anisotropy: this.anisotropy,
			flipY: this.flipY,
			generateMipmaps: this.generateMipmaps,
			premultiplyAlpha: this.premultiplyAlpha,
			unpackAlignment: this.unpackAlignment
		};
		return Object.keys(this.userData).length > 0 && (n.userData = this.userData), t || (e.textures[this.uuid] = n), n;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	transformUv(r) {
		if (this.mapping !== 300) return r;
		if (r.applyMatrix3(this.matrix), r.x < 0 || r.x > 1) switch (this.wrapS) {
			case e:
				r.x -= Math.floor(r.x);
				break;
			case t:
				r.x = r.x < 0 ? 0 : 1;
				break;
			case n: Math.abs(Math.floor(r.x) % 2) === 1 ? r.x = Math.ceil(r.x) - r.x : r.x -= Math.floor(r.x);
		}
		if (r.y < 0 || r.y > 1) switch (this.wrapT) {
			case e:
				r.y -= Math.floor(r.y);
				break;
			case t:
				r.y = r.y < 0 ? 0 : 1;
				break;
			case n: Math.abs(Math.floor(r.y) % 2) === 1 ? r.y = Math.ceil(r.y) - r.y : r.y -= Math.floor(r.y);
		}
		return this.flipY && (r.y = 1 - r.y), r;
	}
	set needsUpdate(e) {
		e === !0 && (this.version++, this.source.needsUpdate = !0);
	}
	set needsPMREMUpdate(e) {
		e === !0 && this.pmremVersion++;
	}
};
Pt.DEFAULT_IMAGE = null, Pt.DEFAULT_MAPPING = 300, Pt.DEFAULT_ANISOTROPY = 1;
var A = class e {
	constructor(t = 0, n = 0, r = 0, i = 1) {
		e.prototype.isVector4 = !0, this.x = t, this.y = n, this.z = r, this.w = i;
	}
	get width() {
		return this.z;
	}
	set width(e) {
		this.z = e;
	}
	get height() {
		return this.w;
	}
	set height(e) {
		this.w = e;
	}
	set(e, t, n, r) {
		return this.x = e, this.y = t, this.z = n, this.w = r, this;
	}
	setScalar(e) {
		return this.x = e, this.y = e, this.z = e, this.w = e, this;
	}
	setX(e) {
		return this.x = e, this;
	}
	setY(e) {
		return this.y = e, this;
	}
	setZ(e) {
		return this.z = e, this;
	}
	setW(e) {
		return this.w = e, this;
	}
	setComponent(e, t) {
		switch (e) {
			case 0:
				this.x = t;
				break;
			case 1:
				this.y = t;
				break;
			case 2:
				this.z = t;
				break;
			case 3:
				this.w = t;
				break;
			default: throw Error("index is out of range: " + e);
		}
		return this;
	}
	getComponent(e) {
		switch (e) {
			case 0: return this.x;
			case 1: return this.y;
			case 2: return this.z;
			case 3: return this.w;
			default: throw Error("index is out of range: " + e);
		}
	}
	clone() {
		return new this.constructor(this.x, this.y, this.z, this.w);
	}
	copy(e) {
		return this.x = e.x, this.y = e.y, this.z = e.z, this.w = e.w === void 0 ? 1 : e.w, this;
	}
	add(e) {
		return this.x += e.x, this.y += e.y, this.z += e.z, this.w += e.w, this;
	}
	addScalar(e) {
		return this.x += e, this.y += e, this.z += e, this.w += e, this;
	}
	addVectors(e, t) {
		return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this.w = e.w + t.w, this;
	}
	addScaledVector(e, t) {
		return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this.w += e.w * t, this;
	}
	sub(e) {
		return this.x -= e.x, this.y -= e.y, this.z -= e.z, this.w -= e.w, this;
	}
	subScalar(e) {
		return this.x -= e, this.y -= e, this.z -= e, this.w -= e, this;
	}
	subVectors(e, t) {
		return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this.w = e.w - t.w, this;
	}
	multiply(e) {
		return this.x *= e.x, this.y *= e.y, this.z *= e.z, this.w *= e.w, this;
	}
	multiplyScalar(e) {
		return this.x *= e, this.y *= e, this.z *= e, this.w *= e, this;
	}
	applyMatrix4(e) {
		let t = this.x, n = this.y, r = this.z, i = this.w, a = e.elements;
		return this.x = a[0] * t + a[4] * n + a[8] * r + a[12] * i, this.y = a[1] * t + a[5] * n + a[9] * r + a[13] * i, this.z = a[2] * t + a[6] * n + a[10] * r + a[14] * i, this.w = a[3] * t + a[7] * n + a[11] * r + a[15] * i, this;
	}
	divide(e) {
		return this.x /= e.x, this.y /= e.y, this.z /= e.z, this.w /= e.w, this;
	}
	divideScalar(e) {
		return this.multiplyScalar(1 / e);
	}
	setAxisAngleFromQuaternion(e) {
		this.w = 2 * Math.acos(e.w);
		let t = Math.sqrt(1 - e.w * e.w);
		return t < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = e.x / t, this.y = e.y / t, this.z = e.z / t), this;
	}
	setAxisAngleFromRotationMatrix(e) {
		let t, n, r, i, a = .01, o = .1, s = e.elements, c = s[0], l = s[4], u = s[8], d = s[1], f = s[5], p = s[9], m = s[2], h = s[6], g = s[10];
		if (Math.abs(l - d) < a && Math.abs(u - m) < a && Math.abs(p - h) < a) {
			if (Math.abs(l + d) < o && Math.abs(u + m) < o && Math.abs(p + h) < o && Math.abs(c + f + g - 3) < o) return this.set(1, 0, 0, 0), this;
			t = Math.PI;
			let e = (c + 1) / 2, s = (f + 1) / 2, _ = (g + 1) / 2, v = (l + d) / 4, y = (u + m) / 4, b = (p + h) / 4;
			return e > s && e > _ ? e < a ? (n = 0, r = .707106781, i = .707106781) : (n = Math.sqrt(e), r = v / n, i = y / n) : s > _ ? s < a ? (n = .707106781, r = 0, i = .707106781) : (r = Math.sqrt(s), n = v / r, i = b / r) : _ < a ? (n = .707106781, r = .707106781, i = 0) : (i = Math.sqrt(_), n = y / i, r = b / i), this.set(n, r, i, t), this;
		}
		let _ = Math.sqrt((h - p) * (h - p) + (u - m) * (u - m) + (d - l) * (d - l));
		return Math.abs(_) < .001 && (_ = 1), this.x = (h - p) / _, this.y = (u - m) / _, this.z = (d - l) / _, this.w = Math.acos((c + f + g - 1) / 2), this;
	}
	setFromMatrixPosition(e) {
		let t = e.elements;
		return this.x = t[12], this.y = t[13], this.z = t[14], this.w = t[15], this;
	}
	min(e) {
		return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this.w = Math.min(this.w, e.w), this;
	}
	max(e) {
		return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this.w = Math.max(this.w, e.w), this;
	}
	clamp(e, t) {
		return this.x = T(this.x, e.x, t.x), this.y = T(this.y, e.y, t.y), this.z = T(this.z, e.z, t.z), this.w = T(this.w, e.w, t.w), this;
	}
	clampScalar(e, t) {
		return this.x = T(this.x, e, t), this.y = T(this.y, e, t), this.z = T(this.z, e, t), this.w = T(this.w, e, t), this;
	}
	clampLength(e, t) {
		let n = this.length();
		return this.divideScalar(n || 1).multiplyScalar(T(n, e, t));
	}
	floor() {
		return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
	}
	ceil() {
		return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
	}
	round() {
		return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
	}
	roundToZero() {
		return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
	}
	negate() {
		return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
	}
	dot(e) {
		return this.x * e.x + this.y * e.y + this.z * e.z + this.w * e.w;
	}
	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
	}
	length() {
		return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
	}
	manhattanLength() {
		return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
	}
	normalize() {
		return this.divideScalar(this.length() || 1);
	}
	setLength(e) {
		return this.normalize().multiplyScalar(e);
	}
	lerp(e, t) {
		return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this.w += (e.w - this.w) * t, this;
	}
	lerpVectors(e, t, n) {
		return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this.w = e.w + (t.w - e.w) * n, this;
	}
	equals(e) {
		return e.x === this.x && e.y === this.y && e.z === this.z && e.w === this.w;
	}
	fromArray(e, t = 0) {
		return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this.w = e[t + 3], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e[t + 3] = this.w, e;
	}
	fromBufferAttribute(e, t) {
		return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this.w = e.getW(t), this;
	}
	random() {
		return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
	}
	*[Symbol.iterator]() {
		yield this.x, yield this.y, yield this.z, yield this.w;
	}
}, Ft = class extends Be {
	constructor(e = 1, t = 1, n = {}) {
		super(), n = Object.assign({
			generateMipmaps: !1,
			internalFormat: null,
			minFilter: i,
			depthBuffer: !0,
			stencilBuffer: !1,
			resolveDepthBuffer: !0,
			resolveStencilBuffer: !0,
			depthTexture: null,
			samples: 0,
			count: 1,
			depth: 1,
			multiview: !1
		}, n), this.isRenderTarget = !0, this.width = e, this.height = t, this.depth = n.depth, this.scissor = new A(0, 0, e, t), this.scissorTest = !1, this.viewport = new A(0, 0, e, t);
		let r = new Pt({
			width: e,
			height: t,
			depth: n.depth
		});
		this.textures = [];
		let a = n.count;
		for (let e = 0; e < a; e++) this.textures[e] = r.clone(), this.textures[e].isRenderTargetTexture = !0, this.textures[e].renderTarget = this;
		this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview;
	}
	_setTextureOptions(e = {}) {
		let t = {
			minFilter: i,
			generateMipmaps: !1,
			flipY: !1,
			internalFormat: null
		};
		e.mapping !== void 0 && (t.mapping = e.mapping), e.wrapS !== void 0 && (t.wrapS = e.wrapS), e.wrapT !== void 0 && (t.wrapT = e.wrapT), e.wrapR !== void 0 && (t.wrapR = e.wrapR), e.magFilter !== void 0 && (t.magFilter = e.magFilter), e.minFilter !== void 0 && (t.minFilter = e.minFilter), e.format !== void 0 && (t.format = e.format), e.type !== void 0 && (t.type = e.type), e.anisotropy !== void 0 && (t.anisotropy = e.anisotropy), e.colorSpace !== void 0 && (t.colorSpace = e.colorSpace), e.flipY !== void 0 && (t.flipY = e.flipY), e.generateMipmaps !== void 0 && (t.generateMipmaps = e.generateMipmaps), e.internalFormat !== void 0 && (t.internalFormat = e.internalFormat);
		for (let e = 0; e < this.textures.length; e++) this.textures[e].setValues(t);
	}
	get texture() {
		return this.textures[0];
	}
	set texture(e) {
		this.textures[0] = e;
	}
	set depthTexture(e) {
		this._depthTexture !== null && (this._depthTexture.renderTarget = null), e !== null && (e.renderTarget = this), this._depthTexture = e;
	}
	get depthTexture() {
		return this._depthTexture;
	}
	setSize(e, t, n = 1) {
		if (this.width !== e || this.height !== t || this.depth !== n) {
			this.width = e, this.height = t, this.depth = n;
			for (let r = 0, i = this.textures.length; r < i; r++) this.textures[r].image.width = e, this.textures[r].image.height = t, this.textures[r].image.depth = n, this.textures[r].isArrayTexture = this.textures[r].image.depth > 1;
			this.dispose();
		}
		this.viewport.set(0, 0, e, t), this.scissor.set(0, 0, e, t);
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.width = e.width, this.height = e.height, this.depth = e.depth, this.scissor.copy(e.scissor), this.scissorTest = e.scissorTest, this.viewport.copy(e.viewport), this.textures.length = 0;
		for (let t = 0, n = e.textures.length; t < n; t++) {
			this.textures[t] = e.textures[t].clone(), this.textures[t].isRenderTargetTexture = !0, this.textures[t].renderTarget = this;
			let n = Object.assign({}, e.textures[t].image);
			this.textures[t].source = new At(n);
		}
		return this.depthBuffer = e.depthBuffer, this.stencilBuffer = e.stencilBuffer, this.resolveDepthBuffer = e.resolveDepthBuffer, this.resolveStencilBuffer = e.resolveStencilBuffer, e.depthTexture !== null && (this.depthTexture = e.depthTexture.clone()), this.samples = e.samples, this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
}, It = class extends Ft {
	constructor(e = 1, t = 1, n = {}) {
		super(e, t, n), this.isWebGLRenderTarget = !0;
	}
}, Lt = class extends Pt {
	constructor(e = null, n = 1, i = 1, a = 1) {
		super(null), this.isDataArrayTexture = !0, this.image = {
			data: e,
			width: n,
			height: i,
			depth: a
		}, this.magFilter = r, this.minFilter = r, this.wrapR = t, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
	}
	addLayerUpdate(e) {
		this.layerUpdates.add(e);
	}
	clearLayerUpdates() {
		this.layerUpdates.clear();
	}
}, Rt = class {
	constructor(e = new O(Infinity, Infinity, Infinity), t = new O(-Infinity, -Infinity, -Infinity)) {
		this.isBox3 = !0, this.min = e, this.max = t;
	}
	set(e, t) {
		return this.min.copy(e), this.max.copy(t), this;
	}
	setFromArray(e) {
		this.makeEmpty();
		for (let t = 0, n = e.length; t < n; t += 3) this.expandByPoint(Bt.fromArray(e, t));
		return this;
	}
	setFromBufferAttribute(e) {
		this.makeEmpty();
		for (let t = 0, n = e.count; t < n; t++) this.expandByPoint(Bt.fromBufferAttribute(e, t));
		return this;
	}
	setFromPoints(e) {
		this.makeEmpty();
		for (let t = 0, n = e.length; t < n; t++) this.expandByPoint(e[t]);
		return this;
	}
	setFromCenterAndSize(e, t) {
		let n = Bt.copy(t).multiplyScalar(.5);
		return this.min.copy(e).sub(n), this.max.copy(e).add(n), this;
	}
	setFromObject(e, t = !1) {
		return this.makeEmpty(), this.expandByObject(e, t);
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.min.copy(e.min), this.max.copy(e.max), this;
	}
	makeEmpty() {
		return this.min.x = this.min.y = this.min.z = Infinity, this.max.x = this.max.y = this.max.z = -Infinity, this;
	}
	isEmpty() {
		return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
	}
	getCenter(e) {
		return this.isEmpty() ? e.set(0, 0, 0) : e.addVectors(this.min, this.max).multiplyScalar(.5);
	}
	getSize(e) {
		return this.isEmpty() ? e.set(0, 0, 0) : e.subVectors(this.max, this.min);
	}
	expandByPoint(e) {
		return this.min.min(e), this.max.max(e), this;
	}
	expandByVector(e) {
		return this.min.sub(e), this.max.add(e), this;
	}
	expandByScalar(e) {
		return this.min.addScalar(-e), this.max.addScalar(e), this;
	}
	expandByObject(e, t = !1) {
		e.updateWorldMatrix(!1, !1);
		let n = e.geometry;
		if (n !== void 0) {
			let r = n.getAttribute("position");
			if (t === !0 && r !== void 0 && e.isInstancedMesh !== !0) for (let t = 0, n = r.count; t < n; t++) e.isMesh === !0 ? e.getVertexPosition(t, Bt) : Bt.fromBufferAttribute(r, t), Bt.applyMatrix4(e.matrixWorld), this.expandByPoint(Bt);
			else e.boundingBox === void 0 ? (n.boundingBox === null && n.computeBoundingBox(), Vt.copy(n.boundingBox)) : (e.boundingBox === null && e.computeBoundingBox(), Vt.copy(e.boundingBox)), Vt.applyMatrix4(e.matrixWorld), this.union(Vt);
		}
		let r = e.children;
		for (let e = 0, n = r.length; e < n; e++) this.expandByObject(r[e], t);
		return this;
	}
	containsPoint(e) {
		return e.x >= this.min.x && e.x <= this.max.x && e.y >= this.min.y && e.y <= this.max.y && e.z >= this.min.z && e.z <= this.max.z;
	}
	containsBox(e) {
		return this.min.x <= e.min.x && e.max.x <= this.max.x && this.min.y <= e.min.y && e.max.y <= this.max.y && this.min.z <= e.min.z && e.max.z <= this.max.z;
	}
	getParameter(e, t) {
		return t.set((e.x - this.min.x) / (this.max.x - this.min.x), (e.y - this.min.y) / (this.max.y - this.min.y), (e.z - this.min.z) / (this.max.z - this.min.z));
	}
	intersectsBox(e) {
		return e.max.x >= this.min.x && e.min.x <= this.max.x && e.max.y >= this.min.y && e.min.y <= this.max.y && e.max.z >= this.min.z && e.min.z <= this.max.z;
	}
	intersectsSphere(e) {
		return this.clampPoint(e.center, Bt), Bt.distanceToSquared(e.center) <= e.radius * e.radius;
	}
	intersectsPlane(e) {
		let t, n;
		return e.normal.x > 0 ? (t = e.normal.x * this.min.x, n = e.normal.x * this.max.x) : (t = e.normal.x * this.max.x, n = e.normal.x * this.min.x), e.normal.y > 0 ? (t += e.normal.y * this.min.y, n += e.normal.y * this.max.y) : (t += e.normal.y * this.max.y, n += e.normal.y * this.min.y), e.normal.z > 0 ? (t += e.normal.z * this.min.z, n += e.normal.z * this.max.z) : (t += e.normal.z * this.max.z, n += e.normal.z * this.min.z), t <= -e.constant && n >= -e.constant;
	}
	intersectsTriangle(e) {
		if (this.isEmpty()) return !1;
		this.getCenter(Jt), Yt.subVectors(this.max, Jt), Ht.subVectors(e.a, Jt), Ut.subVectors(e.b, Jt), Wt.subVectors(e.c, Jt), Gt.subVectors(Ut, Ht), Kt.subVectors(Wt, Ut), qt.subVectors(Ht, Wt);
		let t = [
			0,
			-Gt.z,
			Gt.y,
			0,
			-Kt.z,
			Kt.y,
			0,
			-qt.z,
			qt.y,
			Gt.z,
			0,
			-Gt.x,
			Kt.z,
			0,
			-Kt.x,
			qt.z,
			0,
			-qt.x,
			-Gt.y,
			Gt.x,
			0,
			-Kt.y,
			Kt.x,
			0,
			-qt.y,
			qt.x,
			0
		];
		return !Qt(t, Ht, Ut, Wt, Yt) || (t = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		], !Qt(t, Ht, Ut, Wt, Yt)) ? !1 : (Xt.crossVectors(Gt, Kt), t = [
			Xt.x,
			Xt.y,
			Xt.z
		], Qt(t, Ht, Ut, Wt, Yt));
	}
	clampPoint(e, t) {
		return t.copy(e).clamp(this.min, this.max);
	}
	distanceToPoint(e) {
		return this.clampPoint(e, Bt).distanceTo(e);
	}
	getBoundingSphere(e) {
		return this.isEmpty() ? e.makeEmpty() : (this.getCenter(e.center), e.radius = this.getSize(Bt).length() * .5), e;
	}
	intersect(e) {
		return this.min.max(e.min), this.max.min(e.max), this.isEmpty() && this.makeEmpty(), this;
	}
	union(e) {
		return this.min.min(e.min), this.max.max(e.max), this;
	}
	applyMatrix4(e) {
		return this.isEmpty() || (zt[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(e), zt[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(e), zt[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(e), zt[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(e), zt[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(e), zt[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(e), zt[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(e), zt[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(e), this.setFromPoints(zt)), this;
	}
	translate(e) {
		return this.min.add(e), this.max.add(e), this;
	}
	equals(e) {
		return e.min.equals(this.min) && e.max.equals(this.max);
	}
	toJSON() {
		return {
			min: this.min.toArray(),
			max: this.max.toArray()
		};
	}
	fromJSON(e) {
		return this.min.fromArray(e.min), this.max.fromArray(e.max), this;
	}
}, zt = [
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O(),
	/*@__PURE__*/ new O()
], Bt = /*@__PURE__*/ new O(), Vt = /*@__PURE__*/ new Rt(), Ht = /*@__PURE__*/ new O(), Ut = /*@__PURE__*/ new O(), Wt = /*@__PURE__*/ new O(), Gt = /*@__PURE__*/ new O(), Kt = /*@__PURE__*/ new O(), qt = /*@__PURE__*/ new O(), Jt = /*@__PURE__*/ new O(), Yt = /*@__PURE__*/ new O(), Xt = /*@__PURE__*/ new O(), Zt = /*@__PURE__*/ new O();
function Qt(e, t, n, r, i) {
	for (let a = 0, o = e.length - 3; a <= o; a += 3) {
		Zt.fromArray(e, a);
		let o = i.x * Math.abs(Zt.x) + i.y * Math.abs(Zt.y) + i.z * Math.abs(Zt.z), s = t.dot(Zt), c = n.dot(Zt), l = r.dot(Zt);
		if (Math.max(-Math.max(s, c, l), Math.min(s, c, l)) > o) return !1;
	}
	return !0;
}
var $t = /*@__PURE__*/ new Rt(), en = /*@__PURE__*/ new O(), tn = /*@__PURE__*/ new O(), nn = class {
	constructor(e = new O(), t = -1) {
		this.isSphere = !0, this.center = e, this.radius = t;
	}
	set(e, t) {
		return this.center.copy(e), this.radius = t, this;
	}
	setFromPoints(e, t) {
		let n = this.center;
		t === void 0 ? $t.setFromPoints(e).getCenter(n) : n.copy(t);
		let r = 0;
		for (let t = 0, i = e.length; t < i; t++) r = Math.max(r, n.distanceToSquared(e[t]));
		return this.radius = Math.sqrt(r), this;
	}
	copy(e) {
		return this.center.copy(e.center), this.radius = e.radius, this;
	}
	isEmpty() {
		return this.radius < 0;
	}
	makeEmpty() {
		return this.center.set(0, 0, 0), this.radius = -1, this;
	}
	containsPoint(e) {
		return e.distanceToSquared(this.center) <= this.radius * this.radius;
	}
	distanceToPoint(e) {
		return e.distanceTo(this.center) - this.radius;
	}
	intersectsSphere(e) {
		let t = this.radius + e.radius;
		return e.center.distanceToSquared(this.center) <= t * t;
	}
	intersectsBox(e) {
		return e.intersectsSphere(this);
	}
	intersectsPlane(e) {
		return Math.abs(e.distanceToPoint(this.center)) <= this.radius;
	}
	clampPoint(e, t) {
		let n = this.center.distanceToSquared(e);
		return t.copy(e), n > this.radius * this.radius && (t.sub(this.center).normalize(), t.multiplyScalar(this.radius).add(this.center)), t;
	}
	getBoundingBox(e) {
		return this.isEmpty() ? (e.makeEmpty(), e) : (e.set(this.center, this.center), e.expandByScalar(this.radius), e);
	}
	applyMatrix4(e) {
		return this.center.applyMatrix4(e), this.radius *= e.getMaxScaleOnAxis(), this;
	}
	translate(e) {
		return this.center.add(e), this;
	}
	expandByPoint(e) {
		if (this.isEmpty()) return this.center.copy(e), this.radius = 0, this;
		en.subVectors(e, this.center);
		let t = en.lengthSq();
		if (t > this.radius * this.radius) {
			let e = Math.sqrt(t), n = (e - this.radius) * .5;
			this.center.addScaledVector(en, n / e), this.radius += n;
		}
		return this;
	}
	union(e) {
		return e.isEmpty() ? this : this.isEmpty() ? (this.copy(e), this) : (this.center.equals(e.center) === !0 ? this.radius = Math.max(this.radius, e.radius) : (tn.subVectors(e.center, this.center).setLength(e.radius), this.expandByPoint(en.copy(e.center).add(tn)), this.expandByPoint(en.copy(e.center).sub(tn))), this);
	}
	equals(e) {
		return e.center.equals(this.center) && e.radius === this.radius;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	toJSON() {
		return {
			radius: this.radius,
			center: this.center.toArray()
		};
	}
	fromJSON(e) {
		return this.radius = e.radius, this.center.fromArray(e.center), this;
	}
}, rn = /*@__PURE__*/ new O(), an = /*@__PURE__*/ new O(), on = /*@__PURE__*/ new O(), sn = /*@__PURE__*/ new O(), cn = /*@__PURE__*/ new O(), ln = /*@__PURE__*/ new O(), un = /*@__PURE__*/ new O(), dn = class {
	constructor(e = new O(), t = new O(0, 0, -1)) {
		this.origin = e, this.direction = t;
	}
	set(e, t) {
		return this.origin.copy(e), this.direction.copy(t), this;
	}
	copy(e) {
		return this.origin.copy(e.origin), this.direction.copy(e.direction), this;
	}
	at(e, t) {
		return t.copy(this.origin).addScaledVector(this.direction, e);
	}
	lookAt(e) {
		return this.direction.copy(e).sub(this.origin).normalize(), this;
	}
	recast(e) {
		return this.origin.copy(this.at(e, rn)), this;
	}
	closestPointToPoint(e, t) {
		t.subVectors(e, this.origin);
		let n = t.dot(this.direction);
		return n < 0 ? t.copy(this.origin) : t.copy(this.origin).addScaledVector(this.direction, n);
	}
	distanceToPoint(e) {
		return Math.sqrt(this.distanceSqToPoint(e));
	}
	distanceSqToPoint(e) {
		let t = rn.subVectors(e, this.origin).dot(this.direction);
		return t < 0 ? this.origin.distanceToSquared(e) : (rn.copy(this.origin).addScaledVector(this.direction, t), rn.distanceToSquared(e));
	}
	distanceSqToSegment(e, t, n, r) {
		an.copy(e).add(t).multiplyScalar(.5), on.copy(t).sub(e).normalize(), sn.copy(this.origin).sub(an);
		let i = e.distanceTo(t) * .5, a = -this.direction.dot(on), o = sn.dot(this.direction), s = -sn.dot(on), c = sn.lengthSq(), l = Math.abs(1 - a * a), u, d, f, p;
		if (l > 0) {
			if (u = a * s - o, d = a * o - s, p = i * l, u >= 0) {
				if (d >= -p) {
					if (d <= p) {
						let e = 1 / l;
						u *= e, d *= e, f = u * (u + a * d + 2 * o) + d * (a * u + d + 2 * s) + c;
					} else d = i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
				} else d = -i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
			} else d <= -p ? (u = Math.max(0, -(-a * i + o)), d = u > 0 ? -i : Math.min(Math.max(-i, -s), i), f = -u * u + d * (d + 2 * s) + c) : d <= p ? (u = 0, d = Math.min(Math.max(-i, -s), i), f = d * (d + 2 * s) + c) : (u = Math.max(0, -(a * i + o)), d = u > 0 ? i : Math.min(Math.max(-i, -s), i), f = -u * u + d * (d + 2 * s) + c);
		} else d = a > 0 ? -i : i, u = Math.max(0, -(a * d + o)), f = -u * u + d * (d + 2 * s) + c;
		return n && n.copy(this.origin).addScaledVector(this.direction, u), r && r.copy(an).addScaledVector(on, d), f;
	}
	intersectSphere(e, t) {
		rn.subVectors(e.center, this.origin);
		let n = rn.dot(this.direction), r = rn.dot(rn) - n * n, i = e.radius * e.radius;
		if (r > i) return null;
		let a = Math.sqrt(i - r), o = n - a, s = n + a;
		return s < 0 ? null : o < 0 ? this.at(s, t) : this.at(o, t);
	}
	intersectsSphere(e) {
		return e.radius < 0 ? !1 : this.distanceSqToPoint(e.center) <= e.radius * e.radius;
	}
	distanceToPlane(e) {
		let t = e.normal.dot(this.direction);
		if (t === 0) return e.distanceToPoint(this.origin) === 0 ? 0 : null;
		let n = -(this.origin.dot(e.normal) + e.constant) / t;
		return n >= 0 ? n : null;
	}
	intersectPlane(e, t) {
		let n = this.distanceToPlane(e);
		return n === null ? null : this.at(n, t);
	}
	intersectsPlane(e) {
		let t = e.distanceToPoint(this.origin);
		return t === 0 || e.normal.dot(this.direction) * t < 0;
	}
	intersectBox(e, t) {
		let n, r, i, a, o, s, c = 1 / this.direction.x, l = 1 / this.direction.y, u = 1 / this.direction.z, d = this.origin;
		return c >= 0 ? (n = (e.min.x - d.x) * c, r = (e.max.x - d.x) * c) : (n = (e.max.x - d.x) * c, r = (e.min.x - d.x) * c), l >= 0 ? (i = (e.min.y - d.y) * l, a = (e.max.y - d.y) * l) : (i = (e.max.y - d.y) * l, a = (e.min.y - d.y) * l), n > a || i > r || ((i > n || isNaN(n)) && (n = i), (a < r || isNaN(r)) && (r = a), u >= 0 ? (o = (e.min.z - d.z) * u, s = (e.max.z - d.z) * u) : (o = (e.max.z - d.z) * u, s = (e.min.z - d.z) * u), n > s || o > r) || ((o > n || n !== n) && (n = o), (s < r || r !== r) && (r = s), r < 0) ? null : this.at(n >= 0 ? n : r, t);
	}
	intersectsBox(e) {
		return this.intersectBox(e, rn) !== null;
	}
	intersectTriangle(e, t, n, r, i) {
		cn.subVectors(t, e), ln.subVectors(n, e), un.crossVectors(cn, ln);
		let a = this.direction.dot(un), o;
		if (a > 0) {
			if (r) return null;
			o = 1;
		} else if (a < 0) o = -1, a = -a;
		else return null;
		sn.subVectors(this.origin, e);
		let s = o * this.direction.dot(ln.crossVectors(sn, ln));
		if (s < 0) return null;
		let c = o * this.direction.dot(cn.cross(sn));
		if (c < 0 || s + c > a) return null;
		let l = -o * sn.dot(un);
		return l < 0 ? null : this.at(l / a, i);
	}
	applyMatrix4(e) {
		return this.origin.applyMatrix4(e), this.direction.transformDirection(e), this;
	}
	equals(e) {
		return e.origin.equals(this.origin) && e.direction.equals(this.direction);
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, fn = class e {
	constructor(t, n, r, i, a, o, s, c, l, u, d, f, p, m, h, g) {
		e.prototype.isMatrix4 = !0, this.elements = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		], t !== void 0 && this.set(t, n, r, i, a, o, s, c, l, u, d, f, p, m, h, g);
	}
	set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		let g = this.elements;
		return g[0] = e, g[4] = t, g[8] = n, g[12] = r, g[1] = i, g[5] = a, g[9] = o, g[13] = s, g[2] = c, g[6] = l, g[10] = u, g[14] = d, g[3] = f, g[7] = p, g[11] = m, g[15] = h, this;
	}
	identity() {
		return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
	}
	clone() {
		return new e().fromArray(this.elements);
	}
	copy(e) {
		let t = this.elements, n = e.elements;
		return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], t[9] = n[9], t[10] = n[10], t[11] = n[11], t[12] = n[12], t[13] = n[13], t[14] = n[14], t[15] = n[15], this;
	}
	copyPosition(e) {
		let t = this.elements, n = e.elements;
		return t[12] = n[12], t[13] = n[13], t[14] = n[14], this;
	}
	setFromMatrix3(e) {
		let t = e.elements;
		return this.set(t[0], t[3], t[6], 0, t[1], t[4], t[7], 0, t[2], t[5], t[8], 0, 0, 0, 0, 1), this;
	}
	extractBasis(e, t, n) {
		return e.setFromMatrixColumn(this, 0), t.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this;
	}
	makeBasis(e, t, n) {
		return this.set(e.x, t.x, n.x, 0, e.y, t.y, n.y, 0, e.z, t.z, n.z, 0, 0, 0, 0, 1), this;
	}
	extractRotation(e) {
		let t = this.elements, n = e.elements, r = 1 / pn.setFromMatrixColumn(e, 0).length(), i = 1 / pn.setFromMatrixColumn(e, 1).length(), a = 1 / pn.setFromMatrixColumn(e, 2).length();
		return t[0] = n[0] * r, t[1] = n[1] * r, t[2] = n[2] * r, t[3] = 0, t[4] = n[4] * i, t[5] = n[5] * i, t[6] = n[6] * i, t[7] = 0, t[8] = n[8] * a, t[9] = n[9] * a, t[10] = n[10] * a, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
	}
	makeRotationFromEuler(e) {
		let t = this.elements, n = e.x, r = e.y, i = e.z, a = Math.cos(n), o = Math.sin(n), s = Math.cos(r), c = Math.sin(r), l = Math.cos(i), u = Math.sin(i);
		if (e.order === "XYZ") {
			let e = a * l, n = a * u, r = o * l, i = o * u;
			t[0] = s * l, t[4] = -s * u, t[8] = c, t[1] = n + r * c, t[5] = e - i * c, t[9] = -o * s, t[2] = i - e * c, t[6] = r + n * c, t[10] = a * s;
		} else if (e.order === "YXZ") {
			let e = s * l, n = s * u, r = c * l, i = c * u;
			t[0] = e + i * o, t[4] = r * o - n, t[8] = a * c, t[1] = a * u, t[5] = a * l, t[9] = -o, t[2] = n * o - r, t[6] = i + e * o, t[10] = a * s;
		} else if (e.order === "ZXY") {
			let e = s * l, n = s * u, r = c * l, i = c * u;
			t[0] = e - i * o, t[4] = -a * u, t[8] = r + n * o, t[1] = n + r * o, t[5] = a * l, t[9] = i - e * o, t[2] = -a * c, t[6] = o, t[10] = a * s;
		} else if (e.order === "ZYX") {
			let e = a * l, n = a * u, r = o * l, i = o * u;
			t[0] = s * l, t[4] = r * c - n, t[8] = e * c + i, t[1] = s * u, t[5] = i * c + e, t[9] = n * c - r, t[2] = -c, t[6] = o * s, t[10] = a * s;
		} else if (e.order === "YZX") {
			let e = a * s, n = a * c, r = o * s, i = o * c;
			t[0] = s * l, t[4] = i - e * u, t[8] = r * u + n, t[1] = u, t[5] = a * l, t[9] = -o * l, t[2] = -c * l, t[6] = n * u + r, t[10] = e - i * u;
		} else if (e.order === "XZY") {
			let e = a * s, n = a * c, r = o * s, i = o * c;
			t[0] = s * l, t[4] = -u, t[8] = c * l, t[1] = e * u + i, t[5] = a * l, t[9] = n * u - r, t[2] = r * u - n, t[6] = o * l, t[10] = i * u + e;
		}
		return t[3] = 0, t[7] = 0, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
	}
	makeRotationFromQuaternion(e) {
		return this.compose(hn, e, gn);
	}
	lookAt(e, t, n) {
		let r = this.elements;
		return yn.subVectors(e, t), yn.lengthSq() === 0 && (yn.z = 1), yn.normalize(), _n.crossVectors(n, yn), _n.lengthSq() === 0 && (Math.abs(n.z) === 1 ? yn.x += 1e-4 : yn.z += 1e-4, yn.normalize(), _n.crossVectors(n, yn)), _n.normalize(), vn.crossVectors(yn, _n), r[0] = _n.x, r[4] = vn.x, r[8] = yn.x, r[1] = _n.y, r[5] = vn.y, r[9] = yn.y, r[2] = _n.z, r[6] = vn.z, r[10] = yn.z, this;
	}
	multiply(e) {
		return this.multiplyMatrices(this, e);
	}
	premultiply(e) {
		return this.multiplyMatrices(e, this);
	}
	multiplyMatrices(e, t) {
		let n = e.elements, r = t.elements, i = this.elements, a = n[0], o = n[4], s = n[8], c = n[12], l = n[1], u = n[5], d = n[9], f = n[13], p = n[2], m = n[6], h = n[10], g = n[14], _ = n[3], v = n[7], y = n[11], b = n[15], x = r[0], S = r[4], C = r[8], ee = r[12], te = r[1], ne = r[5], re = r[9], ie = r[13], ae = r[2], oe = r[6], se = r[10], ce = r[14], le = r[3], ue = r[7], de = r[11], fe = r[15];
		return i[0] = a * x + o * te + s * ae + c * le, i[4] = a * S + o * ne + s * oe + c * ue, i[8] = a * C + o * re + s * se + c * de, i[12] = a * ee + o * ie + s * ce + c * fe, i[1] = l * x + u * te + d * ae + f * le, i[5] = l * S + u * ne + d * oe + f * ue, i[9] = l * C + u * re + d * se + f * de, i[13] = l * ee + u * ie + d * ce + f * fe, i[2] = p * x + m * te + h * ae + g * le, i[6] = p * S + m * ne + h * oe + g * ue, i[10] = p * C + m * re + h * se + g * de, i[14] = p * ee + m * ie + h * ce + g * fe, i[3] = _ * x + v * te + y * ae + b * le, i[7] = _ * S + v * ne + y * oe + b * ue, i[11] = _ * C + v * re + y * se + b * de, i[15] = _ * ee + v * ie + y * ce + b * fe, this;
	}
	multiplyScalar(e) {
		let t = this.elements;
		return t[0] *= e, t[4] *= e, t[8] *= e, t[12] *= e, t[1] *= e, t[5] *= e, t[9] *= e, t[13] *= e, t[2] *= e, t[6] *= e, t[10] *= e, t[14] *= e, t[3] *= e, t[7] *= e, t[11] *= e, t[15] *= e, this;
	}
	determinant() {
		let e = this.elements, t = e[0], n = e[4], r = e[8], i = e[12], a = e[1], o = e[5], s = e[9], c = e[13], l = e[2], u = e[6], d = e[10], f = e[14], p = e[3], m = e[7], h = e[11], g = e[15];
		return p * (+i * s * u - r * c * u - i * o * d + n * c * d + r * o * f - n * s * f) + m * (+t * s * f - t * c * d + i * a * d - r * a * f + r * c * l - i * s * l) + h * (+t * c * u - t * o * f - i * a * u + n * a * f + i * o * l - n * c * l) + g * (-r * o * l - t * s * u + t * o * d + r * a * u - n * a * d + n * s * l);
	}
	transpose() {
		let e = this.elements, t;
		return t = e[1], e[1] = e[4], e[4] = t, t = e[2], e[2] = e[8], e[8] = t, t = e[6], e[6] = e[9], e[9] = t, t = e[3], e[3] = e[12], e[12] = t, t = e[7], e[7] = e[13], e[13] = t, t = e[11], e[11] = e[14], e[14] = t, this;
	}
	setPosition(e, t, n) {
		let r = this.elements;
		return e.isVector3 ? (r[12] = e.x, r[13] = e.y, r[14] = e.z) : (r[12] = e, r[13] = t, r[14] = n), this;
	}
	invert() {
		let e = this.elements, t = e[0], n = e[1], r = e[2], i = e[3], a = e[4], o = e[5], s = e[6], c = e[7], l = e[8], u = e[9], d = e[10], f = e[11], p = e[12], m = e[13], h = e[14], g = e[15], _ = u * h * c - m * d * c + m * s * f - o * h * f - u * s * g + o * d * g, v = p * d * c - l * h * c - p * s * f + a * h * f + l * s * g - a * d * g, y = l * m * c - p * u * c + p * o * f - a * m * f - l * o * g + a * u * g, b = p * u * s - l * m * s - p * o * d + a * m * d + l * o * h - a * u * h, x = t * _ + n * v + r * y + i * b;
		if (x === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
		let S = 1 / x;
		return e[0] = _ * S, e[1] = (m * d * i - u * h * i - m * r * f + n * h * f + u * r * g - n * d * g) * S, e[2] = (o * h * i - m * s * i + m * r * c - n * h * c - o * r * g + n * s * g) * S, e[3] = (u * s * i - o * d * i - u * r * c + n * d * c + o * r * f - n * s * f) * S, e[4] = v * S, e[5] = (l * h * i - p * d * i + p * r * f - t * h * f - l * r * g + t * d * g) * S, e[6] = (p * s * i - a * h * i - p * r * c + t * h * c + a * r * g - t * s * g) * S, e[7] = (a * d * i - l * s * i + l * r * c - t * d * c - a * r * f + t * s * f) * S, e[8] = y * S, e[9] = (p * u * i - l * m * i - p * n * f + t * m * f + l * n * g - t * u * g) * S, e[10] = (a * m * i - p * o * i + p * n * c - t * m * c - a * n * g + t * o * g) * S, e[11] = (l * o * i - a * u * i - l * n * c + t * u * c + a * n * f - t * o * f) * S, e[12] = b * S, e[13] = (l * m * r - p * u * r + p * n * d - t * m * d - l * n * h + t * u * h) * S, e[14] = (p * o * r - a * m * r - p * n * s + t * m * s + a * n * h - t * o * h) * S, e[15] = (a * u * r - l * o * r + l * n * s - t * u * s - a * n * d + t * o * d) * S, this;
	}
	scale(e) {
		let t = this.elements, n = e.x, r = e.y, i = e.z;
		return t[0] *= n, t[4] *= r, t[8] *= i, t[1] *= n, t[5] *= r, t[9] *= i, t[2] *= n, t[6] *= r, t[10] *= i, t[3] *= n, t[7] *= r, t[11] *= i, this;
	}
	getMaxScaleOnAxis() {
		let e = this.elements, t = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], n = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], r = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
		return Math.sqrt(Math.max(t, n, r));
	}
	makeTranslation(e, t, n) {
		return e.isVector3 ? this.set(1, 0, 0, e.x, 0, 1, 0, e.y, 0, 0, 1, e.z, 0, 0, 0, 1) : this.set(1, 0, 0, e, 0, 1, 0, t, 0, 0, 1, n, 0, 0, 0, 1), this;
	}
	makeRotationX(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(1, 0, 0, 0, 0, t, -n, 0, 0, n, t, 0, 0, 0, 0, 1), this;
	}
	makeRotationY(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, 0, n, 0, 0, 1, 0, 0, -n, 0, t, 0, 0, 0, 0, 1), this;
	}
	makeRotationZ(e) {
		let t = Math.cos(e), n = Math.sin(e);
		return this.set(t, -n, 0, 0, n, t, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
	}
	makeRotationAxis(e, t) {
		let n = Math.cos(t), r = Math.sin(t), i = 1 - n, a = e.x, o = e.y, s = e.z, c = i * a, l = i * o;
		return this.set(c * a + n, c * o - r * s, c * s + r * o, 0, c * o + r * s, l * o + n, l * s - r * a, 0, c * s - r * o, l * s + r * a, i * s * s + n, 0, 0, 0, 0, 1), this;
	}
	makeScale(e, t, n) {
		return this.set(e, 0, 0, 0, 0, t, 0, 0, 0, 0, n, 0, 0, 0, 0, 1), this;
	}
	makeShear(e, t, n, r, i, a) {
		return this.set(1, n, i, 0, e, 1, a, 0, t, r, 1, 0, 0, 0, 0, 1), this;
	}
	compose(e, t, n) {
		let r = this.elements, i = t._x, a = t._y, o = t._z, s = t._w, c = i + i, l = a + a, u = o + o, d = i * c, f = i * l, p = i * u, m = a * l, h = a * u, g = o * u, _ = s * c, v = s * l, y = s * u, b = n.x, x = n.y, S = n.z;
		return r[0] = (1 - (m + g)) * b, r[1] = (f + y) * b, r[2] = (p - v) * b, r[3] = 0, r[4] = (f - y) * x, r[5] = (1 - (d + g)) * x, r[6] = (h + _) * x, r[7] = 0, r[8] = (p + v) * S, r[9] = (h - _) * S, r[10] = (1 - (d + m)) * S, r[11] = 0, r[12] = e.x, r[13] = e.y, r[14] = e.z, r[15] = 1, this;
	}
	decompose(e, t, n) {
		let r = this.elements, i = pn.set(r[0], r[1], r[2]).length(), a = pn.set(r[4], r[5], r[6]).length(), o = pn.set(r[8], r[9], r[10]).length();
		this.determinant() < 0 && (i = -i), e.x = r[12], e.y = r[13], e.z = r[14], mn.copy(this);
		let s = 1 / i, c = 1 / a, l = 1 / o;
		return mn.elements[0] *= s, mn.elements[1] *= s, mn.elements[2] *= s, mn.elements[4] *= c, mn.elements[5] *= c, mn.elements[6] *= c, mn.elements[8] *= l, mn.elements[9] *= l, mn.elements[10] *= l, t.setFromRotationMatrix(mn), n.x = i, n.y = a, n.z = o, this;
	}
	makePerspective(e, t, n, r, i, a, o = Re, s = !1) {
		let c = this.elements, l = 2 * i / (t - e), u = 2 * i / (n - r), d = (t + e) / (t - e), f = (n + r) / (n - r), p, m;
		if (s) p = i / (a - i), m = a * i / (a - i);
		else if (o === 2e3) p = -(a + i) / (a - i), m = -2 * a * i / (a - i);
		else if (o === 2001) p = -a / (a - i), m = -a * i / (a - i);
		else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
		return c[0] = l, c[4] = 0, c[8] = d, c[12] = 0, c[1] = 0, c[5] = u, c[9] = f, c[13] = 0, c[2] = 0, c[6] = 0, c[10] = p, c[14] = m, c[3] = 0, c[7] = 0, c[11] = -1, c[15] = 0, this;
	}
	makeOrthographic(e, t, n, r, i, a, o = Re, s = !1) {
		let c = this.elements, l = 2 / (t - e), u = 2 / (n - r), d = -(t + e) / (t - e), f = -(n + r) / (n - r), p, m;
		if (s) p = 1 / (a - i), m = a / (a - i);
		else if (o === 2e3) p = -2 / (a - i), m = -(a + i) / (a - i);
		else if (o === 2001) p = -1 / (a - i), m = -i / (a - i);
		else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
		return c[0] = l, c[4] = 0, c[8] = 0, c[12] = d, c[1] = 0, c[5] = u, c[9] = 0, c[13] = f, c[2] = 0, c[6] = 0, c[10] = p, c[14] = m, c[3] = 0, c[7] = 0, c[11] = 0, c[15] = 1, this;
	}
	equals(e) {
		let t = this.elements, n = e.elements;
		for (let e = 0; e < 16; e++) if (t[e] !== n[e]) return !1;
		return !0;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 16; n++) this.elements[n] = e[n + t];
		return this;
	}
	toArray(e = [], t = 0) {
		let n = this.elements;
		return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e[t + 9] = n[9], e[t + 10] = n[10], e[t + 11] = n[11], e[t + 12] = n[12], e[t + 13] = n[13], e[t + 14] = n[14], e[t + 15] = n[15], e;
	}
}, pn = /*@__PURE__*/ new O(), mn = /*@__PURE__*/ new fn(), hn = /*@__PURE__*/ new O(0, 0, 0), gn = /*@__PURE__*/ new O(1, 1, 1), _n = /*@__PURE__*/ new O(), vn = /*@__PURE__*/ new O(), yn = /*@__PURE__*/ new O(), bn = /*@__PURE__*/ new fn(), xn = /*@__PURE__*/ new ft(), Sn = class e {
	constructor(t = 0, n = 0, r = 0, i = e.DEFAULT_ORDER) {
		this.isEuler = !0, this._x = t, this._y = n, this._z = r, this._order = i;
	}
	get x() {
		return this._x;
	}
	set x(e) {
		this._x = e, this._onChangeCallback();
	}
	get y() {
		return this._y;
	}
	set y(e) {
		this._y = e, this._onChangeCallback();
	}
	get z() {
		return this._z;
	}
	set z(e) {
		this._z = e, this._onChangeCallback();
	}
	get order() {
		return this._order;
	}
	set order(e) {
		this._order = e, this._onChangeCallback();
	}
	set(e, t, n, r = this._order) {
		return this._x = e, this._y = t, this._z = n, this._order = r, this._onChangeCallback(), this;
	}
	clone() {
		return new this.constructor(this._x, this._y, this._z, this._order);
	}
	copy(e) {
		return this._x = e._x, this._y = e._y, this._z = e._z, this._order = e._order, this._onChangeCallback(), this;
	}
	setFromRotationMatrix(e, t = this._order, n = !0) {
		let r = e.elements, i = r[0], a = r[4], o = r[8], s = r[1], c = r[5], l = r[9], u = r[2], d = r[6], f = r[10];
		switch (t) {
			case "XYZ":
				this._y = Math.asin(T(o, -1, 1)), Math.abs(o) < .9999999 ? (this._x = Math.atan2(-l, f), this._z = Math.atan2(-a, i)) : (this._x = Math.atan2(d, c), this._z = 0);
				break;
			case "YXZ":
				this._x = Math.asin(-T(l, -1, 1)), Math.abs(l) < .9999999 ? (this._y = Math.atan2(o, f), this._z = Math.atan2(s, c)) : (this._y = Math.atan2(-u, i), this._z = 0);
				break;
			case "ZXY":
				this._x = Math.asin(T(d, -1, 1)), Math.abs(d) < .9999999 ? (this._y = Math.atan2(-u, f), this._z = Math.atan2(-a, c)) : (this._y = 0, this._z = Math.atan2(s, i));
				break;
			case "ZYX":
				this._y = Math.asin(-T(u, -1, 1)), Math.abs(u) < .9999999 ? (this._x = Math.atan2(d, f), this._z = Math.atan2(s, i)) : (this._x = 0, this._z = Math.atan2(-a, c));
				break;
			case "YZX":
				this._z = Math.asin(T(s, -1, 1)), Math.abs(s) < .9999999 ? (this._x = Math.atan2(-l, c), this._y = Math.atan2(-u, i)) : (this._x = 0, this._y = Math.atan2(o, f));
				break;
			case "XZY":
				this._z = Math.asin(-T(a, -1, 1)), Math.abs(a) < .9999999 ? (this._x = Math.atan2(d, c), this._y = Math.atan2(o, i)) : (this._x = Math.atan2(-l, f), this._y = 0);
				break;
			default: console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: " + t);
		}
		return this._order = t, n === !0 && this._onChangeCallback(), this;
	}
	setFromQuaternion(e, t, n) {
		return bn.makeRotationFromQuaternion(e), this.setFromRotationMatrix(bn, t, n);
	}
	setFromVector3(e, t = this._order) {
		return this.set(e.x, e.y, e.z, t);
	}
	reorder(e) {
		return xn.setFromEuler(this), this.setFromQuaternion(xn, e);
	}
	equals(e) {
		return e._x === this._x && e._y === this._y && e._z === this._z && e._order === this._order;
	}
	fromArray(e) {
		return this._x = e[0], this._y = e[1], this._z = e[2], e[3] !== void 0 && (this._order = e[3]), this._onChangeCallback(), this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._order, e;
	}
	_onChange(e) {
		return this._onChangeCallback = e, this;
	}
	_onChangeCallback() {}
	*[Symbol.iterator]() {
		yield this._x, yield this._y, yield this._z, yield this._order;
	}
};
Sn.DEFAULT_ORDER = "XYZ";
var Cn = class {
	constructor() {
		this.mask = 1;
	}
	set(e) {
		this.mask = 1 << e >>> 0;
	}
	enable(e) {
		this.mask |= 1 << e;
	}
	enableAll() {
		this.mask = -1;
	}
	toggle(e) {
		this.mask ^= 1 << e;
	}
	disable(e) {
		this.mask &= ~(1 << e);
	}
	disableAll() {
		this.mask = 0;
	}
	test(e) {
		return (this.mask & e.mask) !== 0;
	}
	isEnabled(e) {
		return !!(this.mask & 1 << e);
	}
}, wn = 0, Tn = /*@__PURE__*/ new O(), En = /*@__PURE__*/ new ft(), Dn = /*@__PURE__*/ new fn(), On = /*@__PURE__*/ new O(), kn = /*@__PURE__*/ new O(), An = /*@__PURE__*/ new O(), jn = /*@__PURE__*/ new ft(), Mn = /*@__PURE__*/ new O(1, 0, 0), Nn = /*@__PURE__*/ new O(0, 1, 0), Pn = /*@__PURE__*/ new O(0, 0, 1), Fn = { type: "added" }, In = { type: "removed" }, Ln = {
	type: "childadded",
	child: null
}, Rn = {
	type: "childremoved",
	child: null
}, zn = class e extends Be {
	constructor() {
		super(), this.isObject3D = !0, Object.defineProperty(this, "id", { value: wn++ }), this.uuid = Ge(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = e.DEFAULT_UP.clone();
		let t = new O(), n = new Sn(), r = new ft(), i = new O(1, 1, 1);
		function a() {
			r.setFromEuler(n, !1);
		}
		function o() {
			n.setFromQuaternion(r, void 0, !1);
		}
		n._onChange(a), r._onChange(o), Object.defineProperties(this, {
			position: {
				configurable: !0,
				enumerable: !0,
				value: t
			},
			rotation: {
				configurable: !0,
				enumerable: !0,
				value: n
			},
			quaternion: {
				configurable: !0,
				enumerable: !0,
				value: r
			},
			scale: {
				configurable: !0,
				enumerable: !0,
				value: i
			},
			modelViewMatrix: { value: new fn() },
			normalMatrix: { value: new ht() }
		}), this.matrix = new fn(), this.matrixWorld = new fn(), this.matrixAutoUpdate = e.DEFAULT_MATRIX_AUTO_UPDATE, this.matrixWorldAutoUpdate = e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE, this.matrixWorldNeedsUpdate = !1, this.layers = new Cn(), this.visible = !0, this.castShadow = !1, this.receiveShadow = !1, this.frustumCulled = !0, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.userData = {};
	}
	onBeforeShadow() {}
	onAfterShadow() {}
	onBeforeRender() {}
	onAfterRender() {}
	applyMatrix4(e) {
		this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(e), this.matrix.decompose(this.position, this.quaternion, this.scale);
	}
	applyQuaternion(e) {
		return this.quaternion.premultiply(e), this;
	}
	setRotationFromAxisAngle(e, t) {
		this.quaternion.setFromAxisAngle(e, t);
	}
	setRotationFromEuler(e) {
		this.quaternion.setFromEuler(e, !0);
	}
	setRotationFromMatrix(e) {
		this.quaternion.setFromRotationMatrix(e);
	}
	setRotationFromQuaternion(e) {
		this.quaternion.copy(e);
	}
	rotateOnAxis(e, t) {
		return En.setFromAxisAngle(e, t), this.quaternion.multiply(En), this;
	}
	rotateOnWorldAxis(e, t) {
		return En.setFromAxisAngle(e, t), this.quaternion.premultiply(En), this;
	}
	rotateX(e) {
		return this.rotateOnAxis(Mn, e);
	}
	rotateY(e) {
		return this.rotateOnAxis(Nn, e);
	}
	rotateZ(e) {
		return this.rotateOnAxis(Pn, e);
	}
	translateOnAxis(e, t) {
		return Tn.copy(e).applyQuaternion(this.quaternion), this.position.add(Tn.multiplyScalar(t)), this;
	}
	translateX(e) {
		return this.translateOnAxis(Mn, e);
	}
	translateY(e) {
		return this.translateOnAxis(Nn, e);
	}
	translateZ(e) {
		return this.translateOnAxis(Pn, e);
	}
	localToWorld(e) {
		return this.updateWorldMatrix(!0, !1), e.applyMatrix4(this.matrixWorld);
	}
	worldToLocal(e) {
		return this.updateWorldMatrix(!0, !1), e.applyMatrix4(Dn.copy(this.matrixWorld).invert());
	}
	lookAt(e, t, n) {
		e.isVector3 ? On.copy(e) : On.set(e, t, n);
		let r = this.parent;
		this.updateWorldMatrix(!0, !1), kn.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? Dn.lookAt(kn, On, this.up) : Dn.lookAt(On, kn, this.up), this.quaternion.setFromRotationMatrix(Dn), r && (Dn.extractRotation(r.matrixWorld), En.setFromRotationMatrix(Dn), this.quaternion.premultiply(En.invert()));
	}
	add(e) {
		if (arguments.length > 1) {
			for (let e = 0; e < arguments.length; e++) this.add(arguments[e]);
			return this;
		}
		return e === this ? (console.error("THREE.Object3D.add: object can't be added as a child of itself.", e), this) : (e && e.isObject3D ? (e.removeFromParent(), e.parent = this, this.children.push(e), e.dispatchEvent(Fn), Ln.child = e, this.dispatchEvent(Ln), Ln.child = null) : console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.", e), this);
	}
	remove(e) {
		if (arguments.length > 1) {
			for (let e = 0; e < arguments.length; e++) this.remove(arguments[e]);
			return this;
		}
		let t = this.children.indexOf(e);
		return t !== -1 && (e.parent = null, this.children.splice(t, 1), e.dispatchEvent(In), Rn.child = e, this.dispatchEvent(Rn), Rn.child = null), this;
	}
	removeFromParent() {
		let e = this.parent;
		return e !== null && e.remove(this), this;
	}
	clear() {
		return this.remove(...this.children);
	}
	attach(e) {
		return this.updateWorldMatrix(!0, !1), Dn.copy(this.matrixWorld).invert(), e.parent !== null && (e.parent.updateWorldMatrix(!0, !1), Dn.multiply(e.parent.matrixWorld)), e.applyMatrix4(Dn), e.removeFromParent(), e.parent = this, this.children.push(e), e.updateWorldMatrix(!1, !0), e.dispatchEvent(Fn), Ln.child = e, this.dispatchEvent(Ln), Ln.child = null, this;
	}
	getObjectById(e) {
		return this.getObjectByProperty("id", e);
	}
	getObjectByName(e) {
		return this.getObjectByProperty("name", e);
	}
	getObjectByProperty(e, t) {
		if (this[e] === t) return this;
		for (let n = 0, r = this.children.length; n < r; n++) {
			let r = this.children[n].getObjectByProperty(e, t);
			if (r !== void 0) return r;
		}
	}
	getObjectsByProperty(e, t, n = []) {
		this[e] === t && n.push(this);
		let r = this.children;
		for (let i = 0, a = r.length; i < a; i++) r[i].getObjectsByProperty(e, t, n);
		return n;
	}
	getWorldPosition(e) {
		return this.updateWorldMatrix(!0, !1), e.setFromMatrixPosition(this.matrixWorld);
	}
	getWorldQuaternion(e) {
		return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(kn, e, An), e;
	}
	getWorldScale(e) {
		return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(kn, jn, e), e;
	}
	getWorldDirection(e) {
		this.updateWorldMatrix(!0, !1);
		let t = this.matrixWorld.elements;
		return e.set(t[8], t[9], t[10]).normalize();
	}
	raycast() {}
	traverse(e) {
		e(this);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].traverse(e);
	}
	traverseVisible(e) {
		if (this.visible === !1) return;
		e(this);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].traverseVisible(e);
	}
	traverseAncestors(e) {
		let t = this.parent;
		t !== null && (e(t), t.traverseAncestors(e));
	}
	updateMatrix() {
		this.matrix.compose(this.position, this.quaternion, this.scale), this.matrixWorldNeedsUpdate = !0;
	}
	updateMatrixWorld(e) {
		this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || e) && (this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = !1, e = !0);
		let t = this.children;
		for (let n = 0, r = t.length; n < r; n++) t[n].updateMatrixWorld(e);
	}
	updateWorldMatrix(e, t) {
		let n = this.parent;
		if (e === !0 && n !== null && n.updateWorldMatrix(!0, !1), this.matrixAutoUpdate && this.updateMatrix(), this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), t === !0) {
			let e = this.children;
			for (let t = 0, n = e.length; t < n; t++) e[t].updateWorldMatrix(!1, !0);
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string", n = {};
		t && (e = {
			geometries: {},
			materials: {},
			textures: {},
			images: {},
			shapes: {},
			skeletons: {},
			animations: {},
			nodes: {}
		}, n.metadata = {
			version: 4.7,
			type: "Object",
			generator: "Object3D.toJSON"
		});
		let r = {};
		r.uuid = this.uuid, r.type = this.type, this.name !== "" && (r.name = this.name), this.castShadow === !0 && (r.castShadow = !0), this.receiveShadow === !0 && (r.receiveShadow = !0), this.visible === !1 && (r.visible = !1), this.frustumCulled === !1 && (r.frustumCulled = !1), this.renderOrder !== 0 && (r.renderOrder = this.renderOrder), Object.keys(this.userData).length > 0 && (r.userData = this.userData), r.layers = this.layers.mask, r.matrix = this.matrix.toArray(), r.up = this.up.toArray(), this.matrixAutoUpdate === !1 && (r.matrixAutoUpdate = !1), this.isInstancedMesh && (r.type = "InstancedMesh", r.count = this.count, r.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (r.instanceColor = this.instanceColor.toJSON())), this.isBatchedMesh && (r.type = "BatchedMesh", r.perObjectFrustumCulled = this.perObjectFrustumCulled, r.sortObjects = this.sortObjects, r.drawRanges = this._drawRanges, r.reservedRanges = this._reservedRanges, r.geometryInfo = this._geometryInfo.map((e) => ({
			...e,
			boundingBox: e.boundingBox ? e.boundingBox.toJSON() : void 0,
			boundingSphere: e.boundingSphere ? e.boundingSphere.toJSON() : void 0
		})), r.instanceInfo = this._instanceInfo.map((e) => ({ ...e })), r.availableInstanceIds = this._availableInstanceIds.slice(), r.availableGeometryIds = this._availableGeometryIds.slice(), r.nextIndexStart = this._nextIndexStart, r.nextVertexStart = this._nextVertexStart, r.geometryCount = this._geometryCount, r.maxInstanceCount = this._maxInstanceCount, r.maxVertexCount = this._maxVertexCount, r.maxIndexCount = this._maxIndexCount, r.geometryInitialized = this._geometryInitialized, r.matricesTexture = this._matricesTexture.toJSON(e), r.indirectTexture = this._indirectTexture.toJSON(e), this._colorsTexture !== null && (r.colorsTexture = this._colorsTexture.toJSON(e)), this.boundingSphere !== null && (r.boundingSphere = this.boundingSphere.toJSON()), this.boundingBox !== null && (r.boundingBox = this.boundingBox.toJSON()));
		function i(t, n) {
			return t[n.uuid] === void 0 && (t[n.uuid] = n.toJSON(e)), n.uuid;
		}
		if (this.isScene) this.background && (this.background.isColor ? r.background = this.background.toJSON() : this.background.isTexture && (r.background = this.background.toJSON(e).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== !0 && (r.environment = this.environment.toJSON(e).uuid);
		else if (this.isMesh || this.isLine || this.isPoints) {
			r.geometry = i(e.geometries, this.geometry);
			let t = this.geometry.parameters;
			if (t !== void 0 && t.shapes !== void 0) {
				let n = t.shapes;
				if (Array.isArray(n)) for (let t = 0, r = n.length; t < r; t++) {
					let r = n[t];
					i(e.shapes, r);
				}
				else i(e.shapes, n);
			}
		}
		if (this.isSkinnedMesh && (r.bindMode = this.bindMode, r.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (i(e.skeletons, this.skeleton), r.skeleton = this.skeleton.uuid)), this.material !== void 0) {
			if (Array.isArray(this.material)) {
				let t = [];
				for (let n = 0, r = this.material.length; n < r; n++) t.push(i(e.materials, this.material[n]));
				r.material = t;
			} else r.material = i(e.materials, this.material);
		}
		if (this.children.length > 0) {
			r.children = [];
			for (let t = 0; t < this.children.length; t++) r.children.push(this.children[t].toJSON(e).object);
		}
		if (this.animations.length > 0) {
			r.animations = [];
			for (let t = 0; t < this.animations.length; t++) {
				let n = this.animations[t];
				r.animations.push(i(e.animations, n));
			}
		}
		if (t) {
			let t = a(e.geometries), r = a(e.materials), i = a(e.textures), o = a(e.images), s = a(e.shapes), c = a(e.skeletons), l = a(e.animations), u = a(e.nodes);
			t.length > 0 && (n.geometries = t), r.length > 0 && (n.materials = r), i.length > 0 && (n.textures = i), o.length > 0 && (n.images = o), s.length > 0 && (n.shapes = s), c.length > 0 && (n.skeletons = c), l.length > 0 && (n.animations = l), u.length > 0 && (n.nodes = u);
		}
		return n.object = r, n;
		function a(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
	}
	clone(e) {
		return new this.constructor().copy(this, e);
	}
	copy(e, t = !0) {
		if (this.name = e.name, this.up.copy(e.up), this.position.copy(e.position), this.rotation.order = e.rotation.order, this.quaternion.copy(e.quaternion), this.scale.copy(e.scale), this.matrix.copy(e.matrix), this.matrixWorld.copy(e.matrixWorld), this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrixWorldAutoUpdate = e.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = e.matrixWorldNeedsUpdate, this.layers.mask = e.layers.mask, this.visible = e.visible, this.castShadow = e.castShadow, this.receiveShadow = e.receiveShadow, this.frustumCulled = e.frustumCulled, this.renderOrder = e.renderOrder, this.animations = e.animations.slice(), this.userData = JSON.parse(JSON.stringify(e.userData)), t === !0) for (let t = 0; t < e.children.length; t++) {
			let n = e.children[t];
			this.add(n.clone());
		}
		return this;
	}
};
zn.DEFAULT_UP = /*@__PURE__*/ new O(0, 1, 0), zn.DEFAULT_MATRIX_AUTO_UPDATE = !0, zn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = !0;
var Bn = /*@__PURE__*/ new O(), Vn = /*@__PURE__*/ new O(), Hn = /*@__PURE__*/ new O(), Un = /*@__PURE__*/ new O(), Wn = /*@__PURE__*/ new O(), Gn = /*@__PURE__*/ new O(), Kn = /*@__PURE__*/ new O(), qn = /*@__PURE__*/ new O(), Jn = /*@__PURE__*/ new O(), Yn = /*@__PURE__*/ new O(), Xn = /*@__PURE__*/ new A(), Zn = /*@__PURE__*/ new A(), Qn = /*@__PURE__*/ new A(), $n = class e {
	constructor(e = new O(), t = new O(), n = new O()) {
		this.a = e, this.b = t, this.c = n;
	}
	static getNormal(e, t, n, r) {
		r.subVectors(n, t), Bn.subVectors(e, t), r.cross(Bn);
		let i = r.lengthSq();
		return i > 0 ? r.multiplyScalar(1 / Math.sqrt(i)) : r.set(0, 0, 0);
	}
	static getBarycoord(e, t, n, r, i) {
		Bn.subVectors(r, t), Vn.subVectors(n, t), Hn.subVectors(e, t);
		let a = Bn.dot(Bn), o = Bn.dot(Vn), s = Bn.dot(Hn), c = Vn.dot(Vn), l = Vn.dot(Hn), u = a * c - o * o;
		if (u === 0) return i.set(0, 0, 0), null;
		let d = 1 / u, f = (c * s - o * l) * d, p = (a * l - o * s) * d;
		return i.set(1 - f - p, p, f);
	}
	static containsPoint(e, t, n, r) {
		return this.getBarycoord(e, t, n, r, Un) !== null && Un.x >= 0 && Un.y >= 0 && Un.x + Un.y <= 1;
	}
	static getInterpolation(e, t, n, r, i, a, o, s) {
		return this.getBarycoord(e, t, n, r, Un) === null ? (s.x = 0, s.y = 0, "z" in s && (s.z = 0), "w" in s && (s.w = 0), null) : (s.setScalar(0), s.addScaledVector(i, Un.x), s.addScaledVector(a, Un.y), s.addScaledVector(o, Un.z), s);
	}
	static getInterpolatedAttribute(e, t, n, r, i, a) {
		return Xn.setScalar(0), Zn.setScalar(0), Qn.setScalar(0), Xn.fromBufferAttribute(e, t), Zn.fromBufferAttribute(e, n), Qn.fromBufferAttribute(e, r), a.setScalar(0), a.addScaledVector(Xn, i.x), a.addScaledVector(Zn, i.y), a.addScaledVector(Qn, i.z), a;
	}
	static isFrontFacing(e, t, n, r) {
		return Bn.subVectors(n, t), Vn.subVectors(e, t), Bn.cross(Vn).dot(r) < 0;
	}
	set(e, t, n) {
		return this.a.copy(e), this.b.copy(t), this.c.copy(n), this;
	}
	setFromPointsAndIndices(e, t, n, r) {
		return this.a.copy(e[t]), this.b.copy(e[n]), this.c.copy(e[r]), this;
	}
	setFromAttributeAndIndices(e, t, n, r) {
		return this.a.fromBufferAttribute(e, t), this.b.fromBufferAttribute(e, n), this.c.fromBufferAttribute(e, r), this;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		return this.a.copy(e.a), this.b.copy(e.b), this.c.copy(e.c), this;
	}
	getArea() {
		return Bn.subVectors(this.c, this.b), Vn.subVectors(this.a, this.b), Bn.cross(Vn).length() * .5;
	}
	getMidpoint(e) {
		return e.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
	}
	getNormal(t) {
		return e.getNormal(this.a, this.b, this.c, t);
	}
	getPlane(e) {
		return e.setFromCoplanarPoints(this.a, this.b, this.c);
	}
	getBarycoord(t, n) {
		return e.getBarycoord(t, this.a, this.b, this.c, n);
	}
	getInterpolation(t, n, r, i, a) {
		return e.getInterpolation(t, this.a, this.b, this.c, n, r, i, a);
	}
	containsPoint(t) {
		return e.containsPoint(t, this.a, this.b, this.c);
	}
	isFrontFacing(t) {
		return e.isFrontFacing(this.a, this.b, this.c, t);
	}
	intersectsBox(e) {
		return e.intersectsTriangle(this);
	}
	closestPointToPoint(e, t) {
		let n = this.a, r = this.b, i = this.c, a, o;
		Wn.subVectors(r, n), Gn.subVectors(i, n), qn.subVectors(e, n);
		let s = Wn.dot(qn), c = Gn.dot(qn);
		if (s <= 0 && c <= 0) return t.copy(n);
		Jn.subVectors(e, r);
		let l = Wn.dot(Jn), u = Gn.dot(Jn);
		if (l >= 0 && u <= l) return t.copy(r);
		let d = s * u - l * c;
		if (d <= 0 && s >= 0 && l <= 0) return a = s / (s - l), t.copy(n).addScaledVector(Wn, a);
		Yn.subVectors(e, i);
		let f = Wn.dot(Yn), p = Gn.dot(Yn);
		if (p >= 0 && f <= p) return t.copy(i);
		let m = f * c - s * p;
		if (m <= 0 && c >= 0 && p <= 0) return o = c / (c - p), t.copy(n).addScaledVector(Gn, o);
		let h = l * p - f * u;
		if (h <= 0 && u - l >= 0 && f - p >= 0) return Kn.subVectors(i, r), o = (u - l) / (u - l + (f - p)), t.copy(r).addScaledVector(Kn, o);
		let g = 1 / (h + m + d);
		return a = m * g, o = d * g, t.copy(n).addScaledVector(Wn, a).addScaledVector(Gn, o);
	}
	equals(e) {
		return e.a.equals(this.a) && e.b.equals(this.b) && e.c.equals(this.c);
	}
}, er = {
	aliceblue: 15792383,
	antiquewhite: 16444375,
	aqua: 65535,
	aquamarine: 8388564,
	azure: 15794175,
	beige: 16119260,
	bisque: 16770244,
	black: 0,
	blanchedalmond: 16772045,
	blue: 255,
	blueviolet: 9055202,
	brown: 10824234,
	burlywood: 14596231,
	cadetblue: 6266528,
	chartreuse: 8388352,
	chocolate: 13789470,
	coral: 16744272,
	cornflowerblue: 6591981,
	cornsilk: 16775388,
	crimson: 14423100,
	cyan: 65535,
	darkblue: 139,
	darkcyan: 35723,
	darkgoldenrod: 12092939,
	darkgray: 11119017,
	darkgreen: 25600,
	darkgrey: 11119017,
	darkkhaki: 12433259,
	darkmagenta: 9109643,
	darkolivegreen: 5597999,
	darkorange: 16747520,
	darkorchid: 10040012,
	darkred: 9109504,
	darksalmon: 15308410,
	darkseagreen: 9419919,
	darkslateblue: 4734347,
	darkslategray: 3100495,
	darkslategrey: 3100495,
	darkturquoise: 52945,
	darkviolet: 9699539,
	deeppink: 16716947,
	deepskyblue: 49151,
	dimgray: 6908265,
	dimgrey: 6908265,
	dodgerblue: 2003199,
	firebrick: 11674146,
	floralwhite: 16775920,
	forestgreen: 2263842,
	fuchsia: 16711935,
	gainsboro: 14474460,
	ghostwhite: 16316671,
	gold: 16766720,
	goldenrod: 14329120,
	gray: 8421504,
	green: 32768,
	greenyellow: 11403055,
	grey: 8421504,
	honeydew: 15794160,
	hotpink: 16738740,
	indianred: 13458524,
	indigo: 4915330,
	ivory: 16777200,
	khaki: 15787660,
	lavender: 15132410,
	lavenderblush: 16773365,
	lawngreen: 8190976,
	lemonchiffon: 16775885,
	lightblue: 11393254,
	lightcoral: 15761536,
	lightcyan: 14745599,
	lightgoldenrodyellow: 16448210,
	lightgray: 13882323,
	lightgreen: 9498256,
	lightgrey: 13882323,
	lightpink: 16758465,
	lightsalmon: 16752762,
	lightseagreen: 2142890,
	lightskyblue: 8900346,
	lightslategray: 7833753,
	lightslategrey: 7833753,
	lightsteelblue: 11584734,
	lightyellow: 16777184,
	lime: 65280,
	limegreen: 3329330,
	linen: 16445670,
	magenta: 16711935,
	maroon: 8388608,
	mediumaquamarine: 6737322,
	mediumblue: 205,
	mediumorchid: 12211667,
	mediumpurple: 9662683,
	mediumseagreen: 3978097,
	mediumslateblue: 8087790,
	mediumspringgreen: 64154,
	mediumturquoise: 4772300,
	mediumvioletred: 13047173,
	midnightblue: 1644912,
	mintcream: 16121850,
	mistyrose: 16770273,
	moccasin: 16770229,
	navajowhite: 16768685,
	navy: 128,
	oldlace: 16643558,
	olive: 8421376,
	olivedrab: 7048739,
	orange: 16753920,
	orangered: 16729344,
	orchid: 14315734,
	palegoldenrod: 15657130,
	palegreen: 10025880,
	paleturquoise: 11529966,
	palevioletred: 14381203,
	papayawhip: 16773077,
	peachpuff: 16767673,
	peru: 13468991,
	pink: 16761035,
	plum: 14524637,
	powderblue: 11591910,
	purple: 8388736,
	rebeccapurple: 6697881,
	red: 16711680,
	rosybrown: 12357519,
	royalblue: 4286945,
	saddlebrown: 9127187,
	salmon: 16416882,
	sandybrown: 16032864,
	seagreen: 3050327,
	seashell: 16774638,
	sienna: 10506797,
	silver: 12632256,
	skyblue: 8900331,
	slateblue: 6970061,
	slategray: 7372944,
	slategrey: 7372944,
	snow: 16775930,
	springgreen: 65407,
	steelblue: 4620980,
	tan: 13808780,
	teal: 32896,
	thistle: 14204888,
	tomato: 16737095,
	turquoise: 4251856,
	violet: 15631086,
	wheat: 16113331,
	white: 16777215,
	whitesmoke: 16119285,
	yellow: 16776960,
	yellowgreen: 10145074
}, tr = {
	h: 0,
	s: 0,
	l: 0
}, nr = {
	h: 0,
	s: 0,
	l: 0
};
function rr(e, t, n) {
	return n < 0 && (n += 1), n > 1 && --n, n < 1 / 6 ? e + (t - e) * 6 * n : n < 1 / 2 ? t : n < 2 / 3 ? e + (t - e) * 6 * (2 / 3 - n) : e;
}
var j = class {
	constructor(e, t, n) {
		return this.isColor = !0, this.r = 1, this.g = 1, this.b = 1, this.set(e, t, n);
	}
	set(e, t, n) {
		if (t === void 0 && n === void 0) {
			let t = e;
			t && t.isColor ? this.copy(t) : typeof t == "number" ? this.setHex(t) : typeof t == "string" && this.setStyle(t);
		} else this.setRGB(e, t, n);
		return this;
	}
	setScalar(e) {
		return this.r = e, this.g = e, this.b = e, this;
	}
	setHex(e, t = Ne) {
		return e = Math.floor(e), this.r = (e >> 16 & 255) / 255, this.g = (e >> 8 & 255) / 255, this.b = (e & 255) / 255, k.colorSpaceToWorking(this, t), this;
	}
	setRGB(e, t, n, r = k.workingColorSpace) {
		return this.r = e, this.g = t, this.b = n, k.colorSpaceToWorking(this, r), this;
	}
	setHSL(e, t, n, r = k.workingColorSpace) {
		if (e = Ke(e, 1), t = T(t, 0, 1), n = T(n, 0, 1), t === 0) this.r = this.g = this.b = n;
		else {
			let r = n <= .5 ? n * (1 + t) : n + t - n * t, i = 2 * n - r;
			this.r = rr(i, r, e + 1 / 3), this.g = rr(i, r, e), this.b = rr(i, r, e - 1 / 3);
		}
		return k.colorSpaceToWorking(this, r), this;
	}
	setStyle(e, t = Ne) {
		function n(t) {
			t !== void 0 && parseFloat(t) < 1 && console.warn("THREE.Color: Alpha component of " + e + " will be ignored.");
		}
		let r;
		if (r = /^(\w+)\(([^\)]*)\)/.exec(e)) {
			let i, a = r[1], o = r[2];
			switch (a) {
				case "rgb":
				case "rgba":
					if (i = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o)) return n(i[4]), this.setRGB(Math.min(255, parseInt(i[1], 10)) / 255, Math.min(255, parseInt(i[2], 10)) / 255, Math.min(255, parseInt(i[3], 10)) / 255, t);
					if (i = /^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o)) return n(i[4]), this.setRGB(Math.min(100, parseInt(i[1], 10)) / 100, Math.min(100, parseInt(i[2], 10)) / 100, Math.min(100, parseInt(i[3], 10)) / 100, t);
					break;
				case "hsl":
				case "hsla":
					if (i = /^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o)) return n(i[4]), this.setHSL(parseFloat(i[1]) / 360, parseFloat(i[2]) / 100, parseFloat(i[3]) / 100, t);
					break;
				default: console.warn("THREE.Color: Unknown color model " + e);
			}
		} else if (r = /^\#([A-Fa-f\d]+)$/.exec(e)) {
			let n = r[1], i = n.length;
			if (i === 3) return this.setRGB(parseInt(n.charAt(0), 16) / 15, parseInt(n.charAt(1), 16) / 15, parseInt(n.charAt(2), 16) / 15, t);
			if (i === 6) return this.setHex(parseInt(n, 16), t);
			console.warn("THREE.Color: Invalid hex color " + e);
		} else if (e && e.length > 0) return this.setColorName(e, t);
		return this;
	}
	setColorName(e, t = Ne) {
		let n = er[e.toLowerCase()];
		return n === void 0 ? console.warn("THREE.Color: Unknown color " + e) : this.setHex(n, t), this;
	}
	clone() {
		return new this.constructor(this.r, this.g, this.b);
	}
	copy(e) {
		return this.r = e.r, this.g = e.g, this.b = e.b, this;
	}
	copySRGBToLinear(e) {
		return this.r = Tt(e.r), this.g = Tt(e.g), this.b = Tt(e.b), this;
	}
	copyLinearToSRGB(e) {
		return this.r = Et(e.r), this.g = Et(e.g), this.b = Et(e.b), this;
	}
	convertSRGBToLinear() {
		return this.copySRGBToLinear(this), this;
	}
	convertLinearToSRGB() {
		return this.copyLinearToSRGB(this), this;
	}
	getHex(e = Ne) {
		return k.workingToColorSpace(ir.copy(this), e), Math.round(T(ir.r * 255, 0, 255)) * 65536 + Math.round(T(ir.g * 255, 0, 255)) * 256 + Math.round(T(ir.b * 255, 0, 255));
	}
	getHexString(e = Ne) {
		return ("000000" + this.getHex(e).toString(16)).slice(-6);
	}
	getHSL(e, t = k.workingColorSpace) {
		k.workingToColorSpace(ir.copy(this), t);
		let n = ir.r, r = ir.g, i = ir.b, a = Math.max(n, r, i), o = Math.min(n, r, i), s, c, l = (o + a) / 2;
		if (o === a) s = 0, c = 0;
		else {
			let e = a - o;
			switch (c = l <= .5 ? e / (a + o) : e / (2 - a - o), a) {
				case n:
					s = (r - i) / e + (r < i ? 6 : 0);
					break;
				case r:
					s = (i - n) / e + 2;
					break;
				case i: s = (n - r) / e + 4;
			}
			s /= 6;
		}
		return e.h = s, e.s = c, e.l = l, e;
	}
	getRGB(e, t = k.workingColorSpace) {
		return k.workingToColorSpace(ir.copy(this), t), e.r = ir.r, e.g = ir.g, e.b = ir.b, e;
	}
	getStyle(e = Ne) {
		k.workingToColorSpace(ir.copy(this), e);
		let t = ir.r, n = ir.g, r = ir.b;
		return e === "srgb" ? `rgb(${Math.round(t * 255)},${Math.round(n * 255)},${Math.round(r * 255)})` : `color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`;
	}
	offsetHSL(e, t, n) {
		return this.getHSL(tr), this.setHSL(tr.h + e, tr.s + t, tr.l + n);
	}
	add(e) {
		return this.r += e.r, this.g += e.g, this.b += e.b, this;
	}
	addColors(e, t) {
		return this.r = e.r + t.r, this.g = e.g + t.g, this.b = e.b + t.b, this;
	}
	addScalar(e) {
		return this.r += e, this.g += e, this.b += e, this;
	}
	sub(e) {
		return this.r = Math.max(0, this.r - e.r), this.g = Math.max(0, this.g - e.g), this.b = Math.max(0, this.b - e.b), this;
	}
	multiply(e) {
		return this.r *= e.r, this.g *= e.g, this.b *= e.b, this;
	}
	multiplyScalar(e) {
		return this.r *= e, this.g *= e, this.b *= e, this;
	}
	lerp(e, t) {
		return this.r += (e.r - this.r) * t, this.g += (e.g - this.g) * t, this.b += (e.b - this.b) * t, this;
	}
	lerpColors(e, t, n) {
		return this.r = e.r + (t.r - e.r) * n, this.g = e.g + (t.g - e.g) * n, this.b = e.b + (t.b - e.b) * n, this;
	}
	lerpHSL(e, t) {
		this.getHSL(tr), e.getHSL(nr);
		let n = Ye(tr.h, nr.h, t), r = Ye(tr.s, nr.s, t), i = Ye(tr.l, nr.l, t);
		return this.setHSL(n, r, i), this;
	}
	setFromVector3(e) {
		return this.r = e.x, this.g = e.y, this.b = e.z, this;
	}
	applyMatrix3(e) {
		let t = this.r, n = this.g, r = this.b, i = e.elements;
		return this.r = i[0] * t + i[3] * n + i[6] * r, this.g = i[1] * t + i[4] * n + i[7] * r, this.b = i[2] * t + i[5] * n + i[8] * r, this;
	}
	equals(e) {
		return e.r === this.r && e.g === this.g && e.b === this.b;
	}
	fromArray(e, t = 0) {
		return this.r = e[t], this.g = e[t + 1], this.b = e[t + 2], this;
	}
	toArray(e = [], t = 0) {
		return e[t] = this.r, e[t + 1] = this.g, e[t + 2] = this.b, e;
	}
	fromBufferAttribute(e, t) {
		return this.r = e.getX(t), this.g = e.getY(t), this.b = e.getZ(t), this;
	}
	toJSON() {
		return this.getHex();
	}
	*[Symbol.iterator]() {
		yield this.r, yield this.g, yield this.b;
	}
}, ir = /*@__PURE__*/ new j();
j.NAMES = er;
var ar = 0, or = class extends Be {
	constructor() {
		super(), this.isMaterial = !0, Object.defineProperty(this, "id", { value: ar++ }), this.uuid = Ge(), this.name = "", this.type = "Material", this.blending = 1, this.side = 0, this.vertexColors = !1, this.opacity = 1, this.transparent = !1, this.alphaHash = !1, this.blendSrc = 204, this.blendDst = 205, this.blendEquation = 100, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new j(0, 0, 0), this.blendAlpha = 0, this.depthFunc = 3, this.depthTest = !0, this.depthWrite = !0, this.stencilWriteMask = 255, this.stencilFunc = 519, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = Ie, this.stencilZFail = Ie, this.stencilZPass = Ie, this.stencilWrite = !1, this.clippingPlanes = null, this.clipIntersection = !1, this.clipShadows = !1, this.shadowSide = null, this.colorWrite = !0, this.precision = null, this.polygonOffset = !1, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = !1, this.alphaToCoverage = !1, this.premultipliedAlpha = !1, this.forceSinglePass = !1, this.allowOverride = !0, this.visible = !0, this.toneMapped = !0, this.userData = {}, this.version = 0, this._alphaTest = 0;
	}
	get alphaTest() {
		return this._alphaTest;
	}
	set alphaTest(e) {
		this._alphaTest > 0 != e > 0 && this.version++, this._alphaTest = e;
	}
	onBeforeRender() {}
	onBeforeCompile() {}
	customProgramCacheKey() {
		return this.onBeforeCompile.toString();
	}
	setValues(e) {
		if (e !== void 0) for (let t in e) {
			let n = e[t];
			if (n === void 0) {
				console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);
				continue;
			}
			let r = this[t];
			r === void 0 ? console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`) : r && r.isColor ? r.set(n) : r && r.isVector3 && n && n.isVector3 ? r.copy(n) : this[t] = n;
		}
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		t && (e = {
			textures: {},
			images: {}
		});
		let n = { metadata: {
			version: 4.7,
			type: "Material",
			generator: "Material.toJSON"
		} };
		n.uuid = this.uuid, n.type = this.type, this.name !== "" && (n.name = this.name), this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && this.emissiveIntensity !== 1 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(e).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(e).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(e).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(e).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(e).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessRange !== void 0 && (n.iridescenceThicknessRange = this.iridescenceThicknessRange), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(e).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(e).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(e).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(e).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(e).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(e).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(e).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(e).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(e).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(e).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(e).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(e).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(e).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(e).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(e).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(e).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(e).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(e).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(e).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(e).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(e).uuid), this.attenuationDistance !== void 0 && this.attenuationDistance !== Infinity && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.shadowSide !== null && (n.shadowSide = this.shadowSide), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), this.blending !== 1 && (n.blending = this.blending), this.side !== 0 && (n.side = this.side), this.vertexColors === !0 && (n.vertexColors = !0), this.opacity < 1 && (n.opacity = this.opacity), this.transparent === !0 && (n.transparent = !0), this.blendSrc !== 204 && (n.blendSrc = this.blendSrc), this.blendDst !== 205 && (n.blendDst = this.blendDst), this.blendEquation !== 100 && (n.blendEquation = this.blendEquation), this.blendSrcAlpha !== null && (n.blendSrcAlpha = this.blendSrcAlpha), this.blendDstAlpha !== null && (n.blendDstAlpha = this.blendDstAlpha), this.blendEquationAlpha !== null && (n.blendEquationAlpha = this.blendEquationAlpha), this.blendColor && this.blendColor.isColor && (n.blendColor = this.blendColor.getHex()), this.blendAlpha !== 0 && (n.blendAlpha = this.blendAlpha), this.depthFunc !== 3 && (n.depthFunc = this.depthFunc), this.depthTest === !1 && (n.depthTest = this.depthTest), this.depthWrite === !1 && (n.depthWrite = this.depthWrite), this.colorWrite === !1 && (n.colorWrite = this.colorWrite), this.stencilWriteMask !== 255 && (n.stencilWriteMask = this.stencilWriteMask), this.stencilFunc !== 519 && (n.stencilFunc = this.stencilFunc), this.stencilRef !== 0 && (n.stencilRef = this.stencilRef), this.stencilFuncMask !== 255 && (n.stencilFuncMask = this.stencilFuncMask), this.stencilFail !== 7680 && (n.stencilFail = this.stencilFail), this.stencilZFail !== 7680 && (n.stencilZFail = this.stencilZFail), this.stencilZPass !== 7680 && (n.stencilZPass = this.stencilZPass), this.stencilWrite === !0 && (n.stencilWrite = this.stencilWrite), this.rotation !== void 0 && this.rotation !== 0 && (n.rotation = this.rotation), this.polygonOffset === !0 && (n.polygonOffset = !0), this.polygonOffsetFactor !== 0 && (n.polygonOffsetFactor = this.polygonOffsetFactor), this.polygonOffsetUnits !== 0 && (n.polygonOffsetUnits = this.polygonOffsetUnits), this.linewidth !== void 0 && this.linewidth !== 1 && (n.linewidth = this.linewidth), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.dithering === !0 && (n.dithering = !0), this.alphaTest > 0 && (n.alphaTest = this.alphaTest), this.alphaHash === !0 && (n.alphaHash = !0), this.alphaToCoverage === !0 && (n.alphaToCoverage = !0), this.premultipliedAlpha === !0 && (n.premultipliedAlpha = !0), this.forceSinglePass === !0 && (n.forceSinglePass = !0), this.wireframe === !0 && (n.wireframe = !0), this.wireframeLinewidth > 1 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== "round" && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== "round" && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading === !0 && (n.flatShading = !0), this.visible === !1 && (n.visible = !1), this.toneMapped === !1 && (n.toneMapped = !1), this.fog === !1 && (n.fog = !1), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
		function r(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
		if (t) {
			let t = r(e.textures), i = r(e.images);
			t.length > 0 && (n.textures = t), i.length > 0 && (n.images = i);
		}
		return n;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.name = e.name, this.blending = e.blending, this.side = e.side, this.vertexColors = e.vertexColors, this.opacity = e.opacity, this.transparent = e.transparent, this.blendSrc = e.blendSrc, this.blendDst = e.blendDst, this.blendEquation = e.blendEquation, this.blendSrcAlpha = e.blendSrcAlpha, this.blendDstAlpha = e.blendDstAlpha, this.blendEquationAlpha = e.blendEquationAlpha, this.blendColor.copy(e.blendColor), this.blendAlpha = e.blendAlpha, this.depthFunc = e.depthFunc, this.depthTest = e.depthTest, this.depthWrite = e.depthWrite, this.stencilWriteMask = e.stencilWriteMask, this.stencilFunc = e.stencilFunc, this.stencilRef = e.stencilRef, this.stencilFuncMask = e.stencilFuncMask, this.stencilFail = e.stencilFail, this.stencilZFail = e.stencilZFail, this.stencilZPass = e.stencilZPass, this.stencilWrite = e.stencilWrite;
		let t = e.clippingPlanes, n = null;
		if (t !== null) {
			let e = t.length;
			n = Array(e);
			for (let r = 0; r !== e; ++r) n[r] = t[r].clone();
		}
		return this.clippingPlanes = n, this.clipIntersection = e.clipIntersection, this.clipShadows = e.clipShadows, this.shadowSide = e.shadowSide, this.colorWrite = e.colorWrite, this.precision = e.precision, this.polygonOffset = e.polygonOffset, this.polygonOffsetFactor = e.polygonOffsetFactor, this.polygonOffsetUnits = e.polygonOffsetUnits, this.dithering = e.dithering, this.alphaTest = e.alphaTest, this.alphaHash = e.alphaHash, this.alphaToCoverage = e.alphaToCoverage, this.premultipliedAlpha = e.premultipliedAlpha, this.forceSinglePass = e.forceSinglePass, this.visible = e.visible, this.toneMapped = e.toneMapped, this.userData = JSON.parse(JSON.stringify(e.userData)), this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
}, sr = class extends or {
	constructor(e) {
		super(), this.isMeshBasicMaterial = !0, this.type = "MeshBasicMaterial", this.color = new j(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Sn(), this.combine = 0, this.reflectivity = 1, this.refractionRatio = .98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.specularMap = e.specularMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.combine = e.combine, this.reflectivity = e.reflectivity, this.refractionRatio = e.refractionRatio, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.fog = e.fog, this;
	}
}, cr = /*@__PURE__*/ lr();
function lr() {
	let e = /* @__PURE__ */ new ArrayBuffer(4), t = new Float32Array(e), n = new Uint32Array(e), r = /* @__PURE__ */ new Uint32Array(512), i = /* @__PURE__ */ new Uint32Array(512);
	for (let e = 0; e < 256; ++e) {
		let t = e - 127;
		t < -27 ? (r[e] = 0, r[e | 256] = 32768, i[e] = 24, i[e | 256] = 24) : t < -14 ? (r[e] = 1024 >> -t - 14, r[e | 256] = 1024 >> -t - 14 | 32768, i[e] = -t - 1, i[e | 256] = -t - 1) : t <= 15 ? (r[e] = t + 15 << 10, r[e | 256] = t + 15 << 10 | 32768, i[e] = 13, i[e | 256] = 13) : t < 128 ? (r[e] = 31744, r[e | 256] = 64512, i[e] = 24, i[e | 256] = 24) : (r[e] = 31744, r[e | 256] = 64512, i[e] = 13, i[e | 256] = 13);
	}
	let a = /* @__PURE__ */ new Uint32Array(2048), o = /* @__PURE__ */ new Uint32Array(64), s = /* @__PURE__ */ new Uint32Array(64);
	for (let e = 1; e < 1024; ++e) {
		let t = e << 13, n = 0;
		for (; !(t & 8388608);) t <<= 1, n -= 8388608;
		t &= -8388609, n += 947912704, a[e] = t | n;
	}
	for (let e = 1024; e < 2048; ++e) a[e] = 939524096 + (e - 1024 << 13);
	for (let e = 1; e < 31; ++e) o[e] = e << 23;
	o[31] = 1199570944, o[32] = 2147483648;
	for (let e = 33; e < 63; ++e) o[e] = 2147483648 + (e - 32 << 23);
	o[63] = 3347054592;
	for (let e = 1; e < 64; ++e) e !== 32 && (s[e] = 1024);
	return {
		floatView: t,
		uint32View: n,
		baseTable: r,
		shiftTable: i,
		mantissaTable: a,
		exponentTable: o,
		offsetTable: s
	};
}
function ur(e) {
	Math.abs(e) > 65504 && console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."), e = T(e, -65504, 65504), cr.floatView[0] = e;
	let t = cr.uint32View[0], n = t >> 23 & 511;
	return cr.baseTable[n] + ((t & 8388607) >> cr.shiftTable[n]);
}
function dr(e) {
	let t = e >> 10;
	return cr.uint32View[0] = cr.mantissaTable[cr.offsetTable[t] + (e & 1023)] + cr.exponentTable[t], cr.floatView[0];
}
var fr = /*@__PURE__*/ new O(), pr = /*@__PURE__*/ new D(), mr = 0, hr = class {
	constructor(e, t, n = !1) {
		if (Array.isArray(e)) throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");
		this.isBufferAttribute = !0, Object.defineProperty(this, "id", { value: mr++ }), this.name = "", this.array = e, this.itemSize = t, this.count = e === void 0 ? 0 : e.length / t, this.normalized = n, this.usage = Le, this.updateRanges = [], this.gpuType = f, this.version = 0;
	}
	onUploadCallback() {}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	setUsage(e) {
		return this.usage = e, this;
	}
	addUpdateRange(e, t) {
		this.updateRanges.push({
			start: e,
			count: t
		});
	}
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	copy(e) {
		return this.name = e.name, this.array = new e.array.constructor(e.array), this.itemSize = e.itemSize, this.count = e.count, this.normalized = e.normalized, this.usage = e.usage, this.gpuType = e.gpuType, this;
	}
	copyAt(e, t, n) {
		e *= this.itemSize, n *= t.itemSize;
		for (let r = 0, i = this.itemSize; r < i; r++) this.array[e + r] = t.array[n + r];
		return this;
	}
	copyArray(e) {
		return this.array.set(e), this;
	}
	applyMatrix3(e) {
		if (this.itemSize === 2) for (let t = 0, n = this.count; t < n; t++) pr.fromBufferAttribute(this, t), pr.applyMatrix3(e), this.setXY(t, pr.x, pr.y);
		else if (this.itemSize === 3) for (let t = 0, n = this.count; t < n; t++) fr.fromBufferAttribute(this, t), fr.applyMatrix3(e), this.setXYZ(t, fr.x, fr.y, fr.z);
		return this;
	}
	applyMatrix4(e) {
		for (let t = 0, n = this.count; t < n; t++) fr.fromBufferAttribute(this, t), fr.applyMatrix4(e), this.setXYZ(t, fr.x, fr.y, fr.z);
		return this;
	}
	applyNormalMatrix(e) {
		for (let t = 0, n = this.count; t < n; t++) fr.fromBufferAttribute(this, t), fr.applyNormalMatrix(e), this.setXYZ(t, fr.x, fr.y, fr.z);
		return this;
	}
	transformDirection(e) {
		for (let t = 0, n = this.count; t < n; t++) fr.fromBufferAttribute(this, t), fr.transformDirection(e), this.setXYZ(t, fr.x, fr.y, fr.z);
		return this;
	}
	set(e, t = 0) {
		return this.array.set(e, t), this;
	}
	getComponent(e, t) {
		let n = this.array[e * this.itemSize + t];
		return this.normalized && (n = ut(n, this.array)), n;
	}
	setComponent(e, t, n) {
		return this.normalized && (n = E(n, this.array)), this.array[e * this.itemSize + t] = n, this;
	}
	getX(e) {
		let t = this.array[e * this.itemSize];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setX(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize] = t, this;
	}
	getY(e) {
		let t = this.array[e * this.itemSize + 1];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setY(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 1] = t, this;
	}
	getZ(e) {
		let t = this.array[e * this.itemSize + 2];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setZ(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 2] = t, this;
	}
	getW(e) {
		let t = this.array[e * this.itemSize + 3];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setW(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 3] = t, this;
	}
	setXY(e, t, n) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this;
	}
	setXYZ(e, t, n, r) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = r, this;
	}
	setXYZW(e, t, n, r, i) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array), i = E(i, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = r, this.array[e + 3] = i, this;
	}
	onUpload(e) {
		return this.onUploadCallback = e, this;
	}
	clone() {
		return new this.constructor(this.array, this.itemSize).copy(this);
	}
	toJSON() {
		let e = {
			itemSize: this.itemSize,
			type: this.array.constructor.name,
			array: Array.from(this.array),
			normalized: this.normalized
		};
		return this.name !== "" && (e.name = this.name), this.usage !== 35044 && (e.usage = this.usage), e;
	}
}, gr = class extends hr {
	constructor(e, t, n) {
		super(new Uint16Array(e), t, n);
	}
}, _r = class extends hr {
	constructor(e, t, n) {
		super(new Uint32Array(e), t, n);
	}
}, vr = class extends hr {
	constructor(e, t, n) {
		super(new Uint16Array(e), t, n), this.isFloat16BufferAttribute = !0;
	}
	getX(e) {
		let t = dr(this.array[e * this.itemSize]);
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setX(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize] = ur(t), this;
	}
	getY(e) {
		let t = dr(this.array[e * this.itemSize + 1]);
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setY(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 1] = ur(t), this;
	}
	getZ(e) {
		let t = dr(this.array[e * this.itemSize + 2]);
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setZ(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 2] = ur(t), this;
	}
	getW(e) {
		let t = dr(this.array[e * this.itemSize + 3]);
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setW(e, t) {
		return this.normalized && (t = E(t, this.array)), this.array[e * this.itemSize + 3] = ur(t), this;
	}
	setXY(e, t, n) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array)), this.array[e + 0] = ur(t), this.array[e + 1] = ur(n), this;
	}
	setXYZ(e, t, n, r) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array)), this.array[e + 0] = ur(t), this.array[e + 1] = ur(n), this.array[e + 2] = ur(r), this;
	}
	setXYZW(e, t, n, r, i) {
		return e *= this.itemSize, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array), i = E(i, this.array)), this.array[e + 0] = ur(t), this.array[e + 1] = ur(n), this.array[e + 2] = ur(r), this.array[e + 3] = ur(i), this;
	}
}, yr = class extends hr {
	constructor(e, t, n) {
		super(new Float32Array(e), t, n);
	}
}, br = 0, xr = /*@__PURE__*/ new fn(), Sr = /*@__PURE__*/ new zn(), Cr = /*@__PURE__*/ new O(), wr = /*@__PURE__*/ new Rt(), Tr = /*@__PURE__*/ new Rt(), Er = /*@__PURE__*/ new O(), Dr = class e extends Be {
	constructor() {
		super(), this.isBufferGeometry = !0, Object.defineProperty(this, "id", { value: br++ }), this.uuid = Ge(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = !1, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = {
			start: 0,
			count: Infinity
		}, this.userData = {};
	}
	getIndex() {
		return this.index;
	}
	setIndex(e) {
		return this.index = Array.isArray(e) ? new (_t(e) ? _r : gr)(e, 1) : e, this;
	}
	setIndirect(e) {
		return this.indirect = e, this;
	}
	getIndirect() {
		return this.indirect;
	}
	getAttribute(e) {
		return this.attributes[e];
	}
	setAttribute(e, t) {
		return this.attributes[e] = t, this;
	}
	deleteAttribute(e) {
		return delete this.attributes[e], this;
	}
	hasAttribute(e) {
		return this.attributes[e] !== void 0;
	}
	addGroup(e, t, n = 0) {
		this.groups.push({
			start: e,
			count: t,
			materialIndex: n
		});
	}
	clearGroups() {
		this.groups = [];
	}
	setDrawRange(e, t) {
		this.drawRange.start = e, this.drawRange.count = t;
	}
	applyMatrix4(e) {
		let t = this.attributes.position;
		t !== void 0 && (t.applyMatrix4(e), t.needsUpdate = !0);
		let n = this.attributes.normal;
		if (n !== void 0) {
			let t = new ht().getNormalMatrix(e);
			n.applyNormalMatrix(t), n.needsUpdate = !0;
		}
		let r = this.attributes.tangent;
		return r !== void 0 && (r.transformDirection(e), r.needsUpdate = !0), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this;
	}
	applyQuaternion(e) {
		return xr.makeRotationFromQuaternion(e), this.applyMatrix4(xr), this;
	}
	rotateX(e) {
		return xr.makeRotationX(e), this.applyMatrix4(xr), this;
	}
	rotateY(e) {
		return xr.makeRotationY(e), this.applyMatrix4(xr), this;
	}
	rotateZ(e) {
		return xr.makeRotationZ(e), this.applyMatrix4(xr), this;
	}
	translate(e, t, n) {
		return xr.makeTranslation(e, t, n), this.applyMatrix4(xr), this;
	}
	scale(e, t, n) {
		return xr.makeScale(e, t, n), this.applyMatrix4(xr), this;
	}
	lookAt(e) {
		return Sr.lookAt(e), Sr.updateMatrix(), this.applyMatrix4(Sr.matrix), this;
	}
	center() {
		return this.computeBoundingBox(), this.boundingBox.getCenter(Cr).negate(), this.translate(Cr.x, Cr.y, Cr.z), this;
	}
	setFromPoints(e) {
		let t = this.getAttribute("position");
		if (t === void 0) {
			let t = [];
			for (let n = 0, r = e.length; n < r; n++) {
				let r = e[n];
				t.push(r.x, r.y, r.z || 0);
			}
			this.setAttribute("position", new yr(t, 3));
		} else {
			let n = Math.min(e.length, t.count);
			for (let r = 0; r < n; r++) {
				let n = e[r];
				t.setXYZ(r, n.x, n.y, n.z || 0);
			}
			e.length > t.count && console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), t.needsUpdate = !0;
		}
		return this;
	}
	computeBoundingBox() {
		this.boundingBox === null && (this.boundingBox = new Rt());
		let e = this.attributes.position, t = this.morphAttributes.position;
		if (e && e.isGLBufferAttribute) console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(new O(-Infinity, -Infinity, -Infinity), new O(Infinity, Infinity, Infinity));
		else {
			if (e !== void 0) {
				if (this.boundingBox.setFromBufferAttribute(e), t) for (let e = 0, n = t.length; e < n; e++) {
					let n = t[e];
					wr.setFromBufferAttribute(n), this.morphTargetsRelative ? (Er.addVectors(this.boundingBox.min, wr.min), this.boundingBox.expandByPoint(Er), Er.addVectors(this.boundingBox.max, wr.max), this.boundingBox.expandByPoint(Er)) : (this.boundingBox.expandByPoint(wr.min), this.boundingBox.expandByPoint(wr.max));
				}
			} else this.boundingBox.makeEmpty();
			(isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && console.error("THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The \"position\" attribute is likely to have NaN values.", this);
		}
	}
	computeBoundingSphere() {
		this.boundingSphere === null && (this.boundingSphere = new nn());
		let e = this.attributes.position, t = this.morphAttributes.position;
		if (e && e.isGLBufferAttribute) console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new O(), Infinity);
		else if (e) {
			let n = this.boundingSphere.center;
			if (wr.setFromBufferAttribute(e), t) for (let e = 0, n = t.length; e < n; e++) {
				let n = t[e];
				Tr.setFromBufferAttribute(n), this.morphTargetsRelative ? (Er.addVectors(wr.min, Tr.min), wr.expandByPoint(Er), Er.addVectors(wr.max, Tr.max), wr.expandByPoint(Er)) : (wr.expandByPoint(Tr.min), wr.expandByPoint(Tr.max));
			}
			wr.getCenter(n);
			let r = 0;
			for (let t = 0, i = e.count; t < i; t++) Er.fromBufferAttribute(e, t), r = Math.max(r, n.distanceToSquared(Er));
			if (t) for (let i = 0, a = t.length; i < a; i++) {
				let a = t[i], o = this.morphTargetsRelative;
				for (let t = 0, i = a.count; t < i; t++) Er.fromBufferAttribute(a, t), o && (Cr.fromBufferAttribute(e, t), Er.add(Cr)), r = Math.max(r, n.distanceToSquared(Er));
			}
			this.boundingSphere.radius = Math.sqrt(r), isNaN(this.boundingSphere.radius) && console.error("THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The \"position\" attribute is likely to have NaN values.", this);
		}
	}
	computeTangents() {
		let e = this.index, t = this.attributes;
		if (e === null || t.position === void 0 || t.normal === void 0 || t.uv === void 0) {
			console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
			return;
		}
		let n = t.position, r = t.normal, i = t.uv;
		this.hasAttribute("tangent") === !1 && this.setAttribute("tangent", new hr(new Float32Array(4 * n.count), 4));
		let a = this.getAttribute("tangent"), o = [], s = [];
		for (let e = 0; e < n.count; e++) o[e] = new O(), s[e] = new O();
		let c = new O(), l = new O(), u = new O(), d = new D(), f = new D(), p = new D(), m = new O(), h = new O();
		function g(e, t, r) {
			c.fromBufferAttribute(n, e), l.fromBufferAttribute(n, t), u.fromBufferAttribute(n, r), d.fromBufferAttribute(i, e), f.fromBufferAttribute(i, t), p.fromBufferAttribute(i, r), l.sub(c), u.sub(c), f.sub(d), p.sub(d);
			let a = 1 / (f.x * p.y - p.x * f.y);
			isFinite(a) && (m.copy(l).multiplyScalar(p.y).addScaledVector(u, -f.y).multiplyScalar(a), h.copy(u).multiplyScalar(f.x).addScaledVector(l, -p.x).multiplyScalar(a), o[e].add(m), o[t].add(m), o[r].add(m), s[e].add(h), s[t].add(h), s[r].add(h));
		}
		let _ = this.groups;
		_.length === 0 && (_ = [{
			start: 0,
			count: e.count
		}]);
		for (let t = 0, n = _.length; t < n; ++t) {
			let n = _[t], r = n.start, i = n.count;
			for (let t = r, n = r + i; t < n; t += 3) g(e.getX(t + 0), e.getX(t + 1), e.getX(t + 2));
		}
		let v = new O(), y = new O(), b = new O(), x = new O();
		function S(e) {
			b.fromBufferAttribute(r, e), x.copy(b);
			let t = o[e];
			v.copy(t), v.sub(b.multiplyScalar(b.dot(t))).normalize(), y.crossVectors(x, t);
			let n = y.dot(s[e]) < 0 ? -1 : 1;
			a.setXYZW(e, v.x, v.y, v.z, n);
		}
		for (let t = 0, n = _.length; t < n; ++t) {
			let n = _[t], r = n.start, i = n.count;
			for (let t = r, n = r + i; t < n; t += 3) S(e.getX(t + 0)), S(e.getX(t + 1)), S(e.getX(t + 2));
		}
	}
	computeVertexNormals() {
		let e = this.index, t = this.getAttribute("position");
		if (t !== void 0) {
			let n = this.getAttribute("normal");
			if (n === void 0) n = new hr(new Float32Array(t.count * 3), 3), this.setAttribute("normal", n);
			else for (let e = 0, t = n.count; e < t; e++) n.setXYZ(e, 0, 0, 0);
			let r = new O(), i = new O(), a = new O(), o = new O(), s = new O(), c = new O(), l = new O(), u = new O();
			if (e) for (let d = 0, f = e.count; d < f; d += 3) {
				let f = e.getX(d + 0), p = e.getX(d + 1), m = e.getX(d + 2);
				r.fromBufferAttribute(t, f), i.fromBufferAttribute(t, p), a.fromBufferAttribute(t, m), l.subVectors(a, i), u.subVectors(r, i), l.cross(u), o.fromBufferAttribute(n, f), s.fromBufferAttribute(n, p), c.fromBufferAttribute(n, m), o.add(l), s.add(l), c.add(l), n.setXYZ(f, o.x, o.y, o.z), n.setXYZ(p, s.x, s.y, s.z), n.setXYZ(m, c.x, c.y, c.z);
			}
			else for (let e = 0, o = t.count; e < o; e += 3) r.fromBufferAttribute(t, e + 0), i.fromBufferAttribute(t, e + 1), a.fromBufferAttribute(t, e + 2), l.subVectors(a, i), u.subVectors(r, i), l.cross(u), n.setXYZ(e + 0, l.x, l.y, l.z), n.setXYZ(e + 1, l.x, l.y, l.z), n.setXYZ(e + 2, l.x, l.y, l.z);
			this.normalizeNormals(), n.needsUpdate = !0;
		}
	}
	normalizeNormals() {
		let e = this.attributes.normal;
		for (let t = 0, n = e.count; t < n; t++) Er.fromBufferAttribute(e, t), Er.normalize(), e.setXYZ(t, Er.x, Er.y, Er.z);
	}
	toNonIndexed() {
		function t(e, t) {
			let n = e.array, r = e.itemSize, i = e.normalized, a = new n.constructor(t.length * r), o = 0, s = 0;
			for (let i = 0, c = t.length; i < c; i++) {
				o = e.isInterleavedBufferAttribute ? t[i] * e.data.stride + e.offset : t[i] * r;
				for (let e = 0; e < r; e++) a[s++] = n[o++];
			}
			return new hr(a, r, i);
		}
		if (this.index === null) return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
		let n = new e(), r = this.index.array, i = this.attributes;
		for (let e in i) {
			let a = i[e], o = t(a, r);
			n.setAttribute(e, o);
		}
		let a = this.morphAttributes;
		for (let e in a) {
			let i = [], o = a[e];
			for (let e = 0, n = o.length; e < n; e++) {
				let n = o[e], a = t(n, r);
				i.push(a);
			}
			n.morphAttributes[e] = i;
		}
		n.morphTargetsRelative = this.morphTargetsRelative;
		let o = this.groups;
		for (let e = 0, t = o.length; e < t; e++) {
			let t = o[e];
			n.addGroup(t.start, t.count, t.materialIndex);
		}
		return n;
	}
	toJSON() {
		let e = { metadata: {
			version: 4.7,
			type: "BufferGeometry",
			generator: "BufferGeometry.toJSON"
		} };
		if (e.uuid = this.uuid, e.type = this.type, this.name !== "" && (e.name = this.name), Object.keys(this.userData).length > 0 && (e.userData = this.userData), this.parameters !== void 0) {
			let t = this.parameters;
			for (let n in t) t[n] !== void 0 && (e[n] = t[n]);
			return e;
		}
		e.data = { attributes: {} };
		let t = this.index;
		t !== null && (e.data.index = {
			type: t.array.constructor.name,
			array: Array.prototype.slice.call(t.array)
		});
		let n = this.attributes;
		for (let t in n) {
			let r = n[t];
			e.data.attributes[t] = r.toJSON(e.data);
		}
		let r = {}, i = !1;
		for (let t in this.morphAttributes) {
			let n = this.morphAttributes[t], a = [];
			for (let t = 0, r = n.length; t < r; t++) {
				let r = n[t];
				a.push(r.toJSON(e.data));
			}
			a.length > 0 && (r[t] = a, i = !0);
		}
		i && (e.data.morphAttributes = r, e.data.morphTargetsRelative = this.morphTargetsRelative);
		let a = this.groups;
		a.length > 0 && (e.data.groups = JSON.parse(JSON.stringify(a)));
		let o = this.boundingSphere;
		return o !== null && (e.data.boundingSphere = o.toJSON()), e;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	copy(e) {
		this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
		let t = {};
		this.name = e.name;
		let n = e.index;
		n !== null && this.setIndex(n.clone());
		let r = e.attributes;
		for (let e in r) {
			let n = r[e];
			this.setAttribute(e, n.clone(t));
		}
		let i = e.morphAttributes;
		for (let e in i) {
			let n = [], r = i[e];
			for (let e = 0, i = r.length; e < i; e++) n.push(r[e].clone(t));
			this.morphAttributes[e] = n;
		}
		this.morphTargetsRelative = e.morphTargetsRelative;
		let a = e.groups;
		for (let e = 0, t = a.length; e < t; e++) {
			let t = a[e];
			this.addGroup(t.start, t.count, t.materialIndex);
		}
		let o = e.boundingBox;
		o !== null && (this.boundingBox = o.clone());
		let s = e.boundingSphere;
		return s !== null && (this.boundingSphere = s.clone()), this.drawRange.start = e.drawRange.start, this.drawRange.count = e.drawRange.count, this.userData = e.userData, this;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
}, Or = /*@__PURE__*/ new fn(), kr = /*@__PURE__*/ new dn(), Ar = /*@__PURE__*/ new nn(), jr = /*@__PURE__*/ new O(), Mr = /*@__PURE__*/ new O(), Nr = /*@__PURE__*/ new O(), Pr = /*@__PURE__*/ new O(), Fr = /*@__PURE__*/ new O(), Ir = /*@__PURE__*/ new O(), Lr = /*@__PURE__*/ new O(), Rr = /*@__PURE__*/ new O(), zr = class extends zn {
	constructor(e = new Dr(), t = new sr()) {
		super(), this.isMesh = !0, this.type = "Mesh", this.geometry = e, this.material = t, this.morphTargetDictionary = void 0, this.morphTargetInfluences = void 0, this.count = 1, this.updateMorphTargets();
	}
	copy(e, t) {
		return super.copy(e, t), e.morphTargetInfluences !== void 0 && (this.morphTargetInfluences = e.morphTargetInfluences.slice()), e.morphTargetDictionary !== void 0 && (this.morphTargetDictionary = Object.assign({}, e.morphTargetDictionary)), this.material = Array.isArray(e.material) ? e.material.slice() : e.material, this.geometry = e.geometry, this;
	}
	updateMorphTargets() {
		let e = this.geometry.morphAttributes, t = Object.keys(e);
		if (t.length > 0) {
			let n = e[t[0]];
			if (n !== void 0) {
				this.morphTargetInfluences = [], this.morphTargetDictionary = {};
				for (let e = 0, t = n.length; e < t; e++) {
					let t = n[e].name || String(e);
					this.morphTargetInfluences.push(0), this.morphTargetDictionary[t] = e;
				}
			}
		}
	}
	getVertexPosition(e, t) {
		let n = this.geometry, r = n.attributes.position, i = n.morphAttributes.position, a = n.morphTargetsRelative;
		t.fromBufferAttribute(r, e);
		let o = this.morphTargetInfluences;
		if (i && o) {
			Ir.set(0, 0, 0);
			for (let n = 0, r = i.length; n < r; n++) {
				let r = o[n], s = i[n];
				r !== 0 && (Fr.fromBufferAttribute(s, e), a ? Ir.addScaledVector(Fr, r) : Ir.addScaledVector(Fr.sub(t), r));
			}
			t.add(Ir);
		}
		return t;
	}
	raycast(e, t) {
		let n = this.geometry, r = this.material, i = this.matrixWorld;
		r !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), Ar.copy(n.boundingSphere), Ar.applyMatrix4(i), kr.copy(e.ray).recast(e.near), Ar.containsPoint(kr.origin) === !1 && (kr.intersectSphere(Ar, jr) === null || kr.origin.distanceToSquared(jr) > (e.far - e.near) ** 2) || (Or.copy(i).invert(), kr.copy(e.ray).applyMatrix4(Or), (n.boundingBox === null || kr.intersectsBox(n.boundingBox) !== !1) && this._computeIntersections(e, t, kr)));
	}
	_computeIntersections(e, t, n) {
		let r, i = this.geometry, a = this.material, o = i.index, s = i.attributes.position, c = i.attributes.uv, l = i.attributes.uv1, u = i.attributes.normal, d = i.groups, f = i.drawRange;
		if (o !== null) {
			if (Array.isArray(a)) for (let i = 0, s = d.length; i < s; i++) {
				let s = d[i], p = a[s.materialIndex], m = Math.max(s.start, f.start), h = Math.min(o.count, Math.min(s.start + s.count, f.start + f.count));
				for (let i = m, a = h; i < a; i += 3) {
					let a = o.getX(i), d = o.getX(i + 1), f = o.getX(i + 2);
					r = Vr(this, p, e, n, c, l, u, a, d, f), r && (r.faceIndex = Math.floor(i / 3), r.face.materialIndex = s.materialIndex, t.push(r));
				}
			}
			else {
				let i = Math.max(0, f.start), s = Math.min(o.count, f.start + f.count);
				for (let d = i, f = s; d < f; d += 3) {
					let i = o.getX(d), s = o.getX(d + 1), f = o.getX(d + 2);
					r = Vr(this, a, e, n, c, l, u, i, s, f), r && (r.faceIndex = Math.floor(d / 3), t.push(r));
				}
			}
		} else if (s !== void 0) {
			if (Array.isArray(a)) for (let i = 0, o = d.length; i < o; i++) {
				let o = d[i], p = a[o.materialIndex], m = Math.max(o.start, f.start), h = Math.min(s.count, Math.min(o.start + o.count, f.start + f.count));
				for (let i = m, a = h; i < a; i += 3) {
					let a = i, s = i + 1, d = i + 2;
					r = Vr(this, p, e, n, c, l, u, a, s, d), r && (r.faceIndex = Math.floor(i / 3), r.face.materialIndex = o.materialIndex, t.push(r));
				}
			}
			else {
				let i = Math.max(0, f.start), o = Math.min(s.count, f.start + f.count);
				for (let s = i, d = o; s < d; s += 3) {
					let i = s, o = s + 1, d = s + 2;
					r = Vr(this, a, e, n, c, l, u, i, o, d), r && (r.faceIndex = Math.floor(s / 3), t.push(r));
				}
			}
		}
	}
};
function Br(e, t, n, r, i, a, o, s) {
	let c;
	if (c = t.side === 1 ? r.intersectTriangle(o, a, i, !0, s) : r.intersectTriangle(i, a, o, t.side === 0, s), c === null) return null;
	Rr.copy(s), Rr.applyMatrix4(e.matrixWorld);
	let l = n.ray.origin.distanceTo(Rr);
	return l < n.near || l > n.far ? null : {
		distance: l,
		point: Rr.clone(),
		object: e
	};
}
function Vr(e, t, n, r, i, a, o, s, c, l) {
	e.getVertexPosition(s, Mr), e.getVertexPosition(c, Nr), e.getVertexPosition(l, Pr);
	let u = Br(e, t, n, r, Mr, Nr, Pr, Lr);
	if (u) {
		let e = new O();
		$n.getBarycoord(Lr, Mr, Nr, Pr, e), i && (u.uv = $n.getInterpolatedAttribute(i, s, c, l, e, new D())), a && (u.uv1 = $n.getInterpolatedAttribute(a, s, c, l, e, new D())), o && (u.normal = $n.getInterpolatedAttribute(o, s, c, l, e, new O()), u.normal.dot(r.direction) > 0 && u.normal.multiplyScalar(-1));
		let t = {
			a: s,
			b: c,
			c: l,
			normal: new O(),
			materialIndex: 0
		};
		$n.getNormal(Mr, Nr, Pr, t.normal), u.face = t, u.barycoord = e;
	}
	return u;
}
var Hr = class e extends Dr {
	constructor(e = 1, t = 1, n = 1, r = 1, i = 1, a = 1) {
		super(), this.type = "BoxGeometry", this.parameters = {
			width: e,
			height: t,
			depth: n,
			widthSegments: r,
			heightSegments: i,
			depthSegments: a
		};
		let o = this;
		r = Math.floor(r), i = Math.floor(i), a = Math.floor(a);
		let s = [], c = [], l = [], u = [], d = 0, f = 0;
		p("z", "y", "x", -1, -1, n, t, e, a, i, 0), p("z", "y", "x", 1, -1, n, t, -e, a, i, 1), p("x", "z", "y", 1, 1, e, n, t, r, a, 2), p("x", "z", "y", 1, -1, e, n, -t, r, a, 3), p("x", "y", "z", 1, -1, e, t, n, r, i, 4), p("x", "y", "z", -1, -1, e, t, -n, r, i, 5), this.setIndex(s), this.setAttribute("position", new yr(c, 3)), this.setAttribute("normal", new yr(l, 3)), this.setAttribute("uv", new yr(u, 2));
		function p(e, t, n, r, i, a, p, m, h, g, _) {
			let v = a / h, y = p / g, b = a / 2, x = p / 2, S = m / 2, C = h + 1, ee = g + 1, te = 0, ne = 0, re = new O();
			for (let a = 0; a < ee; a++) {
				let o = a * y - x;
				for (let s = 0; s < C; s++) re[e] = (s * v - b) * r, re[t] = o * i, re[n] = S, c.push(re.x, re.y, re.z), re[e] = 0, re[t] = 0, re[n] = m > 0 ? 1 : -1, l.push(re.x, re.y, re.z), u.push(s / h), u.push(1 - a / g), te += 1;
			}
			for (let e = 0; e < g; e++) for (let t = 0; t < h; t++) {
				let n = d + t + C * e, r = d + t + C * (e + 1), i = d + (t + 1) + C * (e + 1), a = d + (t + 1) + C * e;
				s.push(n, r, a), s.push(r, i, a), ne += 6;
			}
			o.addGroup(f, ne, _), f += ne, d += te;
		}
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
	}
};
function Ur(e) {
	let t = {};
	for (let n in e) {
		t[n] = {};
		for (let r in e[n]) {
			let i = e[n][r];
			i && (i.isColor || i.isMatrix3 || i.isMatrix4 || i.isVector2 || i.isVector3 || i.isVector4 || i.isTexture || i.isQuaternion) ? i.isRenderTargetTexture ? (console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), t[n][r] = null) : t[n][r] = i.clone() : Array.isArray(i) ? t[n][r] = i.slice() : t[n][r] = i;
		}
	}
	return t;
}
function Wr(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) t.push(e[n].clone());
	return t;
}
var Gr = "void main() {\n	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}", Kr = "void main() {\n	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );\n}", qr = class extends or {
	constructor(e) {
		super(), this.isShaderMaterial = !0, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = Gr, this.fragmentShader = Kr, this.linewidth = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.fog = !1, this.lights = !1, this.clipping = !1, this.forceSinglePass = !0, this.extensions = {
			clipCullDistance: !1,
			multiDraw: !1
		}, this.defaultAttributeValues = {
			color: [
				1,
				1,
				1
			],
			uv: [0, 0],
			uv1: [0, 0]
		}, this.index0AttributeName = void 0, this.uniformsNeedUpdate = !1, this.glslVersion = null, e !== void 0 && this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.fragmentShader = e.fragmentShader, this.vertexShader = e.vertexShader, this.uniforms = Ur(e.uniforms), this.uniformsGroups = Wr(e.uniformsGroups), this.defines = Object.assign({}, e.defines), this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.fog = e.fog, this.lights = e.lights, this.clipping = e.clipping, this.extensions = Object.assign({}, e.extensions), this.glslVersion = e.glslVersion, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		t.glslVersion = this.glslVersion, t.uniforms = {};
		for (let n in this.uniforms) {
			let r = this.uniforms[n].value;
			r && r.isTexture ? t.uniforms[n] = {
				type: "t",
				value: r.toJSON(e).uuid
			} : r && r.isColor ? t.uniforms[n] = {
				type: "c",
				value: r.getHex()
			} : r && r.isVector2 ? t.uniforms[n] = {
				type: "v2",
				value: r.toArray()
			} : r && r.isVector3 ? t.uniforms[n] = {
				type: "v3",
				value: r.toArray()
			} : r && r.isVector4 ? t.uniforms[n] = {
				type: "v4",
				value: r.toArray()
			} : r && r.isMatrix3 ? t.uniforms[n] = {
				type: "m3",
				value: r.toArray()
			} : r && r.isMatrix4 ? t.uniforms[n] = {
				type: "m4",
				value: r.toArray()
			} : t.uniforms[n] = { value: r };
		}
		Object.keys(this.defines).length > 0 && (t.defines = this.defines), t.vertexShader = this.vertexShader, t.fragmentShader = this.fragmentShader, t.lights = this.lights, t.clipping = this.clipping;
		let n = {};
		for (let e in this.extensions) this.extensions[e] === !0 && (n[e] = !0);
		return Object.keys(n).length > 0 && (t.extensions = n), t;
	}
}, Jr = class extends zn {
	constructor() {
		super(), this.isCamera = !0, this.type = "Camera", this.matrixWorldInverse = new fn(), this.projectionMatrix = new fn(), this.projectionMatrixInverse = new fn(), this.coordinateSystem = Re, this._reversedDepth = !1;
	}
	get reversedDepth() {
		return this._reversedDepth;
	}
	copy(e, t) {
		return super.copy(e, t), this.matrixWorldInverse.copy(e.matrixWorldInverse), this.projectionMatrix.copy(e.projectionMatrix), this.projectionMatrixInverse.copy(e.projectionMatrixInverse), this.coordinateSystem = e.coordinateSystem, this;
	}
	getWorldDirection(e) {
		return super.getWorldDirection(e).negate();
	}
	updateMatrixWorld(e) {
		super.updateMatrixWorld(e), this.matrixWorldInverse.copy(this.matrixWorld).invert();
	}
	updateWorldMatrix(e, t) {
		super.updateWorldMatrix(e, t), this.matrixWorldInverse.copy(this.matrixWorld).invert();
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, Yr = /*@__PURE__*/ new O(), Xr = /*@__PURE__*/ new D(), Zr = /*@__PURE__*/ new D(), Qr = class extends Jr {
	constructor(e = 50, t = 1, n = .1, r = 2e3) {
		super(), this.isPerspectiveCamera = !0, this.type = "PerspectiveCamera", this.fov = e, this.zoom = 1, this.near = n, this.far = r, this.focus = 10, this.aspect = t, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
	}
	copy(e, t) {
		return super.copy(e, t), this.fov = e.fov, this.zoom = e.zoom, this.near = e.near, this.far = e.far, this.focus = e.focus, this.aspect = e.aspect, this.view = e.view === null ? null : Object.assign({}, e.view), this.filmGauge = e.filmGauge, this.filmOffset = e.filmOffset, this;
	}
	setFocalLength(e) {
		let t = .5 * this.getFilmHeight() / e;
		this.fov = We * 2 * Math.atan(t), this.updateProjectionMatrix();
	}
	getFocalLength() {
		let e = Math.tan(Ue * .5 * this.fov);
		return .5 * this.getFilmHeight() / e;
	}
	getEffectiveFOV() {
		return We * 2 * Math.atan(Math.tan(Ue * .5 * this.fov) / this.zoom);
	}
	getFilmWidth() {
		return this.filmGauge * Math.min(this.aspect, 1);
	}
	getFilmHeight() {
		return this.filmGauge / Math.max(this.aspect, 1);
	}
	getViewBounds(e, t, n) {
		Yr.set(-1, -1, .5).applyMatrix4(this.projectionMatrixInverse), t.set(Yr.x, Yr.y).multiplyScalar(-e / Yr.z), Yr.set(1, 1, .5).applyMatrix4(this.projectionMatrixInverse), n.set(Yr.x, Yr.y).multiplyScalar(-e / Yr.z);
	}
	getViewSize(e, t) {
		return this.getViewBounds(e, Xr, Zr), t.subVectors(Zr, Xr);
	}
	setViewOffset(e, t, n, r, i, a) {
		this.aspect = e / t, this.view === null && (this.view = {
			enabled: !0,
			fullWidth: 1,
			fullHeight: 1,
			offsetX: 0,
			offsetY: 0,
			width: 1,
			height: 1
		}), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = r, this.view.width = i, this.view.height = a, this.updateProjectionMatrix();
	}
	clearViewOffset() {
		this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
	}
	updateProjectionMatrix() {
		let e = this.near, t = e * Math.tan(Ue * .5 * this.fov) / this.zoom, n = 2 * t, r = this.aspect * n, i = -.5 * r, a = this.view;
		if (this.view !== null && this.view.enabled) {
			let e = a.fullWidth, o = a.fullHeight;
			i += a.offsetX * r / e, t -= a.offsetY * n / o, r *= a.width / e, n *= a.height / o;
		}
		let o = this.filmOffset;
		o !== 0 && (i += e * o / this.getFilmWidth()), this.projectionMatrix.makePerspective(i, i + r, t, t - n, e, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.fov = this.fov, t.object.zoom = this.zoom, t.object.near = this.near, t.object.far = this.far, t.object.focus = this.focus, t.object.aspect = this.aspect, this.view !== null && (t.object.view = Object.assign({}, this.view)), t.object.filmGauge = this.filmGauge, t.object.filmOffset = this.filmOffset, t;
	}
}, $r = -90, ei = 1, ti = class extends zn {
	constructor(e, t, n) {
		super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
		let r = new Qr($r, ei, e, t);
		r.layers = this.layers, this.add(r);
		let i = new Qr($r, ei, e, t);
		i.layers = this.layers, this.add(i);
		let a = new Qr($r, ei, e, t);
		a.layers = this.layers, this.add(a);
		let o = new Qr($r, ei, e, t);
		o.layers = this.layers, this.add(o);
		let s = new Qr($r, ei, e, t);
		s.layers = this.layers, this.add(s);
		let c = new Qr($r, ei, e, t);
		c.layers = this.layers, this.add(c);
	}
	updateCoordinateSystem() {
		let e = this.coordinateSystem, t = this.children.concat(), [n, r, i, a, o, s] = t;
		for (let e of t) this.remove(e);
		if (e === 2e3) n.up.set(0, 1, 0), n.lookAt(1, 0, 0), r.up.set(0, 1, 0), r.lookAt(-1, 0, 0), i.up.set(0, 0, -1), i.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), s.up.set(0, 1, 0), s.lookAt(0, 0, -1);
		else if (e === 2001) n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), r.up.set(0, -1, 0), r.lookAt(1, 0, 0), i.up.set(0, 0, 1), i.lookAt(0, 1, 0), a.up.set(0, 0, -1), a.lookAt(0, -1, 0), o.up.set(0, -1, 0), o.lookAt(0, 0, 1), s.up.set(0, -1, 0), s.lookAt(0, 0, -1);
		else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + e);
		for (let e of t) this.add(e), e.updateMatrixWorld();
	}
	update(e, t) {
		this.parent === null && this.updateMatrixWorld();
		let { renderTarget: n, activeMipmapLevel: r } = this;
		this.coordinateSystem !== e.coordinateSystem && (this.coordinateSystem = e.coordinateSystem, this.updateCoordinateSystem());
		let [i, a, o, s, c, l] = this.children, u = e.getRenderTarget(), d = e.getActiveCubeFace(), f = e.getActiveMipmapLevel(), p = e.xr.enabled;
		e.xr.enabled = !1;
		let m = n.texture.generateMipmaps;
		n.texture.generateMipmaps = !1, e.setRenderTarget(n, 0, r), e.render(t, i), e.setRenderTarget(n, 1, r), e.render(t, a), e.setRenderTarget(n, 2, r), e.render(t, o), e.setRenderTarget(n, 3, r), e.render(t, s), e.setRenderTarget(n, 4, r), e.render(t, c), n.texture.generateMipmaps = m, e.setRenderTarget(n, 5, r), e.render(t, l), e.setRenderTarget(u, d, f), e.xr.enabled = p, n.texture.needsPMREMUpdate = !0;
	}
}, ni = class extends Pt {
	constructor(e = [], t = 301, n, r, i, a, o, s, c, l) {
		super(e, t, n, r, i, a, o, s, c, l), this.isCubeTexture = !0, this.flipY = !1;
	}
	get images() {
		return this.image;
	}
	set images(e) {
		this.image = e;
	}
}, ri = class extends It {
	constructor(e = 1, t = {}) {
		super(e, e, t), this.isWebGLCubeRenderTarget = !0;
		let n = {
			width: e,
			height: e,
			depth: 1
		}, r = [
			n,
			n,
			n,
			n,
			n,
			n
		];
		this.texture = new ni(r), this._setTextureOptions(t), this.texture.isRenderTargetTexture = !0;
	}
	fromEquirectangularTexture(e, t) {
		this.texture.type = t.type, this.texture.colorSpace = t.colorSpace, this.texture.generateMipmaps = t.generateMipmaps, this.texture.minFilter = t.minFilter, this.texture.magFilter = t.magFilter;
		let n = {
			uniforms: { tEquirect: { value: null } },
			vertexShader: "\n\n				varying vec3 vWorldDirection;\n\n				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {\n\n					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );\n\n				}\n\n				void main() {\n\n					vWorldDirection = transformDirection( position, modelMatrix );\n\n					#include <begin_vertex>\n					#include <project_vertex>\n\n				}\n			",
			fragmentShader: "\n\n				uniform sampler2D tEquirect;\n\n				varying vec3 vWorldDirection;\n\n				#include <common>\n\n				void main() {\n\n					vec3 direction = normalize( vWorldDirection );\n\n					vec2 sampleUV = equirectUv( direction );\n\n					gl_FragColor = texture2D( tEquirect, sampleUV );\n\n				}\n			"
		}, r = new Hr(5, 5, 5), a = new qr({
			name: "CubemapFromEquirect",
			uniforms: Ur(n.uniforms),
			vertexShader: n.vertexShader,
			fragmentShader: n.fragmentShader,
			side: 1,
			blending: 0
		});
		a.uniforms.tEquirect.value = t;
		let o = new zr(r, a), s = t.minFilter;
		return t.minFilter === 1008 && (t.minFilter = i), new ti(1, 10, this).update(e, o), t.minFilter = s, o.geometry.dispose(), o.material.dispose(), this;
	}
	clear(e, t = !0, n = !0, r = !0) {
		let i = e.getRenderTarget();
		for (let i = 0; i < 6; i++) e.setRenderTarget(this, i), e.clear(t, n, r);
		e.setRenderTarget(i);
	}
}, ii = class extends zn {
	constructor() {
		super(), this.isGroup = !0, this.type = "Group";
	}
}, ai = { type: "move" }, oi = class {
	constructor() {
		this._targetRay = null, this._grip = null, this._hand = null;
	}
	getHandSpace() {
		return this._hand === null && (this._hand = new ii(), this._hand.matrixAutoUpdate = !1, this._hand.visible = !1, this._hand.joints = {}, this._hand.inputState = { pinching: !1 }), this._hand;
	}
	getTargetRaySpace() {
		return this._targetRay === null && (this._targetRay = new ii(), this._targetRay.matrixAutoUpdate = !1, this._targetRay.visible = !1, this._targetRay.hasLinearVelocity = !1, this._targetRay.linearVelocity = new O(), this._targetRay.hasAngularVelocity = !1, this._targetRay.angularVelocity = new O()), this._targetRay;
	}
	getGripSpace() {
		return this._grip === null && (this._grip = new ii(), this._grip.matrixAutoUpdate = !1, this._grip.visible = !1, this._grip.hasLinearVelocity = !1, this._grip.linearVelocity = new O(), this._grip.hasAngularVelocity = !1, this._grip.angularVelocity = new O()), this._grip;
	}
	dispatchEvent(e) {
		return this._targetRay !== null && this._targetRay.dispatchEvent(e), this._grip !== null && this._grip.dispatchEvent(e), this._hand !== null && this._hand.dispatchEvent(e), this;
	}
	connect(e) {
		if (e && e.hand) {
			let t = this._hand;
			if (t) for (let n of e.hand.values()) this._getHandJoint(t, n);
		}
		return this.dispatchEvent({
			type: "connected",
			data: e
		}), this;
	}
	disconnect(e) {
		return this.dispatchEvent({
			type: "disconnected",
			data: e
		}), this._targetRay !== null && (this._targetRay.visible = !1), this._grip !== null && (this._grip.visible = !1), this._hand !== null && (this._hand.visible = !1), this;
	}
	update(e, t, n) {
		let r = null, i = null, a = null, o = this._targetRay, s = this._grip, c = this._hand;
		if (e && t.session.visibilityState !== "visible-blurred") {
			if (c && e.hand) {
				a = !0;
				for (let r of e.hand.values()) {
					let e = t.getJointPose(r, n), i = this._getHandJoint(c, r);
					e !== null && (i.matrix.fromArray(e.transform.matrix), i.matrix.decompose(i.position, i.rotation, i.scale), i.matrixWorldNeedsUpdate = !0, i.jointRadius = e.radius), i.visible = e !== null;
				}
				let r = c.joints["index-finger-tip"], i = c.joints["thumb-tip"], o = r.position.distanceTo(i.position);
				c.inputState.pinching && o > .025 ? (c.inputState.pinching = !1, this.dispatchEvent({
					type: "pinchend",
					handedness: e.handedness,
					target: this
				})) : !c.inputState.pinching && o <= .015 && (c.inputState.pinching = !0, this.dispatchEvent({
					type: "pinchstart",
					handedness: e.handedness,
					target: this
				}));
			} else s !== null && e.gripSpace && (i = t.getPose(e.gripSpace, n), i !== null && (s.matrix.fromArray(i.transform.matrix), s.matrix.decompose(s.position, s.rotation, s.scale), s.matrixWorldNeedsUpdate = !0, i.linearVelocity ? (s.hasLinearVelocity = !0, s.linearVelocity.copy(i.linearVelocity)) : s.hasLinearVelocity = !1, i.angularVelocity ? (s.hasAngularVelocity = !0, s.angularVelocity.copy(i.angularVelocity)) : s.hasAngularVelocity = !1));
			o !== null && (r = t.getPose(e.targetRaySpace, n), r === null && i !== null && (r = i), r !== null && (o.matrix.fromArray(r.transform.matrix), o.matrix.decompose(o.position, o.rotation, o.scale), o.matrixWorldNeedsUpdate = !0, r.linearVelocity ? (o.hasLinearVelocity = !0, o.linearVelocity.copy(r.linearVelocity)) : o.hasLinearVelocity = !1, r.angularVelocity ? (o.hasAngularVelocity = !0, o.angularVelocity.copy(r.angularVelocity)) : o.hasAngularVelocity = !1, this.dispatchEvent(ai)));
		}
		return o !== null && (o.visible = r !== null), s !== null && (s.visible = i !== null), c !== null && (c.visible = a !== null), this;
	}
	_getHandJoint(e, t) {
		if (e.joints[t.jointName] === void 0) {
			let n = new ii();
			n.matrixAutoUpdate = !1, n.visible = !1, e.joints[t.jointName] = n, e.add(n);
		}
		return e.joints[t.jointName];
	}
}, si = class extends zn {
	constructor() {
		super(), this.isScene = !0, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new Sn(), this.environmentIntensity = 1, this.environmentRotation = new Sn(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
	copy(e, t) {
		return super.copy(e, t), e.background !== null && (this.background = e.background.clone()), e.environment !== null && (this.environment = e.environment.clone()), e.fog !== null && (this.fog = e.fog.clone()), this.backgroundBlurriness = e.backgroundBlurriness, this.backgroundIntensity = e.backgroundIntensity, this.backgroundRotation.copy(e.backgroundRotation), this.environmentIntensity = e.environmentIntensity, this.environmentRotation.copy(e.environmentRotation), e.overrideMaterial !== null && (this.overrideMaterial = e.overrideMaterial.clone()), this.matrixAutoUpdate = e.matrixAutoUpdate, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return this.fog !== null && (t.object.fog = this.fog.toJSON()), this.backgroundBlurriness > 0 && (t.object.backgroundBlurriness = this.backgroundBlurriness), this.backgroundIntensity !== 1 && (t.object.backgroundIntensity = this.backgroundIntensity), t.object.backgroundRotation = this.backgroundRotation.toArray(), this.environmentIntensity !== 1 && (t.object.environmentIntensity = this.environmentIntensity), t.object.environmentRotation = this.environmentRotation.toArray(), t;
	}
}, ci = class {
	constructor(e, t) {
		this.isInterleavedBuffer = !0, this.array = e, this.stride = t, this.count = e === void 0 ? 0 : e.length / t, this.usage = Le, this.updateRanges = [], this.version = 0, this.uuid = Ge();
	}
	onUploadCallback() {}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	setUsage(e) {
		return this.usage = e, this;
	}
	addUpdateRange(e, t) {
		this.updateRanges.push({
			start: e,
			count: t
		});
	}
	clearUpdateRanges() {
		this.updateRanges.length = 0;
	}
	copy(e) {
		return this.array = new e.array.constructor(e.array), this.count = e.count, this.stride = e.stride, this.usage = e.usage, this;
	}
	copyAt(e, t, n) {
		e *= this.stride, n *= t.stride;
		for (let r = 0, i = this.stride; r < i; r++) this.array[e + r] = t.array[n + r];
		return this;
	}
	set(e, t = 0) {
		return this.array.set(e, t), this;
	}
	clone(e) {
		e.arrayBuffers === void 0 && (e.arrayBuffers = {}), this.array.buffer._uuid === void 0 && (this.array.buffer._uuid = Ge()), e.arrayBuffers[this.array.buffer._uuid] === void 0 && (e.arrayBuffers[this.array.buffer._uuid] = this.array.slice(0).buffer);
		let t = new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]), n = new this.constructor(t, this.stride);
		return n.setUsage(this.usage), n;
	}
	onUpload(e) {
		return this.onUploadCallback = e, this;
	}
	toJSON(e) {
		return e.arrayBuffers === void 0 && (e.arrayBuffers = {}), this.array.buffer._uuid === void 0 && (this.array.buffer._uuid = Ge()), e.arrayBuffers[this.array.buffer._uuid] === void 0 && (e.arrayBuffers[this.array.buffer._uuid] = Array.from(new Uint32Array(this.array.buffer))), {
			uuid: this.uuid,
			buffer: this.array.buffer._uuid,
			type: this.array.constructor.name,
			stride: this.stride
		};
	}
}, li = /*@__PURE__*/ new O(), ui = class e {
	constructor(e, t, n, r = !1) {
		this.isInterleavedBufferAttribute = !0, this.name = "", this.data = e, this.itemSize = t, this.offset = n, this.normalized = r;
	}
	get count() {
		return this.data.count;
	}
	get array() {
		return this.data.array;
	}
	set needsUpdate(e) {
		this.data.needsUpdate = e;
	}
	applyMatrix4(e) {
		for (let t = 0, n = this.data.count; t < n; t++) li.fromBufferAttribute(this, t), li.applyMatrix4(e), this.setXYZ(t, li.x, li.y, li.z);
		return this;
	}
	applyNormalMatrix(e) {
		for (let t = 0, n = this.count; t < n; t++) li.fromBufferAttribute(this, t), li.applyNormalMatrix(e), this.setXYZ(t, li.x, li.y, li.z);
		return this;
	}
	transformDirection(e) {
		for (let t = 0, n = this.count; t < n; t++) li.fromBufferAttribute(this, t), li.transformDirection(e), this.setXYZ(t, li.x, li.y, li.z);
		return this;
	}
	getComponent(e, t) {
		let n = this.array[e * this.data.stride + this.offset + t];
		return this.normalized && (n = ut(n, this.array)), n;
	}
	setComponent(e, t, n) {
		return this.normalized && (n = E(n, this.array)), this.data.array[e * this.data.stride + this.offset + t] = n, this;
	}
	setX(e, t) {
		return this.normalized && (t = E(t, this.array)), this.data.array[e * this.data.stride + this.offset] = t, this;
	}
	setY(e, t) {
		return this.normalized && (t = E(t, this.array)), this.data.array[e * this.data.stride + this.offset + 1] = t, this;
	}
	setZ(e, t) {
		return this.normalized && (t = E(t, this.array)), this.data.array[e * this.data.stride + this.offset + 2] = t, this;
	}
	setW(e, t) {
		return this.normalized && (t = E(t, this.array)), this.data.array[e * this.data.stride + this.offset + 3] = t, this;
	}
	getX(e) {
		let t = this.data.array[e * this.data.stride + this.offset];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	getY(e) {
		let t = this.data.array[e * this.data.stride + this.offset + 1];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	getZ(e) {
		let t = this.data.array[e * this.data.stride + this.offset + 2];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	getW(e) {
		let t = this.data.array[e * this.data.stride + this.offset + 3];
		return this.normalized && (t = ut(t, this.array)), t;
	}
	setXY(e, t, n) {
		return e = e * this.data.stride + this.offset, this.normalized && (t = E(t, this.array), n = E(n, this.array)), this.data.array[e + 0] = t, this.data.array[e + 1] = n, this;
	}
	setXYZ(e, t, n, r) {
		return e = e * this.data.stride + this.offset, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array)), this.data.array[e + 0] = t, this.data.array[e + 1] = n, this.data.array[e + 2] = r, this;
	}
	setXYZW(e, t, n, r, i) {
		return e = e * this.data.stride + this.offset, this.normalized && (t = E(t, this.array), n = E(n, this.array), r = E(r, this.array), i = E(i, this.array)), this.data.array[e + 0] = t, this.data.array[e + 1] = n, this.data.array[e + 2] = r, this.data.array[e + 3] = i, this;
	}
	clone(t) {
		if (t === void 0) {
			console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");
			let e = [];
			for (let t = 0; t < this.count; t++) {
				let n = t * this.data.stride + this.offset;
				for (let t = 0; t < this.itemSize; t++) e.push(this.data.array[n + t]);
			}
			return new hr(new this.array.constructor(e), this.itemSize, this.normalized);
		}
		return t.interleavedBuffers === void 0 && (t.interleavedBuffers = {}), t.interleavedBuffers[this.data.uuid] === void 0 && (t.interleavedBuffers[this.data.uuid] = this.data.clone(t)), new e(t.interleavedBuffers[this.data.uuid], this.itemSize, this.offset, this.normalized);
	}
	toJSON(e) {
		if (e === void 0) {
			console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");
			let e = [];
			for (let t = 0; t < this.count; t++) {
				let n = t * this.data.stride + this.offset;
				for (let t = 0; t < this.itemSize; t++) e.push(this.data.array[n + t]);
			}
			return {
				itemSize: this.itemSize,
				type: this.array.constructor.name,
				array: e,
				normalized: this.normalized
			};
		}
		return e.interleavedBuffers === void 0 && (e.interleavedBuffers = {}), e.interleavedBuffers[this.data.uuid] === void 0 && (e.interleavedBuffers[this.data.uuid] = this.data.toJSON(e)), {
			isInterleavedBufferAttribute: !0,
			itemSize: this.itemSize,
			data: this.data.uuid,
			offset: this.offset,
			normalized: this.normalized
		};
	}
}, di = class extends or {
	constructor(e) {
		super(), this.isSpriteMaterial = !0, this.type = "SpriteMaterial", this.color = new j(16777215), this.map = null, this.alphaMap = null, this.rotation = 0, this.sizeAttenuation = !0, this.transparent = !0, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.alphaMap = e.alphaMap, this.rotation = e.rotation, this.sizeAttenuation = e.sizeAttenuation, this.fog = e.fog, this;
	}
}, fi = class extends Pt {
	constructor(e = null, t = 1, n = 1, i, a, o, s, c, l = r, u = r, d, f) {
		super(null, o, s, c, l, u, i, a, d, f), this.isDataTexture = !0, this.image = {
			data: e,
			width: t,
			height: n
		}, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
	}
}, pi = class extends hr {
	constructor(e, t, n, r = 1) {
		super(e, t, n), this.isInstancedBufferAttribute = !0, this.meshPerAttribute = r;
	}
	copy(e) {
		return super.copy(e), this.meshPerAttribute = e.meshPerAttribute, this;
	}
	toJSON() {
		let e = super.toJSON();
		return e.meshPerAttribute = this.meshPerAttribute, e.isInstancedBufferAttribute = !0, e;
	}
}, mi = /*@__PURE__*/ new fn(), hi = /*@__PURE__*/ new fn(), gi = [], _i = /*@__PURE__*/ new Rt(), vi = /*@__PURE__*/ new fn(), yi = /*@__PURE__*/ new zr(), bi = /*@__PURE__*/ new nn(), xi = class extends zr {
	constructor(e, t, n) {
		super(e, t), this.isInstancedMesh = !0, this.instanceMatrix = new pi(new Float32Array(n * 16), 16), this.instanceColor = null, this.morphTexture = null, this.count = n, this.boundingBox = null, this.boundingSphere = null;
		for (let e = 0; e < n; e++) this.setMatrixAt(e, vi);
	}
	computeBoundingBox() {
		let e = this.geometry, t = this.count;
		this.boundingBox === null && (this.boundingBox = new Rt()), e.boundingBox === null && e.computeBoundingBox(), this.boundingBox.makeEmpty();
		for (let n = 0; n < t; n++) this.getMatrixAt(n, mi), _i.copy(e.boundingBox).applyMatrix4(mi), this.boundingBox.union(_i);
	}
	computeBoundingSphere() {
		let e = this.geometry, t = this.count;
		this.boundingSphere === null && (this.boundingSphere = new nn()), e.boundingSphere === null && e.computeBoundingSphere(), this.boundingSphere.makeEmpty();
		for (let n = 0; n < t; n++) this.getMatrixAt(n, mi), bi.copy(e.boundingSphere).applyMatrix4(mi), this.boundingSphere.union(bi);
	}
	copy(e, t) {
		return super.copy(e, t), this.instanceMatrix.copy(e.instanceMatrix), e.morphTexture !== null && (this.morphTexture = e.morphTexture.clone()), e.instanceColor !== null && (this.instanceColor = e.instanceColor.clone()), this.count = e.count, e.boundingBox !== null && (this.boundingBox = e.boundingBox.clone()), e.boundingSphere !== null && (this.boundingSphere = e.boundingSphere.clone()), this;
	}
	getColorAt(e, t) {
		t.fromArray(this.instanceColor.array, e * 3);
	}
	getMatrixAt(e, t) {
		t.fromArray(this.instanceMatrix.array, e * 16);
	}
	getMorphAt(e, t) {
		let n = t.morphTargetInfluences, r = this.morphTexture.source.data.data, i = e * (n.length + 1) + 1;
		for (let e = 0; e < n.length; e++) n[e] = r[i + e];
	}
	raycast(e, t) {
		let n = this.matrixWorld, r = this.count;
		if (yi.geometry = this.geometry, yi.material = this.material, yi.material !== void 0 && (this.boundingSphere === null && this.computeBoundingSphere(), bi.copy(this.boundingSphere), bi.applyMatrix4(n), e.ray.intersectsSphere(bi) !== !1)) for (let i = 0; i < r; i++) {
			this.getMatrixAt(i, mi), hi.multiplyMatrices(n, mi), yi.matrixWorld = hi, yi.raycast(e, gi);
			for (let e = 0, n = gi.length; e < n; e++) {
				let n = gi[e];
				n.instanceId = i, n.object = this, t.push(n);
			}
			gi.length = 0;
		}
	}
	setColorAt(e, t) {
		this.instanceColor === null && (this.instanceColor = new pi(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3)), t.toArray(this.instanceColor.array, e * 3);
	}
	setMatrixAt(e, t) {
		t.toArray(this.instanceMatrix.array, e * 16);
	}
	setMorphAt(e, t) {
		let n = t.morphTargetInfluences, r = n.length + 1;
		this.morphTexture === null && (this.morphTexture = new fi(new Float32Array(r * this.count), r, this.count, x, f));
		let i = this.morphTexture.source.data.data, a = 0;
		for (let e = 0; e < n.length; e++) a += n[e];
		let o = this.geometry.morphTargetsRelative ? 1 : 1 - a, s = r * e;
		i[s] = o, i.set(n, s + 1);
	}
	updateMorphTargets() {}
	dispose() {
		this.dispatchEvent({ type: "dispose" }), this.morphTexture !== null && (this.morphTexture.dispose(), this.morphTexture = null);
	}
}, Si = /*@__PURE__*/ new O(), Ci = /*@__PURE__*/ new O(), wi = /*@__PURE__*/ new ht(), Ti = class {
	constructor(e = new O(1, 0, 0), t = 0) {
		this.isPlane = !0, this.normal = e, this.constant = t;
	}
	set(e, t) {
		return this.normal.copy(e), this.constant = t, this;
	}
	setComponents(e, t, n, r) {
		return this.normal.set(e, t, n), this.constant = r, this;
	}
	setFromNormalAndCoplanarPoint(e, t) {
		return this.normal.copy(e), this.constant = -t.dot(this.normal), this;
	}
	setFromCoplanarPoints(e, t, n) {
		let r = Si.subVectors(n, t).cross(Ci.subVectors(e, t)).normalize();
		return this.setFromNormalAndCoplanarPoint(r, e), this;
	}
	copy(e) {
		return this.normal.copy(e.normal), this.constant = e.constant, this;
	}
	normalize() {
		let e = 1 / this.normal.length();
		return this.normal.multiplyScalar(e), this.constant *= e, this;
	}
	negate() {
		return this.constant *= -1, this.normal.negate(), this;
	}
	distanceToPoint(e) {
		return this.normal.dot(e) + this.constant;
	}
	distanceToSphere(e) {
		return this.distanceToPoint(e.center) - e.radius;
	}
	projectPoint(e, t) {
		return t.copy(e).addScaledVector(this.normal, -this.distanceToPoint(e));
	}
	intersectLine(e, t) {
		let n = e.delta(Si), r = this.normal.dot(n);
		if (r === 0) return this.distanceToPoint(e.start) === 0 ? t.copy(e.start) : null;
		let i = -(e.start.dot(this.normal) + this.constant) / r;
		return i < 0 || i > 1 ? null : t.copy(e.start).addScaledVector(n, i);
	}
	intersectsLine(e) {
		let t = this.distanceToPoint(e.start), n = this.distanceToPoint(e.end);
		return t < 0 && n > 0 || n < 0 && t > 0;
	}
	intersectsBox(e) {
		return e.intersectsPlane(this);
	}
	intersectsSphere(e) {
		return e.intersectsPlane(this);
	}
	coplanarPoint(e) {
		return e.copy(this.normal).multiplyScalar(-this.constant);
	}
	applyMatrix4(e, t) {
		let n = t || wi.getNormalMatrix(e), r = this.coplanarPoint(Si).applyMatrix4(e), i = this.normal.applyMatrix3(n).normalize();
		return this.constant = -r.dot(i), this;
	}
	translate(e) {
		return this.constant -= e.dot(this.normal), this;
	}
	equals(e) {
		return e.normal.equals(this.normal) && e.constant === this.constant;
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, Ei = /*@__PURE__*/ new nn(), Di = /*@__PURE__*/ new D(.5, .5), Oi = /*@__PURE__*/ new O(), ki = class {
	constructor(e = new Ti(), t = new Ti(), n = new Ti(), r = new Ti(), i = new Ti(), a = new Ti()) {
		this.planes = [
			e,
			t,
			n,
			r,
			i,
			a
		];
	}
	set(e, t, n, r, i, a) {
		let o = this.planes;
		return o[0].copy(e), o[1].copy(t), o[2].copy(n), o[3].copy(r), o[4].copy(i), o[5].copy(a), this;
	}
	copy(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) t[n].copy(e.planes[n]);
		return this;
	}
	setFromProjectionMatrix(e, t = Re, n = !1) {
		let r = this.planes, i = e.elements, a = i[0], o = i[1], s = i[2], c = i[3], l = i[4], u = i[5], d = i[6], f = i[7], p = i[8], m = i[9], h = i[10], g = i[11], _ = i[12], v = i[13], y = i[14], b = i[15];
		if (r[0].setComponents(c - a, f - l, g - p, b - _).normalize(), r[1].setComponents(c + a, f + l, g + p, b + _).normalize(), r[2].setComponents(c + o, f + u, g + m, b + v).normalize(), r[3].setComponents(c - o, f - u, g - m, b - v).normalize(), n) r[4].setComponents(s, d, h, y).normalize(), r[5].setComponents(c - s, f - d, g - h, b - y).normalize();
		else if (r[4].setComponents(c - s, f - d, g - h, b - y).normalize(), t === 2e3) r[5].setComponents(c + s, f + d, g + h, b + y).normalize();
		else if (t === 2001) r[5].setComponents(s, d, h, y).normalize();
		else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + t);
		return this;
	}
	intersectsObject(e) {
		if (e.boundingSphere !== void 0) e.boundingSphere === null && e.computeBoundingSphere(), Ei.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);
		else {
			let t = e.geometry;
			t.boundingSphere === null && t.computeBoundingSphere(), Ei.copy(t.boundingSphere).applyMatrix4(e.matrixWorld);
		}
		return this.intersectsSphere(Ei);
	}
	intersectsSprite(e) {
		return Ei.center.set(0, 0, 0), Ei.radius = .7071067811865476 + Di.distanceTo(e.center), Ei.applyMatrix4(e.matrixWorld), this.intersectsSphere(Ei);
	}
	intersectsSphere(e) {
		let t = this.planes, n = e.center, r = -e.radius;
		for (let e = 0; e < 6; e++) if (t[e].distanceToPoint(n) < r) return !1;
		return !0;
	}
	intersectsBox(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) {
			let r = t[n];
			if (Oi.x = r.normal.x > 0 ? e.max.x : e.min.x, Oi.y = r.normal.y > 0 ? e.max.y : e.min.y, Oi.z = r.normal.z > 0 ? e.max.z : e.min.z, r.distanceToPoint(Oi) < 0) return !1;
		}
		return !0;
	}
	containsPoint(e) {
		let t = this.planes;
		for (let n = 0; n < 6; n++) if (t[n].distanceToPoint(e) < 0) return !1;
		return !0;
	}
	clone() {
		return new this.constructor().copy(this);
	}
}, Ai = /*@__PURE__*/ new fn(), ji = /*@__PURE__*/ new ki(), Mi = class e {
	constructor() {
		this.coordinateSystem = Re;
	}
	intersectsObject(e, t) {
		if (!t.isArrayCamera || t.cameras.length === 0) return !1;
		for (let n = 0; n < t.cameras.length; n++) {
			let r = t.cameras[n];
			if (Ai.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), ji.setFromProjectionMatrix(Ai, r.coordinateSystem, r.reversedDepth), ji.intersectsObject(e)) return !0;
		}
		return !1;
	}
	intersectsSprite(e, t) {
		if (!t || !t.cameras || t.cameras.length === 0) return !1;
		for (let n = 0; n < t.cameras.length; n++) {
			let r = t.cameras[n];
			if (Ai.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), ji.setFromProjectionMatrix(Ai, r.coordinateSystem, r.reversedDepth), ji.intersectsSprite(e)) return !0;
		}
		return !1;
	}
	intersectsSphere(e, t) {
		if (!t || !t.cameras || t.cameras.length === 0) return !1;
		for (let n = 0; n < t.cameras.length; n++) {
			let r = t.cameras[n];
			if (Ai.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), ji.setFromProjectionMatrix(Ai, r.coordinateSystem, r.reversedDepth), ji.intersectsSphere(e)) return !0;
		}
		return !1;
	}
	intersectsBox(e, t) {
		if (!t || !t.cameras || t.cameras.length === 0) return !1;
		for (let n = 0; n < t.cameras.length; n++) {
			let r = t.cameras[n];
			if (Ai.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), ji.setFromProjectionMatrix(Ai, r.coordinateSystem, r.reversedDepth), ji.intersectsBox(e)) return !0;
		}
		return !1;
	}
	containsPoint(e, t) {
		if (!t || !t.cameras || t.cameras.length === 0) return !1;
		for (let n = 0; n < t.cameras.length; n++) {
			let r = t.cameras[n];
			if (Ai.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), ji.setFromProjectionMatrix(Ai, r.coordinateSystem, r.reversedDepth), ji.containsPoint(e)) return !0;
		}
		return !1;
	}
	clone() {
		return new e();
	}
}, Ni = class extends or {
	constructor(e) {
		super(), this.isLineBasicMaterial = !0, this.type = "LineBasicMaterial", this.color = new j(16777215), this.map = null, this.linewidth = 1, this.linecap = "round", this.linejoin = "round", this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.linewidth = e.linewidth, this.linecap = e.linecap, this.linejoin = e.linejoin, this.fog = e.fog, this;
	}
}, Pi = class extends or {
	constructor(e) {
		super(), this.isPointsMaterial = !0, this.type = "PointsMaterial", this.color = new j(16777215), this.map = null, this.alphaMap = null, this.size = 1, this.sizeAttenuation = !0, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.alphaMap = e.alphaMap, this.size = e.size, this.sizeAttenuation = e.sizeAttenuation, this.fog = e.fog, this;
	}
}, Fi = class extends Pt {
	constructor(e, t) {
		super({
			width: e,
			height: t
		}), this.isFramebufferTexture = !0, this.magFilter = r, this.minFilter = r, this.generateMipmaps = !1, this.needsUpdate = !0;
	}
}, Ii = class extends Pt {
	constructor(e, t, n = d, i, a, o, s = r, c = r, l, u = y, f = 1) {
		if (u !== 1026 && u !== 1027) throw Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
		super({
			width: e,
			height: t,
			depth: f
		}, i, a, o, s, c, u, n, l), this.isDepthTexture = !0, this.flipY = !1, this.generateMipmaps = !1, this.compareFunction = null;
	}
	copy(e) {
		return super.copy(e), this.source = new At(Object.assign({}, e.image)), this.compareFunction = e.compareFunction, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return this.compareFunction !== null && (t.compareFunction = this.compareFunction), t;
	}
}, Li = class e extends Dr {
	constructor(e = 1, t = 1, n = 1, r = 32, i = 1, a = !1, o = 0, s = Math.PI * 2) {
		super(), this.type = "CylinderGeometry", this.parameters = {
			radiusTop: e,
			radiusBottom: t,
			height: n,
			radialSegments: r,
			heightSegments: i,
			openEnded: a,
			thetaStart: o,
			thetaLength: s
		};
		let c = this;
		r = Math.floor(r), i = Math.floor(i);
		let l = [], u = [], d = [], f = [], p = 0, m = [], h = n / 2, g = 0;
		_(), a === !1 && (e > 0 && v(!0), t > 0 && v(!1)), this.setIndex(l), this.setAttribute("position", new yr(u, 3)), this.setAttribute("normal", new yr(d, 3)), this.setAttribute("uv", new yr(f, 2));
		function _() {
			let a = new O(), _ = new O(), v = 0, y = (t - e) / n;
			for (let c = 0; c <= i; c++) {
				let l = [], g = c / i, v = g * (t - e) + e;
				for (let e = 0; e <= r; e++) {
					let t = e / r, i = t * s + o, c = Math.sin(i), m = Math.cos(i);
					_.x = v * c, _.y = -g * n + h, _.z = v * m, u.push(_.x, _.y, _.z), a.set(c, y, m).normalize(), d.push(a.x, a.y, a.z), f.push(t, 1 - g), l.push(p++);
				}
				m.push(l);
			}
			for (let n = 0; n < r; n++) for (let r = 0; r < i; r++) {
				let a = m[r][n], o = m[r + 1][n], s = m[r + 1][n + 1], c = m[r][n + 1];
				(e > 0 || r !== 0) && (l.push(a, o, c), v += 3), (t > 0 || r !== i - 1) && (l.push(o, s, c), v += 3);
			}
			c.addGroup(g, v, 0), g += v;
		}
		function v(n) {
			let i = p, a = new D(), m = new O(), _ = 0, v = n === !0 ? e : t, y = n === !0 ? 1 : -1;
			for (let e = 1; e <= r; e++) u.push(0, h * y, 0), d.push(0, y, 0), f.push(.5, .5), p++;
			let b = p;
			for (let e = 0; e <= r; e++) {
				let t = e / r * s + o, n = Math.cos(t), i = Math.sin(t);
				m.x = v * i, m.y = h * y, m.z = v * n, u.push(m.x, m.y, m.z), d.push(0, y, 0), a.x = n * .5 + .5, a.y = i * .5 * y + .5, f.push(a.x, a.y), p++;
			}
			for (let e = 0; e < r; e++) {
				let t = i + e, r = b + e;
				n === !0 ? l.push(r, r + 1, t) : l.push(r + 1, r, t), _ += 3;
			}
			c.addGroup(g, _, n === !0 ? 1 : 2), g += _;
		}
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.radiusTop, t.radiusBottom, t.height, t.radialSegments, t.heightSegments, t.openEnded, t.thetaStart, t.thetaLength);
	}
}, Ri = class e extends Dr {
	constructor(e = [
		new D(0, -.5),
		new D(.5, 0),
		new D(0, .5)
	], t = 12, n = 0, r = Math.PI * 2) {
		super(), this.type = "LatheGeometry", this.parameters = {
			points: e,
			segments: t,
			phiStart: n,
			phiLength: r
		}, t = Math.floor(t), r = T(r, 0, Math.PI * 2);
		let i = [], a = [], o = [], s = [], c = [], l = 1 / t, u = new O(), d = new D(), f = new O(), p = new O(), m = new O(), h = 0, g = 0;
		for (let t = 0; t <= e.length - 1; t++) switch (t) {
			case 0:
				h = e[t + 1].x - e[t].x, g = e[t + 1].y - e[t].y, f.x = g * 1, f.y = -h, f.z = g * 0, m.copy(f), f.normalize(), s.push(f.x, f.y, f.z);
				break;
			case e.length - 1:
				s.push(m.x, m.y, m.z);
				break;
			default: h = e[t + 1].x - e[t].x, g = e[t + 1].y - e[t].y, f.x = g * 1, f.y = -h, f.z = g * 0, p.copy(f), f.x += m.x, f.y += m.y, f.z += m.z, f.normalize(), s.push(f.x, f.y, f.z), m.copy(p);
		}
		for (let i = 0; i <= t; i++) {
			let f = n + i * l * r, p = Math.sin(f), m = Math.cos(f);
			for (let n = 0; n <= e.length - 1; n++) {
				u.x = e[n].x * p, u.y = e[n].y, u.z = e[n].x * m, a.push(u.x, u.y, u.z), d.x = i / t, d.y = n / (e.length - 1), o.push(d.x, d.y);
				let r = s[3 * n + 0] * p, l = s[3 * n + 1], f = s[3 * n + 0] * m;
				c.push(r, l, f);
			}
		}
		for (let n = 0; n < t; n++) for (let t = 0; t < e.length - 1; t++) {
			let r = t + n * e.length, a = r, o = r + e.length, s = r + e.length + 1, c = r + 1;
			i.push(a, o, c), i.push(s, c, o);
		}
		this.setIndex(i), this.setAttribute("position", new yr(a, 3)), this.setAttribute("uv", new yr(o, 2)), this.setAttribute("normal", new yr(c, 3));
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.points, t.segments, t.phiStart, t.phiLength);
	}
}, zi = class e extends Dr {
	constructor(e = 1, t = 1, n = 1, r = 1) {
		super(), this.type = "PlaneGeometry", this.parameters = {
			width: e,
			height: t,
			widthSegments: n,
			heightSegments: r
		};
		let i = e / 2, a = t / 2, o = Math.floor(n), s = Math.floor(r), c = o + 1, l = s + 1, u = e / o, d = t / s, f = [], p = [], m = [], h = [];
		for (let e = 0; e < l; e++) {
			let t = e * d - a;
			for (let n = 0; n < c; n++) {
				let r = n * u - i;
				p.push(r, -t, 0), m.push(0, 0, 1), h.push(n / o), h.push(1 - e / s);
			}
		}
		for (let e = 0; e < s; e++) for (let t = 0; t < o; t++) {
			let n = t + c * e, r = t + c * (e + 1), i = t + 1 + c * (e + 1), a = t + 1 + c * e;
			f.push(n, r, a), f.push(r, i, a);
		}
		this.setIndex(f), this.setAttribute("position", new yr(p, 3)), this.setAttribute("normal", new yr(m, 3)), this.setAttribute("uv", new yr(h, 2));
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.width, t.height, t.widthSegments, t.heightSegments);
	}
}, Bi = class e extends Dr {
	constructor(e = 1, t = 32, n = 16, r = 0, i = Math.PI * 2, a = 0, o = Math.PI) {
		super(), this.type = "SphereGeometry", this.parameters = {
			radius: e,
			widthSegments: t,
			heightSegments: n,
			phiStart: r,
			phiLength: i,
			thetaStart: a,
			thetaLength: o
		}, t = Math.max(3, Math.floor(t)), n = Math.max(2, Math.floor(n));
		let s = Math.min(a + o, Math.PI), c = 0, l = [], u = new O(), d = new O(), f = [], p = [], m = [], h = [];
		for (let f = 0; f <= n; f++) {
			let g = [], _ = f / n, v = 0;
			f === 0 && a === 0 ? v = .5 / t : f === n && s === Math.PI && (v = -.5 / t);
			for (let n = 0; n <= t; n++) {
				let s = n / t;
				u.x = -e * Math.cos(r + s * i) * Math.sin(a + _ * o), u.y = e * Math.cos(a + _ * o), u.z = e * Math.sin(r + s * i) * Math.sin(a + _ * o), p.push(u.x, u.y, u.z), d.copy(u).normalize(), m.push(d.x, d.y, d.z), h.push(s + v, 1 - _), g.push(c++);
			}
			l.push(g);
		}
		for (let e = 0; e < n; e++) for (let r = 0; r < t; r++) {
			let t = l[e][r + 1], i = l[e][r], o = l[e + 1][r], c = l[e + 1][r + 1];
			(e !== 0 || a > 0) && f.push(t, i, c), (e !== n - 1 || s < Math.PI) && f.push(i, o, c);
		}
		this.setIndex(f), this.setAttribute("position", new yr(p, 3)), this.setAttribute("normal", new yr(m, 3)), this.setAttribute("uv", new yr(h, 2));
	}
	copy(e) {
		return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
	}
	static fromJSON(t) {
		return new e(t.radius, t.widthSegments, t.heightSegments, t.phiStart, t.phiLength, t.thetaStart, t.thetaLength);
	}
}, Vi = class extends or {
	constructor(e) {
		super(), this.isShadowMaterial = !0, this.type = "ShadowMaterial", this.color = new j(0), this.transparent = !0, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.fog = e.fog, this;
	}
}, Hi = class extends or {
	constructor(e) {
		super(), this.isMeshStandardMaterial = !0, this.type = "MeshStandardMaterial", this.defines = { STANDARD: "" }, this.color = new j(16777215), this.roughness = 1, this.metalness = 0, this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new j(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.roughnessMap = null, this.metalnessMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Sn(), this.envMapIntensity = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = !1, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.defines = { STANDARD: "" }, this.color.copy(e.color), this.roughness = e.roughness, this.metalness = e.metalness, this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.emissive.copy(e.emissive), this.emissiveMap = e.emissiveMap, this.emissiveIntensity = e.emissiveIntensity, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.roughnessMap = e.roughnessMap, this.metalnessMap = e.metalnessMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.envMapIntensity = e.envMapIntensity, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.flatShading = e.flatShading, this.fog = e.fog, this;
	}
}, Ui = class extends Hi {
	constructor(e) {
		super(), this.isMeshPhysicalMaterial = !0, this.defines = {
			STANDARD: "",
			PHYSICAL: ""
		}, this.type = "MeshPhysicalMaterial", this.anisotropyRotation = 0, this.anisotropyMap = null, this.clearcoatMap = null, this.clearcoatRoughness = 0, this.clearcoatRoughnessMap = null, this.clearcoatNormalScale = new D(1, 1), this.clearcoatNormalMap = null, this.ior = 1.5, Object.defineProperty(this, "reflectivity", {
			get: function() {
				return T(2.5 * (this.ior - 1) / (this.ior + 1), 0, 1);
			},
			set: function(e) {
				this.ior = (1 + .4 * e) / (1 - .4 * e);
			}
		}), this.iridescenceMap = null, this.iridescenceIOR = 1.3, this.iridescenceThicknessRange = [100, 400], this.iridescenceThicknessMap = null, this.sheenColor = new j(0), this.sheenColorMap = null, this.sheenRoughness = 1, this.sheenRoughnessMap = null, this.transmissionMap = null, this.thickness = 0, this.thicknessMap = null, this.attenuationDistance = Infinity, this.attenuationColor = new j(1, 1, 1), this.specularIntensity = 1, this.specularIntensityMap = null, this.specularColor = new j(1, 1, 1), this.specularColorMap = null, this._anisotropy = 0, this._clearcoat = 0, this._dispersion = 0, this._iridescence = 0, this._sheen = 0, this._transmission = 0, this.setValues(e);
	}
	get anisotropy() {
		return this._anisotropy;
	}
	set anisotropy(e) {
		this._anisotropy > 0 != e > 0 && this.version++, this._anisotropy = e;
	}
	get clearcoat() {
		return this._clearcoat;
	}
	set clearcoat(e) {
		this._clearcoat > 0 != e > 0 && this.version++, this._clearcoat = e;
	}
	get iridescence() {
		return this._iridescence;
	}
	set iridescence(e) {
		this._iridescence > 0 != e > 0 && this.version++, this._iridescence = e;
	}
	get dispersion() {
		return this._dispersion;
	}
	set dispersion(e) {
		this._dispersion > 0 != e > 0 && this.version++, this._dispersion = e;
	}
	get sheen() {
		return this._sheen;
	}
	set sheen(e) {
		this._sheen > 0 != e > 0 && this.version++, this._sheen = e;
	}
	get transmission() {
		return this._transmission;
	}
	set transmission(e) {
		this._transmission > 0 != e > 0 && this.version++, this._transmission = e;
	}
	copy(e) {
		return super.copy(e), this.defines = {
			STANDARD: "",
			PHYSICAL: ""
		}, this.anisotropy = e.anisotropy, this.anisotropyRotation = e.anisotropyRotation, this.anisotropyMap = e.anisotropyMap, this.clearcoat = e.clearcoat, this.clearcoatMap = e.clearcoatMap, this.clearcoatRoughness = e.clearcoatRoughness, this.clearcoatRoughnessMap = e.clearcoatRoughnessMap, this.clearcoatNormalMap = e.clearcoatNormalMap, this.clearcoatNormalScale.copy(e.clearcoatNormalScale), this.dispersion = e.dispersion, this.ior = e.ior, this.iridescence = e.iridescence, this.iridescenceMap = e.iridescenceMap, this.iridescenceIOR = e.iridescenceIOR, this.iridescenceThicknessRange = [...e.iridescenceThicknessRange], this.iridescenceThicknessMap = e.iridescenceThicknessMap, this.sheen = e.sheen, this.sheenColor.copy(e.sheenColor), this.sheenColorMap = e.sheenColorMap, this.sheenRoughness = e.sheenRoughness, this.sheenRoughnessMap = e.sheenRoughnessMap, this.transmission = e.transmission, this.transmissionMap = e.transmissionMap, this.thickness = e.thickness, this.thicknessMap = e.thicknessMap, this.attenuationDistance = e.attenuationDistance, this.attenuationColor.copy(e.attenuationColor), this.specularIntensity = e.specularIntensity, this.specularIntensityMap = e.specularIntensityMap, this.specularColor.copy(e.specularColor), this.specularColorMap = e.specularColorMap, this;
	}
}, Wi = class extends or {
	constructor(e) {
		super(), this.isMeshPhongMaterial = !0, this.type = "MeshPhongMaterial", this.color = new j(16777215), this.specular = new j(1118481), this.shininess = 30, this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new j(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Sn(), this.combine = 0, this.reflectivity = 1, this.refractionRatio = .98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = !1, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.specular.copy(e.specular), this.shininess = e.shininess, this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.emissive.copy(e.emissive), this.emissiveMap = e.emissiveMap, this.emissiveIntensity = e.emissiveIntensity, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.specularMap = e.specularMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.combine = e.combine, this.reflectivity = e.reflectivity, this.refractionRatio = e.refractionRatio, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.flatShading = e.flatShading, this.fog = e.fog, this;
	}
}, Gi = class extends or {
	constructor(e) {
		super(), this.isMeshToonMaterial = !0, this.defines = { TOON: "" }, this.type = "MeshToonMaterial", this.color = new j(16777215), this.map = null, this.gradientMap = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new j(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.alphaMap = null, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.gradientMap = e.gradientMap, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.emissive.copy(e.emissive), this.emissiveMap = e.emissiveMap, this.emissiveIntensity = e.emissiveIntensity, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.alphaMap = e.alphaMap, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.fog = e.fog, this;
	}
}, Ki = class extends or {
	constructor(e) {
		super(), this.isMeshNormalMaterial = !0, this.type = "MeshNormalMaterial", this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = !1, this.wireframeLinewidth = 1, this.flatShading = !1, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.flatShading = e.flatShading, this;
	}
}, qi = class extends or {
	constructor(e) {
		super(), this.isMeshLambertMaterial = !0, this.type = "MeshLambertMaterial", this.color = new j(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new j(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new Sn(), this.combine = 0, this.reflectivity = 1, this.refractionRatio = .98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = !1, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.color.copy(e.color), this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.emissive.copy(e.emissive), this.emissiveMap = e.emissiveMap, this.emissiveIntensity = e.emissiveIntensity, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.specularMap = e.specularMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.combine = e.combine, this.reflectivity = e.reflectivity, this.refractionRatio = e.refractionRatio, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.flatShading = e.flatShading, this.fog = e.fog, this;
	}
}, Ji = class extends or {
	constructor(e) {
		super(), this.isMeshMatcapMaterial = !0, this.defines = { MATCAP: "" }, this.type = "MeshMatcapMaterial", this.color = new j(16777215), this.matcap = null, this.map = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = 0, this.normalScale = new D(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.alphaMap = null, this.flatShading = !1, this.fog = !0, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.defines = { MATCAP: "" }, this.color.copy(e.color), this.matcap = e.matcap, this.map = e.map, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.alphaMap = e.alphaMap, this.flatShading = e.flatShading, this.fog = e.fog, this;
	}
}, Yi = class extends Ni {
	constructor(e) {
		super(), this.isLineDashedMaterial = !0, this.type = "LineDashedMaterial", this.scale = 1, this.dashSize = 3, this.gapSize = 1, this.setValues(e);
	}
	copy(e) {
		return super.copy(e), this.scale = e.scale, this.dashSize = e.dashSize, this.gapSize = e.gapSize, this;
	}
};
function Xi(e, t) {
	return !e || e.constructor === t ? e : typeof t.BYTES_PER_ELEMENT == "number" ? new t(e) : Array.prototype.slice.call(e);
}
function Zi(e) {
	return ArrayBuffer.isView(e) && !(e instanceof DataView);
}
var Qi = class {
	constructor(e, t, n, r) {
		this.parameterPositions = e, this._cachedIndex = 0, this.resultBuffer = r === void 0 ? new t.constructor(n) : r, this.sampleValues = t, this.valueSize = n, this.settings = null, this.DefaultSettings_ = {};
	}
	evaluate(e) {
		let t = this.parameterPositions, n = this._cachedIndex, r = t[n], i = t[n - 1];
		validate_interval: {
			seek: {
				let a;
				linear_scan: {
					forward_scan: if (!(e < r)) {
						for (let a = n + 2;;) {
							if (r === void 0) {
								if (e < i) break forward_scan;
								return n = t.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
							}
							if (n === a) break;
							if (i = r, r = t[++n], e < r) break seek;
						}
						a = t.length;
						break linear_scan;
					}
					if (!(e >= i)) {
						let o = t[1];
						e < o && (n = 2, i = o);
						for (let a = n - 2;;) {
							if (i === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
							if (n === a) break;
							if (r = i, i = t[--n - 1], e >= i) break seek;
						}
						a = n, n = 0;
						break linear_scan;
					}
					break validate_interval;
				}
				for (; n < a;) {
					let r = n + a >>> 1;
					e < t[r] ? a = r : n = r + 1;
				}
				if (r = t[n], i = t[n - 1], i === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
				if (r === void 0) return n = t.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
			}
			this._cachedIndex = n, this.intervalChanged_(n, i, r);
		}
		return this.interpolate_(n, i, e, r);
	}
	getSettings_() {
		return this.settings || this.DefaultSettings_;
	}
	copySampleValue_(e) {
		let t = this.resultBuffer, n = this.sampleValues, r = this.valueSize, i = e * r;
		for (let e = 0; e !== r; ++e) t[e] = n[i + e];
		return t;
	}
	interpolate_() {
		throw Error("call to abstract method");
	}
	intervalChanged_() {}
}, $i = class extends Qi {
	constructor(e, t, n, r) {
		super(e, t, n, r), this._weightPrev = -0, this._offsetPrev = -0, this._weightNext = -0, this._offsetNext = -0, this.DefaultSettings_ = {
			endingStart: Ae,
			endingEnd: Ae
		};
	}
	intervalChanged_(e, t, n) {
		let r = this.parameterPositions, i = e - 2, a = e + 1, o = r[i], s = r[a];
		if (o === void 0) switch (this.getSettings_().endingStart) {
			case je:
				i = e, o = 2 * t - n;
				break;
			case Me:
				i = r.length - 2, o = t + r[i] - r[i + 1];
				break;
			default: i = e, o = n;
		}
		if (s === void 0) switch (this.getSettings_().endingEnd) {
			case je:
				a = e, s = 2 * n - t;
				break;
			case Me:
				a = 1, s = n + r[1] - r[0];
				break;
			default: a = e - 1, s = t;
		}
		let c = (n - t) * .5, l = this.valueSize;
		this._weightPrev = c / (t - o), this._weightNext = c / (s - n), this._offsetPrev = i * l, this._offsetNext = a * l;
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = e * o, c = s - o, l = this._offsetPrev, u = this._offsetNext, d = this._weightPrev, f = this._weightNext, p = (n - t) / (r - t), m = p * p, h = m * p, g = -d * h + 2 * d * m - d * p, _ = (1 + d) * h + (-1.5 - 2 * d) * m + (-.5 + d) * p + 1, v = (-1 - f) * h + (1.5 + f) * m + .5 * p, y = f * h - f * m;
		for (let e = 0; e !== o; ++e) i[e] = g * a[l + e] + _ * a[c + e] + v * a[s + e] + y * a[u + e];
		return i;
	}
}, ea = class extends Qi {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = e * o, c = s - o, l = (n - t) / (r - t), u = 1 - l;
		for (let e = 0; e !== o; ++e) i[e] = a[c + e] * u + a[s + e] * l;
		return i;
	}
}, ta = class extends Qi {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e) {
		return this.copySampleValue_(e - 1);
	}
}, na = class {
	constructor(e, t, n, r) {
		if (e === void 0) throw Error("THREE.KeyframeTrack: track name is undefined");
		if (t === void 0 || t.length === 0) throw Error("THREE.KeyframeTrack: no keyframes in track named " + e);
		this.name = e, this.times = Xi(t, this.TimeBufferType), this.values = Xi(n, this.ValueBufferType), this.setInterpolation(r || this.DefaultInterpolation);
	}
	static toJSON(e) {
		let t = e.constructor, n;
		if (t.toJSON !== this.toJSON) n = t.toJSON(e);
		else {
			n = {
				name: e.name,
				times: Xi(e.times, Array),
				values: Xi(e.values, Array)
			};
			let t = e.getInterpolation();
			t !== e.DefaultInterpolation && (n.interpolation = t);
		}
		return n.type = e.ValueTypeName, n;
	}
	InterpolantFactoryMethodDiscrete(e) {
		return new ta(this.times, this.values, this.getValueSize(), e);
	}
	InterpolantFactoryMethodLinear(e) {
		return new ea(this.times, this.values, this.getValueSize(), e);
	}
	InterpolantFactoryMethodSmooth(e) {
		return new $i(this.times, this.values, this.getValueSize(), e);
	}
	setInterpolation(e) {
		let t;
		switch (e) {
			case w:
				t = this.InterpolantFactoryMethodDiscrete;
				break;
			case Oe:
				t = this.InterpolantFactoryMethodLinear;
				break;
			case ke: t = this.InterpolantFactoryMethodSmooth;
		}
		if (t === void 0) {
			let t = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
			if (this.createInterpolant === void 0) {
				if (e !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
				else throw Error(t);
			}
			return console.warn("THREE.KeyframeTrack:", t), this;
		}
		return this.createInterpolant = t, this;
	}
	getInterpolation() {
		switch (this.createInterpolant) {
			case this.InterpolantFactoryMethodDiscrete: return w;
			case this.InterpolantFactoryMethodLinear: return Oe;
			case this.InterpolantFactoryMethodSmooth: return ke;
		}
	}
	getValueSize() {
		return this.values.length / this.times.length;
	}
	shift(e) {
		if (e !== 0) {
			let t = this.times;
			for (let n = 0, r = t.length; n !== r; ++n) t[n] += e;
		}
		return this;
	}
	scale(e) {
		if (e !== 1) {
			let t = this.times;
			for (let n = 0, r = t.length; n !== r; ++n) t[n] *= e;
		}
		return this;
	}
	trim(e, t) {
		let n = this.times, r = n.length, i = 0, a = r - 1;
		for (; i !== r && n[i] < e;) ++i;
		for (; a !== -1 && n[a] > t;) --a;
		if (++a, i !== 0 || a !== r) {
			i >= a && (a = Math.max(a, 1), i = a - 1);
			let e = this.getValueSize();
			this.times = n.slice(i, a), this.values = this.values.slice(i * e, a * e);
		}
		return this;
	}
	validate() {
		let e = !0, t = this.getValueSize();
		t - Math.floor(t) !== 0 && (console.error("THREE.KeyframeTrack: Invalid value size in track.", this), e = !1);
		let n = this.times, r = this.values, i = n.length;
		i === 0 && (console.error("THREE.KeyframeTrack: Track is empty.", this), e = !1);
		let a = null;
		for (let t = 0; t !== i; t++) {
			let r = n[t];
			if (typeof r == "number" && isNaN(r)) {
				console.error("THREE.KeyframeTrack: Time is not a valid number.", this, t, r), e = !1;
				break;
			}
			if (a !== null && a > r) {
				console.error("THREE.KeyframeTrack: Out of order keys.", this, t, r, a), e = !1;
				break;
			}
			a = r;
		}
		if (r !== void 0 && Zi(r)) for (let t = 0, n = r.length; t !== n; ++t) {
			let n = r[t];
			if (isNaN(n)) {
				console.error("THREE.KeyframeTrack: Value is not a valid number.", this, t, n), e = !1;
				break;
			}
		}
		return e;
	}
	optimize() {
		let e = this.times.slice(), t = this.values.slice(), n = this.getValueSize(), r = this.getInterpolation() === ke, i = e.length - 1, a = 1;
		for (let o = 1; o < i; ++o) {
			let i = !1, s = e[o];
			if (s !== e[o + 1] && (o !== 1 || s !== e[0])) {
				if (r) i = !0;
				else {
					let e = o * n, r = e - n, a = e + n;
					for (let o = 0; o !== n; ++o) {
						let n = t[e + o];
						if (n !== t[r + o] || n !== t[a + o]) {
							i = !0;
							break;
						}
					}
				}
			}
			if (i) {
				if (o !== a) {
					e[a] = e[o];
					let r = o * n, i = a * n;
					for (let e = 0; e !== n; ++e) t[i + e] = t[r + e];
				}
				++a;
			}
		}
		if (i > 0) {
			e[a] = e[i];
			for (let e = i * n, r = a * n, o = 0; o !== n; ++o) t[r + o] = t[e + o];
			++a;
		}
		return a === e.length ? (this.times = e, this.values = t) : (this.times = e.slice(0, a), this.values = t.slice(0, a * n)), this;
	}
	clone() {
		let e = this.times.slice(), t = this.values.slice(), n = this.constructor, r = new n(this.name, e, t);
		return r.createInterpolant = this.createInterpolant, r;
	}
};
na.prototype.ValueTypeName = "", na.prototype.TimeBufferType = Float32Array, na.prototype.ValueBufferType = Float32Array, na.prototype.DefaultInterpolation = Oe;
var ra = class extends na {
	constructor(e, t, n) {
		super(e, t, n);
	}
};
ra.prototype.ValueTypeName = "bool", ra.prototype.ValueBufferType = Array, ra.prototype.DefaultInterpolation = w, ra.prototype.InterpolantFactoryMethodLinear = void 0, ra.prototype.InterpolantFactoryMethodSmooth = void 0;
var ia = class extends na {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
ia.prototype.ValueTypeName = "color";
var aa = class extends na {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
aa.prototype.ValueTypeName = "number";
var oa = class extends Qi {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	interpolate_(e, t, n, r) {
		let i = this.resultBuffer, a = this.sampleValues, o = this.valueSize, s = (n - t) / (r - t), c = e * o;
		for (let e = c + o; c !== e; c += 4) ft.slerpFlat(i, 0, a, c - o, a, c, s);
		return i;
	}
}, sa = class extends na {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	InterpolantFactoryMethodLinear(e) {
		return new oa(this.times, this.values, this.getValueSize(), e);
	}
};
sa.prototype.ValueTypeName = "quaternion", sa.prototype.InterpolantFactoryMethodSmooth = void 0;
var ca = class extends na {
	constructor(e, t, n) {
		super(e, t, n);
	}
};
ca.prototype.ValueTypeName = "string", ca.prototype.ValueBufferType = Array, ca.prototype.DefaultInterpolation = w, ca.prototype.InterpolantFactoryMethodLinear = void 0, ca.prototype.InterpolantFactoryMethodSmooth = void 0;
var la = class extends na {
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
};
la.prototype.ValueTypeName = "vector";
var ua = class extends zn {
	constructor(e, t = 1) {
		super(), this.isLight = !0, this.type = "Light", this.color = new j(e), this.intensity = t;
	}
	dispose() {}
	copy(e, t) {
		return super.copy(e, t), this.color.copy(e.color), this.intensity = e.intensity, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.color = this.color.getHex(), t.object.intensity = this.intensity, this.groundColor !== void 0 && (t.object.groundColor = this.groundColor.getHex()), this.distance !== void 0 && (t.object.distance = this.distance), this.angle !== void 0 && (t.object.angle = this.angle), this.decay !== void 0 && (t.object.decay = this.decay), this.penumbra !== void 0 && (t.object.penumbra = this.penumbra), this.shadow !== void 0 && (t.object.shadow = this.shadow.toJSON()), this.target !== void 0 && (t.object.target = this.target.uuid), t;
	}
}, da = class extends ua {
	constructor(e, t, n) {
		super(e, n), this.isHemisphereLight = !0, this.type = "HemisphereLight", this.position.copy(zn.DEFAULT_UP), this.updateMatrix(), this.groundColor = new j(t);
	}
	copy(e, t) {
		return super.copy(e, t), this.groundColor.copy(e.groundColor), this;
	}
}, fa = /*@__PURE__*/ new fn(), pa = /*@__PURE__*/ new O(), ma = /*@__PURE__*/ new O(), ha = class {
	constructor(e) {
		this.camera = e, this.intensity = 1, this.bias = 0, this.normalBias = 0, this.radius = 1, this.blurSamples = 8, this.mapSize = new D(512, 512), this.mapType = o, this.map = null, this.mapPass = null, this.matrix = new fn(), this.autoUpdate = !0, this.needsUpdate = !1, this._frustum = new ki(), this._frameExtents = new D(1, 1), this._viewportCount = 1, this._viewports = [new A(0, 0, 1, 1)];
	}
	getViewportCount() {
		return this._viewportCount;
	}
	getFrustum() {
		return this._frustum;
	}
	updateMatrices(e) {
		let t = this.camera, n = this.matrix;
		pa.setFromMatrixPosition(e.matrixWorld), t.position.copy(pa), ma.setFromMatrixPosition(e.target.matrixWorld), t.lookAt(ma), t.updateMatrixWorld(), fa.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), this._frustum.setFromProjectionMatrix(fa, t.coordinateSystem, t.reversedDepth), t.reversedDepth ? n.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, 1, 0, 0, 0, 0, 1) : n.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), n.multiply(fa);
	}
	getViewport(e) {
		return this._viewports[e];
	}
	getFrameExtents() {
		return this._frameExtents;
	}
	dispose() {
		this.map && this.map.dispose(), this.mapPass && this.mapPass.dispose();
	}
	copy(e) {
		return this.camera = e.camera.clone(), this.intensity = e.intensity, this.bias = e.bias, this.radius = e.radius, this.autoUpdate = e.autoUpdate, this.needsUpdate = e.needsUpdate, this.normalBias = e.normalBias, this.blurSamples = e.blurSamples, this.mapSize.copy(e.mapSize), this;
	}
	clone() {
		return new this.constructor().copy(this);
	}
	toJSON() {
		let e = {};
		return this.intensity !== 1 && (e.intensity = this.intensity), this.bias !== 0 && (e.bias = this.bias), this.normalBias !== 0 && (e.normalBias = this.normalBias), this.radius !== 1 && (e.radius = this.radius), (this.mapSize.x !== 512 || this.mapSize.y !== 512) && (e.mapSize = this.mapSize.toArray()), e.camera = this.camera.toJSON(!1).object, delete e.camera.matrix, e;
	}
}, ga = class extends ha {
	constructor() {
		super(new Qr(50, 1, .5, 500)), this.isSpotLightShadow = !0, this.focus = 1, this.aspect = 1;
	}
	updateMatrices(e) {
		let t = this.camera, n = We * 2 * e.angle * this.focus, r = this.mapSize.width / this.mapSize.height * this.aspect, i = e.distance || t.far;
		(n !== t.fov || r !== t.aspect || i !== t.far) && (t.fov = n, t.aspect = r, t.far = i, t.updateProjectionMatrix()), super.updateMatrices(e);
	}
	copy(e) {
		return super.copy(e), this.focus = e.focus, this;
	}
}, _a = class extends ua {
	constructor(e, t, n = 0, r = Math.PI / 3, i = 0, a = 2) {
		super(e, t), this.isSpotLight = !0, this.type = "SpotLight", this.position.copy(zn.DEFAULT_UP), this.updateMatrix(), this.target = new zn(), this.distance = n, this.angle = r, this.penumbra = i, this.decay = a, this.map = null, this.shadow = new ga();
	}
	get power() {
		return this.intensity * Math.PI;
	}
	set power(e) {
		this.intensity = e / Math.PI;
	}
	dispose() {
		this.shadow.dispose();
	}
	copy(e, t) {
		return super.copy(e, t), this.distance = e.distance, this.angle = e.angle, this.penumbra = e.penumbra, this.decay = e.decay, this.target = e.target.clone(), this.shadow = e.shadow.clone(), this;
	}
}, va = /*@__PURE__*/ new fn(), ya = /*@__PURE__*/ new O(), ba = /*@__PURE__*/ new O(), xa = class extends ha {
	constructor() {
		super(new Qr(90, 1, .5, 500)), this.isPointLightShadow = !0, this._frameExtents = new D(4, 2), this._viewportCount = 6, this._viewports = [
			new A(2, 1, 1, 1),
			new A(0, 1, 1, 1),
			new A(3, 1, 1, 1),
			new A(1, 1, 1, 1),
			new A(3, 0, 1, 1),
			new A(1, 0, 1, 1)
		], this._cubeDirections = [
			new O(1, 0, 0),
			new O(-1, 0, 0),
			new O(0, 0, 1),
			new O(0, 0, -1),
			new O(0, 1, 0),
			new O(0, -1, 0)
		], this._cubeUps = [
			new O(0, 1, 0),
			new O(0, 1, 0),
			new O(0, 1, 0),
			new O(0, 1, 0),
			new O(0, 0, 1),
			new O(0, 0, -1)
		];
	}
	updateMatrices(e, t = 0) {
		let n = this.camera, r = this.matrix, i = e.distance || n.far;
		i !== n.far && (n.far = i, n.updateProjectionMatrix()), ya.setFromMatrixPosition(e.matrixWorld), n.position.copy(ya), ba.copy(n.position), ba.add(this._cubeDirections[t]), n.up.copy(this._cubeUps[t]), n.lookAt(ba), n.updateMatrixWorld(), r.makeTranslation(-ya.x, -ya.y, -ya.z), va.multiplyMatrices(n.projectionMatrix, n.matrixWorldInverse), this._frustum.setFromProjectionMatrix(va, n.coordinateSystem, n.reversedDepth);
	}
}, Sa = class extends ua {
	constructor(e, t, n = 0, r = 2) {
		super(e, t), this.isPointLight = !0, this.type = "PointLight", this.distance = n, this.decay = r, this.shadow = new xa();
	}
	get power() {
		return this.intensity * 4 * Math.PI;
	}
	set power(e) {
		this.intensity = e / (4 * Math.PI);
	}
	dispose() {
		this.shadow.dispose();
	}
	copy(e, t) {
		return super.copy(e, t), this.distance = e.distance, this.decay = e.decay, this.shadow = e.shadow.clone(), this;
	}
}, Ca = class extends Jr {
	constructor(e = -1, t = 1, n = 1, r = -1, i = .1, a = 2e3) {
		super(), this.isOrthographicCamera = !0, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = e, this.right = t, this.top = n, this.bottom = r, this.near = i, this.far = a, this.updateProjectionMatrix();
	}
	copy(e, t) {
		return super.copy(e, t), this.left = e.left, this.right = e.right, this.top = e.top, this.bottom = e.bottom, this.near = e.near, this.far = e.far, this.zoom = e.zoom, this.view = e.view === null ? null : Object.assign({}, e.view), this;
	}
	setViewOffset(e, t, n, r, i, a) {
		this.view === null && (this.view = {
			enabled: !0,
			fullWidth: 1,
			fullHeight: 1,
			offsetX: 0,
			offsetY: 0,
			width: 1,
			height: 1
		}), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = r, this.view.width = i, this.view.height = a, this.updateProjectionMatrix();
	}
	clearViewOffset() {
		this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
	}
	updateProjectionMatrix() {
		let e = (this.right - this.left) / (2 * this.zoom), t = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, r = (this.top + this.bottom) / 2, i = n - e, a = n + e, o = r + t, s = r - t;
		if (this.view !== null && this.view.enabled) {
			let e = (this.right - this.left) / this.view.fullWidth / this.zoom, t = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
			i += e * this.view.offsetX, a = i + e * this.view.width, o -= t * this.view.offsetY, s = o - t * this.view.height;
		}
		this.projectionMatrix.makeOrthographic(i, a, o, s, this.near, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.zoom = this.zoom, t.object.left = this.left, t.object.right = this.right, t.object.top = this.top, t.object.bottom = this.bottom, t.object.near = this.near, t.object.far = this.far, this.view !== null && (t.object.view = Object.assign({}, this.view)), t;
	}
}, wa = class extends ha {
	constructor() {
		super(new Ca(-5, 5, 5, -5, .5, 500)), this.isDirectionalLightShadow = !0;
	}
}, Ta = class extends ua {
	constructor(e, t) {
		super(e, t), this.isDirectionalLight = !0, this.type = "DirectionalLight", this.position.copy(zn.DEFAULT_UP), this.updateMatrix(), this.target = new zn(), this.shadow = new wa();
	}
	dispose() {
		this.shadow.dispose();
	}
	copy(e) {
		return super.copy(e), this.target = e.target.clone(), this.shadow = e.shadow.clone(), this;
	}
}, Ea = class extends ua {
	constructor(e, t) {
		super(e, t), this.isAmbientLight = !0, this.type = "AmbientLight";
	}
}, Da = class extends ua {
	constructor(e, t, n = 10, r = 10) {
		super(e, t), this.isRectAreaLight = !0, this.type = "RectAreaLight", this.width = n, this.height = r;
	}
	get power() {
		return this.intensity * this.width * this.height * Math.PI;
	}
	set power(e) {
		this.intensity = e / (this.width * this.height * Math.PI);
	}
	copy(e) {
		return super.copy(e), this.width = e.width, this.height = e.height, this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.width = this.width, t.object.height = this.height, t;
	}
}, Oa = class {
	constructor() {
		this.isSphericalHarmonics3 = !0, this.coefficients = [];
		for (let e = 0; e < 9; e++) this.coefficients.push(new O());
	}
	set(e) {
		for (let t = 0; t < 9; t++) this.coefficients[t].copy(e[t]);
		return this;
	}
	zero() {
		for (let e = 0; e < 9; e++) this.coefficients[e].set(0, 0, 0);
		return this;
	}
	getAt(e, t) {
		let n = e.x, r = e.y, i = e.z, a = this.coefficients;
		return t.copy(a[0]).multiplyScalar(.282095), t.addScaledVector(a[1], .488603 * r), t.addScaledVector(a[2], .488603 * i), t.addScaledVector(a[3], .488603 * n), t.addScaledVector(a[4], n * r * 1.092548), t.addScaledVector(a[5], r * i * 1.092548), t.addScaledVector(a[6], .315392 * (3 * i * i - 1)), t.addScaledVector(a[7], n * i * 1.092548), t.addScaledVector(a[8], .546274 * (n * n - r * r)), t;
	}
	getIrradianceAt(e, t) {
		let n = e.x, r = e.y, i = e.z, a = this.coefficients;
		return t.copy(a[0]).multiplyScalar(.886227), t.addScaledVector(a[1], 1.023328 * r), t.addScaledVector(a[2], 1.023328 * i), t.addScaledVector(a[3], 1.023328 * n), t.addScaledVector(a[4], .858086 * n * r), t.addScaledVector(a[5], .858086 * r * i), t.addScaledVector(a[6], .743125 * i * i - .247708), t.addScaledVector(a[7], .858086 * n * i), t.addScaledVector(a[8], .429043 * (n * n - r * r)), t;
	}
	add(e) {
		for (let t = 0; t < 9; t++) this.coefficients[t].add(e.coefficients[t]);
		return this;
	}
	addScaledSH(e, t) {
		for (let n = 0; n < 9; n++) this.coefficients[n].addScaledVector(e.coefficients[n], t);
		return this;
	}
	scale(e) {
		for (let t = 0; t < 9; t++) this.coefficients[t].multiplyScalar(e);
		return this;
	}
	lerp(e, t) {
		for (let n = 0; n < 9; n++) this.coefficients[n].lerp(e.coefficients[n], t);
		return this;
	}
	equals(e) {
		for (let t = 0; t < 9; t++) if (!this.coefficients[t].equals(e.coefficients[t])) return !1;
		return !0;
	}
	copy(e) {
		return this.set(e.coefficients);
	}
	clone() {
		return new this.constructor().copy(this);
	}
	fromArray(e, t = 0) {
		let n = this.coefficients;
		for (let r = 0; r < 9; r++) n[r].fromArray(e, t + r * 3);
		return this;
	}
	toArray(e = [], t = 0) {
		let n = this.coefficients;
		for (let r = 0; r < 9; r++) n[r].toArray(e, t + r * 3);
		return e;
	}
	static getBasisAt(e, t) {
		let n = e.x, r = e.y, i = e.z;
		t[0] = .282095, t[1] = .488603 * r, t[2] = .488603 * i, t[3] = .488603 * n, t[4] = 1.092548 * n * r, t[5] = 1.092548 * r * i, t[6] = .315392 * (3 * i * i - 1), t[7] = 1.092548 * n * i, t[8] = .546274 * (n * n - r * r);
	}
}, ka = class extends ua {
	constructor(e = new Oa(), t = 1) {
		super(void 0, t), this.isLightProbe = !0, this.sh = e;
	}
	copy(e) {
		return super.copy(e), this.sh.copy(e.sh), this;
	}
	fromJSON(e) {
		return this.intensity = e.intensity, this.sh.fromArray(e.sh), this;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.object.sh = this.sh.toArray(), t;
	}
}, Aa = class extends Qr {
	constructor(e = []) {
		super(), this.isArrayCamera = !0, this.isMultiViewCamera = !1, this.cameras = e;
	}
}, ja = "\\[\\]\\.:\\/", Ma = /* @__PURE__ */ RegExp("[\\[\\]\\.:\\/]", "g"), Na = "[^\\[\\]\\.:\\/]", Pa = "[^" + ja.replace("\\.", "") + "]", Fa = /*@__PURE__*/ "((?:WC+[\\/:])*)".replace("WC", Na), Ia = /*@__PURE__*/ "(WCOD+)?".replace("WCOD", Pa), La = /*@__PURE__*/ "(?:\\.(WC+)(?:\\[(.+)\\])?)?".replace("WC", Na), Ra = /*@__PURE__*/ "\\.(WC+)(?:\\[(.+)\\])?".replace("WC", Na), za = RegExp("^" + Fa + Ia + La + Ra + "$"), Ba = [
	"material",
	"materials",
	"bones",
	"map"
], Va = class {
	constructor(e, t, n) {
		let r = n || Ha.parseTrackName(t);
		this._targetGroup = e, this._bindings = e.subscribe_(t, r);
	}
	getValue(e, t) {
		this.bind();
		let n = this._targetGroup.nCachedObjects_, r = this._bindings[n];
		r !== void 0 && r.getValue(e, t);
	}
	setValue(e, t) {
		let n = this._bindings;
		for (let r = this._targetGroup.nCachedObjects_, i = n.length; r !== i; ++r) n[r].setValue(e, t);
	}
	bind() {
		let e = this._bindings;
		for (let t = this._targetGroup.nCachedObjects_, n = e.length; t !== n; ++t) e[t].bind();
	}
	unbind() {
		let e = this._bindings;
		for (let t = this._targetGroup.nCachedObjects_, n = e.length; t !== n; ++t) e[t].unbind();
	}
}, Ha = class e {
	constructor(t, n, r) {
		this.path = n, this.parsedPath = r || e.parseTrackName(n), this.node = e.findNode(t, this.parsedPath.nodeName), this.rootNode = t, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
	}
	static create(t, n, r) {
		return t && t.isAnimationObjectGroup ? new e.Composite(t, n, r) : new e(t, n, r);
	}
	static sanitizeNodeName(e) {
		return e.replace(/\s/g, "_").replace(Ma, "");
	}
	static parseTrackName(e) {
		let t = za.exec(e);
		if (t === null) throw Error("PropertyBinding: Cannot parse trackName: " + e);
		let n = {
			nodeName: t[2],
			objectName: t[3],
			objectIndex: t[4],
			propertyName: t[5],
			propertyIndex: t[6]
		}, r = n.nodeName && n.nodeName.lastIndexOf(".");
		if (r !== void 0 && r !== -1) {
			let e = n.nodeName.substring(r + 1);
			Ba.indexOf(e) !== -1 && (n.nodeName = n.nodeName.substring(0, r), n.objectName = e);
		}
		if (n.propertyName === null || n.propertyName.length === 0) throw Error("PropertyBinding: can not parse propertyName from trackName: " + e);
		return n;
	}
	static findNode(e, t) {
		if (t === void 0 || t === "" || t === "." || t === -1 || t === e.name || t === e.uuid) return e;
		if (e.skeleton) {
			let n = e.skeleton.getBoneByName(t);
			if (n !== void 0) return n;
		}
		if (e.children) {
			let n = function(e) {
				for (let r = 0; r < e.length; r++) {
					let i = e[r];
					if (i.name === t || i.uuid === t) return i;
					let a = n(i.children);
					if (a) return a;
				}
				return null;
			}, r = n(e.children);
			if (r) return r;
		}
		return null;
	}
	_getValue_unavailable() {}
	_setValue_unavailable() {}
	_getValue_direct(e, t) {
		e[t] = this.targetObject[this.propertyName];
	}
	_getValue_array(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) e[t++] = n[r];
	}
	_getValue_arrayElement(e, t) {
		e[t] = this.resolvedProperty[this.propertyIndex];
	}
	_getValue_toArray(e, t) {
		this.resolvedProperty.toArray(e, t);
	}
	_setValue_direct(e, t) {
		this.targetObject[this.propertyName] = e[t];
	}
	_setValue_direct_setNeedsUpdate(e, t) {
		this.targetObject[this.propertyName] = e[t], this.targetObject.needsUpdate = !0;
	}
	_setValue_direct_setMatrixWorldNeedsUpdate(e, t) {
		this.targetObject[this.propertyName] = e[t], this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_array(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
	}
	_setValue_array_setNeedsUpdate(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
		this.targetObject.needsUpdate = !0;
	}
	_setValue_array_setMatrixWorldNeedsUpdate(e, t) {
		let n = this.resolvedProperty;
		for (let r = 0, i = n.length; r !== i; ++r) n[r] = e[t++];
		this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_arrayElement(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t];
	}
	_setValue_arrayElement_setNeedsUpdate(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t], this.targetObject.needsUpdate = !0;
	}
	_setValue_arrayElement_setMatrixWorldNeedsUpdate(e, t) {
		this.resolvedProperty[this.propertyIndex] = e[t], this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_setValue_fromArray(e, t) {
		this.resolvedProperty.fromArray(e, t);
	}
	_setValue_fromArray_setNeedsUpdate(e, t) {
		this.resolvedProperty.fromArray(e, t), this.targetObject.needsUpdate = !0;
	}
	_setValue_fromArray_setMatrixWorldNeedsUpdate(e, t) {
		this.resolvedProperty.fromArray(e, t), this.targetObject.matrixWorldNeedsUpdate = !0;
	}
	_getValue_unbound(e, t) {
		this.bind(), this.getValue(e, t);
	}
	_setValue_unbound(e, t) {
		this.bind(), this.setValue(e, t);
	}
	bind() {
		let t = this.node, n = this.parsedPath, r = n.objectName, i = n.propertyName, a = n.propertyIndex;
		if (t || (t = e.findNode(this.rootNode, n.nodeName), this.node = t), this.getValue = this._getValue_unavailable, this.setValue = this._setValue_unavailable, !t) {
			console.warn("THREE.PropertyBinding: No target node found for track: " + this.path + ".");
			return;
		}
		if (r) {
			let e = n.objectIndex;
			switch (r) {
				case "materials":
					if (!t.material) {
						console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!t.material.materials) {
						console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
						return;
					}
					t = t.material.materials;
					break;
				case "bones":
					if (!t.skeleton) {
						console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
						return;
					}
					t = t.skeleton.bones;
					for (let n = 0; n < t.length; n++) if (t[n].name === e) {
						e = n;
						break;
					}
					break;
				case "map":
					if ("map" in t) {
						t = t.map;
						break;
					}
					if (!t.material) {
						console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.", this);
						return;
					}
					if (!t.material.map) {
						console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
						return;
					}
					t = t.material.map;
					break;
				default:
					if (t[r] === void 0) {
						console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.", this);
						return;
					}
					t = t[r];
			}
			if (e !== void 0) {
				if (t[e] === void 0) {
					console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, t);
					return;
				}
				t = t[e];
			}
		}
		let o = t[i];
		if (o === void 0) {
			let e = n.nodeName;
			console.error("THREE.PropertyBinding: Trying to update property for track: " + e + "." + i + " but it wasn't found.", t);
			return;
		}
		let s = this.Versioning.None;
		this.targetObject = t, t.isMaterial === !0 ? s = this.Versioning.NeedsUpdate : t.isObject3D === !0 && (s = this.Versioning.MatrixWorldNeedsUpdate);
		let c = this.BindingType.Direct;
		if (a !== void 0) {
			if (i === "morphTargetInfluences") {
				if (!t.geometry) {
					console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
					return;
				}
				if (!t.geometry.morphAttributes) {
					console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
					return;
				}
				t.morphTargetDictionary[a] !== void 0 && (a = t.morphTargetDictionary[a]);
			}
			c = this.BindingType.ArrayElement, this.resolvedProperty = o, this.propertyIndex = a;
		} else o.fromArray !== void 0 && o.toArray !== void 0 ? (c = this.BindingType.HasFromToArray, this.resolvedProperty = o) : Array.isArray(o) ? (c = this.BindingType.EntireArray, this.resolvedProperty = o) : this.propertyName = i;
		this.getValue = this.GetterByBindingType[c], this.setValue = this.SetterByBindingTypeAndVersioning[c][s];
	}
	unbind() {
		this.node = null, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
	}
};
Ha.Composite = Va, Ha.prototype.BindingType = {
	Direct: 0,
	EntireArray: 1,
	ArrayElement: 2,
	HasFromToArray: 3
}, Ha.prototype.Versioning = {
	None: 0,
	NeedsUpdate: 1,
	MatrixWorldNeedsUpdate: 2
}, Ha.prototype.GetterByBindingType = [
	Ha.prototype._getValue_direct,
	Ha.prototype._getValue_array,
	Ha.prototype._getValue_arrayElement,
	Ha.prototype._getValue_toArray
], Ha.prototype.SetterByBindingTypeAndVersioning = [
	[
		Ha.prototype._setValue_direct,
		Ha.prototype._setValue_direct_setNeedsUpdate,
		Ha.prototype._setValue_direct_setMatrixWorldNeedsUpdate
	],
	[
		Ha.prototype._setValue_array,
		Ha.prototype._setValue_array_setNeedsUpdate,
		Ha.prototype._setValue_array_setMatrixWorldNeedsUpdate
	],
	[
		Ha.prototype._setValue_arrayElement,
		Ha.prototype._setValue_arrayElement_setNeedsUpdate,
		Ha.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate
	],
	[
		Ha.prototype._setValue_fromArray,
		Ha.prototype._setValue_fromArray_setNeedsUpdate,
		Ha.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate
	]
];
var Ua = class extends ci {
	constructor(e, t, n = 1) {
		super(e, t), this.isInstancedInterleavedBuffer = !0, this.meshPerAttribute = n;
	}
	copy(e) {
		return super.copy(e), this.meshPerAttribute = e.meshPerAttribute, this;
	}
	clone(e) {
		let t = super.clone(e);
		return t.meshPerAttribute = this.meshPerAttribute, t;
	}
	toJSON(e) {
		let t = super.toJSON(e);
		return t.isInstancedInterleavedBuffer = !0, t.meshPerAttribute = this.meshPerAttribute, t;
	}
}, Wa = class e {
	constructor(t, n, r, i) {
		e.prototype.isMatrix2 = !0, this.elements = [
			1,
			0,
			0,
			1
		], t !== void 0 && this.set(t, n, r, i);
	}
	identity() {
		return this.set(1, 0, 0, 1), this;
	}
	fromArray(e, t = 0) {
		for (let n = 0; n < 4; n++) this.elements[n] = e[n + t];
		return this;
	}
	set(e, t, n, r) {
		let i = this.elements;
		return i[0] = e, i[2] = t, i[1] = n, i[3] = r, this;
	}
};
function Ga(e, t, n, r) {
	let i = Ka(r);
	switch (n) {
		case 1021: return e * t;
		case x: return e * t / i.components * i.byteLength;
		case S: return e * t / i.components * i.byteLength;
		case C: return e * t * 2 / i.components * i.byteLength;
		case ee: return e * t * 2 / i.components * i.byteLength;
		case _: return e * t * 3 / i.components * i.byteLength;
		case v: return e * t * 4 / i.components * i.byteLength;
		case te: return e * t * 4 / i.components * i.byteLength;
		case ne:
		case re: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
		case ie:
		case ae: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case 35841:
		case 35843: return Math.max(e, 16) * Math.max(t, 8) / 4;
		case 35840:
		case 35842: return Math.max(e, 8) * Math.max(t, 8) / 2;
		case oe:
		case se: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
		case ce: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case le: return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
		case ue: return Math.floor((e + 4) / 5) * Math.floor((t + 3) / 4) * 16;
		case de: return Math.floor((e + 4) / 5) * Math.floor((t + 4) / 5) * 16;
		case fe: return Math.floor((e + 5) / 6) * Math.floor((t + 4) / 5) * 16;
		case pe: return Math.floor((e + 5) / 6) * Math.floor((t + 5) / 6) * 16;
		case me: return Math.floor((e + 7) / 8) * Math.floor((t + 4) / 5) * 16;
		case he: return Math.floor((e + 7) / 8) * Math.floor((t + 5) / 6) * 16;
		case ge: return Math.floor((e + 7) / 8) * Math.floor((t + 7) / 8) * 16;
		case _e: return Math.floor((e + 9) / 10) * Math.floor((t + 4) / 5) * 16;
		case ve: return Math.floor((e + 9) / 10) * Math.floor((t + 5) / 6) * 16;
		case ye: return Math.floor((e + 9) / 10) * Math.floor((t + 7) / 8) * 16;
		case be: return Math.floor((e + 9) / 10) * Math.floor((t + 9) / 10) * 16;
		case xe: return Math.floor((e + 11) / 12) * Math.floor((t + 9) / 10) * 16;
		case Se: return Math.floor((e + 11) / 12) * Math.floor((t + 11) / 12) * 16;
		case Ce:
		case 36494:
		case 36495: return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
		case we:
		case Te: return Math.ceil(e / 4) * Math.ceil(t / 4) * 8;
		case Ee:
		case De: return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
	}
	throw Error(`Unable to determine texture byte length for ${n} format.`);
}
function Ka(e) {
	switch (e) {
		case o:
		case s: return {
			byteLength: 1,
			components: 1
		};
		case l:
		case c:
		case p: return {
			byteLength: 2,
			components: 1
		};
		case 1017:
		case 1018: return {
			byteLength: 2,
			components: 4
		};
		case d:
		case u:
		case f: return {
			byteLength: 4,
			components: 1
		};
		case h:
		case g: return {
			byteLength: 4,
			components: 3
		};
	}
	throw Error(`Unknown texture type ${e}.`);
}
typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "180" } })), typeof window < "u" && (window.__THREE__ ? console.warn("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = "180");
// node_modules/three/build/three.webgpu.js
var qa = /* @__PURE__ */ "alphaMap.alphaTest.anisotropy.anisotropyMap.anisotropyRotation.aoMap.aoMapIntensity.attenuationColor.attenuationDistance.bumpMap.clearcoat.clearcoatMap.clearcoatNormalMap.clearcoatNormalScale.clearcoatRoughness.color.dispersion.displacementMap.emissive.emissiveIntensity.emissiveMap.envMap.envMapIntensity.gradientMap.ior.iridescence.iridescenceIOR.iridescenceMap.iridescenceThicknessMap.lightMap.lightMapIntensity.map.matcap.metalness.metalnessMap.normalMap.normalScale.opacity.roughness.roughnessMap.sheen.sheenColor.sheenColorMap.sheenRoughnessMap.shininess.specular.specularColor.specularColorMap.specularIntensity.specularIntensityMap.specularMap.thickness.transmission.transmissionMap".split("."), Ja = /* @__PURE__ */ new WeakMap(), Ya = class {
	constructor(e) {
		this.renderObjects = /* @__PURE__ */ new WeakMap(), this.hasNode = this.containsNode(e), this.hasAnimation = e.object.isSkinnedMesh === !0, this.refreshUniforms = qa, this.renderId = 0;
	}
	firstInitialization(e) {
		return this.renderObjects.has(e) === !1 && (this.getRenderObjectData(e), !0);
	}
	needsVelocity(e) {
		let t = e.getMRT();
		return t !== null && t.has("velocity");
	}
	getRenderObjectData(e) {
		let t = this.renderObjects.get(e);
		if (t === void 0) {
			let { geometry: n, material: r, object: i } = e;
			if (t = {
				material: this.getMaterialData(r),
				geometry: {
					id: n.id,
					attributes: this.getAttributesData(n.attributes),
					indexVersion: n.index ? n.index.version : null,
					drawRange: {
						start: n.drawRange.start,
						count: n.drawRange.count
					}
				},
				worldMatrix: i.matrixWorld.clone()
			}, i.center && (t.center = i.center.clone()), i.morphTargetInfluences && (t.morphTargetInfluences = i.morphTargetInfluences.slice()), e.bundle !== null && (t.version = e.bundle.version), t.material.transmission > 0) {
				let { width: n, height: r } = e.context;
				t.bufferWidth = n, t.bufferHeight = r;
			}
			t.lights = this.getLightsData(e.lightsNode.getLights()), this.renderObjects.set(e, t);
		}
		return t;
	}
	getAttributesData(e) {
		let t = {};
		for (let n in e) t[n] = { version: e[n].version };
		return t;
	}
	containsNode(e) {
		let t = e.material;
		for (let e in t) if (t[e] && t[e].isNode) return !0;
		return e.renderer.overrideNodes.modelViewMatrix !== null || e.renderer.overrideNodes.modelNormalViewMatrix !== null;
	}
	getMaterialData(e) {
		let t = {};
		for (let n of this.refreshUniforms) {
			let r = e[n];
			r != null && (t[n] = typeof r == "object" && r.clone !== void 0 ? r.isTexture === !0 ? {
				id: r.id,
				version: r.version
			} : r.clone() : r);
		}
		return t;
	}
	equals(e, t) {
		let { object: n, material: r, geometry: i } = e, a = this.getRenderObjectData(e);
		if (a.worldMatrix.equals(n.matrixWorld) !== !0) return a.worldMatrix.copy(n.matrixWorld), !1;
		let o = a.material;
		for (let e in o) {
			let t = o[e], n = r[e];
			if (t.equals !== void 0) {
				if (t.equals(n) === !1) return t.copy(n), !1;
			} else if (n.isTexture === !0) {
				if (t.id !== n.id || t.version !== n.version) return t.id = n.id, t.version = n.version, !1;
			} else if (t !== n) return o[e] = n, !1;
		}
		if (o.transmission > 0) {
			let { width: t, height: n } = e.context;
			if (a.bufferWidth !== t || a.bufferHeight !== n) return a.bufferWidth = t, a.bufferHeight = n, !1;
		}
		let s = a.geometry, c = i.attributes, l = s.attributes, u = Object.keys(l), d = Object.keys(c);
		if (s.id !== i.id) return s.id = i.id, !1;
		if (u.length !== d.length) return a.geometry.attributes = this.getAttributesData(c), !1;
		for (let e of u) {
			let t = l[e], n = c[e];
			if (n === void 0) return delete l[e], !1;
			if (t.version !== n.version) return t.version = n.version, !1;
		}
		let f = i.index, p = s.indexVersion, m = f ? f.version : null;
		if (p !== m) return s.indexVersion = m, !1;
		if (s.drawRange.start !== i.drawRange.start || s.drawRange.count !== i.drawRange.count) return s.drawRange.start = i.drawRange.start, s.drawRange.count = i.drawRange.count, !1;
		if (a.morphTargetInfluences) {
			let e = !1;
			for (let t = 0; t < a.morphTargetInfluences.length; t++) a.morphTargetInfluences[t] !== n.morphTargetInfluences[t] && (e = !0);
			if (e) return !0;
		}
		if (a.lights) {
			for (let e = 0; e < t.length; e++) if (a.lights[e].map !== t[e].map) return !1;
		}
		return a.center && a.center.equals(n.center) === !1 ? (a.center.copy(n.center), !0) : (e.bundle !== null && (a.version = e.bundle.version), !0);
	}
	getLightsData(e) {
		let t = [];
		for (let n of e) n.isSpotLight === !0 && n.map !== null && t.push({ map: n.map.version });
		return t;
	}
	getLights(e, t) {
		if (Ja.has(e)) {
			let n = Ja.get(e);
			if (n.renderId === t) return n.lightsData;
		}
		let n = this.getLightsData(e.getLights());
		return Ja.set(e, {
			renderId: t,
			lightsData: n
		}), n;
	}
	needsRefresh(e, t) {
		if (this.hasNode || this.hasAnimation || this.firstInitialization(e) || this.needsVelocity(t.renderer)) return !0;
		let { renderId: n } = t;
		if (this.renderId !== n) return this.renderId = n, !0;
		let r = e.object.static === !0, i = e.bundle !== null && e.bundle.static === !0 && this.getRenderObjectData(e).version === e.bundle.version;
		if (r || i) return !1;
		let a = this.getLights(e.lightsNode, n);
		return this.equals(e, a) !== !0;
	}
};
function Xa(e, t = 0) {
	let n = 3735928559 ^ t, r = 1103547991 ^ t;
	if (e instanceof Array) for (let t = 0, i; t < e.length; t++) i = e[t], n = Math.imul(n ^ i, 2654435761), r = Math.imul(r ^ i, 1597334677);
	else for (let t = 0, i; t < e.length; t++) i = e.charCodeAt(t), n = Math.imul(n ^ i, 2654435761), r = Math.imul(r ^ i, 1597334677);
	return n = Math.imul(n ^ n >>> 16, 2246822507), n ^= Math.imul(r ^ r >>> 13, 3266489909), r = Math.imul(r ^ r >>> 16, 2246822507), r ^= Math.imul(n ^ n >>> 13, 3266489909), 4294967296 * (2097151 & r) + (n >>> 0);
}
var Za = (e) => Xa(e), Qa = (e) => Xa(e), $a = (...e) => Xa(e);
function eo(e, t = !1) {
	let n = [];
	e.isNode === !0 && n.push(e.id);
	for (let { property: r, childNode: i } of to(e)) n.push(Xa(r.slice(0, -4)), i.getCacheKey(t));
	return Xa(n);
}
function* to(e, t = !1) {
	for (let n of Object.getOwnPropertyNames(e)) {
		if (n.startsWith("_") === !0) continue;
		let r = e[n];
		if (Array.isArray(r) === !0) for (let e = 0; e < r.length; e++) {
			let i = r[e];
			i && (i.isNode === !0 || t && typeof i.toJSON == "function") && (yield {
				property: n,
				index: e,
				childNode: i
			});
		}
		else if (r && r.isNode === !0) yield {
			property: n,
			childNode: r
		};
		else if (r && Object.getPrototypeOf(r) === Object.prototype) for (let e in r) {
			if (e.startsWith("_") === !0) continue;
			let i = r[e];
			i && (i.isNode === !0 || t && typeof i.toJSON == "function") && (yield {
				property: n,
				index: e,
				childNode: i
			});
		}
	}
}
var no = /*@__PURE__*/ new Map([
	[1, "float"],
	[2, "vec2"],
	[3, "vec3"],
	[4, "vec4"],
	[9, "mat3"],
	[16, "mat4"]
]), ro = /*@__PURE__*/ new WeakMap();
function io(e) {
	return no.get(e);
}
function ao(e) {
	if (e == null) return null;
	let t = typeof e;
	return e.isNode === !0 ? "node" : t === "number" ? "float" : t === "boolean" ? "bool" : t === "string" ? "string" : t === "function" ? "shader" : e.isVector2 === !0 ? "vec2" : e.isVector3 === !0 ? "vec3" : e.isVector4 === !0 ? "vec4" : e.isMatrix2 === !0 ? "mat2" : e.isMatrix3 === !0 ? "mat3" : e.isMatrix4 === !0 ? "mat4" : e.isColor === !0 ? "color" : e instanceof ArrayBuffer ? "ArrayBuffer" : null;
}
function oo(e, ...t) {
	let n = e ? e.slice(-4) : void 0;
	return t.length === 1 && (n === "vec2" ? t = [t[0], t[0]] : n === "vec3" ? t = [
		t[0],
		t[0],
		t[0]
	] : n === "vec4" && (t = [
		t[0],
		t[0],
		t[0],
		t[0]
	])), e === "color" ? new j(...t) : n === "vec2" ? new D(...t) : n === "vec3" ? new O(...t) : n === "vec4" ? new A(...t) : n === "mat2" ? new Wa(...t) : n === "mat3" ? new ht(...t) : n === "mat4" ? new fn(...t) : e === "bool" ? t[0] || !1 : e === "float" || e === "int" || e === "uint" ? t[0] || 0 : e === "string" ? t[0] || "" : e === "ArrayBuffer" ? lo(t[0]) : null;
}
function so(e) {
	let t = ro.get(e);
	return t === void 0 && (t = {}, ro.set(e, t)), t;
}
function co(e) {
	let t = "", n = new Uint8Array(e);
	for (let e = 0; e < n.length; e++) t += String.fromCharCode(n[e]);
	return btoa(t);
}
function lo(e) {
	return Uint8Array.from(atob(e), (e) => e.charCodeAt(0)).buffer;
}
var uo = {
	VERTEX: "vertex",
	FRAGMENT: "fragment"
}, M = {
	NONE: "none",
	FRAME: "frame",
	RENDER: "render",
	OBJECT: "object"
}, fo = {
	READ_ONLY: "readOnly",
	WRITE_ONLY: "writeOnly",
	READ_WRITE: "readWrite"
}, po = ["fragment", "vertex"], mo = [
	"setup",
	"analyze",
	"generate"
], ho = [...po, "compute"], go = [
	"x",
	"y",
	"z",
	"w"
], _o = {
	analyze: "setup",
	generate: "analyze"
}, vo = 0, N = class extends Be {
	static get type() {
		return "Node";
	}
	constructor(e = null) {
		super(), this.nodeType = e, this.updateType = M.NONE, this.updateBeforeType = M.NONE, this.updateAfterType = M.NONE, this.uuid = dt.generateUUID(), this.version = 0, this.global = !1, this.parents = !1, this.isNode = !0, this._cacheKey = null, this._cacheKeyVersion = 0, Object.defineProperty(this, "id", { value: vo++ });
	}
	set needsUpdate(e) {
		e === !0 && this.version++;
	}
	get type() {
		return this.constructor.type;
	}
	onUpdate(e, t) {
		return this.updateType = t, this.update = e.bind(this), this;
	}
	onFrameUpdate(e) {
		return this.onUpdate(e, M.FRAME);
	}
	onRenderUpdate(e) {
		return this.onUpdate(e, M.RENDER);
	}
	onObjectUpdate(e) {
		return this.onUpdate(e, M.OBJECT);
	}
	onReference(e) {
		return this.updateReference = e.bind(this), this;
	}
	updateReference() {
		return this;
	}
	isGlobal() {
		return this.global;
	}
	*getChildren() {
		for (let { childNode: e } of to(this)) yield e;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	traverse(e) {
		e(this);
		for (let t of this.getChildren()) t.traverse(e);
	}
	getCacheKey(e = !1) {
		return e ||= this.version !== this._cacheKeyVersion, (e === !0 || this._cacheKey === null) && (this._cacheKey = $a(eo(this, e), this.customCacheKey()), this._cacheKeyVersion = this.version), this._cacheKey;
	}
	customCacheKey() {
		return 0;
	}
	getScope() {
		return this;
	}
	getHash() {
		return this.uuid;
	}
	getUpdateType() {
		return this.updateType;
	}
	getUpdateBeforeType() {
		return this.updateBeforeType;
	}
	getUpdateAfterType() {
		return this.updateAfterType;
	}
	getElementType(e) {
		let t = this.getNodeType(e);
		return e.getElementType(t);
	}
	getMemberType() {
		return "void";
	}
	getNodeType(e) {
		let t = e.getNodeProperties(this);
		return t.outputNode ? t.outputNode.getNodeType(e) : this.nodeType;
	}
	getShared(e) {
		let t = this.getHash(e);
		return e.getNodeFromHash(t) || this;
	}
	getArrayCount() {
		return null;
	}
	setup(e) {
		let t = e.getNodeProperties(this), n = 0;
		for (let e of this.getChildren()) t["node" + n++] = e;
		return t.outputNode || null;
	}
	analyze(e, t = null) {
		let n = e.increaseUsage(this);
		if (this.parents === !0) {
			let n = e.getDataFromNode(this, "any");
			n.stages = n.stages || {}, n.stages[e.shaderStage] = n.stages[e.shaderStage] || [], n.stages[e.shaderStage].push(t);
		}
		if (n === 1) {
			let t = e.getNodeProperties(this);
			for (let n of Object.values(t)) n && n.isNode === !0 && n.build(e, this);
		}
	}
	generate(e, t) {
		let { outputNode: n } = e.getNodeProperties(this);
		if (n && n.isNode === !0) return n.build(e, t);
	}
	updateBefore() {
		console.warn("Abstract function.");
	}
	updateAfter() {
		console.warn("Abstract function.");
	}
	update() {
		console.warn("Abstract function.");
	}
	build(e, t = null) {
		let n = this.getShared(e);
		if (this !== n) return n.build(e, t);
		let r = e.getDataFromNode(this);
		r.buildStages = r.buildStages || {}, r.buildStages[e.buildStage] = !0;
		let i = _o[e.buildStage];
		if (i && r.buildStages[i] !== !0) {
			let t = e.getBuildStage();
			e.setBuildStage(i), this.build(e), e.setBuildStage(t);
		}
		e.addNode(this), e.addChain(this);
		let a = null, o = e.getBuildStage();
		if (o === "setup") {
			this.updateReference(e);
			let t = e.getNodeProperties(this);
			if (t.initialized !== !0) {
				t.initialized = !0, t.outputNode = this.setup(e) || t.outputNode || null;
				for (let n of Object.values(t)) if (n && n.isNode === !0) {
					if (n.parents === !0) {
						let t = e.getNodeProperties(n);
						t.parents = t.parents || [], t.parents.push(this);
					}
					n.build(e);
				}
			}
			a = t.outputNode;
		} else if (o === "analyze") this.analyze(e, t);
		else if (o === "generate") {
			if (this.generate.length === 1) {
				let n = this.getNodeType(e), r = e.getDataFromNode(this);
				a = r.snippet, a === void 0 ? r.generated === void 0 ? (r.generated = !0, a = this.generate(e) || "", r.snippet = a) : (console.warn("THREE.Node: Recursion detected.", this), a = "/* Recursion detected. */") : r.flowCodes !== void 0 && e.context.nodeBlock !== void 0 && e.addFlowCodeHierarchy(this, e.context.nodeBlock), a = e.format(a, n, t);
			} else a = this.generate(e, t) || "";
			a === "" && t !== null && t !== "void" && t !== "OutputType" && (console.error(`THREE.TSL: Invalid generated code, expected a "${t}".`), a = e.generateConst(t));
		}
		return e.removeChain(this), e.addSequentialNode(this), a;
	}
	getSerializeChildren() {
		return to(this);
	}
	serialize(e) {
		let t = this.getSerializeChildren(), n = {};
		for (let { property: r, index: i, childNode: a } of t) i === void 0 ? n[r] = a.toJSON(e.meta).uuid : (n[r] === void 0 && (n[r] = Number.isInteger(i) ? [] : {}), n[r][i] = a.toJSON(e.meta).uuid);
		Object.keys(n).length > 0 && (e.inputNodes = n);
	}
	deserialize(e) {
		if (e.inputNodes !== void 0) {
			let t = e.meta.nodes;
			for (let n in e.inputNodes) if (Array.isArray(e.inputNodes[n])) {
				let r = [];
				for (let i of e.inputNodes[n]) r.push(t[i]);
				this[n] = r;
			} else if (typeof e.inputNodes[n] == "object") {
				let r = {};
				for (let i in e.inputNodes[n]) r[i] = t[e.inputNodes[n][i]];
				this[n] = r;
			} else {
				let r = e.inputNodes[n];
				this[n] = t[r];
			}
		}
	}
	toJSON(e) {
		let { uuid: t, type: n } = this, r = e === void 0 || typeof e == "string";
		r && (e = {
			textures: {},
			images: {},
			nodes: {}
		});
		let i = e.nodes[t];
		i === void 0 && (i = {
			uuid: t,
			type: n,
			meta: e,
			metadata: {
				version: 4.7,
				type: "Node",
				generator: "Node.toJSON"
			}
		}, r !== !0 && (e.nodes[i.uuid] = i), this.serialize(i), delete i.meta);
		function a(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
		if (r) {
			let t = a(e.textures), n = a(e.images), r = a(e.nodes);
			t.length > 0 && (i.textures = t), n.length > 0 && (i.images = n), r.length > 0 && (i.nodes = r);
		}
		return i;
	}
}, yo = class extends N {
	static get type() {
		return "ArrayElementNode";
	}
	constructor(e, t) {
		super(), this.node = e, this.indexNode = t, this.isArrayElementNode = !0;
	}
	getNodeType(e) {
		return this.node.getElementType(e);
	}
	generate(e) {
		let t = this.indexNode.getNodeType(e);
		return `${this.node.build(e)}[ ${this.indexNode.build(e, !e.isVector(t) && e.isInteger(t) ? t : "uint")} ]`;
	}
}, bo = class extends N {
	static get type() {
		return "ConvertNode";
	}
	constructor(e, t) {
		super(), this.node = e, this.convertTo = t;
	}
	getNodeType(e) {
		let t = this.node.getNodeType(e), n = null;
		for (let r of this.convertTo.split("|")) (n === null || e.getTypeLength(t) === e.getTypeLength(r)) && (n = r);
		return n;
	}
	serialize(e) {
		super.serialize(e), e.convertTo = this.convertTo;
	}
	deserialize(e) {
		super.deserialize(e), this.convertTo = e.convertTo;
	}
	generate(e, t) {
		let n = this.node, r = this.getNodeType(e), i = n.build(e, r);
		return e.format(i, r, t);
	}
}, xo = class extends N {
	static get type() {
		return "TempNode";
	}
	constructor(e = null) {
		super(e), this.isTempNode = !0;
	}
	hasDependencies(e) {
		return e.getDataFromNode(this).usageCount > 1;
	}
	build(e, t) {
		if (e.getBuildStage() === "generate") {
			let n = e.getVectorType(this.getNodeType(e, t)), r = e.getDataFromNode(this);
			if (r.propertyName !== void 0) return e.format(r.propertyName, n, t);
			if (n !== "void" && t !== "void" && this.hasDependencies(e)) {
				let i = super.build(e, n), a = e.getVarFromNode(this, null, n), o = e.getPropertyName(a);
				return e.addLineFlowCode(`${o} = ${i}`, this), r.snippet = i, r.propertyName = o, e.format(r.propertyName, n, t);
			}
		}
		return super.build(e, t);
	}
}, So = class extends xo {
	static get type() {
		return "JoinNode";
	}
	constructor(e = [], t = null) {
		super(t), this.nodes = e;
	}
	getNodeType(e) {
		return this.nodeType === null ? e.getTypeFromLength(this.nodes.reduce((t, n) => t + e.getTypeLength(n.getNodeType(e)), 0)) : e.getVectorType(this.nodeType);
	}
	generate(e, t) {
		let n = this.getNodeType(e), r = e.getTypeLength(n), i = this.nodes, a = e.getComponentType(n), o = [], s = 0;
		for (let t of i) {
			if (s >= r) {
				console.error(`THREE.TSL: Length of parameters exceeds maximum length of function '${n}()' type.`);
				break;
			}
			let i = t.getNodeType(e), c = e.getTypeLength(i), l;
			if (s + c > r && (console.error(`THREE.TSL: Length of '${n}()' data exceeds maximum length of output type.`), c = r - s, i = e.getTypeFromLength(c)), s += c, l = t.build(e, i), e.getComponentType(i) !== a) {
				let t = e.getTypeFromLength(c, a);
				l = e.format(l, i, t);
			}
			o.push(l);
		}
		let c = `${e.getType(n)}( ${o.join(", ")} )`;
		return e.format(c, n, t);
	}
}, Co = go.join(""), wo = class extends N {
	static get type() {
		return "SplitNode";
	}
	constructor(e, t = "x") {
		super(), this.node = e, this.components = t, this.isSplitNode = !0;
	}
	getVectorLength() {
		let e = this.components.length;
		for (let t of this.components) e = Math.max(go.indexOf(t) + 1, e);
		return e;
	}
	getComponentType(e) {
		return e.getComponentType(this.node.getNodeType(e));
	}
	getNodeType(e) {
		return e.getTypeFromLength(this.components.length, this.getComponentType(e));
	}
	getScope() {
		return this.node.getScope();
	}
	generate(e, t) {
		let n = this.node, r = e.getTypeLength(n.getNodeType(e)), i = null;
		if (r > 1) {
			let a = null;
			this.getVectorLength() >= r && (a = e.getTypeFromLength(this.getVectorLength(), this.getComponentType(e)));
			let o = n.build(e, a);
			i = this.components.length === r && this.components === Co.slice(0, this.components.length) ? e.format(o, a, t) : e.format(`${o}.${this.components}`, this.getNodeType(e), t);
		} else i = n.build(e, t);
		return i;
	}
	serialize(e) {
		super.serialize(e), e.components = this.components;
	}
	deserialize(e) {
		super.deserialize(e), this.components = e.components;
	}
}, To = class extends xo {
	static get type() {
		return "SetNode";
	}
	constructor(e, t, n) {
		super(), this.sourceNode = e, this.components = t, this.targetNode = n;
	}
	getNodeType(e) {
		return this.sourceNode.getNodeType(e);
	}
	generate(e) {
		let { sourceNode: t, components: n, targetNode: r } = this, i = this.getNodeType(e), a = e.getComponentType(r.getNodeType(e)), o = e.getTypeFromLength(n.length, a), s = r.build(e, o), c = t.build(e, i), l = e.getTypeLength(i), u = [];
		for (let e = 0; e < l; e++) {
			let t = go[e];
			t === n[0] ? (u.push(s), e += n.length - 1) : u.push(c + "." + t);
		}
		return `${e.getType(i)}( ${u.join(", ")} )`;
	}
}, Eo = class extends xo {
	static get type() {
		return "FlipNode";
	}
	constructor(e, t) {
		super(), this.sourceNode = e, this.components = t;
	}
	getNodeType(e) {
		return this.sourceNode.getNodeType(e);
	}
	generate(e) {
		let { components: t, sourceNode: n } = this, r = this.getNodeType(e), i = n.build(e), a = e.getVarFromNode(this), o = e.getPropertyName(a);
		e.addLineFlowCode(o + " = " + i, this);
		let s = e.getTypeLength(r), c = [], l = 0;
		for (let e = 0; e < s; e++) {
			let n = go[e];
			n === t[l] ? (c.push("1.0 - " + (o + "." + n)), l++) : c.push(o + "." + n);
		}
		return `${e.getType(r)}( ${c.join(", ")} )`;
	}
}, Do = class extends N {
	static get type() {
		return "InputNode";
	}
	constructor(e, t = null) {
		super(t), this.isInputNode = !0, this.value = e, this.precision = null;
	}
	getNodeType() {
		return this.nodeType === null ? ao(this.value) : this.nodeType;
	}
	getInputType(e) {
		return this.getNodeType(e);
	}
	setPrecision(e) {
		return this.precision = e, this;
	}
	serialize(e) {
		super.serialize(e), e.value = this.value, this.value && this.value.toArray && (e.value = this.value.toArray()), e.valueType = ao(this.value), e.nodeType = this.nodeType, e.valueType === "ArrayBuffer" && (e.value = co(e.value)), e.precision = this.precision;
	}
	deserialize(e) {
		super.deserialize(e), this.nodeType = e.nodeType, this.value = Array.isArray(e.value) ? oo(e.valueType, ...e.value) : e.value, this.precision = e.precision || null, this.value && this.value.fromArray && (this.value = this.value.fromArray(e.value));
	}
	generate() {
		console.warn("Abstract function.");
	}
}, Oo = /float|u?int/, ko = class extends Do {
	static get type() {
		return "ConstNode";
	}
	constructor(e, t = null) {
		super(e, t), this.isConstNode = !0;
	}
	generateConst(e) {
		return e.generateConst(this.getNodeType(e), this.value);
	}
	generate(e, t) {
		let n = this.getNodeType(e);
		return Oo.test(n) && Oo.test(t) ? e.generateConst(t, this.value) : e.format(this.generateConst(e), n, t);
	}
}, Ao = class extends N {
	static get type() {
		return "MemberNode";
	}
	constructor(e, t) {
		super(), this.structNode = e, this.property = t, this.isMemberNode = !0;
	}
	hasMember(e) {
		return this.structNode.isMemberNode && this.structNode.hasMember(e) === !1 ? !1 : this.structNode.getMemberType(e, this.property) !== "void";
	}
	getNodeType(e) {
		return this.hasMember(e) === !1 ? "float" : this.structNode.getMemberType(e, this.property);
	}
	getMemberType(e, t) {
		if (this.hasMember(e) === !1) return "float";
		let n = this.getNodeType(e);
		return e.getStructTypeNode(n).getMemberType(e, t);
	}
	generate(e) {
		if (this.hasMember(e) === !1) {
			console.warn(`THREE.TSL: Member "${this.property}" does not exist in struct.`);
			let t = this.getNodeType(e);
			return e.generateConst(t);
		}
		return this.structNode.build(e) + "." + this.property;
	}
}, jo = null, Mo = /* @__PURE__ */ new Map();
function P(e, t) {
	if (Mo.has(e)) console.warn(`THREE.TSL: Redefinition of method chaining '${e}'.`);
	else {
		if (typeof t != "function") throw Error(`THREE.TSL: Node element ${e} is not a function`);
		Mo.set(e, t), e !== "assign" && (N.prototype[e] = function(...e) {
			return this.isStackNode ? this.add(t(...e)) : t(this, ...e);
		}, N.prototype[e + "Assign"] = function(...e) {
			return this.isStackNode ? this.assign(e[0], t(...e)) : this.assign(t(this, ...e));
		});
	}
}
var No = (e) => e.replace(/r|s/g, "x").replace(/g|t/g, "y").replace(/b|p/g, "z").replace(/a|q/g, "w"), Po = (e) => No(e).split("").sort().join("");
N.prototype.assign = function(...e) {
	if (this.isStackNode !== !0) return jo === null ? console.error("THREE.TSL: No stack defined for assign operation. Make sure the assign is inside a Fn().") : jo.assign(this, ...e), this;
	{
		let t = Mo.get("assign");
		return this.add(t(...e));
	}
}, N.prototype.toVarIntent = function() {
	return this;
}, N.prototype.get = function(e) {
	return new Ao(this, e);
};
var Fo = {};
function Io(e, t, n) {
	Fo[e] = Fo[t] = Fo[n] = {
		get() {
			this._cache = this._cache || {};
			let t = this._cache[e];
			return t === void 0 && (t = new wo(this, e), this._cache[e] = t), t;
		},
		set(t) {
			this[e].assign(F(t));
		}
	};
	let r = e.toUpperCase(), i = t.toUpperCase(), a = n.toUpperCase();
	N.prototype["set" + r] = N.prototype["set" + i] = N.prototype["set" + a] = function(t) {
		let n = Po(e);
		return new To(this, n, F(t));
	}, N.prototype["flip" + r] = N.prototype["flip" + i] = N.prototype["flip" + a] = function() {
		let t = Po(e);
		return new Eo(this, t);
	};
}
var Lo = [
	"x",
	"y",
	"z",
	"w"
], Ro = [
	"r",
	"g",
	"b",
	"a"
], zo = [
	"s",
	"t",
	"p",
	"q"
];
for (let e = 0; e < 4; e++) {
	let t = Lo[e], n = Ro[e], r = zo[e];
	Io(t, n, r);
	for (let i = 0; i < 4; i++) {
		t = Lo[e] + Lo[i], n = Ro[e] + Ro[i], r = zo[e] + zo[i], Io(t, n, r);
		for (let a = 0; a < 4; a++) {
			t = Lo[e] + Lo[i] + Lo[a], n = Ro[e] + Ro[i] + Ro[a], r = zo[e] + zo[i] + zo[a], Io(t, n, r);
			for (let o = 0; o < 4; o++) t = Lo[e] + Lo[i] + Lo[a] + Lo[o], n = Ro[e] + Ro[i] + Ro[a] + Ro[o], r = zo[e] + zo[i] + zo[a] + zo[o], Io(t, n, r);
		}
	}
}
for (let e = 0; e < 32; e++) Fo[e] = {
	get() {
		this._cache = this._cache || {};
		let t = this._cache[e];
		return t === void 0 && (t = new yo(this, new ko(e, "uint")), this._cache[e] = t), t;
	},
	set(t) {
		this[e].assign(F(t));
	}
};
Object.defineProperties(N.prototype, Fo);
var Bo = /* @__PURE__ */ new WeakMap(), Vo = function(e, t = null) {
	let n = ao(e);
	return n === "node" ? e : t === null && (n === "float" || n === "boolean") || n && n !== "shader" && n !== "string" ? F(os(e, t)) : n === "shader" ? e.isFn ? e : z(e) : e;
}, Ho = function(e, t = null) {
	for (let n in e) e[n] = F(e[n], t);
	return e;
}, Uo = function(e, t = null) {
	let n = e.length;
	for (let r = 0; r < n; r++) e[r] = F(e[r], t);
	return e;
}, Wo = function(e, t = null, n = null, r = null) {
	function i(e) {
		return r === null ? e = F(e) : (e = F(Object.assign(e, r)), r.intent === !0 && (e = e.toVarIntent())), e;
	}
	let a, o = t, s, c;
	function l(t) {
		let n;
		return n = o ? /[a-z]/i.test(o) ? o + "()" : o : e.type, s !== void 0 && t.length < s ? (console.error(`THREE.TSL: "${n}" parameter length is less than minimum required.`), t.concat(Array(s - t.length).fill(0))) : c !== void 0 && t.length > c ? (console.error(`THREE.TSL: "${n}" parameter length exceeds limit.`), t.slice(0, c)) : t;
	}
	return t === null ? a = (...t) => i(new e(...ps(l(t)))) : n === null ? a = (...n) => i(new e(t, ...ps(l(n)))) : (n = F(n), a = (...r) => i(new e(t, ...ps(l(r)), n))), a.setParameterLength = (...e) => (e.length === 1 ? s = c = e[0] : e.length === 2 && ([s, c] = e), a), a.setName = (e) => (o = e, a), a;
}, Go = function(e, ...t) {
	return F(new e(...ps(t)));
}, Ko = class extends N {
	constructor(e, t) {
		super(), this.shaderNode = e, this.rawInputs = t, this.isShaderCallNodeInternal = !0;
	}
	getNodeType(e) {
		return this.shaderNode.nodeType || this.getOutputNode(e).getNodeType(e);
	}
	getMemberType(e, t) {
		return this.getOutputNode(e).getMemberType(e, t);
	}
	call(e) {
		let { shaderNode: t, rawInputs: n } = this, r = e.getNodeProperties(t), i = e.getClosestSubBuild(t.subBuilds) || "", a = i || "default";
		if (r[a]) return r[a];
		let o = e.subBuildFn;
		e.subBuildFn = i;
		let s = null;
		if (t.layout) {
			let r = Bo.get(e.constructor);
			r === void 0 && (r = /* @__PURE__ */ new WeakMap(), Bo.set(e.constructor, r));
			let i = r.get(t);
			i === void 0 && (i = F(e.buildFunctionNode(t)), r.set(t, i)), e.addInclude(i);
			let a = n ? qo(n) : null;
			s = F(i.call(a));
		} else {
			let r = new Proxy(e, { get: (e, t, n) => {
				let r;
				return r = Symbol.iterator === t ? function* () {
					yield;
				} : Reflect.get(e, t, n), r;
			} }), i = n ? Jo(n) : null, a = Array.isArray(n) ? n.length > 0 : n !== null, o = t.jsFunc;
			s = F(a || o.length > 1 ? o(i, r) : o(r));
		}
		return e.subBuildFn = o, t.once && (r[a] = s), s;
	}
	setupOutput(e) {
		return e.addStack(), e.stack.outputNode = this.call(e), e.removeStack();
	}
	getOutputNode(e) {
		let t = e.getNodeProperties(this), n = e.getSubBuildOutput(this);
		return t[n] = t[n] || this.setupOutput(e), t[n].subBuild = e.getClosestSubBuild(this), t[n];
	}
	build(e, t = null) {
		let n = null, r = e.getBuildStage(), i = e.getNodeProperties(this), a = e.getSubBuildOutput(this), o = this.getOutputNode(e);
		if (r === "setup") {
			let t = e.getSubBuildProperty("initialized", this);
			if (i[t] !== !0 && (i[t] = !0, i[a] = this.getOutputNode(e), i[a].build(e), this.shaderNode.subBuilds)) for (let t of e.chaining) {
				let n = e.getDataFromNode(t, "any");
				n.subBuilds = n.subBuilds || /* @__PURE__ */ new Set();
				for (let e of this.shaderNode.subBuilds) n.subBuilds.add(e);
			}
			n = i[a];
		} else r === "analyze" ? o.build(e, t) : r === "generate" && (n = o.build(e, t) || "");
		return n;
	}
};
function qo(e) {
	let t;
	return fs(e), t = e[0] && (e[0].isNode || Object.getPrototypeOf(e[0]) !== Object.prototype) ? [...e] : e[0], t;
}
function Jo(e) {
	let t = 0;
	return fs(e), new Proxy(e, { get: (n, r, i) => {
		let a;
		if (r === "length") return a = e.length, a;
		if (Symbol.iterator === r) a = function* () {
			for (let t of e) yield F(t);
		};
		else {
			if (e.length > 0) {
				if (Object.getPrototypeOf(e[0]) === Object.prototype) {
					let n = e[0];
					a = n[r] === void 0 ? n[t++] : Reflect.get(n, r, i);
				} else e[0] instanceof N && (a = e[r] === void 0 ? e[t++] : Reflect.get(e, r, i));
			} else a = Reflect.get(n, r, i);
			a = F(a);
		}
		return a;
	} });
}
var Yo = class extends N {
	constructor(e, t) {
		super(t), this.jsFunc = e, this.layout = null, this.global = !0, this.once = !1;
	}
	setLayout(e) {
		return this.layout = e, this;
	}
	call(e = null) {
		return F(new Ko(this, e));
	}
	setup() {
		return this.call();
	}
}, Xo = [!1, !0], Zo = [
	0,
	1,
	2,
	3
], Qo = [-1, -2], $o = [
	.5,
	1.5,
	1 / 3,
	1e-6,
	1e6,
	Math.PI,
	Math.PI * 2,
	1 / Math.PI,
	2 / Math.PI,
	1 / (Math.PI * 2),
	Math.PI / 2
], es = /* @__PURE__ */ new Map();
for (let e of Xo) es.set(e, new ko(e));
var ts = /* @__PURE__ */ new Map();
for (let e of Zo) ts.set(e, new ko(e, "uint"));
var ns = new Map([...ts].map((e) => new ko(e.value, "int")));
for (let e of Qo) ns.set(e, new ko(e, "int"));
var rs = new Map([...ns].map((e) => new ko(e.value)));
for (let e of $o) rs.set(e, new ko(e));
for (let e of $o) rs.set(-e, new ko(-e));
var is = {
	bool: es,
	uint: ts,
	ints: ns,
	float: rs
}, as = new Map([...es, ...rs]), os = (e, t) => as.has(e) ? as.get(e) : e.isNode === !0 ? e : new ko(e, t), ss = function(e, t = null) {
	return (...n) => {
		for (let t of n) if (t === void 0) return console.error(`THREE.TSL: Invalid parameter for the type "${e}".`), F(new ko(0, e));
		if ((n.length === 0 || ![
			"bool",
			"float",
			"int",
			"uint"
		].includes(e) && n.every((e) => {
			let t = typeof e;
			return t !== "object" && t !== "function";
		})) && (n = [oo(e, ...n)]), n.length === 1 && t !== null && t.has(n[0])) return ds(t.get(n[0]));
		if (n.length === 1) {
			let t = os(n[0], e);
			return t.nodeType === e ? ds(t) : ds(new bo(t, e));
		}
		return ds(new So(n.map((e) => os(e)), e));
	};
}, cs = (e) => typeof e == "object" && e ? e.value : e, ls = (e) => e == null ? null : e.nodeType || e.convertTo || (typeof e == "string" ? e : null);
function us(e, t) {
	return new Yo(e, t);
}
var F = (e, t = null) => Vo(e, t), ds = (e, t = null) => F(e, t).toVarIntent(), fs = (e, t = null) => new Ho(e, t), ps = (e, t = null) => new Uo(e, t), I = (e, t = null, n = null, r = null) => new Wo(e, t, n, r), L = (e, ...t) => new Go(e, ...t), R = (e, t = null, n = null, r = {}) => new Wo(e, t, n, {
	intent: !0,
	...r
}), ms = 0, hs = class extends N {
	constructor(e, t = null) {
		super();
		let n = null;
		t !== null && (typeof t == "object" ? n = t.return : (typeof t == "string" ? n = t : console.error("THREE.TSL: Invalid layout type."), t = null)), this.shaderNode = new us(e, n), t !== null && this.setLayout(t), this.isFn = !0;
	}
	setLayout(e) {
		let t = this.shaderNode.nodeType;
		if (typeof e.inputs != "object") {
			let n = {
				name: "fn" + ms++,
				type: t,
				inputs: []
			};
			for (let t in e) t !== "return" && n.inputs.push({
				name: t,
				type: e[t]
			});
			e = n;
		}
		return this.shaderNode.setLayout(e), this;
	}
	getNodeType(e) {
		return this.shaderNode.getNodeType(e) || "float";
	}
	call(...e) {
		let t = this.shaderNode.call(e);
		return this.shaderNode.nodeType === "void" && t.toStack(), t.toVarIntent();
	}
	once(e = null) {
		return this.shaderNode.once = !0, this.shaderNode.subBuilds = e, this;
	}
	generate(e) {
		let t = this.getNodeType(e);
		return console.error("THREE.TSL: \"Fn()\" was declared but not invoked. Try calling it like \"Fn()( ...params )\"."), e.generateConst(t);
	}
};
function z(e, t = null) {
	let n = new hs(e, t);
	return new Proxy(() => {}, {
		apply(e, t, r) {
			return n.call(...r);
		},
		get(e, t, r) {
			return Reflect.get(n, t, r);
		},
		set(e, t, r, i) {
			return Reflect.set(n, t, r, i);
		}
	});
}
var gs = (e) => {
	jo = e;
}, _s = () => jo, vs = (...e) => jo.If(...e);
function ys(e) {
	return jo && jo.add(e), e;
}
P("toStack", ys);
var bs = new ss("color"), B = new ss("float", is.float), xs = new ss("int", is.ints), Ss = new ss("uint", is.uint), Cs = new ss("bool", is.bool), V = new ss("vec2"), ws = new ss("ivec2"), Ts = new ss("uvec2"), Es = new ss("bvec2"), H = new ss("vec3"), Ds = new ss("ivec3"), Os = new ss("uvec3"), ks = new ss("bvec3"), U = new ss("vec4"), As = new ss("ivec4"), js = new ss("uvec4"), Ms = new ss("bvec4"), Ns = new ss("mat2"), Ps = new ss("mat3"), Fs = new ss("mat4");
P("toColor", bs), P("toFloat", B), P("toInt", xs), P("toUint", Ss), P("toBool", Cs), P("toVec2", V), P("toIVec2", ws), P("toUVec2", Ts), P("toBVec2", Es), P("toVec3", H), P("toIVec3", Ds), P("toUVec3", Os), P("toBVec3", ks), P("toVec4", U), P("toIVec4", As), P("toUVec4", js), P("toBVec4", Ms), P("toMat2", Ns), P("toMat3", Ps), P("toMat4", Fs), P("element", /* @__PURE__ */ I(yo).setParameterLength(2)), P("convert", (e, t) => F(new bo(F(e), t))), P("append", (e) => (console.warn("THREE.TSL: .append() has been renamed to .toStack()."), ys(e)));
var Is = class extends N {
	static get type() {
		return "PropertyNode";
	}
	constructor(e, t = null, n = !1) {
		super(e), this.name = t, this.varying = n, this.isPropertyNode = !0, this.global = !0;
	}
	getHash(e) {
		return this.name || super.getHash(e);
	}
	generate(e) {
		let t;
		return this.varying === !0 ? (t = e.getVaryingFromNode(this, this.name), t.needsInterpolation = !0) : t = e.getVarFromNode(this, this.name), e.getPropertyName(t);
	}
}, Ls = (e, t) => F(new Is(e, t)), Rs = (e, t) => F(new Is(e, t, !0)), W = /*@__PURE__*/ L(Is, "vec4", "DiffuseColor"), zs = /*@__PURE__*/ L(Is, "vec3", "EmissiveColor"), Bs = /*@__PURE__*/ L(Is, "float", "Roughness"), Vs = /*@__PURE__*/ L(Is, "float", "Metalness"), Hs = /*@__PURE__*/ L(Is, "float", "Clearcoat"), Us = /*@__PURE__*/ L(Is, "float", "ClearcoatRoughness"), Ws = /*@__PURE__*/ L(Is, "vec3", "Sheen"), Gs = /*@__PURE__*/ L(Is, "float", "SheenRoughness"), Ks = /*@__PURE__*/ L(Is, "float", "Iridescence"), qs = /*@__PURE__*/ L(Is, "float", "IridescenceIOR"), Js = /*@__PURE__*/ L(Is, "float", "IridescenceThickness"), Ys = /*@__PURE__*/ L(Is, "float", "AlphaT"), Xs = /*@__PURE__*/ L(Is, "float", "Anisotropy"), Zs = /*@__PURE__*/ L(Is, "vec3", "AnisotropyT"), Qs = /*@__PURE__*/ L(Is, "vec3", "AnisotropyB"), $s = /*@__PURE__*/ L(Is, "color", "SpecularColor"), ec = /*@__PURE__*/ L(Is, "float", "SpecularF90"), tc = /*@__PURE__*/ L(Is, "float", "Shininess"), nc = /*@__PURE__*/ L(Is, "vec4", "Output"), rc = /*@__PURE__*/ L(Is, "float", "dashSize"), ic = /*@__PURE__*/ L(Is, "float", "gapSize"), ac = /*@__PURE__*/ L(Is, "float", "IOR"), oc = /*@__PURE__*/ L(Is, "float", "Transmission"), sc = /*@__PURE__*/ L(Is, "float", "Thickness"), cc = /*@__PURE__*/ L(Is, "float", "AttenuationDistance"), lc = /*@__PURE__*/ L(Is, "color", "AttenuationColor"), uc = /*@__PURE__*/ L(Is, "float", "Dispersion"), dc = class extends N {
	static get type() {
		return "UniformGroupNode";
	}
	constructor(e, t = !1, n = 1) {
		super("string"), this.name = e, this.shared = t, this.order = n, this.isUniformGroup = !0;
	}
	serialize(e) {
		super.serialize(e), e.name = this.name, e.version = this.version, e.shared = this.shared;
	}
	deserialize(e) {
		super.deserialize(e), this.name = e.name, this.version = e.version, this.shared = e.shared;
	}
}, fc = (e) => new dc(e), pc = (e, t = 0) => new dc(e, !0, t), mc = /*@__PURE__*/ pc("frame"), G = /*@__PURE__*/ pc("render"), hc = /*@__PURE__*/ fc("object"), gc = class extends Do {
	static get type() {
		return "UniformNode";
	}
	constructor(e, t = null) {
		super(e, t), this.isUniformNode = !0, this.name = "", this.groupNode = hc;
	}
	setName(e) {
		return this.name = e, this;
	}
	label(e) {
		return console.warn("THREE.TSL: \"label()\" has been deprecated. Use \"setName()\" instead."), this.setName(e);
	}
	setGroup(e) {
		return this.groupNode = e, this;
	}
	getGroup() {
		return this.groupNode;
	}
	getUniformHash(e) {
		return this.getHash(e);
	}
	onUpdate(e, t) {
		return e = e.bind(this), super.onUpdate((t) => {
			let n = e(t, this);
			n !== void 0 && (this.value = n);
		}, t);
	}
	getInputType(e) {
		let t = super.getInputType(e);
		return t === "bool" && (t = "uint"), t;
	}
	generate(e, t) {
		let n = this.getNodeType(e), r = this.getUniformHash(e), i = e.getNodeFromHash(r);
		i === void 0 && (e.setHashNode(this, r), i = this);
		let a = i.getInputType(e), o = e.getUniformFromNode(i, a, e.shaderStage, this.name || e.context.nodeName), s = e.getPropertyName(o);
		e.context.nodeName !== void 0 && delete e.context.nodeName;
		let c = s;
		if (n === "bool") {
			let t = e.getDataFromNode(this), r = t.propertyName;
			if (r === void 0) {
				let i = e.getVarFromNode(this, null, "bool");
				r = e.getPropertyName(i), t.propertyName = r, c = e.format(s, a, n), e.addLineFlowCode(`${r} = ${c}`, this);
			}
			c = r;
		}
		return e.format(c, n, t);
	}
}, K = (e, t) => {
	let n = ls(t || e);
	return n === e && (e = oo(n)), e = e && e.isNode === !0 ? e.node && e.node.value || e.value : e, F(new gc(e, n));
}, _c = class extends xo {
	static get type() {
		return "ArrayNode";
	}
	constructor(e, t, n = null) {
		super(e), this.count = t, this.values = n, this.isArrayNode = !0;
	}
	getArrayCount() {
		return this.count;
	}
	getNodeType(e) {
		return this.nodeType === null && (this.nodeType = this.values[0].getNodeType(e)), this.nodeType;
	}
	getElementType(e) {
		return this.getNodeType(e);
	}
	generate(e) {
		let t = this.getNodeType(e);
		return e.generateArray(t, this.count, this.values);
	}
}, vc = (...e) => {
	let t;
	if (e.length === 1) {
		let n = e[0];
		t = new _c(null, n.length, n);
	} else {
		let n = e[0], r = e[1];
		t = new _c(n, r);
	}
	return F(t);
};
P("toArray", (e, t) => vc(Array(t).fill(e))), P("assign", /* @__PURE__ */ I(class extends xo {
	static get type() {
		return "AssignNode";
	}
	constructor(e, t) {
		super(), this.targetNode = e, this.sourceNode = t, this.isAssignNode = !0;
	}
	hasDependencies() {
		return !1;
	}
	getNodeType(e, t) {
		return t === "void" ? "void" : this.targetNode.getNodeType(e);
	}
	needsSplitAssign(e) {
		let { targetNode: t } = this;
		if (e.isAvailable("swizzleAssign") === !1 && t.isSplitNode && t.components.length > 1) {
			let n = e.getTypeLength(t.node.getNodeType(e));
			return go.join("").slice(0, n) !== t.components;
		}
		return !1;
	}
	setup(e) {
		let { targetNode: t, sourceNode: n } = this, r = t.getScope(), i = e.getNodeProperties(r);
		i.assign = !0;
		let a = e.getNodeProperties(this);
		a.sourceNode = n, a.targetNode = t.context({ assign: !0 });
	}
	generate(e, t) {
		let { targetNode: n, sourceNode: r } = e.getNodeProperties(this), i = this.needsSplitAssign(e), a = n.build(e), o = n.getNodeType(e), s = r.build(e, o), c = r.getNodeType(e), l = e.getDataFromNode(this), u;
		if (l.initialized === !0) t !== "void" && (u = a);
		else if (i) {
			let r = e.getVarFromNode(this, null, o), i = e.getPropertyName(r);
			e.addLineFlowCode(`${i} = ${s}`, this);
			let c = n.node, l = c.node.context({ assign: !0 }).build(e);
			for (let t = 0; t < c.components.length; t++) {
				let n = c.components[t];
				e.addLineFlowCode(`${l}.${n} = ${i}[ ${t} ]`, this);
			}
			t !== "void" && (u = a);
		} else u = `${a} = ${s}`, (t === "void" || c === "void") && (e.addLineFlowCode(u, this), t !== "void" && (u = a));
		return l.initialized = !0, e.format(u, o, t);
	}
}).setParameterLength(2));
var yc = class extends xo {
	static get type() {
		return "FunctionCallNode";
	}
	constructor(e = null, t = {}) {
		super(), this.functionNode = e, this.parameters = t;
	}
	setParameters(e) {
		return this.parameters = e, this;
	}
	getParameters() {
		return this.parameters;
	}
	getNodeType(e) {
		return this.functionNode.getNodeType(e);
	}
	getMemberType(e, t) {
		return this.functionNode.getMemberType(e, t);
	}
	generate(e) {
		let t = [], n = this.functionNode, r = n.getInputs(e), i = this.parameters, a = (t, n) => {
			let r = n.type, i = r === "pointer", a;
			return a = i ? "&" + t.build(e) : t.build(e, r), a;
		};
		if (Array.isArray(i)) {
			if (i.length > r.length) console.error("THREE.TSL: The number of provided parameters exceeds the expected number of inputs in 'Fn()'."), i.length = r.length;
			else if (i.length < r.length) for (console.error("THREE.TSL: The number of provided parameters is less than the expected number of inputs in 'Fn()'."); i.length < r.length;) i.push(B(0));
			for (let e = 0; e < i.length; e++) t.push(a(i[e], r[e]));
		} else for (let e of r) {
			let n = i[e.name];
			n === void 0 ? (console.error(`THREE.TSL: Input '${e.name}' not found in \'Fn()\'.`), t.push(a(B(0), e))) : t.push(a(n, e));
		}
		return `${n.build(e, "property")}( ${t.join(", ")} )`;
	}
};
P("call", (e, ...t) => (t = t.length > 1 || t[0] && t[0].isNode === !0 ? ps(t) : fs(t[0]), F(new yc(F(e), t))));
var bc = {
	"==": "equal",
	"!=": "notEqual",
	"<": "lessThan",
	">": "greaterThan",
	"<=": "lessThanEqual",
	">=": "greaterThanEqual",
	"%": "mod"
}, xc = class e extends xo {
	static get type() {
		return "OperatorNode";
	}
	constructor(t, n, r, ...i) {
		if (super(), i.length > 0) {
			let a = new e(t, n, r);
			for (let n = 0; n < i.length - 1; n++) a = new e(t, a, i[n]);
			n = a, r = i[i.length - 1];
		}
		this.op = t, this.aNode = n, this.bNode = r, this.isOperatorNode = !0;
	}
	getOperatorMethod(e, t) {
		return e.getMethod(bc[this.op], t);
	}
	getNodeType(e, t = null) {
		let n = this.op, r = this.aNode, i = this.bNode, a = r.getNodeType(e), o = i ? i.getNodeType(e) : null;
		if (a === "void" || o === "void") return t || "void";
		if (n === "%") return a;
		if (n === "~" || n === "&" || n === "|" || n === "^" || n === ">>" || n === "<<") return e.getIntegerType(a);
		if (n === "!" || n === "&&" || n === "||" || n === "^^") return "bool";
		if (n === "==" || n === "!=" || n === "<" || n === ">" || n === "<=" || n === ">=") {
			let t = Math.max(e.getTypeLength(a), e.getTypeLength(o));
			return t > 1 ? `bvec${t}` : "bool";
		}
		if (e.isMatrix(a)) {
			if (o === "float") return a;
			if (e.isVector(o)) return e.getVectorFromMatrix(a);
			if (e.isMatrix(o)) return a;
		} else if (e.isMatrix(o)) {
			if (a === "float") return o;
			if (e.isVector(a)) return e.getVectorFromMatrix(o);
		}
		return e.getTypeLength(o) > e.getTypeLength(a) ? o : a;
	}
	generate(e, t) {
		let n = this.op, { aNode: r, bNode: i } = this, a = this.getNodeType(e, t), o = null, s = null;
		a === "void" ? o = s = a : (o = r.getNodeType(e), s = i ? i.getNodeType(e) : null, n === "<" || n === ">" || n === "<=" || n === ">=" || n === "==" || n === "!=" ? e.isVector(o) ? s = o : e.isVector(s) ? o = s : o !== s && (o = s = "float") : n === ">>" || n === "<<" ? (o = a, s = e.changeComponentType(s, "uint")) : n === "%" ? (o = a, s = e.isInteger(o) && e.isInteger(s) ? s : o) : e.isMatrix(o) ? s === "float" ? s = "float" : e.isVector(s) ? s = e.getVectorFromMatrix(o) : e.isMatrix(s) || (o = s = a) : o = e.isMatrix(s) ? o === "float" ? "float" : e.isVector(o) ? e.getVectorFromMatrix(s) : s = a : s = a);
		let c = r.build(e, o), l = i ? i.build(e, s) : null, u = e.getFunctionOperator(n);
		if (t !== "void") {
			let r = e.renderer.coordinateSystem === Re;
			if (n === "==" || n === "!=" || n === "<" || n === ">" || n === "<=" || n === ">=") return r && e.isVector(o) ? e.format(`${this.getOperatorMethod(e, t)}( ${c}, ${l} )`, a, t) : e.format(`( ${c} ${n} ${l} )`, a, t);
			if (n === "%") return e.isInteger(s) ? e.format(`( ${c} % ${l} )`, a, t) : e.format(`${this.getOperatorMethod(e, a)}( ${c}, ${l} )`, a, t);
			if (n === "!" || n === "~") return e.format(`(${n}${c})`, o, t);
			if (u) return e.format(`${u}( ${c}, ${l} )`, a, t);
			if (e.isMatrix(o) && s === "float") return e.format(`( ${l} ${n} ${c} )`, a, t);
			if (o === "float" && e.isMatrix(s)) return e.format(`${c} ${n} ${l}`, a, t);
			{
				let i = `( ${c} ${n} ${l} )`;
				return !r && a === "bool" && e.isVector(o) && e.isVector(s) && (i = `all${i}`), e.format(i, a, t);
			}
		}
		if (o !== "void") return u ? e.format(`${u}( ${c}, ${l} )`, a, t) : e.isMatrix(o) && s === "float" ? e.format(`${l} ${n} ${c}`, a, t) : e.format(`${c} ${n} ${l}`, a, t);
	}
	serialize(e) {
		super.serialize(e), e.op = this.op;
	}
	deserialize(e) {
		super.deserialize(e), this.op = e.op;
	}
}, Sc = /*@__PURE__*/ R(xc, "+").setParameterLength(2, Infinity).setName("add"), Cc = /*@__PURE__*/ R(xc, "-").setParameterLength(2, Infinity).setName("sub"), q = /*@__PURE__*/ R(xc, "*").setParameterLength(2, Infinity).setName("mul"), wc = /*@__PURE__*/ R(xc, "/").setParameterLength(2, Infinity).setName("div"), Tc = /*@__PURE__*/ R(xc, "%").setParameterLength(2).setName("mod"), Ec = /*@__PURE__*/ R(xc, "==").setParameterLength(2).setName("equal"), Dc = /*@__PURE__*/ R(xc, "!=").setParameterLength(2).setName("notEqual"), Oc = /*@__PURE__*/ R(xc, "<").setParameterLength(2).setName("lessThan"), kc = /*@__PURE__*/ R(xc, ">").setParameterLength(2).setName("greaterThan"), Ac = /*@__PURE__*/ R(xc, "<=").setParameterLength(2).setName("lessThanEqual"), jc = /*@__PURE__*/ R(xc, ">=").setParameterLength(2).setName("greaterThanEqual"), Mc = /*@__PURE__*/ R(xc, "&&").setParameterLength(2, Infinity).setName("and"), Nc = /*@__PURE__*/ R(xc, "||").setParameterLength(2, Infinity).setName("or"), Pc = /*@__PURE__*/ R(xc, "!").setParameterLength(1).setName("not"), Fc = /*@__PURE__*/ R(xc, "^^").setParameterLength(2).setName("xor"), Ic = /*@__PURE__*/ R(xc, "&").setParameterLength(2).setName("bitAnd"), Lc = /*@__PURE__*/ R(xc, "~").setParameterLength(2).setName("bitNot"), Rc = /*@__PURE__*/ R(xc, "|").setParameterLength(2).setName("bitOr"), zc = /*@__PURE__*/ R(xc, "^").setParameterLength(2).setName("bitXor"), Bc = /*@__PURE__*/ R(xc, "<<").setParameterLength(2).setName("shiftLeft"), Vc = /*@__PURE__*/ R(xc, ">>").setParameterLength(2).setName("shiftRight"), Hc = z(([e]) => (e.addAssign(1), e)), Uc = z(([e]) => (e.subAssign(1), e)), Wc = /*@__PURE__*/ z(([e]) => {
	let t = xs(e).toConst();
	return e.addAssign(1), t;
}), Gc = /*@__PURE__*/ z(([e]) => {
	let t = xs(e).toConst();
	return e.subAssign(1), t;
});
P("add", Sc), P("sub", Cc), P("mul", q), P("div", wc), P("mod", Tc), P("equal", Ec), P("notEqual", Dc), P("lessThan", Oc), P("greaterThan", kc), P("lessThanEqual", Ac), P("greaterThanEqual", jc), P("and", Mc), P("or", Nc), P("not", Pc), P("xor", Fc), P("bitAnd", Ic), P("bitNot", Lc), P("bitOr", Rc), P("bitXor", zc), P("shiftLeft", Bc), P("shiftRight", Vc), P("incrementBefore", Hc), P("decrementBefore", Uc), P("increment", Wc), P("decrement", Gc), P("modInt", (e, t) => (console.warn("THREE.TSL: \"modInt()\" is deprecated. Use \"mod( int( ... ) )\" instead."), Tc(xs(e), xs(t))));
var J = class e extends xo {
	static get type() {
		return "MathNode";
	}
	constructor(t, n, r = null, i = null) {
		if (super(), (t === e.MAX || t === e.MIN) && arguments.length > 3) {
			let a = new e(t, n, r);
			for (let n = 2; n < arguments.length - 1; n++) a = new e(t, a, arguments[n]);
			n = a, r = arguments[arguments.length - 1], i = null;
		}
		this.method = t, this.aNode = n, this.bNode = r, this.cNode = i, this.isMathNode = !0;
	}
	getInputType(e) {
		let t = this.aNode.getNodeType(e), n = this.bNode ? this.bNode.getNodeType(e) : null, r = this.cNode ? this.cNode.getNodeType(e) : null, i = e.isMatrix(t) ? 0 : e.getTypeLength(t), a = e.isMatrix(n) ? 0 : e.getTypeLength(n), o = e.isMatrix(r) ? 0 : e.getTypeLength(r);
		return i > a && i > o ? t : a > o ? n : o > i ? r : t;
	}
	getNodeType(t) {
		let n = this.method;
		return n === e.LENGTH || n === e.DISTANCE || n === e.DOT ? "float" : n === e.CROSS ? "vec3" : n === e.ALL || n === e.ANY ? "bool" : n === e.EQUALS ? t.changeComponentType(this.aNode.getNodeType(t), "bool") : this.getInputType(t);
	}
	setup(t) {
		let { aNode: n, bNode: r, method: i } = this, a = null;
		if (i === e.ONE_MINUS) a = Cc(1, n);
		else if (i === e.RECIPROCAL) a = wc(1, n);
		else if (i === e.DIFFERENCE) a = ml(Cc(n, r));
		else if (i === e.TRANSFORM_DIRECTION) {
			let e = n, i = r;
			t.isMatrix(e.getNodeType(t)) ? i = U(H(i), 0) : e = U(H(e), 0);
			let o = q(e, i).xyz;
			a = ol(o);
		}
		return a === null ? super.setup(t) : a;
	}
	generate(t, n) {
		if (t.getNodeProperties(this).outputNode) return super.generate(t, n);
		let r = this.method, i = this.getNodeType(t), a = this.getInputType(t), o = this.aNode, s = this.bNode, c = this.cNode, l = t.renderer.coordinateSystem;
		if (r === e.NEGATE) return t.format("( - " + o.build(t, a) + " )", i, n);
		{
			let u = [];
			return r === e.CROSS ? u.push(o.build(t, i), s.build(t, i)) : l === 2e3 && r === e.STEP ? u.push(o.build(t, t.getTypeLength(o.getNodeType(t)) === 1 ? "float" : a), s.build(t, a)) : l === 2e3 && (r === e.MIN || r === e.MAX) ? u.push(o.build(t, a), s.build(t, t.getTypeLength(s.getNodeType(t)) === 1 ? "float" : a)) : r === e.REFRACT ? u.push(o.build(t, a), s.build(t, a), c.build(t, "float")) : r === e.MIX ? u.push(o.build(t, a), s.build(t, a), c.build(t, t.getTypeLength(c.getNodeType(t)) === 1 ? "float" : a)) : (l === 2001 && r === e.ATAN && s !== null && (r = "atan2"), t.shaderStage !== "fragment" && (r === e.DFDX || r === e.DFDY) && (console.warn(`THREE.TSL: '${r}' is not supported in the ${t.shaderStage} stage.`), r = "/*" + r + "*/"), u.push(o.build(t, a)), s !== null && u.push(s.build(t, a)), c !== null && u.push(c.build(t, a))), t.format(`${t.getMethod(r, i)}( ${u.join(", ")} )`, i, n);
		}
	}
	serialize(e) {
		super.serialize(e), e.method = this.method;
	}
	deserialize(e) {
		super.deserialize(e), this.method = e.method;
	}
};
J.ALL = "all", J.ANY = "any", J.RADIANS = "radians", J.DEGREES = "degrees", J.EXP = "exp", J.EXP2 = "exp2", J.LOG = "log", J.LOG2 = "log2", J.SQRT = "sqrt", J.INVERSE_SQRT = "inversesqrt", J.FLOOR = "floor", J.CEIL = "ceil", J.NORMALIZE = "normalize", J.FRACT = "fract", J.SIN = "sin", J.COS = "cos", J.TAN = "tan", J.ASIN = "asin", J.ACOS = "acos", J.ATAN = "atan", J.ABS = "abs", J.SIGN = "sign", J.LENGTH = "length", J.NEGATE = "negate", J.ONE_MINUS = "oneMinus", J.DFDX = "dFdx", J.DFDY = "dFdy", J.ROUND = "round", J.RECIPROCAL = "reciprocal", J.TRUNC = "trunc", J.FWIDTH = "fwidth", J.TRANSPOSE = "transpose", J.DETERMINANT = "determinant", J.INVERSE = "inverse", J.EQUALS = "equals", J.MIN = "min", J.MAX = "max", J.STEP = "step", J.REFLECT = "reflect", J.DISTANCE = "distance", J.DIFFERENCE = "difference", J.DOT = "dot", J.CROSS = "cross", J.POW = "pow", J.TRANSFORM_DIRECTION = "transformDirection", J.MIX = "mix", J.CLAMP = "clamp", J.REFRACT = "refract", J.SMOOTHSTEP = "smoothstep", J.FACEFORWARD = "faceforward";
var Kc = /*@__PURE__*/ B(1e-6), qc = /*@__PURE__*/ B(Math.PI), Jc = /*@__PURE__*/ R(J, J.ALL).setParameterLength(1), Yc = /*@__PURE__*/ R(J, J.ANY).setParameterLength(1), Xc = /*@__PURE__*/ R(J, J.RADIANS).setParameterLength(1), Zc = /*@__PURE__*/ R(J, J.DEGREES).setParameterLength(1), Qc = /*@__PURE__*/ R(J, J.EXP).setParameterLength(1), $c = /*@__PURE__*/ R(J, J.EXP2).setParameterLength(1), el = /*@__PURE__*/ R(J, J.LOG).setParameterLength(1), tl = /*@__PURE__*/ R(J, J.LOG2).setParameterLength(1), nl = /*@__PURE__*/ R(J, J.SQRT).setParameterLength(1), rl = /*@__PURE__*/ R(J, J.INVERSE_SQRT).setParameterLength(1), il = /*@__PURE__*/ R(J, J.FLOOR).setParameterLength(1), al = /*@__PURE__*/ R(J, J.CEIL).setParameterLength(1), ol = /*@__PURE__*/ R(J, J.NORMALIZE).setParameterLength(1), sl = /*@__PURE__*/ R(J, J.FRACT).setParameterLength(1), cl = /*@__PURE__*/ R(J, J.SIN).setParameterLength(1), ll = /*@__PURE__*/ R(J, J.COS).setParameterLength(1), ul = /*@__PURE__*/ R(J, J.TAN).setParameterLength(1), dl = /*@__PURE__*/ R(J, J.ASIN).setParameterLength(1), fl = /*@__PURE__*/ R(J, J.ACOS).setParameterLength(1), pl = /*@__PURE__*/ R(J, J.ATAN).setParameterLength(1, 2), ml = /*@__PURE__*/ R(J, J.ABS).setParameterLength(1), hl = /*@__PURE__*/ R(J, J.SIGN).setParameterLength(1), gl = /*@__PURE__*/ R(J, J.LENGTH).setParameterLength(1), _l = /*@__PURE__*/ R(J, J.NEGATE).setParameterLength(1), vl = /*@__PURE__*/ R(J, J.ONE_MINUS).setParameterLength(1), yl = /*@__PURE__*/ R(J, J.DFDX).setParameterLength(1), bl = /*@__PURE__*/ R(J, J.DFDY).setParameterLength(1), xl = /*@__PURE__*/ R(J, J.ROUND).setParameterLength(1), Sl = /*@__PURE__*/ R(J, J.RECIPROCAL).setParameterLength(1), Cl = /*@__PURE__*/ R(J, J.TRUNC).setParameterLength(1), wl = /*@__PURE__*/ R(J, J.FWIDTH).setParameterLength(1), Tl = /*@__PURE__*/ R(J, J.TRANSPOSE).setParameterLength(1), El = /*@__PURE__*/ R(J, J.DETERMINANT).setParameterLength(1), Dl = /*@__PURE__*/ R(J, J.INVERSE).setParameterLength(1), Ol = (e, t) => (console.warn("THREE.TSL: \"equals\" is deprecated. Use \"equal\" inside a vector instead, like: \"bvec*( equal( ... ) )\""), Ec(e, t)), kl = /*@__PURE__*/ R(J, J.MIN).setParameterLength(2, Infinity), Al = /*@__PURE__*/ R(J, J.MAX).setParameterLength(2, Infinity), jl = /*@__PURE__*/ R(J, J.STEP).setParameterLength(2), Ml = /*@__PURE__*/ R(J, J.REFLECT).setParameterLength(2), Nl = /*@__PURE__*/ R(J, J.DISTANCE).setParameterLength(2), Pl = /*@__PURE__*/ R(J, J.DIFFERENCE).setParameterLength(2), Fl = /*@__PURE__*/ R(J, J.DOT).setParameterLength(2), Il = /*@__PURE__*/ R(J, J.CROSS).setParameterLength(2), Ll = /*@__PURE__*/ R(J, J.POW).setParameterLength(2), Rl = (e) => q(e, e), zl = (e) => q(e, e, e), Bl = (e) => q(e, e, e, e), Vl = /*@__PURE__*/ R(J, J.TRANSFORM_DIRECTION).setParameterLength(2), Hl = (e) => q(hl(e), Ll(ml(e), 1 / 3)), Ul = (e) => Fl(e, e), Wl = /*@__PURE__*/ R(J, J.MIX).setParameterLength(3), Gl = (e, t = 0, n = 1) => F(new J(J.CLAMP, F(e), F(t), F(n))), Kl = (e) => Gl(e), ql = /*@__PURE__*/ R(J, J.REFRACT).setParameterLength(3), Jl = /*@__PURE__*/ R(J, J.SMOOTHSTEP).setParameterLength(3), Yl = /*@__PURE__*/ R(J, J.FACEFORWARD).setParameterLength(3), Xl = /*@__PURE__*/ z(([e]) => sl(cl(Tc(Fl(e.xy, V(12.9898, 78.233)), qc)).mul(43758.5453)));
P("all", Jc), P("any", Yc), P("equals", Ol), P("radians", Xc), P("degrees", Zc), P("exp", Qc), P("exp2", $c), P("log", el), P("log2", tl), P("sqrt", nl), P("inverseSqrt", rl), P("floor", il), P("ceil", al), P("normalize", ol), P("fract", sl), P("sin", cl), P("cos", ll), P("tan", ul), P("asin", dl), P("acos", fl), P("atan", pl), P("abs", ml), P("sign", hl), P("length", gl), P("lengthSq", Ul), P("negate", _l), P("oneMinus", vl), P("dFdx", yl), P("dFdy", bl), P("round", xl), P("reciprocal", Sl), P("trunc", Cl), P("fwidth", wl), P("atan2", (e, t) => (console.warn("THREE.TSL: \"atan2\" is overloaded. Use \"atan\" instead."), pl(e, t))), P("min", kl), P("max", Al), P("step", (e, t) => jl(t, e)), P("reflect", Ml), P("distance", Nl), P("dot", Fl), P("cross", Il), P("pow", Ll), P("pow2", Rl), P("pow3", zl), P("pow4", Bl), P("transformDirection", Vl), P("mix", (e, t, n) => Wl(t, n, e)), P("clamp", Gl), P("refract", ql), P("smoothstep", (e, t, n) => Jl(t, n, e)), P("faceForward", Yl), P("difference", Pl), P("saturate", Kl), P("cbrt", Hl), P("transpose", Tl), P("determinant", El), P("inverse", Dl), P("rand", Xl);
var Zl = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "ConditionalNode";
	}
	constructor(e, t, n = null) {
		super(), this.condNode = e, this.ifNode = t, this.elseNode = n;
	}
	getNodeType(e) {
		let { ifNode: t, elseNode: n } = e.getNodeProperties(this);
		if (t === void 0) return e.flowBuildStage(this, "setup"), this.getNodeType(e);
		let r = t.getNodeType(e);
		if (n !== null) {
			let t = n.getNodeType(e);
			if (e.getTypeLength(t) > e.getTypeLength(r)) return t;
		}
		return r;
	}
	setup(e) {
		let t = this.condNode.cache(), n = this.ifNode.cache(), r = this.elseNode ? this.elseNode.cache() : null, i = e.context.nodeBlock;
		e.getDataFromNode(n).parentNodeBlock = i, r !== null && (e.getDataFromNode(r).parentNodeBlock = i);
		let a = e.context.uniformFlow, o = e.getNodeProperties(this);
		o.condNode = t, o.ifNode = a ? n : n.context({ nodeBlock: n }), o.elseNode = r ? a ? r : r.context({ nodeBlock: r }) : null;
	}
	generate(e, t) {
		let n = this.getNodeType(e), r = e.getDataFromNode(this);
		if (r.nodeProperty !== void 0) return r.nodeProperty;
		let { condNode: i, ifNode: a, elseNode: o } = e.getNodeProperties(this), s = e.currentFunctionNode, c = t !== "void", l = c ? Ls(n).build(e) : "";
		r.nodeProperty = l;
		let u = i.build(e, "bool");
		if (e.context.uniformFlow && o !== null) {
			let r = a.build(e, n), i = o.build(e, n), s = e.getTernary(u, r, i);
			return e.format(s, n, t);
		}
		e.addFlowCode(`\n${e.tab}if ( ${u} ) {\n\n`).addFlowTab();
		let d = a.build(e, n);
		if (d && (c ? d = l + " = " + d + ";" : (d = "return " + d + ";", s === null && (console.warn("THREE.TSL: Return statement used in an inline 'Fn()'. Define a layout struct to allow return values."), d = "// " + d))), e.removeFlowTab().addFlowCode(e.tab + "	" + d + "\n\n" + e.tab + "}"), o !== null) {
			e.addFlowCode(" else {\n\n").addFlowTab();
			let t = o.build(e, n);
			t && (c ? t = l + " = " + t + ";" : (t = "return " + t + ";", s === null && (console.warn("THREE.TSL: Return statement used in an inline 'Fn()'. Define a layout struct to allow return values."), t = "// " + t))), e.removeFlowTab().addFlowCode(e.tab + "	" + t + "\n\n" + e.tab + "}\n\n");
		} else e.addFlowCode("\n\n");
		return e.format(l, n, t);
	}
}).setParameterLength(2, 3);
P("select", Zl);
var Ql = class extends N {
	static get type() {
		return "ContextNode";
	}
	constructor(e, t = {}) {
		super(), this.isContextNode = !0, this.node = e, this.value = t;
	}
	getScope() {
		return this.node.getScope();
	}
	getNodeType(e) {
		return this.node.getNodeType(e);
	}
	getMemberType(e, t) {
		return this.node.getMemberType(e, t);
	}
	analyze(e) {
		let t = e.getContext();
		e.setContext({
			...e.context,
			...this.value
		}), this.node.build(e), e.setContext(t);
	}
	setup(e) {
		let t = e.getContext();
		e.setContext({
			...e.context,
			...this.value
		}), this.node.build(e), e.setContext(t);
	}
	generate(e, t) {
		let n = e.getContext();
		e.setContext({
			...e.context,
			...this.value
		});
		let r = this.node.build(e, t);
		return e.setContext(n), r;
	}
}, $l = /*@__PURE__*/ I(Ql).setParameterLength(1, 2), eu = (e) => $l(e, { uniformFlow: !0 }), tu = (e, t) => $l(e, { nodeName: t });
function nu(e, t) {
	return console.warn("THREE.TSL: \"label()\" has been deprecated. Use \"setName()\" instead."), tu(e, t);
}
P("context", $l), P("label", nu), P("uniformFlow", eu), P("setName", tu);
var ru = class extends N {
	static get type() {
		return "VarNode";
	}
	constructor(e, t = null, n = !1) {
		super(), this.node = e, this.name = t, this.global = !0, this.isVarNode = !0, this.readOnly = n, this.parents = !0, this.intent = !1;
	}
	setIntent(e) {
		return this.intent = e, this;
	}
	getIntent() {
		return this.intent;
	}
	getMemberType(e, t) {
		return this.node.getMemberType(e, t);
	}
	getElementType(e) {
		return this.node.getElementType(e);
	}
	getNodeType(e) {
		return this.node.getNodeType(e);
	}
	getArrayCount(e) {
		return this.node.getArrayCount(e);
	}
	build(...e) {
		return this.intent === !0 && e[0].getNodeProperties(this).assign !== !0 ? this.node.build(...e) : super.build(...e);
	}
	generate(e) {
		let { node: t, name: n, readOnly: r } = this, { renderer: i } = e, a = i.backend.isWebGPUBackend === !0, o = !1, s = !1;
		r && (o = e.isDeterministic(t), s = a ? r : o);
		let c = e.getVectorType(this.getNodeType(e)), l = t.build(e, c), u = e.getVarFromNode(this, n, c, void 0, s), d = e.getPropertyName(u), f = d;
		if (s) {
			if (a) f = o ? `const ${d}` : `let ${d}`;
			else {
				let n = t.getArrayCount(e);
				f = `const ${e.getVar(u.type, d, n)}`;
			}
		}
		return e.addLineFlowCode(`${f} = ${l}`, this), d;
	}
}, iu = /*@__PURE__*/ I(ru);
P("toVar", (e, t = null) => iu(e, t).toStack()), P("toConst", (e, t = null) => iu(e, t, !0).toStack()), P("toVarIntent", (e) => _s() === null ? e : iu(e).setIntent(!0).toStack());
var au = class extends N {
	static get type() {
		return "SubBuild";
	}
	constructor(e, t, n = null) {
		super(n), this.node = e, this.name = t, this.isSubBuildNode = !0;
	}
	getNodeType(e) {
		if (this.nodeType !== null) return this.nodeType;
		e.addSubBuild(this.name);
		let t = this.node.getNodeType(e);
		return e.removeSubBuild(), t;
	}
	build(e, ...t) {
		e.addSubBuild(this.name);
		let n = this.node.build(e, ...t);
		return e.removeSubBuild(), n;
	}
}, ou = (e, t, n = null) => F(new au(F(e), t, n)), su = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "VaryingNode";
	}
	constructor(e, t = null) {
		super(), this.node = e, this.name = t, this.isVaryingNode = !0, this.interpolationType = null, this.interpolationSampling = null, this.global = !0;
	}
	setInterpolation(e, t = null) {
		return this.interpolationType = e, this.interpolationSampling = t, this;
	}
	getHash(e) {
		return this.name || super.getHash(e);
	}
	getNodeType(e) {
		return this.node.getNodeType(e);
	}
	setupVarying(e) {
		let t = e.getNodeProperties(this), n = t.varying;
		if (n === void 0) {
			let r = this.name, i = this.getNodeType(e), a = this.interpolationType, o = this.interpolationSampling;
			t.varying = n = e.getVaryingFromNode(this, r, i, a, o), t.node = ou(this.node, "VERTEX");
		}
		return n.needsInterpolation || (n.needsInterpolation = e.shaderStage === "fragment"), n;
	}
	setup(e) {
		this.setupVarying(e), e.flowNodeFromShaderStage(uo.VERTEX, this.node);
	}
	analyze(e) {
		this.setupVarying(e), e.flowNodeFromShaderStage(uo.VERTEX, this.node);
	}
	generate(e) {
		let t = e.getSubBuildProperty("property", e.currentStack), n = e.getNodeProperties(this), r = this.setupVarying(e);
		if (n[t] === void 0) {
			let i = this.getNodeType(e), a = e.getPropertyName(r, uo.VERTEX);
			e.flowNodeFromShaderStage(uo.VERTEX, n.node, i, a), n[t] = a;
		}
		return e.getPropertyName(r);
	}
}).setParameterLength(1, 2);
P("toVarying", su), P("toVertexStage", (e) => su(e)), P("varying", (...e) => (console.warn("THREE.TSL: .varying() has been renamed to .toVarying()."), su(...e))), P("vertexStage", (...e) => (console.warn("THREE.TSL: .vertexStage() has been renamed to .toVertexStage()."), su(...e)));
var cu = /*@__PURE__*/ z(([e]) => Wl(e.mul(.9478672986).add(.0521327014).pow(2.4), e.mul(.0773993808), e.lessThanEqual(.04045))).setLayout({
	name: "sRGBTransferEOTF",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}]
}), lu = /*@__PURE__*/ z(([e]) => Wl(e.pow(.41666).mul(1.055).sub(.055), e.mul(12.92), e.lessThanEqual(.0031308))).setLayout({
	name: "sRGBTransferOETF",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}]
}), uu = "WorkingColorSpace", du = "OutputColorSpace", fu = class extends xo {
	static get type() {
		return "ColorSpaceNode";
	}
	constructor(e, t, n) {
		super("vec4"), this.colorNode = e, this.source = t, this.target = n;
	}
	resolveColorSpace(e, t) {
		return t === uu ? k.workingColorSpace : t === du ? e.context.outputColorSpace || e.renderer.outputColorSpace : t;
	}
	setup(e) {
		let { colorNode: t } = this, n = this.resolveColorSpace(e, this.source), r = this.resolveColorSpace(e, this.target), i = t;
		return k.enabled === !1 || n === r || !n || !r || (k.getTransfer(n) === "srgb" && (i = U(cu(i.rgb), i.a)), k.getPrimaries(n) !== k.getPrimaries(r) && (i = U(Ps(k._getMatrix(new ht(), n, r)).mul(i.rgb), i.a)), k.getTransfer(r) === "srgb" && (i = U(lu(i.rgb), i.a))), i;
	}
}, pu = (e, t) => F(new fu(F(e), uu, t)), mu = (e, t) => F(new fu(F(e), t, uu));
P("workingToColorSpace", pu), P("colorSpaceToWorking", mu);
var hu = class extends yo {
	static get type() {
		return "ReferenceElementNode";
	}
	constructor(e, t) {
		super(e, t), this.referenceNode = e, this.isReferenceElementNode = !0;
	}
	getNodeType() {
		return this.referenceNode.uniformType;
	}
	generate(e) {
		let t = super.generate(e), n = this.referenceNode.getNodeType(), r = this.getNodeType();
		return e.format(t, n, r);
	}
}, gu = class extends N {
	static get type() {
		return "ReferenceBaseNode";
	}
	constructor(e, t, n = null, r = null) {
		super(), this.property = e, this.uniformType = t, this.object = n, this.count = r, this.properties = e.split("."), this.reference = n, this.node = null, this.group = null, this.updateType = M.OBJECT;
	}
	setGroup(e) {
		return this.group = e, this;
	}
	element(e) {
		return F(new hu(this, F(e)));
	}
	setNodeType(e) {
		let t = K(null, e);
		this.group !== null && t.setGroup(this.group), this.node = t;
	}
	getNodeType(e) {
		return this.node === null && (this.updateReference(e), this.updateValue()), this.node.getNodeType(e);
	}
	getValueFromReference(e = this.reference) {
		let { properties: t } = this, n = e[t[0]];
		for (let e = 1; e < t.length; e++) n = n[t[e]];
		return n;
	}
	updateReference(e) {
		return this.reference = this.object === null ? e.object : this.object, this.reference;
	}
	setup() {
		return this.updateValue(), this.node;
	}
	update() {
		this.updateValue();
	}
	updateValue() {
		this.node === null && this.setNodeType(this.uniformType);
		let e = this.getValueFromReference();
		Array.isArray(e) ? this.node.array = e : this.node.value = e;
	}
}, _u = (e, t, n) => F(new gu(e, t, n)), vu = class extends gu {
	static get type() {
		return "RendererReferenceNode";
	}
	constructor(e, t, n = null) {
		super(e, t, n), this.renderer = n, this.setGroup(G);
	}
	updateReference(e) {
		return this.reference = this.renderer === null ? e.renderer : this.renderer, this.reference;
	}
}, yu = (e, t, n = null) => F(new vu(e, t, n)), bu = class extends xo {
	static get type() {
		return "ToneMappingNode";
	}
	constructor(e, t = Su, n = null) {
		super("vec3"), this.toneMapping = e, this.exposureNode = t, this.colorNode = n;
	}
	customCacheKey() {
		return $a(this.toneMapping);
	}
	setup(e) {
		let t = this.colorNode || e.context.color, n = this.toneMapping;
		if (n === 0) return t;
		let r = null, i = e.renderer.library.getToneMappingFunction(n);
		return i === null ? (console.error("ToneMappingNode: Unsupported Tone Mapping configuration.", n), r = t) : r = U(i(t.rgb, this.exposureNode), t.a), r;
	}
}, xu = (e, t, n) => F(new bu(e, F(t), F(n))), Su = /*@__PURE__*/ yu("toneMappingExposure", "float");
P("toneMapping", (e, t, n) => xu(t, n, e));
var Cu = class extends Do {
	static get type() {
		return "BufferAttributeNode";
	}
	constructor(e, t = null, n = 0, r = 0) {
		super(e, t), this.isBufferNode = !0, this.bufferType = t, this.bufferStride = n, this.bufferOffset = r, this.usage = Le, this.instanced = !1, this.attribute = null, this.global = !0, e && e.isBufferAttribute === !0 && (this.attribute = e, this.usage = e.usage, this.instanced = e.isInstancedBufferAttribute);
	}
	getHash(e) {
		if (this.bufferStride === 0 && this.bufferOffset === 0) {
			let t = e.globalCache.getData(this.value);
			return t === void 0 && (t = { node: this }, e.globalCache.setData(this.value, t)), t.node.uuid;
		}
		return this.uuid;
	}
	getNodeType(e) {
		return this.bufferType === null && (this.bufferType = e.getTypeFromAttribute(this.attribute)), this.bufferType;
	}
	setup(e) {
		if (this.attribute !== null) return;
		let t = this.getNodeType(e), n = this.value, r = e.getTypeLength(t), i = this.bufferStride || r, a = this.bufferOffset, o = n.isInterleavedBuffer === !0 ? n : new ci(n, i), s = new ui(o, r, a);
		o.setUsage(this.usage), this.attribute = s, this.attribute.isInstancedBufferAttribute = this.instanced;
	}
	generate(e) {
		let t = this.getNodeType(e), n = e.getBufferAttributeFromNode(this, t), r = e.getPropertyName(n), i = null;
		return e.shaderStage === "vertex" || e.shaderStage === "compute" ? (this.name = r, i = r) : i = su(this).build(e, t), i;
	}
	getInputType() {
		return "bufferAttribute";
	}
	setUsage(e) {
		return this.usage = e, this.attribute && this.attribute.isBufferAttribute === !0 && (this.attribute.usage = e), this;
	}
	setInstanced(e) {
		return this.instanced = e, this;
	}
}, wu = (e, t = null, n = 0, r = 0) => F(new Cu(e, t, n, r)), Tu = (e, t = null, n = 0, r = 0) => wu(e, t, n, r).setUsage(35048), Eu = (e, t = null, n = 0, r = 0) => wu(e, t, n, r).setInstanced(!0), Du = (e, t = null, n = 0, r = 0) => Tu(e, t, n, r).setInstanced(!0);
P("toAttribute", (e) => wu(e.value));
var Ou = class extends N {
	static get type() {
		return "ComputeNode";
	}
	constructor(e, t) {
		super("void"), this.isComputeNode = !0, this.computeNode = e, this.workgroupSize = t, this.count = null, this.version = 1, this.name = "", this.updateBeforeType = M.OBJECT, this.onInitFunction = null;
	}
	setCount(e) {
		return this.count = e, this;
	}
	getCount() {
		return this.count;
	}
	dispose() {
		this.dispatchEvent({ type: "dispose" });
	}
	setName(e) {
		return this.name = e, this;
	}
	label(e) {
		return console.warn("THREE.TSL: \"label()\" has been deprecated. Use \"setName()\" instead."), this.setName(e);
	}
	onInit(e) {
		return this.onInitFunction = e, this;
	}
	updateBefore({ renderer: e }) {
		e.compute(this);
	}
	setup(e) {
		let t = this.computeNode.build(e);
		if (t) {
			let n = e.getNodeProperties(this);
			n.outputComputeNode = t.outputNode, t.outputNode = null;
		}
		return t;
	}
	generate(e, t) {
		let { shaderStage: n } = e;
		if (n === "compute") {
			let t = this.computeNode.build(e, "void");
			t !== "" && e.addLineFlowCode(t, this);
		} else {
			let n = e.getNodeProperties(this).outputComputeNode;
			if (n) return n.build(e, t);
		}
	}
}, ku = (e, t = [64]) => {
	(t.length === 0 || t.length > 3) && console.error("THREE.TSL: compute() workgroupSize must have 1, 2, or 3 elements");
	for (let e = 0; e < t.length; e++) {
		let n = t[e];
		(typeof n != "number" || n <= 0 || !Number.isInteger(n)) && console.error(`THREE.TSL: compute() workgroupSize element at index [ ${e} ] must be a positive integer`);
	}
	for (; t.length < 3;) t.push(1);
	return F(new Ou(F(e), t));
};
P("compute", (e, t, n) => ku(e, n).setCount(t)), P("computeKernel", ku);
var Au = class extends N {
	static get type() {
		return "CacheNode";
	}
	constructor(e, t = !0) {
		super(), this.node = e, this.parent = t, this.isCacheNode = !0;
	}
	getNodeType(e) {
		let t = e.getCache(), n = e.getCacheFromNode(this, this.parent);
		e.setCache(n);
		let r = this.node.getNodeType(e);
		return e.setCache(t), r;
	}
	build(e, ...t) {
		let n = e.getCache(), r = e.getCacheFromNode(this, this.parent);
		e.setCache(r);
		let i = this.node.build(e, ...t);
		return e.setCache(n), i;
	}
}, ju = (e, t) => F(new Au(F(e), t));
P("cache", ju), P("bypass", /* @__PURE__ */ I(class extends N {
	static get type() {
		return "BypassNode";
	}
	constructor(e, t) {
		super(), this.isBypassNode = !0, this.outputNode = e, this.callNode = t;
	}
	getNodeType(e) {
		return this.outputNode.getNodeType(e);
	}
	generate(e) {
		let t = this.callNode.build(e, "void");
		return t !== "" && e.addLineFlowCode(t, this), this.outputNode.build(e);
	}
}).setParameterLength(2));
var Mu = class extends N {
	static get type() {
		return "RemapNode";
	}
	constructor(e, t, n, r = B(0), i = B(1)) {
		super(), this.node = e, this.inLowNode = t, this.inHighNode = n, this.outLowNode = r, this.outHighNode = i, this.doClamp = !0;
	}
	setup() {
		let { node: e, inLowNode: t, inHighNode: n, outLowNode: r, outHighNode: i, doClamp: a } = this, o = e.sub(t).div(n.sub(t));
		return a === !0 && (o = o.clamp()), o.mul(i.sub(r)).add(r);
	}
}, Nu = /*@__PURE__*/ I(Mu, null, null, { doClamp: !1 }).setParameterLength(3, 5), Pu = /*@__PURE__*/ I(Mu).setParameterLength(3, 5);
P("remap", Nu), P("remapClamp", Pu);
var Fu = class extends N {
	static get type() {
		return "ExpressionNode";
	}
	constructor(e = "", t = "void") {
		super(t), this.snippet = e;
	}
	generate(e, t) {
		let n = this.getNodeType(e), r = this.snippet;
		if (n === "void") e.addLineFlowCode(r, this);
		else return e.format(r, n, t);
	}
}, Iu = /*@__PURE__*/ I(Fu).setParameterLength(1, 2);
P("discard", (e) => (e ? Zl(e, Iu("discard")) : Iu("discard")).toStack());
var Lu = class extends xo {
	static get type() {
		return "RenderOutputNode";
	}
	constructor(e, t, n) {
		super("vec4"), this.colorNode = e, this.toneMapping = t, this.outputColorSpace = n, this.isRenderOutputNode = !0;
	}
	setup({ context: e }) {
		let t = this.colorNode || e.color, n = (this.toneMapping === null ? e.toneMapping : this.toneMapping) || 0, r = (this.outputColorSpace === null ? e.outputColorSpace : this.outputColorSpace) || "";
		return n !== 0 && (t = t.toneMapping(n)), r !== "" && r !== k.workingColorSpace && (t = t.workingToColorSpace(r)), t;
	}
};
P("renderOutput", (e, t = null, n = null) => F(new Lu(F(e), t, n)));
var Ru = class extends xo {
	static get type() {
		return "DebugNode";
	}
	constructor(e, t = null) {
		super(), this.node = e, this.callback = t;
	}
	getNodeType(e) {
		return this.node.getNodeType(e);
	}
	setup(e) {
		return this.node.build(e);
	}
	analyze(e) {
		return this.node.build(e);
	}
	generate(e) {
		let t = this.callback, n = this.node.build(e), r = "--- TSL debug - " + e.shaderStage + " shader ---", i = "-".repeat(r.length), a = "";
		return a += "// #" + r + "#\n", a += e.flow.code.replace(/^\t/gm, "") + "\n", a += "/* ... */ " + n + " /* ... */\n", a += "// #" + i + "#\n", t === null ? console.log(a) : t(e, a), n;
	}
};
P("debug", (e, t = null) => F(new Ru(F(e), t)).toStack());
var zu = class extends N {
	static get type() {
		return "AttributeNode";
	}
	constructor(e, t = null) {
		super(t), this.global = !0, this._attributeName = e;
	}
	getHash(e) {
		return this.getAttributeName(e);
	}
	getNodeType(e) {
		let t = this.nodeType;
		if (t === null) {
			let n = this.getAttributeName(e);
			if (e.hasGeometryAttribute(n)) {
				let r = e.geometry.getAttribute(n);
				t = e.getTypeFromAttribute(r);
			} else t = "float";
		}
		return t;
	}
	setAttributeName(e) {
		return this._attributeName = e, this;
	}
	getAttributeName() {
		return this._attributeName;
	}
	generate(e) {
		let t = this.getAttributeName(e), n = this.getNodeType(e);
		if (e.hasGeometryAttribute(t) === !0) {
			let r = e.geometry.getAttribute(t), i = e.getTypeFromAttribute(r), a = e.getAttribute(t, i);
			return e.shaderStage === "vertex" ? e.format(a.name, i, n) : su(this).build(e, n);
		}
		return console.warn(`AttributeNode: Vertex attribute "${t}" not found on geometry.`), e.generateConst(n);
	}
	serialize(e) {
		super.serialize(e), e.global = this.global, e._attributeName = this._attributeName;
	}
	deserialize(e) {
		super.deserialize(e), this.global = e.global, this._attributeName = e._attributeName;
	}
}, Bu = (e, t = null) => F(new zu(e, t)), Vu = (e = 0) => Bu("uv" + (e > 0 ? e : ""), "vec2"), Hu = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "TextureSizeNode";
	}
	constructor(e, t = null) {
		super("uvec2"), this.isTextureSizeNode = !0, this.textureNode = e, this.levelNode = t;
	}
	generate(e, t) {
		let n = this.textureNode.build(e, "property"), r = this.levelNode === null ? "0" : this.levelNode.build(e, "int");
		return e.format(`${e.getMethod("textureDimensions")}( ${n}, ${r} )`, this.getNodeType(e), t);
	}
}).setParameterLength(1, 2), Uu = /*@__PURE__*/ I(class extends gc {
	static get type() {
		return "MaxMipLevelNode";
	}
	constructor(e) {
		super(0), this._textureNode = e, this.updateType = M.FRAME;
	}
	get textureNode() {
		return this._textureNode;
	}
	get texture() {
		return this._textureNode.value;
	}
	update() {
		let e = this.texture, t = e.images, n = t && t.length > 0 ? t[0] && t[0].image || t[0] : e.image;
		if (n && n.width !== void 0) {
			let { width: e, height: t } = n;
			this.value = Math.log2(Math.max(e, t));
		}
	}
}).setParameterLength(1), Wu = /*@__PURE__*/ new Pt(), Gu = class extends gc {
	static get type() {
		return "TextureNode";
	}
	constructor(e = Wu, t = null, n = null, r = null) {
		super(e), this.isTextureNode = !0, this.uvNode = t, this.levelNode = n, this.biasNode = r, this.compareNode = null, this.depthNode = null, this.gradNode = null, this.offsetNode = null, this.sampler = !0, this.updateMatrix = !1, this.updateType = M.NONE, this.referenceNode = null, this._value = e, this._matrixUniform = null, this.setUpdateMatrix(t === null);
	}
	set value(e) {
		this.referenceNode ? this.referenceNode.value = e : this._value = e;
	}
	get value() {
		return this.referenceNode ? this.referenceNode.value : this._value;
	}
	getUniformHash() {
		return this.value.uuid;
	}
	getNodeType() {
		return this.value.isDepthTexture === !0 ? "float" : this.value.type === 1014 ? "uvec4" : this.value.type === 1013 ? "ivec4" : "vec4";
	}
	getInputType() {
		return "texture";
	}
	getDefaultUV() {
		return Vu(this.value.channel);
	}
	updateReference() {
		return this.value;
	}
	getTransformedUV(e) {
		return this._matrixUniform === null && (this._matrixUniform = K(this.value.matrix)), this._matrixUniform.mul(H(e, 1)).xy;
	}
	setUpdateMatrix(e) {
		return this.updateMatrix = e, this.updateType = e ? M.OBJECT : M.NONE, this;
	}
	setupUV(e, t) {
		let n = this.value;
		return e.isFlipY() && (n.image instanceof ImageBitmap && n.flipY === !0 || n.isRenderTargetTexture === !0 || n.isFramebufferTexture === !0 || n.isDepthTexture === !0) && (t = this.sampler ? t.flipY() : t.setY(xs(Hu(this, this.levelNode).y).sub(t.y).sub(1))), t;
	}
	setup(e) {
		let t = e.getNodeProperties(this);
		t.referenceNode = this.referenceNode;
		let n = this.value;
		if (!n || n.isTexture !== !0) throw Error("THREE.TSL: `texture( value )` function expects a valid instance of THREE.Texture().");
		let r = this.uvNode;
		(r === null || e.context.forceUVContext === !0) && e.context.getUV && (r = e.context.getUV(this, e)), r ||= this.getDefaultUV(), this.updateMatrix === !0 && (r = this.getTransformedUV(r)), r = this.setupUV(e, r);
		let i = this.levelNode;
		i === null && e.context.getTextureLevel && (i = e.context.getTextureLevel(this)), t.uvNode = r, t.levelNode = i, t.biasNode = this.biasNode, t.compareNode = this.compareNode, t.gradNode = this.gradNode, t.depthNode = this.depthNode, t.offsetNode = this.offsetNode;
	}
	generateUV(e, t) {
		return t.build(e, this.sampler === !0 ? "vec2" : "ivec2");
	}
	generateOffset(e, t) {
		return t.build(e, "ivec2");
	}
	generateSnippet(e, t, n, r, i, a, o, s, c) {
		let l = this.value, u;
		return u = r ? e.generateTextureLevel(l, t, n, r, a, c) : i ? e.generateTextureBias(l, t, n, i, a, c) : s ? e.generateTextureGrad(l, t, n, s, a, c) : o ? e.generateTextureCompare(l, t, n, o, a, c) : this.sampler === !1 ? e.generateTextureLoad(l, t, n, a, c) : e.generateTexture(l, t, n, a, c), u;
	}
	generate(e, t) {
		let n = this.value, r = e.getNodeProperties(this), i = super.generate(e, "property");
		if (/^sampler/.test(t)) return i + "_sampler";
		if (e.isReference(t)) return i;
		{
			let a = e.getDataFromNode(this), o = a.propertyName;
			if (o === void 0) {
				let { uvNode: t, levelNode: n, biasNode: s, compareNode: c, depthNode: l, gradNode: u, offsetNode: d } = r, f = this.generateUV(e, t), p = n ? n.build(e, "float") : null, m = s ? s.build(e, "float") : null, h = l ? l.build(e, "int") : null, g = c ? c.build(e, "float") : null, _ = u ? [u[0].build(e, "vec2"), u[1].build(e, "vec2")] : null, v = d ? this.generateOffset(e, d) : null, y = e.getVarFromNode(this);
				o = e.getPropertyName(y);
				let b = this.generateSnippet(e, i, f, p, m, h, g, _, v);
				e.addLineFlowCode(`${o} = ${b}`, this), a.snippet = b, a.propertyName = o;
			}
			let s = o, c = this.getNodeType(e);
			return e.needsToWorkingColorSpace(n) && (s = mu(Iu(s, c), n.colorSpace).setup(e).build(e, c)), e.format(s, c, t);
		}
	}
	setSampler(e) {
		return this.sampler = e, this;
	}
	getSampler() {
		return this.sampler;
	}
	uv(e) {
		return console.warn("THREE.TextureNode: .uv() has been renamed. Use .sample() instead."), this.sample(e);
	}
	sample(e) {
		let t = this.clone();
		return t.uvNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	load(e) {
		return this.sample(e).setSampler(!1);
	}
	blur(e) {
		let t = this.clone();
		t.biasNode = F(e).mul(Uu(t)), t.referenceNode = this.getBase();
		let n = t.value;
		return t.generateMipmaps === !1 && (n && n.generateMipmaps === !1 || n.minFilter === 1003 || n.magFilter === 1003) && (console.warn("THREE.TSL: texture().blur() requires mipmaps and sampling. Use .generateMipmaps=true and .minFilter/.magFilter=THREE.LinearFilter in the Texture."), t.biasNode = null), F(t);
	}
	level(e) {
		let t = this.clone();
		return t.levelNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	size(e) {
		return Hu(this, e);
	}
	bias(e) {
		let t = this.clone();
		return t.biasNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	getBase() {
		return this.referenceNode ? this.referenceNode.getBase() : this;
	}
	compare(e) {
		let t = this.clone();
		return t.compareNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	grad(e, t) {
		let n = this.clone();
		return n.gradNode = [F(e), F(t)], n.referenceNode = this.getBase(), F(n);
	}
	depth(e) {
		let t = this.clone();
		return t.depthNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	offset(e) {
		let t = this.clone();
		return t.offsetNode = F(e), t.referenceNode = this.getBase(), F(t);
	}
	serialize(e) {
		super.serialize(e), e.value = this.value.toJSON(e.meta).uuid, e.sampler = this.sampler, e.updateMatrix = this.updateMatrix, e.updateType = this.updateType;
	}
	deserialize(e) {
		super.deserialize(e), this.value = e.meta.textures[e.value], this.sampler = e.sampler, this.updateMatrix = e.updateMatrix, this.updateType = e.updateType;
	}
	update() {
		let e = this.value, t = this._matrixUniform;
		t !== null && (t.value = e.matrix), e.matrixAutoUpdate === !0 && e.updateMatrix();
	}
	clone() {
		let e = new this.constructor(this.value, this.uvNode, this.levelNode, this.biasNode);
		return e.sampler = this.sampler, e.depthNode = this.depthNode, e.compareNode = this.compareNode, e.gradNode = this.gradNode, e.offsetNode = this.offsetNode, e;
	}
}, Ku = /*@__PURE__*/ I(Gu).setParameterLength(1, 4).setName("texture"), Y = (e = Wu, t = null, n = null, r = null) => {
	let i;
	return e && e.isTextureNode === !0 ? (i = F(e.clone()), i.referenceNode = e.getBase(), t !== null && (i.uvNode = F(t)), n !== null && (i.levelNode = F(n)), r !== null && (i.biasNode = F(r))) : i = Ku(e, t, n, r), i;
}, qu = (...e) => Y(...e).setSampler(!1), Ju = class extends gc {
	static get type() {
		return "BufferNode";
	}
	constructor(e, t, n = 0) {
		super(e, t), this.isBufferNode = !0, this.bufferType = t, this.bufferCount = n;
	}
	getElementType(e) {
		return this.getNodeType(e);
	}
	getInputType() {
		return "buffer";
	}
}, Yu = (e, t, n) => F(new Ju(e, t, n)), Xu = class extends yo {
	static get type() {
		return "UniformArrayElementNode";
	}
	constructor(e, t) {
		super(e, t), this.isArrayBufferElementNode = !0;
	}
	generate(e) {
		let t = super.generate(e), n = this.getNodeType(), r = this.node.getPaddedType();
		return e.format(t, r, n);
	}
}, Zu = class extends Ju {
	static get type() {
		return "UniformArrayNode";
	}
	constructor(e, t = null) {
		super(null), this.array = e, this.elementType = t === null ? ao(e[0]) : t, this.paddedType = this.getPaddedType(), this.updateType = M.RENDER, this.isArrayBufferNode = !0;
	}
	getNodeType() {
		return this.paddedType;
	}
	getElementType() {
		return this.elementType;
	}
	getPaddedType() {
		let e = this.elementType, t = "vec4";
		return e === "mat2" ? t = "mat2" : /mat/.test(e) === !0 ? t = "mat4" : e.charAt(0) === "i" ? t = "ivec4" : e.charAt(0) === "u" && (t = "uvec4"), t;
	}
	update() {
		let { array: e, value: t } = this, n = this.elementType;
		if (n === "float" || n === "int" || n === "uint") for (let n = 0; n < e.length; n++) {
			let r = n * 4;
			t[r] = e[n];
		}
		else if (n === "color") for (let n = 0; n < e.length; n++) {
			let r = n * 4, i = e[n];
			t[r] = i.r, t[r + 1] = i.g, t[r + 2] = i.b || 0;
		}
		else if (n === "mat2") for (let n = 0; n < e.length; n++) {
			let r = n * 4, i = e[n];
			t[r] = i.elements[0], t[r + 1] = i.elements[1], t[r + 2] = i.elements[2], t[r + 3] = i.elements[3];
		}
		else if (n === "mat3") for (let n = 0; n < e.length; n++) {
			let r = n * 16, i = e[n];
			t[r] = i.elements[0], t[r + 1] = i.elements[1], t[r + 2] = i.elements[2], t[r + 4] = i.elements[3], t[r + 5] = i.elements[4], t[r + 6] = i.elements[5], t[r + 8] = i.elements[6], t[r + 9] = i.elements[7], t[r + 10] = i.elements[8], t[r + 15] = 1;
		}
		else if (n === "mat4") for (let n = 0; n < e.length; n++) {
			let r = n * 16, i = e[n];
			for (let e = 0; e < i.elements.length; e++) t[r + e] = i.elements[e];
		}
		else for (let n = 0; n < e.length; n++) {
			let r = n * 4, i = e[n];
			t[r] = i.x, t[r + 1] = i.y, t[r + 2] = i.z || 0, t[r + 3] = i.w || 0;
		}
	}
	setup(e) {
		let t = this.array.length, n = this.elementType, r = Float32Array, i = this.paddedType, a = e.getTypeLength(i);
		return n.charAt(0) === "i" && (r = Int32Array), n.charAt(0) === "u" && (r = Uint32Array), this.value = new r(t * a), this.bufferCount = t, this.bufferType = i, super.setup(e);
	}
	element(e) {
		return F(new Xu(this, F(e)));
	}
}, Qu = (e, t) => F(new Zu(e, t)), $u = I(class extends N {
	constructor(e) {
		super("float"), this.name = e, this.isBuiltinNode = !0;
	}
	generate() {
		return this.name;
	}
}).setParameterLength(1), ed, td, nd = class e extends N {
	static get type() {
		return "ScreenNode";
	}
	constructor(e) {
		super(), this.scope = e, this._output = null, this.isViewportNode = !0;
	}
	getNodeType() {
		return this.scope === e.DPR ? "float" : this.scope === e.VIEWPORT ? "vec4" : "vec2";
	}
	getUpdateType() {
		let t = M.NONE;
		return (this.scope === e.SIZE || this.scope === e.VIEWPORT || this.scope === e.DPR) && (t = M.RENDER), this.updateType = t, t;
	}
	update({ renderer: t }) {
		let n = t.getRenderTarget();
		this.scope === e.VIEWPORT ? n === null ? (t.getViewport(td), td.multiplyScalar(t.getPixelRatio())) : td.copy(n.viewport) : this.scope === e.DPR ? this._output.value = t.getPixelRatio() : n === null ? t.getDrawingBufferSize(ed) : (ed.width = n.width, ed.height = n.height);
	}
	setup() {
		let t = this.scope, n = null;
		return n = t === e.SIZE ? K(ed ||= new D()) : t === e.VIEWPORT ? K(td ||= new A()) : t === e.DPR ? K(1) : V(od.div(ad)), this._output = n, n;
	}
	generate(t) {
		if (this.scope === e.COORDINATE) {
			let e = t.getFragCoord();
			if (t.isFlipY()) {
				let n = t.getNodeProperties(ad).outputNode.build(t);
				e = `${t.getType("vec2")}( ${e}.x, ${n}.y - ${e}.y )`;
			}
			return e;
		}
		return super.generate(t);
	}
};
nd.COORDINATE = "coordinate", nd.VIEWPORT = "viewport", nd.SIZE = "size", nd.UV = "uv", nd.DPR = "dpr";
var rd = /*@__PURE__*/ L(nd, nd.DPR), id = /*@__PURE__*/ L(nd, nd.UV), ad = /*@__PURE__*/ L(nd, nd.SIZE), od = /*@__PURE__*/ L(nd, nd.COORDINATE), sd = /*@__PURE__*/ L(nd, nd.VIEWPORT), cd = sd.zw;
sd.xy;
var ld = /*@__PURE__*/ K(0, "uint").setName("u_cameraIndex").setGroup(pc("cameraIndex")).toVarying("v_cameraIndex"), ud = /*@__PURE__*/ K("float").setName("cameraNear").setGroup(G).onRenderUpdate(({ camera: e }) => e.near), dd = /*@__PURE__*/ K("float").setName("cameraFar").setGroup(G).onRenderUpdate(({ camera: e }) => e.far), fd = /*@__PURE__*/ z(({ camera: e }) => {
	let t;
	if (e.isArrayCamera && e.cameras.length > 0) {
		let n = [];
		for (let t of e.cameras) n.push(t.projectionMatrix);
		t = Qu(n).setGroup(G).setName("cameraProjectionMatrices").element(e.isMultiViewCamera ? $u("gl_ViewID_OVR") : ld).toConst("cameraProjectionMatrix");
	} else t = K("mat4").setName("cameraProjectionMatrix").setGroup(G).onRenderUpdate(({ camera: e }) => e.projectionMatrix);
	return t;
}).once()(), pd = /*@__PURE__*/ z(({ camera: e }) => {
	let t;
	if (e.isArrayCamera && e.cameras.length > 0) {
		let n = [];
		for (let t of e.cameras) n.push(t.matrixWorldInverse);
		t = Qu(n).setGroup(G).setName("cameraViewMatrices").element(e.isMultiViewCamera ? $u("gl_ViewID_OVR") : ld).toConst("cameraViewMatrix");
	} else t = K("mat4").setName("cameraViewMatrix").setGroup(G).onRenderUpdate(({ camera: e }) => e.matrixWorldInverse);
	return t;
}).once()(), md = /*@__PURE__*/ z(({ camera: e }) => {
	let t;
	if (e.isArrayCamera && e.cameras.length > 0) {
		let n = [];
		for (let t = 0, r = e.cameras.length; t < r; t++) n.push(new O());
		t = Qu(n).setGroup(G).setName("cameraPositions").onRenderUpdate(({ camera: e }, t) => {
			let n = e.cameras, r = t.array;
			for (let e = 0, t = n.length; e < t; e++) r[e].setFromMatrixPosition(n[e].matrixWorld);
		}).element(e.isMultiViewCamera ? $u("gl_ViewID_OVR") : ld).toConst("cameraPosition");
	} else t = K(new O()).setName("cameraPosition").setGroup(G).onRenderUpdate(({ camera: e }, t) => t.value.setFromMatrixPosition(e.matrixWorld));
	return t;
}).once()(), hd = /*@__PURE__*/ new nn(), gd = class e extends N {
	static get type() {
		return "Object3DNode";
	}
	constructor(e, t = null) {
		super(), this.scope = e, this.object3d = t, this.updateType = M.OBJECT, this.uniformNode = new gc(null);
	}
	getNodeType() {
		let t = this.scope;
		if (t === e.WORLD_MATRIX) return "mat4";
		if (t === e.POSITION || t === e.VIEW_POSITION || t === e.DIRECTION || t === e.SCALE) return "vec3";
		if (t === e.RADIUS) return "float";
	}
	update(t) {
		let n = this.object3d, r = this.uniformNode, i = this.scope;
		if (i === e.WORLD_MATRIX) r.value = n.matrixWorld;
		else if (i === e.POSITION) r.value = r.value || new O(), r.value.setFromMatrixPosition(n.matrixWorld);
		else if (i === e.SCALE) r.value = r.value || new O(), r.value.setFromMatrixScale(n.matrixWorld);
		else if (i === e.DIRECTION) r.value = r.value || new O(), n.getWorldDirection(r.value);
		else if (i === e.VIEW_POSITION) {
			let e = t.camera;
			r.value = r.value || new O(), r.value.setFromMatrixPosition(n.matrixWorld), r.value.applyMatrix4(e.matrixWorldInverse);
		} else if (i === e.RADIUS) {
			let e = t.object.geometry;
			e.boundingSphere === null && e.computeBoundingSphere(), hd.copy(e.boundingSphere).applyMatrix4(n.matrixWorld), r.value = hd.radius;
		}
	}
	generate(t) {
		let n = this.scope;
		return n === e.WORLD_MATRIX ? this.uniformNode.nodeType = "mat4" : n === e.POSITION || n === e.VIEW_POSITION || n === e.DIRECTION || n === e.SCALE ? this.uniformNode.nodeType = "vec3" : n === e.RADIUS && (this.uniformNode.nodeType = "float"), this.uniformNode.build(t);
	}
	serialize(e) {
		super.serialize(e), e.scope = this.scope;
	}
	deserialize(e) {
		super.deserialize(e), this.scope = e.scope;
	}
};
gd.WORLD_MATRIX = "worldMatrix", gd.POSITION = "position", gd.SCALE = "scale", gd.VIEW_POSITION = "viewPosition", gd.DIRECTION = "direction", gd.RADIUS = "radius";
var _d = /*@__PURE__*/ I(gd, gd.POSITION).setParameterLength(1), vd = class extends gd {
	static get type() {
		return "ModelNode";
	}
	constructor(e) {
		super(e);
	}
	update(e) {
		this.object3d = e.object, super.update(e);
	}
};
vd.DIRECTION;
var yd = /*@__PURE__*/ L(vd, vd.WORLD_MATRIX);
vd.POSITION, vd.SCALE, vd.VIEW_POSITION, vd.RADIUS;
var bd = /*@__PURE__*/ K(new ht()).onObjectUpdate(({ object: e }, t) => t.value.getNormalMatrix(e.matrixWorld)), xd = /*@__PURE__*/ z((e) => e.renderer.overrideNodes.modelViewMatrix || Sd).once()().toVar("modelViewMatrix"), Sd = /*@__PURE__*/ pd.mul(yd), Cd = /*@__PURE__*/ z((e) => (e.context.isHighPrecisionModelViewMatrix = !0, K("mat4").onObjectUpdate(({ object: e, camera: t }) => e.modelViewMatrix.multiplyMatrices(t.matrixWorldInverse, e.matrixWorld)))).once()().toVar("highpModelViewMatrix"), wd = /*@__PURE__*/ z((e) => {
	let t = e.context.isHighPrecisionModelViewMatrix;
	return K("mat3").onObjectUpdate(({ object: e, camera: n }) => (t !== !0 && e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse, e.matrixWorld), e.normalMatrix.getNormalMatrix(e.modelViewMatrix)));
}).once()().toVar("highpModelNormalViewMatrix"), Td = /*@__PURE__*/ Bu("position", "vec3"), Ed = /*@__PURE__*/ Td.toVarying("positionLocal"), Dd = /*@__PURE__*/ Td.toVarying("positionPrevious"), Od = /*@__PURE__*/ z((e) => yd.mul(Ed).xyz.toVarying(e.getSubBuildProperty("v_positionWorld")), "vec3").once(["POSITION"])(), kd = /*@__PURE__*/ z(() => Ed.transformDirection(yd).toVarying("v_positionWorldDirection").normalize().toVar("positionWorldDirection"), "vec3").once(["POSITION"])(), Ad = /*@__PURE__*/ z((e) => e.context.setupPositionView().toVarying("v_positionView"), "vec3").once(["POSITION"])(), jd = /*@__PURE__*/ Ad.negate().toVarying("v_positionViewDirection").normalize().toVar("positionViewDirection"), Md = /*@__PURE__*/ B(/* @__PURE__ */ L(class extends N {
	static get type() {
		return "FrontFacingNode";
	}
	constructor() {
		super("bool"), this.isFrontFacingNode = !0;
	}
	generate(e) {
		if (e.shaderStage !== "fragment") return "true";
		let { material: t } = e;
		return t.side === 1 ? "false" : e.getFrontFacing();
	}
})).mul(2).sub(1), Nd = /*@__PURE__*/ z(([e], { material: t }) => {
	let n = t.side;
	return n === 1 ? e = e.mul(-1) : n === 2 && (e = e.mul(Md)), e;
}), Pd = /*@__PURE__*/ Bu("normal", "vec3"), Fd = /*@__PURE__*/ z((e) => e.geometry.hasAttribute("normal") === !1 ? (console.warn("THREE.TSL: Vertex attribute \"normal\" not found on geometry."), H(0, 1, 0)) : Pd, "vec3").once()().toVar("normalLocal"), Id = /*@__PURE__*/ Ad.dFdx().cross(Ad.dFdy()).normalize().toVar("normalFlat"), Ld = /*@__PURE__*/ z((e) => {
	let t;
	return t = e.material.flatShading === !0 ? Id : Ud(Fd).toVarying("v_normalViewGeometry").normalize(), t;
}, "vec3").once()().toVar("normalViewGeometry"), Rd = /*@__PURE__*/ z((e) => {
	let t = Ld.transformDirection(pd);
	return e.material.flatShading !== !0 && (t = t.toVarying("v_normalWorldGeometry")), t.normalize().toVar("normalWorldGeometry");
}, "vec3").once()(), zd = /*@__PURE__*/ z(({ subBuildFn: e, material: t, context: n }) => {
	let r;
	return e === "NORMAL" || e === "VERTEX" ? (r = Ld, t.flatShading !== !0 && (r = Nd(r))) : r = n.setupNormal().context({ getUV: null }), r;
}, "vec3").once(["NORMAL", "VERTEX"])().toVar("normalView"), Bd = /*@__PURE__*/ zd.transformDirection(pd).toVar("normalWorld"), Vd = /*@__PURE__*/ z(({ subBuildFn: e, context: t }) => {
	let n;
	return n = e === "NORMAL" || e === "VERTEX" ? zd : t.setupClearcoatNormal().context({ getUV: null }), n;
}, "vec3").once(["NORMAL", "VERTEX"])().toVar("clearcoatNormalView"), Hd = /*@__PURE__*/ z(([e, t = yd]) => {
	let n = Ps(t), r = e.div(H(n[0].dot(n[0]), n[1].dot(n[1]), n[2].dot(n[2])));
	return n.mul(r).xyz;
}), Ud = /*@__PURE__*/ z(([e], t) => {
	let n = t.renderer.overrideNodes.modelNormalViewMatrix;
	if (n !== null) return n.transformDirection(e);
	let r = bd.mul(e);
	return pd.transformDirection(r);
});
z(() => (console.warn("THREE.TSL: \"transformedNormalView\" is deprecated. Use \"normalView\" instead."), zd)).once(["NORMAL", "VERTEX"])(), z(() => (console.warn("THREE.TSL: \"transformedNormalWorld\" is deprecated. Use \"normalWorld\" instead."), Bd)).once(["NORMAL", "VERTEX"])(), z(() => (console.warn("THREE.TSL: \"transformedClearcoatNormalView\" is deprecated. Use \"clearcoatNormalView\" instead."), Vd)).once(["NORMAL", "VERTEX"])();
var Wd = /*@__PURE__*/ new Sn(), Gd = /*@__PURE__*/ new fn(), Kd = /*@__PURE__*/ K(0).onReference(({ material: e }) => e).onObjectUpdate(({ material: e }) => e.refractionRatio), qd = /*@__PURE__*/ K(1).onReference(({ material: e }) => e).onObjectUpdate(function({ material: e, scene: t }) {
	return e.envMap ? e.envMapIntensity : t.environmentIntensity;
}), Jd = /*@__PURE__*/ K(new fn()).onReference(function(e) {
	return e.material;
}).onObjectUpdate(function({ material: e, scene: t }) {
	let n = t.environment !== null && e.envMap === null ? t.environmentRotation : e.envMapRotation;
	return n ? (Wd.copy(n), Gd.makeRotationFromEuler(Wd)) : Gd.identity(), Gd;
}), Yd = /*@__PURE__*/ jd.negate().reflect(zd), Xd = /*@__PURE__*/ jd.negate().refract(zd, Kd), Zd = /*@__PURE__*/ Yd.transformDirection(pd).toVar("reflectVector"), Qd = /*@__PURE__*/ Xd.transformDirection(pd).toVar("reflectVector"), $d = /*@__PURE__*/ new ni(), ef = /*@__PURE__*/ I(class extends Gu {
	static get type() {
		return "CubeTextureNode";
	}
	constructor(e, t = null, n = null, r = null) {
		super(e, t, n, r), this.isCubeTextureNode = !0;
	}
	getInputType() {
		return "cubeTexture";
	}
	getDefaultUV() {
		let e = this.value;
		return e.mapping === 301 ? Zd : e.mapping === 302 ? Qd : (console.error("THREE.CubeTextureNode: Mapping \"%s\" not supported.", e.mapping), H(0, 0, 0));
	}
	setUpdateMatrix() {}
	setupUV(e, t) {
		let n = this.value;
		return e.renderer.coordinateSystem !== 2001 && n.isRenderTargetTexture || (t = H(t.x.negate(), t.yz)), Jd.mul(t);
	}
	generateUV(e, t) {
		return t.build(e, "vec3");
	}
}).setParameterLength(1, 4).setName("cubeTexture"), tf = (e = $d, t = null, n = null, r = null) => {
	let i;
	return e && e.isCubeTextureNode === !0 ? (i = F(e.clone()), i.referenceNode = e, t !== null && (i.uvNode = F(t)), n !== null && (i.levelNode = F(n)), r !== null && (i.biasNode = F(r))) : i = ef(e, t, n, r), i;
}, nf = class extends yo {
	static get type() {
		return "ReferenceElementNode";
	}
	constructor(e, t) {
		super(e, t), this.referenceNode = e, this.isReferenceElementNode = !0;
	}
	getNodeType() {
		return this.referenceNode.uniformType;
	}
	generate(e) {
		let t = super.generate(e), n = this.referenceNode.getNodeType(), r = this.getNodeType();
		return e.format(t, n, r);
	}
}, rf = class extends N {
	static get type() {
		return "ReferenceNode";
	}
	constructor(e, t, n = null, r = null) {
		super(), this.property = e, this.uniformType = t, this.object = n, this.count = r, this.properties = e.split("."), this.reference = n, this.node = null, this.group = null, this.name = null, this.updateType = M.OBJECT;
	}
	element(e) {
		return F(new nf(this, F(e)));
	}
	setGroup(e) {
		return this.group = e, this;
	}
	setName(e) {
		return this.name = e, this;
	}
	label(e) {
		return console.warn("THREE.TSL: \"label()\" has been deprecated. Use \"setName()\" instead."), this.setName(e);
	}
	setNodeType(e) {
		let t = null;
		t = this.count === null ? Array.isArray(this.getValueFromReference()) ? Qu(null, e) : e === "texture" ? Y(null) : e === "cubeTexture" ? tf(null) : K(null, e) : Yu(null, e, this.count), this.group !== null && t.setGroup(this.group), this.name !== null && t.setName(this.name), this.node = t;
	}
	getNodeType(e) {
		return this.node === null && (this.updateReference(e), this.updateValue()), this.node.getNodeType(e);
	}
	getValueFromReference(e = this.reference) {
		let { properties: t } = this, n = e[t[0]];
		for (let e = 1; e < t.length; e++) n = n[t[e]];
		return n;
	}
	updateReference(e) {
		return this.reference = this.object === null ? e.object : this.object, this.reference;
	}
	setup() {
		return this.updateValue(), this.node;
	}
	update() {
		this.updateValue();
	}
	updateValue() {
		this.node === null && this.setNodeType(this.uniformType);
		let e = this.getValueFromReference();
		Array.isArray(e) ? this.node.array = e : this.node.value = e;
	}
}, af = (e, t, n) => F(new rf(e, t, n)), of = (e, t, n, r) => F(new rf(e, t, r, n)), sf = class extends rf {
	static get type() {
		return "MaterialReferenceNode";
	}
	constructor(e, t, n = null) {
		super(e, t, n), this.material = n, this.isMaterialReferenceNode = !0;
	}
	updateReference(e) {
		return this.reference = this.material === null ? e.material : this.material, this.reference;
	}
}, cf = (e, t, n = null) => F(new sf(e, t, n)), lf = Vu(), uf = Ad.dFdx(), df = Ad.dFdy(), ff = lf.dFdx(), pf = lf.dFdy(), mf = zd, hf = df.cross(mf), gf = mf.cross(uf), _f = hf.mul(ff.x).add(gf.mul(pf.x)), vf = hf.mul(ff.y).add(gf.mul(pf.y)), yf = _f.dot(_f).max(vf.dot(vf)), bf = yf.equal(0).select(0, yf.inverseSqrt()), xf = /*@__PURE__*/ _f.mul(bf).toVar("tangentViewFrame"), Sf = /*@__PURE__*/ vf.mul(bf).toVar("bitangentViewFrame"), Cf = /*@__PURE__*/ z((e) => (e.geometry.hasAttribute("tangent") === !1 && e.geometry.computeTangents(), Bu("tangent", "vec4")))(), wf = /*@__PURE__*/ Cf.xyz.toVar("tangentLocal"), Tf = /*@__PURE__*/ z(({ subBuildFn: e, geometry: t, material: n }) => {
	let r;
	return r = e === "VERTEX" || t.hasAttribute("tangent") ? xd.mul(U(wf, 0)).xyz.toVarying("v_tangentView").normalize() : xf, n.flatShading !== !0 && (r = Nd(r)), r;
}, "vec3").once(["NORMAL", "VERTEX"])().toVar("tangentView"), Ef = /*@__PURE__*/ z(([e, t], { subBuildFn: n, material: r }) => {
	let i = e.mul(Cf.w).xyz;
	return n === "NORMAL" && r.flatShading !== !0 && (i = i.toVarying(t)), i;
}).once(["NORMAL"]), Df = /*@__PURE__*/ Ps(Tf, /* @__PURE__ */ z(({ subBuildFn: e, geometry: t, material: n }) => {
	let r;
	return r = e === "VERTEX" || t.hasAttribute("tangent") ? Ef(zd.cross(Tf), "v_bitangentView").normalize() : Sf, n.flatShading !== !0 && (r = Nd(r)), r;
}, "vec3").once(["NORMAL", "VERTEX"])().toVar("bitangentView"), zd).toVar("TBNViewMatrix"), Of = /*@__PURE__*/ z(() => {
	let e = Qs.cross(jd);
	return e = e.cross(Qs).normalize(), e = Wl(e, zd, Xs.mul(Bs.oneMinus()).oneMinus().pow2().pow2()).normalize(), e;
}).once()(), kf = /*@__PURE__*/ I(class extends xo {
	static get type() {
		return "NormalMapNode";
	}
	constructor(e, t = null) {
		super("vec3"), this.node = e, this.scaleNode = t, this.normalMapType = 0;
	}
	setup({ material: e }) {
		let { normalMapType: t, scaleNode: n } = this, r = this.node.mul(2).sub(1);
		if (n !== null) {
			let t = n;
			e.flatShading === !0 && (t = Nd(t)), r = H(r.xy.mul(t), r.z);
		}
		let i = null;
		return t === 1 ? i = Ud(r) : t === 0 ? i = Df.mul(r).normalize() : (console.error(`THREE.NodeMaterial: Unsupported normal map type: ${t}`), i = zd), i;
	}
}).setParameterLength(1, 2), Af = z(({ textureNode: e, bumpScale: t }) => {
	let n = (t) => e.cache().context({
		getUV: (e) => t(e.uvNode || Vu()),
		forceUVContext: !0
	}), r = B(n((e) => e));
	return V(B(n((e) => e.add(e.dFdx()))).sub(r), B(n((e) => e.add(e.dFdy()))).sub(r)).mul(t);
}), jf = z((e) => {
	let { surf_pos: t, surf_norm: n, dHdxy: r } = e, i = t.dFdx().normalize(), a = t.dFdy().normalize(), o = n, s = a.cross(o), c = o.cross(i), l = i.dot(s).mul(Md), u = l.sign().mul(r.x.mul(s).add(r.y.mul(c)));
	return l.abs().mul(n).sub(u).normalize();
}), Mf = /*@__PURE__*/ I(class extends xo {
	static get type() {
		return "BumpMapNode";
	}
	constructor(e, t = null) {
		super("vec3"), this.textureNode = e, this.scaleNode = t;
	}
	setup() {
		let e = this.scaleNode === null ? 1 : this.scaleNode;
		return jf({
			surf_pos: Ad,
			surf_norm: zd,
			dHdxy: Af({
				textureNode: this.textureNode,
				bumpScale: e
			})
		});
	}
}).setParameterLength(1, 2), Nf = /* @__PURE__ */ new Map(), X = class e extends N {
	static get type() {
		return "MaterialNode";
	}
	constructor(e) {
		super(), this.scope = e;
	}
	getCache(e, t) {
		let n = Nf.get(e);
		return n === void 0 && (n = cf(e, t), Nf.set(e, n)), n;
	}
	getFloat(e) {
		return this.getCache(e, "float");
	}
	getColor(e) {
		return this.getCache(e, "color");
	}
	getTexture(e) {
		return this.getCache(e === "map" ? "map" : e + "Map", "texture");
	}
	setup(t) {
		let n = t.context.material, r = this.scope, i = null;
		if (r === e.COLOR) {
			let e = n.color === void 0 ? H() : this.getColor(r);
			i = n.map && n.map.isTexture === !0 ? e.mul(this.getTexture("map")) : e;
		} else if (r === e.OPACITY) {
			let e = this.getFloat(r);
			i = n.alphaMap && n.alphaMap.isTexture === !0 ? e.mul(this.getTexture("alpha")) : e;
		} else if (r === e.SPECULAR_STRENGTH) i = n.specularMap && n.specularMap.isTexture === !0 ? this.getTexture("specular").r : B(1);
		else if (r === e.SPECULAR_INTENSITY) {
			let e = this.getFloat(r);
			i = n.specularIntensityMap && n.specularIntensityMap.isTexture === !0 ? e.mul(this.getTexture(r).a) : e;
		} else if (r === e.SPECULAR_COLOR) {
			let e = this.getColor(r);
			i = n.specularColorMap && n.specularColorMap.isTexture === !0 ? e.mul(this.getTexture(r).rgb) : e;
		} else if (r === e.ROUGHNESS) {
			let e = this.getFloat(r);
			i = n.roughnessMap && n.roughnessMap.isTexture === !0 ? e.mul(this.getTexture(r).g) : e;
		} else if (r === e.METALNESS) {
			let e = this.getFloat(r);
			i = n.metalnessMap && n.metalnessMap.isTexture === !0 ? e.mul(this.getTexture(r).b) : e;
		} else if (r === e.EMISSIVE) {
			let e = this.getFloat("emissiveIntensity"), t = this.getColor(r).mul(e);
			i = n.emissiveMap && n.emissiveMap.isTexture === !0 ? t.mul(this.getTexture(r)) : t;
		} else if (r === e.NORMAL) n.normalMap ? (i = kf(this.getTexture("normal"), this.getCache("normalScale", "vec2")), i.normalMapType = n.normalMapType) : i = n.bumpMap ? Mf(this.getTexture("bump").r, this.getFloat("bumpScale")) : zd;
		else if (r === e.CLEARCOAT) {
			let e = this.getFloat(r);
			i = n.clearcoatMap && n.clearcoatMap.isTexture === !0 ? e.mul(this.getTexture(r).r) : e;
		} else if (r === e.CLEARCOAT_ROUGHNESS) {
			let e = this.getFloat(r);
			i = n.clearcoatRoughnessMap && n.clearcoatRoughnessMap.isTexture === !0 ? e.mul(this.getTexture(r).r) : e;
		} else if (r === e.CLEARCOAT_NORMAL) i = n.clearcoatNormalMap ? kf(this.getTexture(r), this.getCache(r + "Scale", "vec2")) : zd;
		else if (r === e.SHEEN) {
			let e = this.getColor("sheenColor").mul(this.getFloat("sheen"));
			i = n.sheenColorMap && n.sheenColorMap.isTexture === !0 ? e.mul(this.getTexture("sheenColor").rgb) : e;
		} else if (r === e.SHEEN_ROUGHNESS) {
			let e = this.getFloat(r);
			i = n.sheenRoughnessMap && n.sheenRoughnessMap.isTexture === !0 ? e.mul(this.getTexture(r).a) : e, i = i.clamp(.07, 1);
		} else if (r === e.ANISOTROPY) {
			if (n.anisotropyMap && n.anisotropyMap.isTexture === !0) {
				let e = this.getTexture(r);
				i = Ns(gp.x, gp.y, gp.y.negate(), gp.x).mul(e.rg.mul(2).sub(V(1)).normalize().mul(e.b));
			} else i = gp;
		} else if (r === e.IRIDESCENCE_THICKNESS) {
			let e = af("1", "float", n.iridescenceThicknessRange);
			if (n.iridescenceThicknessMap) {
				let t = af("0", "float", n.iridescenceThicknessRange);
				i = e.sub(t).mul(this.getTexture(r).g).add(t);
			} else i = e;
		} else if (r === e.TRANSMISSION) {
			let e = this.getFloat(r);
			i = n.transmissionMap ? e.mul(this.getTexture(r).r) : e;
		} else if (r === e.THICKNESS) {
			let e = this.getFloat(r);
			i = n.thicknessMap ? e.mul(this.getTexture(r).g) : e;
		} else if (r === e.IOR) i = this.getFloat(r);
		else if (r === e.LIGHT_MAP) i = this.getTexture(r).rgb.mul(this.getFloat("lightMapIntensity"));
		else if (r === e.AO) i = this.getTexture(r).r.sub(1).mul(this.getFloat("aoMapIntensity")).add(1);
		else if (r === e.LINE_DASH_OFFSET) i = n.dashOffset ? this.getFloat(r) : B(0);
		else {
			let e = this.getNodeType(t);
			i = this.getCache(r, e);
		}
		return i;
	}
};
X.ALPHA_TEST = "alphaTest", X.COLOR = "color", X.OPACITY = "opacity", X.SHININESS = "shininess", X.SPECULAR = "specular", X.SPECULAR_STRENGTH = "specularStrength", X.SPECULAR_INTENSITY = "specularIntensity", X.SPECULAR_COLOR = "specularColor", X.REFLECTIVITY = "reflectivity", X.ROUGHNESS = "roughness", X.METALNESS = "metalness", X.NORMAL = "normal", X.CLEARCOAT = "clearcoat", X.CLEARCOAT_ROUGHNESS = "clearcoatRoughness", X.CLEARCOAT_NORMAL = "clearcoatNormal", X.EMISSIVE = "emissive", X.ROTATION = "rotation", X.SHEEN = "sheen", X.SHEEN_ROUGHNESS = "sheenRoughness", X.ANISOTROPY = "anisotropy", X.IRIDESCENCE = "iridescence", X.IRIDESCENCE_IOR = "iridescenceIOR", X.IRIDESCENCE_THICKNESS = "iridescenceThickness", X.IOR = "ior", X.TRANSMISSION = "transmission", X.THICKNESS = "thickness", X.ATTENUATION_DISTANCE = "attenuationDistance", X.ATTENUATION_COLOR = "attenuationColor", X.LINE_SCALE = "scale", X.LINE_DASH_SIZE = "dashSize", X.LINE_GAP_SIZE = "gapSize", X.LINE_WIDTH = "linewidth", X.LINE_DASH_OFFSET = "dashOffset", X.POINT_SIZE = "size", X.DISPERSION = "dispersion", X.LIGHT_MAP = "light", X.AO = "ao";
var Pf = /*@__PURE__*/ L(X, X.ALPHA_TEST), Ff = /*@__PURE__*/ L(X, X.COLOR), If = /*@__PURE__*/ L(X, X.SHININESS), Lf = /*@__PURE__*/ L(X, X.EMISSIVE), Rf = /*@__PURE__*/ L(X, X.OPACITY), zf = /*@__PURE__*/ L(X, X.SPECULAR), Bf = /*@__PURE__*/ L(X, X.SPECULAR_INTENSITY), Vf = /*@__PURE__*/ L(X, X.SPECULAR_COLOR), Hf = /*@__PURE__*/ L(X, X.SPECULAR_STRENGTH), Uf = /*@__PURE__*/ L(X, X.REFLECTIVITY), Wf = /*@__PURE__*/ L(X, X.ROUGHNESS), Gf = /*@__PURE__*/ L(X, X.METALNESS), Kf = /*@__PURE__*/ L(X, X.NORMAL), qf = /*@__PURE__*/ L(X, X.CLEARCOAT), Jf = /*@__PURE__*/ L(X, X.CLEARCOAT_ROUGHNESS), Yf = /*@__PURE__*/ L(X, X.CLEARCOAT_NORMAL), Xf = /*@__PURE__*/ L(X, X.ROTATION), Zf = /*@__PURE__*/ L(X, X.SHEEN), Qf = /*@__PURE__*/ L(X, X.SHEEN_ROUGHNESS), $f = /*@__PURE__*/ L(X, X.ANISOTROPY), ep = /*@__PURE__*/ L(X, X.IRIDESCENCE), tp = /*@__PURE__*/ L(X, X.IRIDESCENCE_IOR), np = /*@__PURE__*/ L(X, X.IRIDESCENCE_THICKNESS), rp = /*@__PURE__*/ L(X, X.TRANSMISSION), ip = /*@__PURE__*/ L(X, X.THICKNESS), ap = /*@__PURE__*/ L(X, X.IOR), op = /*@__PURE__*/ L(X, X.ATTENUATION_DISTANCE), sp = /*@__PURE__*/ L(X, X.ATTENUATION_COLOR), cp = /*@__PURE__*/ L(X, X.LINE_SCALE), lp = /*@__PURE__*/ L(X, X.LINE_DASH_SIZE), up = /*@__PURE__*/ L(X, X.LINE_GAP_SIZE);
X.LINE_WIDTH;
var dp = /*@__PURE__*/ L(X, X.LINE_DASH_OFFSET), fp = /*@__PURE__*/ L(X, X.POINT_SIZE), pp = /*@__PURE__*/ L(X, X.DISPERSION), mp = /*@__PURE__*/ L(X, X.LIGHT_MAP), hp = /*@__PURE__*/ L(X, X.AO), gp = /*@__PURE__*/ K(new D()).onReference(function(e) {
	return e.material;
}).onRenderUpdate(function({ material: e }) {
	this.value.set(e.anisotropy * Math.cos(e.anisotropyRotation), e.anisotropy * Math.sin(e.anisotropyRotation));
}), _p = /*@__PURE__*/ z((e) => e.context.setupModelViewProjection(), "vec4").once()().toVarying("v_modelViewProjection"), vp = class e extends N {
	static get type() {
		return "IndexNode";
	}
	constructor(e) {
		super("uint"), this.scope = e, this.isIndexNode = !0;
	}
	generate(t) {
		let n = this.getNodeType(t), r = this.scope, i;
		if (r === e.VERTEX) i = t.getVertexIndex();
		else if (r === e.INSTANCE) i = t.getInstanceIndex();
		else if (r === e.DRAW) i = t.getDrawIndex();
		else if (r === e.INVOCATION_LOCAL) i = t.getInvocationLocalIndex();
		else if (r === e.INVOCATION_SUBGROUP) i = t.getInvocationSubgroupIndex();
		else if (r === e.SUBGROUP) i = t.getSubgroupIndex();
		else throw Error("THREE.IndexNode: Unknown scope: " + r);
		let a;
		return a = t.shaderStage === "vertex" || t.shaderStage === "compute" ? i : su(this).build(t, n), a;
	}
};
vp.VERTEX = "vertex", vp.INSTANCE = "instance", vp.SUBGROUP = "subgroup", vp.INVOCATION_LOCAL = "invocationLocal", vp.INVOCATION_SUBGROUP = "invocationSubgroup", vp.DRAW = "draw";
var yp = /*@__PURE__*/ L(vp, vp.VERTEX), bp = /*@__PURE__*/ L(vp, vp.INSTANCE);
vp.SUBGROUP, vp.INVOCATION_SUBGROUP, vp.INVOCATION_LOCAL;
var xp = /*@__PURE__*/ L(vp, vp.DRAW), Sp = class extends N {
	static get type() {
		return "InstanceNode";
	}
	constructor(e, t, n = null) {
		super("void"), this.count = e, this.instanceMatrix = t, this.instanceColor = n, this.instanceMatrixNode = null, this.instanceColorNode = null, this.updateType = M.FRAME, this.buffer = null, this.bufferColor = null;
	}
	setup(e) {
		let { instanceMatrix: t, instanceColor: n } = this, { count: r } = t, { instanceMatrixNode: i, instanceColorNode: a } = this;
		if (i === null) {
			if (r <= 1e3) i = Yu(t.array, "mat4", Math.max(r, 1)).element(bp);
			else {
				let e = new Ua(t.array, 16, 1);
				this.buffer = e;
				let n = t.usage === 35048 ? Du : Eu;
				i = Fs(n(e, "vec4", 16, 0), n(e, "vec4", 16, 4), n(e, "vec4", 16, 8), n(e, "vec4", 16, 12));
			}
			this.instanceMatrixNode = i;
		}
		if (n && a === null) {
			let e = new pi(n.array, 3), t = n.usage === 35048 ? Du : Eu;
			this.bufferColor = e, a = H(t(e, "vec3", 3, 0)), this.instanceColorNode = a;
		}
		let o = i.mul(Ed).xyz;
		if (Ed.assign(o), e.hasGeometryAttribute("normal")) {
			let e = Hd(Fd, i);
			Fd.assign(e);
		}
		this.instanceColorNode !== null && Rs("vec3", "vInstanceColor").assign(this.instanceColorNode);
	}
	update() {
		this.instanceMatrix.usage !== 35048 && this.buffer !== null && this.instanceMatrix.version !== this.buffer.version && (this.buffer.version = this.instanceMatrix.version), this.instanceColor && this.instanceColor.usage !== 35048 && this.bufferColor !== null && this.instanceColor.version !== this.bufferColor.version && (this.bufferColor.version = this.instanceColor.version);
	}
}, Cp = /*@__PURE__*/ I(class extends Sp {
	static get type() {
		return "InstancedMeshNode";
	}
	constructor(e) {
		let { count: t, instanceMatrix: n, instanceColor: r } = e;
		super(t, n, r), this.instancedMesh = e;
	}
}).setParameterLength(1), wp = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "BatchNode";
	}
	constructor(e) {
		super("void"), this.batchMesh = e, this.batchingIdNode = null;
	}
	setup(e) {
		this.batchingIdNode === null && (this.batchingIdNode = e.getDrawIndex() === null ? bp : xp);
		let t = z(([e]) => {
			let t = xs(Hu(qu(this.batchMesh._indirectTexture), 0).x), n = xs(e).mod(t), r = xs(e).div(t);
			return qu(this.batchMesh._indirectTexture, ws(n, r)).x;
		}).setLayout({
			name: "getIndirectIndex",
			type: "uint",
			inputs: [{
				name: "id",
				type: "int"
			}]
		})(xs(this.batchingIdNode)), n = this.batchMesh._matricesTexture, r = xs(Hu(qu(n), 0).x), i = B(t).mul(4).toInt().toVar(), a = i.mod(r), o = i.div(r), s = Fs(qu(n, ws(a, o)), qu(n, ws(a.add(1), o)), qu(n, ws(a.add(2), o)), qu(n, ws(a.add(3), o))), c = this.batchMesh._colorsTexture;
		if (c !== null) {
			let e = z(([e]) => {
				let t = xs(Hu(qu(c), 0).x), n = e, r = n.mod(t), i = n.div(t);
				return qu(c, ws(r, i)).rgb;
			}).setLayout({
				name: "getBatchingColor",
				type: "vec3",
				inputs: [{
					name: "id",
					type: "int"
				}]
			})(t);
			Rs("vec3", "vBatchColor").assign(e);
		}
		let l = Ps(s);
		Ed.assign(s.mul(Ed));
		let u = Fd.div(H(l[0].dot(l[0]), l[1].dot(l[1]), l[2].dot(l[2]))), d = l.mul(u).xyz;
		Fd.assign(d), e.hasGeometryAttribute("tangent") && wf.mulAssign(l);
	}
}).setParameterLength(1), Tp = /* @__PURE__ */ new WeakMap(), Ep = class extends N {
	static get type() {
		return "SkinningNode";
	}
	constructor(e) {
		super("void"), this.skinnedMesh = e, this.updateType = M.OBJECT, this.skinIndexNode = Bu("skinIndex", "uvec4"), this.skinWeightNode = Bu("skinWeight", "vec4"), this.bindMatrixNode = af("bindMatrix", "mat4"), this.bindMatrixInverseNode = af("bindMatrixInverse", "mat4"), this.boneMatricesNode = of("skeleton.boneMatrices", "mat4", e.skeleton.bones.length), this.positionNode = Ed, this.toPositionNode = Ed, this.previousBoneMatricesNode = null;
	}
	getSkinnedPosition(e = this.boneMatricesNode, t = this.positionNode) {
		let { skinIndexNode: n, skinWeightNode: r, bindMatrixNode: i, bindMatrixInverseNode: a } = this, o = e.element(n.x), s = e.element(n.y), c = e.element(n.z), l = e.element(n.w), u = i.mul(t), d = Sc(o.mul(r.x).mul(u), s.mul(r.y).mul(u), c.mul(r.z).mul(u), l.mul(r.w).mul(u));
		return a.mul(d).xyz;
	}
	getSkinnedNormal(e = this.boneMatricesNode, t = Fd) {
		let { skinIndexNode: n, skinWeightNode: r, bindMatrixNode: i, bindMatrixInverseNode: a } = this, o = e.element(n.x), s = e.element(n.y), c = e.element(n.z), l = e.element(n.w), u = Sc(r.x.mul(o), r.y.mul(s), r.z.mul(c), r.w.mul(l));
		return u = a.mul(u).mul(i), u.transformDirection(t).xyz;
	}
	getPreviousSkinnedPosition(e) {
		let t = e.object;
		return this.previousBoneMatricesNode === null && (t.skeleton.previousBoneMatrices = new Float32Array(t.skeleton.boneMatrices), this.previousBoneMatricesNode = of("skeleton.previousBoneMatrices", "mat4", t.skeleton.bones.length)), this.getSkinnedPosition(this.previousBoneMatricesNode, Dd);
	}
	needsPreviousBoneMatrices(e) {
		let t = e.renderer.getMRT();
		return t && t.has("velocity") || so(e.object).useVelocity === !0;
	}
	setup(e) {
		this.needsPreviousBoneMatrices(e) && Dd.assign(this.getPreviousSkinnedPosition(e));
		let t = this.getSkinnedPosition();
		if (this.toPositionNode && this.toPositionNode.assign(t), e.hasGeometryAttribute("normal")) {
			let t = this.getSkinnedNormal();
			Fd.assign(t), e.hasGeometryAttribute("tangent") && wf.assign(t);
		}
		return t;
	}
	generate(e, t) {
		if (t !== "void") return super.generate(e, t);
	}
	update(e) {
		let t = e.object && e.object.skeleton ? e.object.skeleton : this.skinnedMesh.skeleton;
		Tp.get(t) !== e.frameId && (Tp.set(t, e.frameId), this.previousBoneMatricesNode !== null && t.previousBoneMatrices.set(t.boneMatrices), t.update());
	}
}, Dp = (e) => F(new Ep(e)), Op = class extends N {
	static get type() {
		return "LoopNode";
	}
	constructor(e = []) {
		super(), this.params = e;
	}
	getVarName(e) {
		return String.fromCharCode(105 + e);
	}
	getProperties(e) {
		let t = e.getNodeProperties(this);
		if (t.stackNode !== void 0) return t;
		let n = {};
		for (let e = 0, t = this.params.length - 1; e < t; e++) {
			let t = this.params[e], r = t.isNode !== !0 && t.name || this.getVarName(e);
			n[r] = Iu(r, t.isNode !== !0 && t.type || "int");
		}
		let r = e.addStack();
		t.returnsNode = this.params[this.params.length - 1](n, e), t.stackNode = r;
		let i = this.params[0];
		return i.isNode !== !0 && typeof i.update == "function" && (t.updateNode = z(this.params[0].update)(n)), e.removeStack(), t;
	}
	getNodeType(e) {
		let { returnsNode: t } = this.getProperties(e);
		return t ? t.getNodeType(e) : "void";
	}
	setup(e) {
		this.getProperties(e);
	}
	generate(e) {
		let t = this.getProperties(e), n = this.params, r = t.stackNode;
		for (let r = 0, i = n.length - 1; r < i; r++) {
			let i = n[r], a = !1, o = null, s = null, c = null, l = null, u = null, d = null;
			i.isNode ? i.getNodeType(e) === "bool" ? (a = !0, l = "bool", s = i.build(e, l)) : (l = "int", c = this.getVarName(r), o = "0", s = i.build(e, l), u = "<") : (l = i.type || "int", c = i.name || this.getVarName(r), o = i.start, s = i.end, u = i.condition, d = i.update, typeof o == "number" ? o = e.generateConst(l, o) : o && o.isNode && (o = o.build(e, l)), typeof s == "number" ? s = e.generateConst(l, s) : s && s.isNode && (s = s.build(e, l)), o !== void 0 && s === void 0 ? (o += " - 1", s = "0", u = ">=") : s !== void 0 && o === void 0 && (o = "0", u = "<"), u === void 0 && (u = Number(o) > Number(s) ? ">=" : "<"));
			let f;
			if (a) f = `while ( ${s} )`;
			else {
				let n = {
					start: o,
					end: s
				}, r = n.start, i = n.end, a, p = () => u.includes("<") ? "+=" : "-=";
				if (d != null) switch (typeof d) {
					case "function":
						a = e.flowStagesNode(t.updateNode, "void").code.replace(/\t|;/g, "");
						break;
					case "number":
						a = c + " " + p() + " " + e.generateConst(l, d);
						break;
					case "string":
						a = c + " " + d;
						break;
					default: d.isNode ? a = c + " " + p() + " " + d.build(e) : (console.error("THREE.TSL: 'Loop( { update: ... } )' is not a function, string or number."), a = "break /* invalid update */");
				}
				else d = l === "int" || l === "uint" ? u.includes("<") ? "++" : "--" : p() + " 1.", a = c + " " + d;
				f = `for ( ${e.getVar(l, c) + " = " + r}; ${c + " " + u + " " + i}; ${a} )`;
			}
			e.addFlowCode((r === 0 ? "\n" : "") + e.tab + f + " {\n\n").addFlowTab();
		}
		let i = r.build(e, "void"), a = t.returnsNode ? t.returnsNode.build(e) : "";
		e.removeFlowTab().addFlowCode("\n" + e.tab + i);
		for (let t = 0, n = this.params.length - 1; t < n; t++) e.addFlowCode((t === 0 ? "" : e.tab) + "}\n\n").removeFlowTab();
		return e.addFlowTab(), a;
	}
}, kp = (...e) => F(new Op(ps(e, "int"))).toStack(), Ap = () => Iu("break").toStack(), jp = /*@__PURE__*/ new WeakMap(), Mp = /*@__PURE__*/ new A(), Np = /*@__PURE__*/ z(({ bufferMap: e, influence: t, stride: n, width: r, depth: i, offset: a }) => {
	let o = xs(yp).mul(n).add(a), s = o.div(r);
	return qu(e, ws(o.sub(s.mul(r)), s)).depth(i).xyz.mul(t);
});
function Pp(e) {
	let t = e.morphAttributes.position !== void 0, n = e.morphAttributes.normal !== void 0, r = e.morphAttributes.color !== void 0, i = e.morphAttributes.position || e.morphAttributes.normal || e.morphAttributes.color, a = i === void 0 ? 0 : i.length, o = jp.get(e);
	if (o === void 0 || o.count !== a) {
		o !== void 0 && o.texture.dispose();
		let i = e.morphAttributes.position || [], s = e.morphAttributes.normal || [], c = e.morphAttributes.color || [], l = 0;
		t === !0 && (l = 1), n === !0 && (l = 2), r === !0 && (l = 3);
		let u = e.attributes.position.count * l, d = 1, p = 4096;
		u > p && (d = Math.ceil(u / p), u = p);
		let m = new Float32Array(u * d * 4 * a), h = new Lt(m, u, d, a);
		h.type = f, h.needsUpdate = !0;
		let g = l * 4;
		for (let e = 0; e < a; e++) {
			let a = i[e], o = s[e], l = c[e], f = u * d * 4 * e;
			for (let e = 0; e < a.count; e++) {
				let i = e * g;
				t === !0 && (Mp.fromBufferAttribute(a, e), m[f + i + 0] = Mp.x, m[f + i + 1] = Mp.y, m[f + i + 2] = Mp.z, m[f + i + 3] = 0), n === !0 && (Mp.fromBufferAttribute(o, e), m[f + i + 4] = Mp.x, m[f + i + 5] = Mp.y, m[f + i + 6] = Mp.z, m[f + i + 7] = 0), r === !0 && (Mp.fromBufferAttribute(l, e), m[f + i + 8] = Mp.x, m[f + i + 9] = Mp.y, m[f + i + 10] = Mp.z, m[f + i + 11] = l.itemSize === 4 ? Mp.w : 1);
			}
		}
		o = {
			count: a,
			texture: h,
			stride: l,
			size: new D(u, d)
		}, jp.set(e, o);
		function _() {
			h.dispose(), jp.delete(e), e.removeEventListener("dispose", _);
		}
		e.addEventListener("dispose", _);
	}
	return o;
}
var Fp = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "MorphNode";
	}
	constructor(e) {
		super("void"), this.mesh = e, this.morphBaseInfluence = K(1), this.updateType = M.OBJECT;
	}
	setup(e) {
		let { geometry: t } = e, n = t.morphAttributes.position !== void 0, r = t.hasAttribute("normal") && t.morphAttributes.normal !== void 0, i = t.morphAttributes.position || t.morphAttributes.normal || t.morphAttributes.color, a = i === void 0 ? 0 : i.length, { texture: o, stride: s, size: c } = Pp(t);
		n === !0 && Ed.mulAssign(this.morphBaseInfluence), r === !0 && Fd.mulAssign(this.morphBaseInfluence);
		let l = xs(c.width);
		kp(a, ({ i: e }) => {
			let t = B(0).toVar();
			this.mesh.count > 1 && this.mesh.morphTexture !== null && this.mesh.morphTexture !== void 0 ? t.assign(qu(this.mesh.morphTexture, ws(xs(e).add(1), xs(bp))).r) : t.assign(af("morphTargetInfluences", "float").element(e).toVar()), vs(t.notEqual(0), () => {
				n === !0 && Ed.addAssign(Np({
					bufferMap: o,
					influence: t,
					stride: s,
					width: l,
					depth: e,
					offset: xs(0)
				})), r === !0 && Fd.addAssign(Np({
					bufferMap: o,
					influence: t,
					stride: s,
					width: l,
					depth: e,
					offset: xs(1)
				}));
			});
		});
	}
	update() {
		let e = this.morphBaseInfluence;
		e.value = this.mesh.geometry.morphTargetsRelative ? 1 : 1 - this.mesh.morphTargetInfluences.reduce((e, t) => e + t, 0);
	}
}).setParameterLength(1), Ip = class extends N {
	static get type() {
		return "LightingNode";
	}
	constructor() {
		super("vec3"), this.isLightingNode = !0;
	}
}, Lp = class extends Ip {
	static get type() {
		return "AONode";
	}
	constructor(e = null) {
		super(), this.aoNode = e;
	}
	setup(e) {
		e.context.ambientOcclusion.mulAssign(this.aoNode);
	}
}, Rp = /*@__PURE__*/ I(class extends Ql {
	static get type() {
		return "LightingContextNode";
	}
	constructor(e, t = null, n = null, r = null) {
		super(e), this.lightingModel = t, this.backdropNode = n, this.backdropAlphaNode = r, this._value = null;
	}
	getContext() {
		let { backdropNode: e, backdropAlphaNode: t } = this, n = {
			directDiffuse: H().toVar("directDiffuse"),
			directSpecular: H().toVar("directSpecular"),
			indirectDiffuse: H().toVar("indirectDiffuse"),
			indirectSpecular: H().toVar("indirectSpecular")
		};
		return {
			radiance: H().toVar("radiance"),
			irradiance: H().toVar("irradiance"),
			iblIrradiance: H().toVar("iblIrradiance"),
			ambientOcclusion: B(1).toVar("ambientOcclusion"),
			reflectedLight: n,
			backdrop: e,
			backdropAlpha: t
		};
	}
	setup(e) {
		return this.value = this._value ||= this.getContext(), this.value.lightingModel = this.lightingModel || e.context.lightingModel, super.setup(e);
	}
}), zp = class extends Ip {
	static get type() {
		return "IrradianceNode";
	}
	constructor(e) {
		super(), this.node = e;
	}
	setup(e) {
		e.context.irradiance.addAssign(this.node);
	}
}, Bp = /*@__PURE__*/ new D(), Vp = class extends Gu {
	static get type() {
		return "ViewportTextureNode";
	}
	constructor(e = id, t = null, n = null) {
		let r = null;
		n === null ? (r = new Fi(), r.minFilter = a, n = r) : r = n, super(n, e, t), this.generateMipmaps = !1, this.defaultFramebuffer = r, this.isOutputTextureNode = !0, this.updateBeforeType = M.FRAME, this._cacheTextures = /* @__PURE__ */ new WeakMap();
	}
	getTextureForReference(e = null) {
		let t, n;
		if (this.referenceNode ? (t = this.referenceNode.defaultFramebuffer, n = this.referenceNode._cacheTextures) : (t = this.defaultFramebuffer, n = this._cacheTextures), e === null) return t;
		if (n.has(e) === !1) {
			let r = t.clone();
			n.set(e, r);
		}
		return n.get(e);
	}
	updateReference(e) {
		let t = e.renderer.getRenderTarget();
		return this.value = this.getTextureForReference(t), this.value;
	}
	updateBefore(e) {
		let t = e.renderer, n = t.getRenderTarget();
		n === null ? t.getDrawingBufferSize(Bp) : Bp.set(n.width, n.height);
		let r = this.getTextureForReference(n);
		(r.image.width !== Bp.width || r.image.height !== Bp.height) && (r.image.width = Bp.width, r.image.height = Bp.height, r.needsUpdate = !0);
		let i = r.generateMipmaps;
		r.generateMipmaps = this.generateMipmaps, t.copyFramebufferToTexture(r), r.generateMipmaps = i;
	}
	clone() {
		let e = new this.constructor(this.uvNode, this.levelNode, this.value);
		return e.generateMipmaps = this.generateMipmaps, e;
	}
}, Hp = /*@__PURE__*/ I(Vp, null, null, { generateMipmaps: !0 }).setParameterLength(0, 3), Up = null, Wp = /*@__PURE__*/ I(class extends Vp {
	static get type() {
		return "ViewportDepthTextureNode";
	}
	constructor(e = id, t = null) {
		Up === null && (Up = new Ii()), super(e, t, Up);
	}
	getTextureForReference() {
		return Up;
	}
}).setParameterLength(0, 2), Gp = class e extends N {
	static get type() {
		return "ViewportDepthNode";
	}
	constructor(e, t = null) {
		super("float"), this.scope = e, this.valueNode = t, this.isViewportDepthNode = !0;
	}
	generate(t) {
		let { scope: n } = this;
		return n === e.DEPTH_BASE ? t.getFragDepth() : super.generate(t);
	}
	setup({ camera: t }) {
		let { scope: n } = this, r = this.valueNode, i = null;
		return n === e.DEPTH_BASE ? r !== null && (i = Xp().assign(r)) : n === e.DEPTH ? i = t.isPerspectiveCamera ? qp(Ad.z, ud, dd) : Kp(Ad.z, ud, dd) : n === e.LINEAR_DEPTH && (i = r === null ? Kp(Ad.z, ud, dd) : t.isPerspectiveCamera ? Kp(Jp(r, ud, dd), ud, dd) : r), i;
	}
};
Gp.DEPTH_BASE = "depthBase", Gp.DEPTH = "depth", Gp.LINEAR_DEPTH = "linearDepth";
var Kp = (e, t, n) => e.add(t).div(t.sub(n)), qp = (e, t, n) => t.add(e).mul(n).div(n.sub(t).mul(e)), Jp = (e, t, n) => t.mul(n).div(n.sub(t).mul(e).sub(n)), Yp = (e, t, n) => {
	t = t.max(1e-6).toVar();
	let r = tl(e.negate().div(t)), i = tl(n.div(t));
	return r.div(i);
}, Xp = /*@__PURE__*/ I(Gp, Gp.DEPTH_BASE), Zp = /*@__PURE__*/ L(Gp, Gp.DEPTH);
Wp(), Zp.assign = (e) => Xp(e);
var Qp = class e extends N {
	static get type() {
		return "ClippingNode";
	}
	constructor(t = e.DEFAULT) {
		super(), this.scope = t;
	}
	setup(t) {
		super.setup(t);
		let { intersectionPlanes: n, unionPlanes: r } = t.clippingContext;
		return this.hardwareClipping = t.material.hardwareClipping, this.scope === e.ALPHA_TO_COVERAGE ? this.setupAlphaToCoverage(n, r) : this.scope === e.HARDWARE ? this.setupHardwareClipping(r, t) : this.setupDefault(n, r);
	}
	setupAlphaToCoverage(e, t) {
		return z(() => {
			let n = B().toVar("distanceToPlane"), r = B().toVar("distanceToGradient"), i = B(1).toVar("clipOpacity"), a = t.length;
			if (this.hardwareClipping === !1 && a > 0) {
				let e = Qu(t).setGroup(G);
				kp(a, ({ i: t }) => {
					let a = e.element(t);
					n.assign(Ad.dot(a.xyz).negate().add(a.w)), r.assign(n.fwidth().div(2)), i.mulAssign(Jl(r.negate(), r, n));
				});
			}
			let o = e.length;
			if (o > 0) {
				let t = Qu(e).setGroup(G), a = B(1).toVar("intersectionClipOpacity");
				kp(o, ({ i: e }) => {
					let i = t.element(e);
					n.assign(Ad.dot(i.xyz).negate().add(i.w)), r.assign(n.fwidth().div(2)), a.mulAssign(Jl(r.negate(), r, n).oneMinus());
				}), i.mulAssign(a.oneMinus());
			}
			W.a.mulAssign(i), W.a.equal(0).discard();
		})();
	}
	setupDefault(e, t) {
		return z(() => {
			let n = t.length;
			if (this.hardwareClipping === !1 && n > 0) {
				let e = Qu(t).setGroup(G);
				kp(n, ({ i: t }) => {
					let n = e.element(t);
					Ad.dot(n.xyz).greaterThan(n.w).discard();
				});
			}
			let r = e.length;
			if (r > 0) {
				let t = Qu(e).setGroup(G), n = Cs(!0).toVar("clipped");
				kp(r, ({ i: e }) => {
					let r = t.element(e);
					n.assign(Ad.dot(r.xyz).greaterThan(r.w).and(n));
				}), n.discard();
			}
		})();
	}
	setupHardwareClipping(e, t) {
		let n = e.length;
		return t.enableHardwareClipping(n), z(() => {
			let r = Qu(e).setGroup(G), i = $u(t.getClipDistance());
			kp(n, ({ i: e }) => {
				let t = r.element(e), n = Ad.dot(t.xyz).sub(t.w).negate();
				i.element(e).assign(n);
			});
		})();
	}
};
Qp.ALPHA_TO_COVERAGE = "alphaToCoverage", Qp.DEFAULT = "default", Qp.HARDWARE = "hardware";
var $p = () => F(new Qp()), em = () => F(new Qp(Qp.ALPHA_TO_COVERAGE)), tm = () => F(new Qp(Qp.HARDWARE)), nm = .05, rm = /*@__PURE__*/ z(([e]) => sl(q(1e4, cl(q(17, e.x).add(q(.1, e.y)))).mul(Sc(.1, ml(cl(q(13, e.y).add(e.x))))))), im = /*@__PURE__*/ z(([e]) => rm(V(rm(e.xy), e.z))), am = /*@__PURE__*/ z(([e]) => {
	let t = Al(gl(yl(e.xyz)), gl(bl(e.xyz))), n = B(1).div(B(nm).mul(t)).toVar("pixScale"), r = V($c(il(tl(n))), $c(al(tl(n)))), i = V(im(il(r.x.mul(e.xyz))), im(il(r.y.mul(e.xyz)))), a = sl(tl(n)), o = Sc(q(a.oneMinus(), i.x), q(a, i.y)), s = kl(a, a.oneMinus()), c = H(o.mul(o).div(q(2, s).mul(Cc(1, s))), o.sub(q(.5, s)).div(Cc(1, s)), Cc(1, Cc(1, o).mul(Cc(1, o)).div(q(2, s).mul(Cc(1, s)))));
	return Gl(o.lessThan(s.oneMinus()).select(o.lessThan(s).select(c.x, c.y), c.z), 1e-6, 1);
}).setLayout({
	name: "getAlphaHashThreshold",
	type: "float",
	inputs: [{
		name: "position",
		type: "vec3"
	}]
}), om = class extends zu {
	static get type() {
		return "VertexColorNode";
	}
	constructor(e) {
		super(null, "vec4"), this.isVertexColorNode = !0, this.index = e;
	}
	getAttributeName() {
		let e = this.index;
		return "color" + (e > 0 ? e : "");
	}
	generate(e) {
		let t = this.getAttributeName(e), n = e.hasGeometryAttribute(t), r;
		return r = n === !0 ? super.generate(e) : e.generateConst(this.nodeType, new A(1, 1, 1, 1)), r;
	}
	serialize(e) {
		super.serialize(e), e.index = this.index;
	}
	deserialize(e) {
		super.deserialize(e), this.index = e.index;
	}
}, sm = (e = 0) => F(new om(e)), cm = /*@__PURE__*/ z(([e]) => U(e.rgb.mul(e.a), e.a), {
	color: "vec4",
	return: "vec4"
}), lm = class extends or {
	static get type() {
		return "NodeMaterial";
	}
	get type() {
		return this.constructor.type;
	}
	set type(e) {}
	constructor() {
		super(), this.isNodeMaterial = !0, this.fog = !0, this.lights = !1, this.hardwareClipping = !1, this.lightsNode = null, this.envNode = null, this.aoNode = null, this.colorNode = null, this.normalNode = null, this.opacityNode = null, this.backdropNode = null, this.backdropAlphaNode = null, this.alphaTestNode = null, this.maskNode = null, this.positionNode = null, this.geometryNode = null, this.depthNode = null, this.receivedShadowPositionNode = null, this.castShadowPositionNode = null, this.receivedShadowNode = null, this.castShadowNode = null, this.outputNode = null, this.mrtNode = null, this.fragmentNode = null, this.vertexNode = null, Object.defineProperty(this, "shadowPositionNode", {
			get: () => this.receivedShadowPositionNode,
			set: (e) => {
				console.warn("THREE.NodeMaterial: \".shadowPositionNode\" was renamed to \".receivedShadowPositionNode\"."), this.receivedShadowPositionNode = e;
			}
		});
	}
	customProgramCacheKey() {
		return this.type + eo(this);
	}
	build(e) {
		this.setup(e);
	}
	setupObserver(e) {
		return new Ya(e);
	}
	setup(e) {
		e.context.setupNormal = () => ou(this.setupNormal(e), "NORMAL", "vec3"), e.context.setupPositionView = () => this.setupPositionView(e), e.context.setupModelViewProjection = () => this.setupModelViewProjection(e);
		let t = e.renderer, n = t.getRenderTarget();
		e.addStack();
		let r = ou(this.setupVertex(e), "VERTEX"), i = this.vertexNode || r;
		e.stack.outputNode = i, this.setupHardwareClipping(e), this.geometryNode !== null && (e.stack.outputNode = e.stack.outputNode.bypass(this.geometryNode)), e.addFlow("vertex", e.removeStack()), e.addStack();
		let a, o = this.setupClipping(e);
		if ((this.depthWrite === !0 || this.depthTest === !0) && (n === null ? t.depth === !0 && this.setupDepth(e) : n.depthBuffer === !0 && this.setupDepth(e)), this.fragmentNode === null) {
			this.setupDiffuseColor(e), this.setupVariants(e);
			let r = this.setupLighting(e);
			o !== null && e.stack.add(o);
			let i = U(r, W.a).max(0);
			a = this.setupOutput(e, i), nc.assign(a);
			let s = this.outputNode !== null;
			if (s && (a = this.outputNode), n !== null) {
				let e = t.getMRT(), n = this.mrtNode;
				e === null ? n !== null && (a = n) : (s && nc.assign(a), a = e, n !== null && (a = e.merge(n)));
			}
		} else {
			let t = this.fragmentNode;
			t.isOutputStructNode !== !0 && (t = U(t)), a = this.setupOutput(e, t);
		}
		e.stack.outputNode = a, e.addFlow("fragment", e.removeStack()), e.observer = this.setupObserver(e);
	}
	setupClipping(e) {
		if (e.clippingContext === null) return null;
		let { unionPlanes: t, intersectionPlanes: n } = e.clippingContext, r = null;
		if (t.length > 0 || n.length > 0) {
			let t = e.renderer.samples;
			this.alphaToCoverage && t > 1 ? r = em() : e.stack.add($p());
		}
		return r;
	}
	setupHardwareClipping(e) {
		if (this.hardwareClipping = !1, e.clippingContext === null) return;
		let t = e.clippingContext.unionPlanes.length;
		t > 0 && t <= 8 && e.isAvailable("clipDistance") && (e.stack.add(tm()), this.hardwareClipping = !0);
	}
	setupDepth(e) {
		let { renderer: t, camera: n } = e, r = this.depthNode;
		if (r === null) {
			let e = t.getMRT();
			e && e.has("depth") ? r = e.get("depth") : t.logarithmicDepthBuffer === !0 && (r = n.isPerspectiveCamera ? Yp(Ad.z, ud, dd) : Kp(Ad.z, ud, dd));
		}
		r !== null && Zp.assign(r).toStack();
	}
	setupPositionView() {
		return xd.mul(Ed).xyz;
	}
	setupModelViewProjection() {
		return fd.mul(Ad);
	}
	setupVertex(e) {
		return e.addStack(), this.setupPosition(e), e.context.vertex = e.removeStack(), _p;
	}
	setupPosition(e) {
		let { object: t, geometry: n } = e;
		if ((n.morphAttributes.position || n.morphAttributes.normal || n.morphAttributes.color) && Fp(t).toStack(), t.isSkinnedMesh === !0 && Dp(t).toStack(), this.displacementMap) {
			let e = cf("displacementMap", "texture"), t = cf("displacementScale", "float"), n = cf("displacementBias", "float");
			Ed.addAssign(Fd.normalize().mul(e.x.mul(t).add(n)));
		}
		return t.isBatchedMesh && wp(t).toStack(), t.isInstancedMesh && t.instanceMatrix && t.instanceMatrix.isInstancedBufferAttribute === !0 && Cp(t).toStack(), this.positionNode !== null && Ed.assign(ou(this.positionNode, "POSITION", "vec3")), Ed;
	}
	setupDiffuseColor({ object: e, geometry: t }) {
		this.maskNode !== null && Cs(this.maskNode).not().discard();
		let n = this.colorNode ? U(this.colorNode) : Ff;
		this.vertexColors === !0 && t.hasAttribute("color") && (n = n.mul(sm())), e.instanceColor && (n = Rs("vec3", "vInstanceColor").mul(n)), e.isBatchedMesh && e._colorsTexture && (n = Rs("vec3", "vBatchColor").mul(n)), W.assign(n);
		let r = this.opacityNode ? B(this.opacityNode) : Rf;
		W.a.assign(W.a.mul(r));
		let i = null;
		(this.alphaTestNode !== null || this.alphaTest > 0) && (i = this.alphaTestNode === null ? Pf : B(this.alphaTestNode), W.a.lessThanEqual(i).discard()), this.alphaHash === !0 && W.a.lessThan(am(Ed)).discard(), this.transparent === !1 && this.blending === 1 && this.alphaToCoverage === !1 ? W.a.assign(1) : i === null && W.a.lessThanEqual(0).discard();
	}
	setupVariants() {}
	setupOutgoingLight() {
		return this.lights === !0 ? H(0) : W.rgb;
	}
	setupNormal() {
		return this.normalNode ? H(this.normalNode) : Kf;
	}
	setupEnvironment() {
		let e = null;
		return this.envNode ? e = this.envNode : this.envMap && (e = this.envMap.isCubeTexture ? cf("envMap", "cubeTexture") : cf("envMap", "texture")), e;
	}
	setupLightMap(e) {
		let t = null;
		return e.material.lightMap && (t = new zp(mp)), t;
	}
	setupLights(e) {
		let t = [], n = this.setupEnvironment(e);
		n && n.isLightingNode && t.push(n);
		let r = this.setupLightMap(e);
		if (r && r.isLightingNode && t.push(r), this.aoNode !== null || e.material.aoMap) {
			let e = this.aoNode === null ? hp : this.aoNode;
			t.push(new Lp(e));
		}
		let i = this.lightsNode || e.lightsNode;
		return t.length > 0 && (i = e.renderer.lighting.createNode([...i.getLights(), ...t])), i;
	}
	setupLightingModel() {}
	setupLighting(e) {
		let { material: t } = e, { backdropNode: n, backdropAlphaNode: r, emissiveNode: i } = this, a = this.lights === !0 || this.lightsNode !== null ? this.setupLights(e) : null, o = this.setupOutgoingLight(e);
		return a && a.getScope().hasLights ? o = Rp(a, this.setupLightingModel(e) || null, n, r) : n !== null && (o = H(r === null ? n : Wl(o, n, r))), (i && i.isNode === !0 || t.emissive && t.emissive.isColor === !0) && (zs.assign(H(i || Lf)), o = o.add(zs)), o;
	}
	setupFog(e, t) {
		let n = e.fogNode;
		return n && (nc.assign(t), t = U(n.toVar())), t;
	}
	setupPremultipliedAlpha(e, t) {
		return cm(t);
	}
	setupOutput(e, t) {
		return this.fog === !0 && (t = this.setupFog(e, t)), this.premultipliedAlpha === !0 && (t = this.setupPremultipliedAlpha(e, t)), t;
	}
	setDefaultValues(e) {
		for (let t in e) {
			let n = e[t];
			this[t] === void 0 && (this[t] = n, n && n.clone && (this[t] = n.clone()));
		}
		let t = Object.getOwnPropertyDescriptors(e.constructor.prototype);
		for (let e in t) Object.getOwnPropertyDescriptor(this.constructor.prototype, e) === void 0 && t[e].get !== void 0 && Object.defineProperty(this.constructor.prototype, e, t[e]);
	}
	toJSON(e) {
		let t = e === void 0 || typeof e == "string";
		t && (e = {
			textures: {},
			images: {},
			nodes: {}
		});
		let n = or.prototype.toJSON.call(this, e), r = to(this);
		n.inputNodes = {};
		for (let { property: t, childNode: i } of r) n.inputNodes[t] = i.toJSON(e).uuid;
		function i(e) {
			let t = [];
			for (let n in e) {
				let r = e[n];
				delete r.metadata, t.push(r);
			}
			return t;
		}
		if (t) {
			let t = i(e.textures), r = i(e.images), a = i(e.nodes);
			t.length > 0 && (n.textures = t), r.length > 0 && (n.images = r), a.length > 0 && (n.nodes = a);
		}
		return n;
	}
	copy(e) {
		return this.lightsNode = e.lightsNode, this.envNode = e.envNode, this.colorNode = e.colorNode, this.normalNode = e.normalNode, this.opacityNode = e.opacityNode, this.backdropNode = e.backdropNode, this.backdropAlphaNode = e.backdropAlphaNode, this.alphaTestNode = e.alphaTestNode, this.maskNode = e.maskNode, this.positionNode = e.positionNode, this.geometryNode = e.geometryNode, this.depthNode = e.depthNode, this.receivedShadowPositionNode = e.receivedShadowPositionNode, this.castShadowPositionNode = e.castShadowPositionNode, this.receivedShadowNode = e.receivedShadowNode, this.castShadowNode = e.castShadowNode, this.outputNode = e.outputNode, this.mrtNode = e.mrtNode, this.fragmentNode = e.fragmentNode, this.vertexNode = e.vertexNode, super.copy(e);
	}
}, um = /*@__PURE__*/ new Ni(), dm = class extends lm {
	static get type() {
		return "LineBasicNodeMaterial";
	}
	constructor(e) {
		super(), this.isLineBasicNodeMaterial = !0, this.setDefaultValues(um), this.setValues(e);
	}
}, fm = /*@__PURE__*/ new Yi(), pm = class extends lm {
	static get type() {
		return "LineDashedNodeMaterial";
	}
	constructor(e) {
		super(), this.isLineDashedNodeMaterial = !0, this.setDefaultValues(fm), this.dashOffset = 0, this.offsetNode = null, this.dashScaleNode = null, this.dashSizeNode = null, this.gapSizeNode = null, this.setValues(e);
	}
	setupVariants() {
		let e = this.offsetNode ? B(this.offsetNode) : dp, t = this.dashScaleNode ? B(this.dashScaleNode) : cp, n = this.dashSizeNode ? B(this.dashSizeNode) : lp, r = this.gapSizeNode ? B(this.gapSizeNode) : up;
		rc.assign(n), ic.assign(r);
		let i = su(Bu("lineDistance").mul(t));
		(e ? i.add(e) : i).mod(rc.add(ic)).greaterThan(rc).discard();
	}
}, mm = (e) => F(e).mul(.5).add(.5), hm = /*@__PURE__*/ new Ki(), gm = class extends lm {
	static get type() {
		return "MeshNormalNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshNormalNodeMaterial = !0, this.setDefaultValues(hm), this.setValues(e);
	}
	setupDiffuseColor() {
		let e = this.opacityNode ? B(this.opacityNode) : Rf;
		W.assign(mu(U(mm(zd), e), Ne));
	}
}, _m = /*@__PURE__*/ z(([e = kd]) => V(e.z.atan(e.x).mul(1 / (Math.PI * 2)).add(.5), e.y.clamp(-1, 1).asin().mul(1 / Math.PI).add(.5))), vm = class extends ri {
	constructor(e = 1, t = {}) {
		super(e, t), this.isCubeRenderTarget = !0;
	}
	fromEquirectangularTexture(e, t) {
		let n = t.minFilter, r = t.generateMipmaps;
		t.generateMipmaps = !0, this.texture.type = t.type, this.texture.colorSpace = t.colorSpace, this.texture.generateMipmaps = t.generateMipmaps, this.texture.minFilter = t.minFilter, this.texture.magFilter = t.magFilter;
		let a = new Hr(5, 5, 5), o = _m(kd), s = new lm();
		s.colorNode = Y(t, o, 0), s.side = 1, s.blending = 0;
		let c = new zr(a, s), l = new si();
		l.add(c), t.minFilter === 1008 && (t.minFilter = i);
		let u = new ti(1, 10, this), d = e.getMRT();
		return e.setMRT(null), u.update(e, l), e.setMRT(d), t.minFilter = n, t.currentGenerateMipmaps = r, c.geometry.dispose(), c.material.dispose(), this;
	}
}, ym = /* @__PURE__ */ new WeakMap(), bm = class extends xo {
	static get type() {
		return "CubeMapNode";
	}
	constructor(e) {
		super("vec3"), this.envNode = e, this._cubeTexture = null, this._cubeTextureNode = tf(null);
		let t = new ni();
		t.isRenderTargetTexture = !0, this._defaultTexture = t, this.updateBeforeType = M.RENDER;
	}
	updateBefore(e) {
		let { renderer: t, material: n } = e, r = this.envNode;
		if (r.isTextureNode || r.isMaterialReferenceNode) {
			let e = r.isTextureNode ? r.value : n[r.property];
			if (e && e.isTexture) {
				let n = e.mapping;
				if (n === 303 || n === 304) {
					if (ym.has(e)) {
						let t = ym.get(e);
						Cm(t, e.mapping), this._cubeTexture = t;
					} else {
						let n = e.image;
						if (xm(n)) {
							let r = new vm(n.height);
							r.fromEquirectangularTexture(t, e), Cm(r.texture, e.mapping), this._cubeTexture = r.texture, ym.set(e, r.texture), e.addEventListener("dispose", Sm);
						} else this._cubeTexture = this._defaultTexture;
					}
					this._cubeTextureNode.value = this._cubeTexture;
				} else this._cubeTextureNode = this.envNode;
			}
		}
	}
	setup(e) {
		return this.updateBefore(e), this._cubeTextureNode;
	}
};
function xm(e) {
	return e != null && e.height > 0;
}
function Sm(e) {
	let t = e.target;
	t.removeEventListener("dispose", Sm);
	let n = ym.get(t);
	n !== void 0 && (ym.delete(t), n.dispose());
}
function Cm(e, t) {
	t === 303 ? e.mapping = 301 : t === 304 && (e.mapping = 302);
}
var wm = /*@__PURE__*/ I(bm).setParameterLength(1), Tm = class extends Ip {
	static get type() {
		return "BasicEnvironmentNode";
	}
	constructor(e = null) {
		super(), this.envNode = e;
	}
	setup(e) {
		e.context.environment = wm(this.envNode);
	}
}, Em = class extends Ip {
	static get type() {
		return "BasicLightMapNode";
	}
	constructor(e = null) {
		super(), this.lightMapNode = e;
	}
	setup(e) {
		let t = B(1 / Math.PI);
		e.context.irradianceLightMap = this.lightMapNode.mul(t);
	}
}, Dm = class {
	start(e) {
		e.lightsNode.setupLights(e, e.lightsNode.getLightNodes(e)), this.indirect(e);
	}
	finish() {}
	direct() {}
	directRectArea() {}
	indirect() {}
	ambientOcclusion() {}
}, Om = class extends Dm {
	constructor() {
		super();
	}
	indirect({ context: e }) {
		let t = e.ambientOcclusion, n = e.reflectedLight, r = e.irradianceLightMap;
		n.indirectDiffuse.assign(U(0)), r ? n.indirectDiffuse.addAssign(r) : n.indirectDiffuse.addAssign(U(1, 1, 1, 0)), n.indirectDiffuse.mulAssign(t), n.indirectDiffuse.mulAssign(W.rgb);
	}
	finish(e) {
		let { material: t, context: n } = e, r = n.outgoingLight, i = e.context.environment;
		if (i) switch (t.combine) {
			case 0:
				r.rgb.assign(Wl(r.rgb, r.rgb.mul(i.rgb), Hf.mul(Uf)));
				break;
			case 1:
				r.rgb.assign(Wl(r.rgb, i.rgb, Hf.mul(Uf)));
				break;
			case 2:
				r.rgb.addAssign(i.rgb.mul(Hf.mul(Uf)));
				break;
			default: console.warn("THREE.BasicLightingModel: Unsupported .combine value:", t.combine);
		}
	}
}, km = /*@__PURE__*/ new sr(), Am = class extends lm {
	static get type() {
		return "MeshBasicNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshBasicNodeMaterial = !0, this.lights = !0, this.setDefaultValues(km), this.setValues(e);
	}
	setupNormal() {
		return Nd(Ld);
	}
	setupEnvironment(e) {
		let t = super.setupEnvironment(e);
		return t ? new Tm(t) : null;
	}
	setupLightMap(e) {
		let t = null;
		return e.material.lightMap && (t = new Em(mp)), t;
	}
	setupOutgoingLight() {
		return W.rgb;
	}
	setupLightingModel() {
		return new Om();
	}
}, jm = /*@__PURE__*/ z(({ f0: e, f90: t, dotVH: n }) => {
	let r = n.mul(-5.55473).sub(6.98316).mul(n).exp2();
	return e.mul(r.oneMinus()).add(t.mul(r));
}), Mm = /*@__PURE__*/ z((e) => e.diffuseColor.mul(1 / Math.PI)), Nm = () => B(.25), Pm = /*@__PURE__*/ z(({ dotNH: e }) => tc.mul(B(.5)).add(1).mul(B(1 / Math.PI)).mul(e.pow(tc))), Fm = /*@__PURE__*/ z(({ lightDirection: e }) => {
	let t = e.add(jd).normalize(), n = zd.dot(t).clamp(), r = jm({
		f0: $s,
		f90: 1,
		dotVH: jd.dot(t).clamp()
	}), i = Nm(), a = Pm({ dotNH: n });
	return r.mul(i).mul(a);
}), Im = class extends Om {
	constructor(e = !0) {
		super(), this.specular = e;
	}
	direct({ lightDirection: e, lightColor: t, reflectedLight: n }) {
		let r = zd.dot(e).clamp().mul(t);
		n.directDiffuse.addAssign(r.mul(Mm({ diffuseColor: W.rgb }))), this.specular === !0 && n.directSpecular.addAssign(r.mul(Fm({ lightDirection: e })).mul(Hf));
	}
	indirect(e) {
		let { ambientOcclusion: t, irradiance: n, reflectedLight: r } = e.context;
		r.indirectDiffuse.addAssign(n.mul(Mm({ diffuseColor: W }))), r.indirectDiffuse.mulAssign(t);
	}
}, Lm = /*@__PURE__*/ new qi(), Rm = class extends lm {
	static get type() {
		return "MeshLambertNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshLambertNodeMaterial = !0, this.lights = !0, this.setDefaultValues(Lm), this.setValues(e);
	}
	setupEnvironment(e) {
		let t = super.setupEnvironment(e);
		return t ? new Tm(t) : null;
	}
	setupLightingModel() {
		return new Im(!1);
	}
}, zm = /*@__PURE__*/ new Wi(), Bm = class extends lm {
	static get type() {
		return "MeshPhongNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshPhongNodeMaterial = !0, this.lights = !0, this.shininessNode = null, this.specularNode = null, this.setDefaultValues(zm), this.setValues(e);
	}
	setupEnvironment(e) {
		let t = super.setupEnvironment(e);
		return t ? new Tm(t) : null;
	}
	setupLightingModel() {
		return new Im();
	}
	setupVariants() {
		let e = (this.shininessNode ? B(this.shininessNode) : If).max(1e-4);
		tc.assign(e);
		let t = this.specularNode || zf;
		$s.assign(t);
	}
	copy(e) {
		return this.shininessNode = e.shininessNode, this.specularNode = e.specularNode, super.copy(e);
	}
}, Vm = /*@__PURE__*/ z((e) => {
	if (e.geometry.hasAttribute("normal") === !1) return B(0);
	let t = Ld.dFdx().abs().max(Ld.dFdy().abs());
	return t.x.max(t.y).max(t.z);
}), Hm = /*@__PURE__*/ z((e) => {
	let { roughness: t } = e, n = Vm(), r = t.max(.0525);
	return r = r.add(n), r = r.min(1), r;
}), Um = /*@__PURE__*/ z(({ alpha: e, dotNL: t, dotNV: n }) => {
	let r = e.pow2(), i = t.mul(r.add(r.oneMinus().mul(n.pow2())).sqrt()), a = n.mul(r.add(r.oneMinus().mul(t.pow2())).sqrt());
	return wc(.5, i.add(a).max(Kc));
}).setLayout({
	name: "V_GGX_SmithCorrelated",
	type: "float",
	inputs: [
		{
			name: "alpha",
			type: "float"
		},
		{
			name: "dotNL",
			type: "float"
		},
		{
			name: "dotNV",
			type: "float"
		}
	]
}), Wm = /*@__PURE__*/ z(({ alphaT: e, alphaB: t, dotTV: n, dotBV: r, dotTL: i, dotBL: a, dotNV: o, dotNL: s }) => {
	let c = s.mul(H(e.mul(n), t.mul(r), o).length()), l = o.mul(H(e.mul(i), t.mul(a), s).length());
	return wc(.5, c.add(l)).saturate();
}).setLayout({
	name: "V_GGX_SmithCorrelated_Anisotropic",
	type: "float",
	inputs: [
		{
			name: "alphaT",
			type: "float",
			qualifier: "in"
		},
		{
			name: "alphaB",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotTV",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotBV",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotTL",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotBL",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotNV",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotNL",
			type: "float",
			qualifier: "in"
		}
	]
}), Gm = /*@__PURE__*/ z(({ alpha: e, dotNH: t }) => {
	let n = e.pow2(), r = t.pow2().mul(n.oneMinus()).oneMinus();
	return n.div(r.pow2()).mul(1 / Math.PI);
}).setLayout({
	name: "D_GGX",
	type: "float",
	inputs: [{
		name: "alpha",
		type: "float"
	}, {
		name: "dotNH",
		type: "float"
	}]
}), Km = /*@__PURE__*/ B(1 / Math.PI), qm = /*@__PURE__*/ z(({ alphaT: e, alphaB: t, dotNH: n, dotTH: r, dotBH: i }) => {
	let a = e.mul(t), o = H(t.mul(r), e.mul(i), a.mul(n)), s = o.dot(o), c = a.div(s);
	return Km.mul(a.mul(c.pow2()));
}).setLayout({
	name: "D_GGX_Anisotropic",
	type: "float",
	inputs: [
		{
			name: "alphaT",
			type: "float",
			qualifier: "in"
		},
		{
			name: "alphaB",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotNH",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotTH",
			type: "float",
			qualifier: "in"
		},
		{
			name: "dotBH",
			type: "float",
			qualifier: "in"
		}
	]
}), Jm = /*@__PURE__*/ z(({ lightDirection: e, f0: t, f90: n, roughness: r, f: i, normalView: a = zd, USE_IRIDESCENCE: o, USE_ANISOTROPY: s }) => {
	let c = r.pow2(), l = e.add(jd).normalize(), u = a.dot(e).clamp(), d = a.dot(jd).clamp(), f = a.dot(l).clamp(), p = jm({
		f0: t,
		f90: n,
		dotVH: jd.dot(l).clamp()
	}), m, h;
	if (cs(o) && (p = Ks.mix(p, i)), cs(s)) {
		let t = Zs.dot(e), n = Zs.dot(jd), r = Zs.dot(l), i = Qs.dot(e), a = Qs.dot(jd), o = Qs.dot(l);
		m = Wm({
			alphaT: Ys,
			alphaB: c,
			dotTV: n,
			dotBV: a,
			dotTL: t,
			dotBL: i,
			dotNV: d,
			dotNL: u
		}), h = qm({
			alphaT: Ys,
			alphaB: c,
			dotNH: f,
			dotTH: r,
			dotBH: o
		});
	} else m = Um({
		alpha: c,
		dotNL: u,
		dotNV: d
	}), h = Gm({
		alpha: c,
		dotNH: f
	});
	return p.mul(m).mul(h);
}), Ym = /*@__PURE__*/ z(({ roughness: e, dotNV: t }) => {
	let n = U(-1, -.0275, -.572, .022), r = U(1, .0425, 1.04, -.04), i = e.mul(n).add(r), a = i.x.mul(i.x).min(t.mul(-9.28).exp2()).mul(i.x).add(i.y);
	return V(-1.04, 1.04).mul(a).add(i.zw);
}).setLayout({
	name: "DFGApprox",
	type: "vec2",
	inputs: [{
		name: "roughness",
		type: "float"
	}, {
		name: "dotNV",
		type: "vec3"
	}]
}), Xm = /*@__PURE__*/ z((e) => {
	let { dotNV: t, specularColor: n, specularF90: r, roughness: i } = e, a = Ym({
		dotNV: t,
		roughness: i
	});
	return n.mul(a.x).add(r.mul(a.y));
}), Zm = /*@__PURE__*/ z(({ f: e, f90: t, dotVH: n }) => {
	let r = n.oneMinus().saturate(), i = r.mul(r), a = r.mul(i, i).clamp(0, .9999);
	return e.sub(H(t).mul(a)).div(a.oneMinus());
}).setLayout({
	name: "Schlick_to_F0",
	type: "vec3",
	inputs: [
		{
			name: "f",
			type: "vec3"
		},
		{
			name: "f90",
			type: "float"
		},
		{
			name: "dotVH",
			type: "float"
		}
	]
}), Qm = /*@__PURE__*/ z(({ roughness: e, dotNH: t }) => {
	let n = e.pow2(), r = B(1).div(n), i = t.pow2().oneMinus().max(.0078125);
	return B(2).add(r).mul(i.pow(r.mul(.5))).div(2 * Math.PI);
}).setLayout({
	name: "D_Charlie",
	type: "float",
	inputs: [{
		name: "roughness",
		type: "float"
	}, {
		name: "dotNH",
		type: "float"
	}]
}), $m = /*@__PURE__*/ z(({ dotNV: e, dotNL: t }) => B(1).div(B(4).mul(t.add(e).sub(t.mul(e))))).setLayout({
	name: "V_Neubelt",
	type: "float",
	inputs: [{
		name: "dotNV",
		type: "float"
	}, {
		name: "dotNL",
		type: "float"
	}]
}), eh = /*@__PURE__*/ z(({ lightDirection: e }) => {
	let t = e.add(jd).normalize(), n = zd.dot(e).clamp(), r = zd.dot(jd).clamp(), i = Qm({
		roughness: Gs,
		dotNH: zd.dot(t).clamp()
	}), a = $m({
		dotNV: r,
		dotNL: n
	});
	return Ws.mul(i).mul(a);
}), th = /*@__PURE__*/ z(({ N: e, V: t, roughness: n }) => {
	let r = V(n, e.dot(t).saturate().oneMinus().sqrt());
	return r.assign(r.mul(.984375).add(.0078125)), r;
}).setLayout({
	name: "LTC_Uv",
	type: "vec2",
	inputs: [
		{
			name: "N",
			type: "vec3"
		},
		{
			name: "V",
			type: "vec3"
		},
		{
			name: "roughness",
			type: "float"
		}
	]
}), nh = /*@__PURE__*/ z(({ f: e }) => {
	let t = e.length();
	return Al(t.mul(t).add(e.z).div(t.add(1)), 0);
}).setLayout({
	name: "LTC_ClippedSphereFormFactor",
	type: "float",
	inputs: [{
		name: "f",
		type: "vec3"
	}]
}), rh = /*@__PURE__*/ z(({ v1: e, v2: t }) => {
	let n = e.dot(t), r = n.abs().toVar(), i = r.mul(.0145206).add(.4965155).mul(r).add(.8543985).toVar(), a = r.add(4.1616724).mul(r).add(3.417594).toVar(), o = i.div(a), s = n.greaterThan(0).select(o, Al(n.mul(n).oneMinus(), 1e-7).inverseSqrt().mul(.5).sub(o));
	return e.cross(t).mul(s);
}).setLayout({
	name: "LTC_EdgeVectorFormFactor",
	type: "vec3",
	inputs: [{
		name: "v1",
		type: "vec3"
	}, {
		name: "v2",
		type: "vec3"
	}]
}), ih = /*@__PURE__*/ z(({ N: e, V: t, P: n, mInv: r, p0: i, p1: a, p2: o, p3: s }) => {
	let c = a.sub(i).toVar(), l = s.sub(i).toVar(), u = c.cross(l), d = H().toVar();
	return vs(u.dot(n.sub(i)).greaterThanEqual(0), () => {
		let c = t.sub(e.mul(t.dot(e))).normalize(), l = e.cross(c).negate(), u = r.mul(Ps(c, l, e).transpose()).toVar(), f = u.mul(i.sub(n)).normalize().toVar(), p = u.mul(a.sub(n)).normalize().toVar(), m = u.mul(o.sub(n)).normalize().toVar(), h = u.mul(s.sub(n)).normalize().toVar(), g = H(0).toVar();
		g.addAssign(rh({
			v1: f,
			v2: p
		})), g.addAssign(rh({
			v1: p,
			v2: m
		})), g.addAssign(rh({
			v1: m,
			v2: h
		})), g.addAssign(rh({
			v1: h,
			v2: f
		})), d.assign(H(nh({ f: g })));
	}), d;
}).setLayout({
	name: "LTC_Evaluate",
	type: "vec3",
	inputs: [
		{
			name: "N",
			type: "vec3"
		},
		{
			name: "V",
			type: "vec3"
		},
		{
			name: "P",
			type: "vec3"
		},
		{
			name: "mInv",
			type: "mat3"
		},
		{
			name: "p0",
			type: "vec3"
		},
		{
			name: "p1",
			type: "vec3"
		},
		{
			name: "p2",
			type: "vec3"
		},
		{
			name: "p3",
			type: "vec3"
		}
	]
}), ah = 1 / 6, oh = (e) => q(ah, q(e, q(e, e.negate().add(3)).sub(3)).add(1)), sh = (e) => q(ah, q(e, q(e, q(3, e).sub(6))).add(4)), ch = (e) => q(ah, q(e, q(e, q(-3, e).add(3)).add(3)).add(1)), lh = (e) => q(ah, Ll(e, 3)), uh = (e) => oh(e).add(sh(e)), dh = (e) => ch(e).add(lh(e)), fh = (e) => Sc(-1, sh(e).div(oh(e).add(sh(e)))), ph = (e) => Sc(1, lh(e).div(ch(e).add(lh(e)))), mh = (e, t, n) => {
	let r = e.uvNode, i = q(r, t.zw).add(.5), a = il(i), o = sl(i), s = uh(o.x), c = dh(o.x), l = fh(o.x), u = ph(o.x), d = fh(o.y), f = ph(o.y), p = V(a.x.add(l), a.y.add(d)).sub(.5).mul(t.xy), m = V(a.x.add(u), a.y.add(d)).sub(.5).mul(t.xy), h = V(a.x.add(l), a.y.add(f)).sub(.5).mul(t.xy), g = V(a.x.add(u), a.y.add(f)).sub(.5).mul(t.xy), _ = uh(o.y).mul(Sc(s.mul(e.sample(p).level(n)), c.mul(e.sample(m).level(n)))), v = dh(o.y).mul(Sc(s.mul(e.sample(h).level(n)), c.mul(e.sample(g).level(n))));
	return _.add(v);
}, hh = /*@__PURE__*/ z(([e, t]) => {
	let n = V(e.size(xs(t))), r = V(e.size(xs(t.add(1)))), i = wc(1, n), a = wc(1, r), o = mh(e, U(i, n), il(t)), s = mh(e, U(a, r), al(t));
	return sl(t).mix(o, s);
}), gh = /*@__PURE__*/ z(([e, t, n, r, i]) => {
	let a = H(ql(t.negate(), ol(e), wc(1, r))), o = H(gl(i[0].xyz), gl(i[1].xyz), gl(i[2].xyz));
	return ol(a).mul(n.mul(o));
}).setLayout({
	name: "getVolumeTransmissionRay",
	type: "vec3",
	inputs: [
		{
			name: "n",
			type: "vec3"
		},
		{
			name: "v",
			type: "vec3"
		},
		{
			name: "thickness",
			type: "float"
		},
		{
			name: "ior",
			type: "float"
		},
		{
			name: "modelMatrix",
			type: "mat4"
		}
	]
}), _h = /*@__PURE__*/ z(([e, t]) => e.mul(Gl(t.mul(2).sub(2), 0, 1))).setLayout({
	name: "applyIorToRoughness",
	type: "float",
	inputs: [{
		name: "roughness",
		type: "float"
	}, {
		name: "ior",
		type: "float"
	}]
}), vh = /*@__PURE__*/ Hp(), yh = /*@__PURE__*/ Hp(), bh = /*@__PURE__*/ z(([e, t, n], { material: r }) => hh((r.side === 1 ? vh : yh).sample(e), tl(ad.x).mul(_h(t, n)))), xh = /*@__PURE__*/ z(([e, t, n]) => (vs(n.notEqual(0), () => Qc(el(t).negate().div(n).negate().mul(e))), H(1))).setLayout({
	name: "volumeAttenuation",
	type: "vec3",
	inputs: [
		{
			name: "transmissionDistance",
			type: "float"
		},
		{
			name: "attenuationColor",
			type: "vec3"
		},
		{
			name: "attenuationDistance",
			type: "float"
		}
	]
}), Sh = /*@__PURE__*/ z(([e, t, n, r, i, a, o, s, c, l, u, d, f, p, m]) => {
	let h, g;
	if (m) {
		h = U().toVar(), g = H().toVar();
		let i = u.sub(1).mul(m.mul(.025)), a = H(u.sub(i), u, u.add(i));
		kp({
			start: 0,
			end: 3
		}, ({ i }) => {
			let u = a.element(i), m = gh(e, t, d, u, s), _ = o.add(m), v = l.mul(c.mul(U(_, 1))), y = V(v.xy.div(v.w)).toVar();
			y.addAssign(1), y.divAssign(2), y.assign(V(y.x, y.y.oneMinus()));
			let b = bh(y, n, u);
			h.element(i).assign(b.element(i)), h.a.addAssign(b.a), g.element(i).assign(r.element(i).mul(xh(gl(m), f, p).element(i)));
		}), h.a.divAssign(3);
	} else {
		let i = gh(e, t, d, u, s), a = o.add(i), m = l.mul(c.mul(U(a, 1))), _ = V(m.xy.div(m.w)).toVar();
		_.addAssign(1), _.divAssign(2), _.assign(V(_.x, _.y.oneMinus())), h = bh(_, n, u), g = r.mul(xh(gl(i), f, p));
	}
	let _ = g.rgb.mul(h.rgb), v = H(Xm({
		dotNV: e.dot(t).clamp(),
		specularColor: i,
		specularF90: a,
		roughness: n
	})), y = g.r.add(g.g, g.b).div(3);
	return U(v.oneMinus().mul(_), h.a.oneMinus().mul(y).oneMinus());
}), Ch = /*@__PURE__*/ Ps(3.2404542, -.969266, .0556434, -1.5371385, 1.8760108, -.2040259, -.4985314, .041556, 1.0572252), wh = (e) => {
	let t = e.sqrt();
	return H(1).add(t).div(H(1).sub(t));
}, Th = (e, t) => e.sub(t).div(e.add(t)).pow2(), Eh = (e, t) => {
	let n = e.mul(2 * Math.PI * 1e-9), r = H(54856e-17, 44201e-17, 52481e-17), i = H(1681e3, 1795300, 2208400), a = H(43278e5, 93046e5, 66121e5), o = B(9747e-17 * Math.sqrt(2 * Math.PI * 45282e5)).mul(n.mul(2239900).add(t.x).cos()).mul(n.pow2().mul(-45282e5).exp()), s = r.mul(a.mul(2 * Math.PI).sqrt()).mul(i.mul(n).add(t).cos()).mul(n.pow2().negate().mul(a).exp());
	return s = H(s.x.add(o), s.y, s.z).div(1.0685e-7), Ch.mul(s);
}, Dh = /*@__PURE__*/ z(({ outsideIOR: e, eta2: t, cosTheta1: n, thinFilmThickness: r, baseF0: i }) => {
	let a = Wl(e, t, Jl(0, .03, r)), o = e.div(a).pow2().mul(n.pow2().oneMinus()).oneMinus();
	vs(o.lessThan(0), () => H(1));
	let s = o.sqrt(), c = jm({
		f0: Th(a, e),
		f90: 1,
		dotVH: n
	}), l = c.oneMinus(), u = a.lessThan(e).select(Math.PI, 0), d = B(Math.PI).sub(u), f = wh(i.clamp(0, .9999)), p = jm({
		f0: Th(f, a.toVec3()),
		f90: 1,
		dotVH: s
	}), m = H(f.x.lessThan(a).select(Math.PI, 0), f.y.lessThan(a).select(Math.PI, 0), f.z.lessThan(a).select(Math.PI, 0)), h = a.mul(r, s, 2), g = H(d).add(m), _ = c.mul(p).clamp(1e-5, .9999), v = _.sqrt(), y = l.pow2().mul(p).div(H(1).sub(_)), b = c.add(y).toVar(), x = y.sub(l).toVar();
	return kp({
		start: 1,
		end: 2,
		condition: "<=",
		name: "m"
	}, ({ m: e }) => {
		x.mulAssign(v);
		let t = Eh(B(e).mul(h), B(e).mul(g)).mul(2);
		b.addAssign(x.mul(t));
	}), b.max(H(0));
}).setLayout({
	name: "evalIridescence",
	type: "vec3",
	inputs: [
		{
			name: "outsideIOR",
			type: "float"
		},
		{
			name: "eta2",
			type: "float"
		},
		{
			name: "cosTheta1",
			type: "float"
		},
		{
			name: "thinFilmThickness",
			type: "float"
		},
		{
			name: "baseF0",
			type: "vec3"
		}
	]
}), Oh = /*@__PURE__*/ z(({ normal: e, viewDir: t, roughness: n }) => {
	let r = e.dot(t).saturate(), i = n.pow2(), a = Zl(n.lessThan(.25), B(-339.2).mul(i).add(B(161.4).mul(n)).sub(25.9), B(-8.48).mul(i).add(B(14.3).mul(n)).sub(9.95)), o = Zl(n.lessThan(.25), B(44).mul(i).sub(B(23.7).mul(n)).add(3.26), B(1.97).mul(i).sub(B(3.27).mul(n)).add(.72));
	return Zl(n.lessThan(.25), 0, B(.1).mul(n).sub(.025)).add(a.mul(r).add(o).exp()).mul(1 / Math.PI).saturate();
}), kh = H(.04), Ah = B(1), jh = class extends Dm {
	constructor(e = !1, t = !1, n = !1, r = !1, i = !1, a = !1) {
		super(), this.clearcoat = e, this.sheen = t, this.iridescence = n, this.anisotropy = r, this.transmission = i, this.dispersion = a, this.clearcoatRadiance = null, this.clearcoatSpecularDirect = null, this.clearcoatSpecularIndirect = null, this.sheenSpecularDirect = null, this.sheenSpecularIndirect = null, this.iridescenceFresnel = null, this.iridescenceF0 = null;
	}
	start(e) {
		if (this.clearcoat === !0 && (this.clearcoatRadiance = H().toVar("clearcoatRadiance"), this.clearcoatSpecularDirect = H().toVar("clearcoatSpecularDirect"), this.clearcoatSpecularIndirect = H().toVar("clearcoatSpecularIndirect")), this.sheen === !0 && (this.sheenSpecularDirect = H().toVar("sheenSpecularDirect"), this.sheenSpecularIndirect = H().toVar("sheenSpecularIndirect")), this.iridescence === !0) {
			let e = zd.dot(jd).clamp();
			this.iridescenceFresnel = Dh({
				outsideIOR: B(1),
				eta2: qs,
				cosTheta1: e,
				thinFilmThickness: Js,
				baseF0: $s
			}), this.iridescenceF0 = Zm({
				f: this.iridescenceFresnel,
				f90: 1,
				dotVH: e
			});
		}
		if (this.transmission === !0) {
			let t = Od, n = md.sub(Od).normalize(), r = Bd, i = e.context;
			i.backdrop = Sh(r, n, Bs, W, $s, ec, t, yd, pd, fd, ac, sc, lc, cc, this.dispersion ? uc : null), i.backdropAlpha = oc, W.a.mulAssign(Wl(1, i.backdrop.a, oc));
		}
		super.start(e);
	}
	computeMultiscattering(e, t, n) {
		let r = Ym({
			roughness: Bs,
			dotNV: zd.dot(jd).clamp()
		}), i = (this.iridescenceF0 ? Ks.mix($s, this.iridescenceF0) : $s).mul(r.x).add(n.mul(r.y)), a = r.x.add(r.y).oneMinus(), o = $s.add($s.oneMinus().mul(.047619)), s = i.mul(o).div(a.mul(o).oneMinus());
		e.addAssign(i), t.addAssign(s.mul(a));
	}
	direct({ lightDirection: e, lightColor: t, reflectedLight: n }) {
		let r = zd.dot(e).clamp().mul(t);
		if (this.sheen === !0 && this.sheenSpecularDirect.addAssign(r.mul(eh({ lightDirection: e }))), this.clearcoat === !0) {
			let n = Vd.dot(e).clamp().mul(t);
			this.clearcoatSpecularDirect.addAssign(n.mul(Jm({
				lightDirection: e,
				f0: kh,
				f90: Ah,
				roughness: Us,
				normalView: Vd
			})));
		}
		n.directDiffuse.addAssign(r.mul(Mm({ diffuseColor: W.rgb }))), n.directSpecular.addAssign(r.mul(Jm({
			lightDirection: e,
			f0: $s,
			f90: 1,
			roughness: Bs,
			iridescence: this.iridescence,
			f: this.iridescenceFresnel,
			USE_IRIDESCENCE: this.iridescence,
			USE_ANISOTROPY: this.anisotropy
		})));
	}
	directRectArea({ lightColor: e, lightPosition: t, halfWidth: n, halfHeight: r, reflectedLight: i, ltc_1: a, ltc_2: o }) {
		let s = t.add(n).sub(r), c = t.sub(n).sub(r), l = t.sub(n).add(r), u = t.add(n).add(r), d = zd, f = jd, p = Ad.toVar(), m = th({
			N: d,
			V: f,
			roughness: Bs
		}), h = a.sample(m).toVar(), g = o.sample(m).toVar(), _ = Ps(H(h.x, 0, h.y), H(0, 1, 0), H(h.z, 0, h.w)).toVar(), v = $s.mul(g.x).add($s.oneMinus().mul(g.y)).toVar();
		i.directSpecular.addAssign(e.mul(v).mul(ih({
			N: d,
			V: f,
			P: p,
			mInv: _,
			p0: s,
			p1: c,
			p2: l,
			p3: u
		}))), i.directDiffuse.addAssign(e.mul(W).mul(ih({
			N: d,
			V: f,
			P: p,
			mInv: Ps(1, 0, 0, 0, 1, 0, 0, 0, 1),
			p0: s,
			p1: c,
			p2: l,
			p3: u
		})));
	}
	indirect(e) {
		this.indirectDiffuse(e), this.indirectSpecular(e), this.ambientOcclusion(e);
	}
	indirectDiffuse(e) {
		let { irradiance: t, reflectedLight: n } = e.context;
		n.indirectDiffuse.addAssign(t.mul(Mm({ diffuseColor: W })));
	}
	indirectSpecular(e) {
		let { radiance: t, iblIrradiance: n, reflectedLight: r } = e.context;
		if (this.sheen === !0 && this.sheenSpecularIndirect.addAssign(n.mul(Ws, Oh({
			normal: zd,
			viewDir: jd,
			roughness: Gs
		}))), this.clearcoat === !0) {
			let e = Xm({
				dotNV: Vd.dot(jd).clamp(),
				specularColor: kh,
				specularF90: Ah,
				roughness: Us
			});
			this.clearcoatSpecularIndirect.addAssign(this.clearcoatRadiance.mul(e));
		}
		let i = H().toVar("singleScattering"), a = H().toVar("multiScattering"), o = n.mul(1 / Math.PI);
		this.computeMultiscattering(i, a, ec);
		let s = i.add(a), c = W.mul(s.r.max(s.g).max(s.b).oneMinus());
		r.indirectSpecular.addAssign(t.mul(i)), r.indirectSpecular.addAssign(a.mul(o)), r.indirectDiffuse.addAssign(c.mul(o));
	}
	ambientOcclusion(e) {
		let { ambientOcclusion: t, reflectedLight: n } = e.context, r = zd.dot(jd).clamp().add(t), i = Bs.mul(-16).oneMinus().negate().exp2(), a = t.sub(r.pow(i).oneMinus()).clamp();
		this.clearcoat === !0 && this.clearcoatSpecularIndirect.mulAssign(t), this.sheen === !0 && this.sheenSpecularIndirect.mulAssign(t), n.indirectDiffuse.mulAssign(t), n.indirectSpecular.mulAssign(a);
	}
	finish({ context: e }) {
		let { outgoingLight: t } = e;
		if (this.clearcoat === !0) {
			let e = jm({
				dotVH: Vd.dot(jd).clamp(),
				f0: kh,
				f90: Ah
			}), n = t.mul(Hs.mul(e).oneMinus()).add(this.clearcoatSpecularDirect.add(this.clearcoatSpecularIndirect).mul(Hs));
			t.assign(n);
		}
		if (this.sheen === !0) {
			let e = Ws.r.max(Ws.g).max(Ws.b).mul(.157).oneMinus(), n = t.mul(e).add(this.sheenSpecularDirect, this.sheenSpecularIndirect);
			t.assign(n);
		}
	}
}, Mh = /*@__PURE__*/ B(1), Nh = /*@__PURE__*/ B(-2), Ph = /*@__PURE__*/ B(.8), Fh = /*@__PURE__*/ B(-1), Ih = /*@__PURE__*/ B(.4), Lh = /*@__PURE__*/ B(2), Rh = /*@__PURE__*/ B(.305), zh = /*@__PURE__*/ B(3), Bh = /*@__PURE__*/ B(.21), Vh = /*@__PURE__*/ B(4), Hh = /*@__PURE__*/ B(4), Uh = /*@__PURE__*/ B(16), Wh = /*@__PURE__*/ z(([e]) => {
	let t = H(ml(e)).toVar(), n = B(-1).toVar();
	return vs(t.x.greaterThan(t.z), () => {
		vs(t.x.greaterThan(t.y), () => {
			n.assign(Zl(e.x.greaterThan(0), 0, 3));
		}).Else(() => {
			n.assign(Zl(e.y.greaterThan(0), 1, 4));
		});
	}).Else(() => {
		vs(t.z.greaterThan(t.y), () => {
			n.assign(Zl(e.z.greaterThan(0), 2, 5));
		}).Else(() => {
			n.assign(Zl(e.y.greaterThan(0), 1, 4));
		});
	}), n;
}).setLayout({
	name: "getFace",
	type: "float",
	inputs: [{
		name: "direction",
		type: "vec3"
	}]
}), Gh = /*@__PURE__*/ z(([e, t]) => {
	let n = V().toVar();
	return vs(t.equal(0), () => {
		n.assign(V(e.z, e.y).div(ml(e.x)));
	}).ElseIf(t.equal(1), () => {
		n.assign(V(e.x.negate(), e.z.negate()).div(ml(e.y)));
	}).ElseIf(t.equal(2), () => {
		n.assign(V(e.x.negate(), e.y).div(ml(e.z)));
	}).ElseIf(t.equal(3), () => {
		n.assign(V(e.z.negate(), e.y).div(ml(e.x)));
	}).ElseIf(t.equal(4), () => {
		n.assign(V(e.x.negate(), e.z).div(ml(e.y)));
	}).Else(() => {
		n.assign(V(e.x, e.y).div(ml(e.z)));
	}), q(.5, n.add(1));
}).setLayout({
	name: "getUV",
	type: "vec2",
	inputs: [{
		name: "direction",
		type: "vec3"
	}, {
		name: "face",
		type: "float"
	}]
}), Kh = /*@__PURE__*/ z(([e]) => {
	let t = B(0).toVar();
	return vs(e.greaterThanEqual(Ph), () => {
		t.assign(Mh.sub(e).mul(Fh.sub(Nh)).div(Mh.sub(Ph)).add(Nh));
	}).ElseIf(e.greaterThanEqual(Ih), () => {
		t.assign(Ph.sub(e).mul(Lh.sub(Fh)).div(Ph.sub(Ih)).add(Fh));
	}).ElseIf(e.greaterThanEqual(Rh), () => {
		t.assign(Ih.sub(e).mul(zh.sub(Lh)).div(Ih.sub(Rh)).add(Lh));
	}).ElseIf(e.greaterThanEqual(Bh), () => {
		t.assign(Rh.sub(e).mul(Vh.sub(zh)).div(Rh.sub(Bh)).add(zh));
	}).Else(() => {
		t.assign(B(-2).mul(tl(q(1.16, e))));
	}), t;
}).setLayout({
	name: "roughnessToMip",
	type: "float",
	inputs: [{
		name: "roughness",
		type: "float"
	}]
}), qh = /*@__PURE__*/ z(([e, t]) => {
	let n = e.toVar();
	n.assign(q(2, n).sub(1));
	let r = H(n, 1).toVar();
	return vs(t.equal(0), () => {
		r.assign(r.zyx);
	}).ElseIf(t.equal(1), () => {
		r.assign(r.xzy), r.xz.mulAssign(-1);
	}).ElseIf(t.equal(2), () => {
		r.x.mulAssign(-1);
	}).ElseIf(t.equal(3), () => {
		r.assign(r.zyx), r.xz.mulAssign(-1);
	}).ElseIf(t.equal(4), () => {
		r.assign(r.xzy), r.xy.mulAssign(-1);
	}).ElseIf(t.equal(5), () => {
		r.z.mulAssign(-1);
	}), r;
}).setLayout({
	name: "getDirection",
	type: "vec3",
	inputs: [{
		name: "uv",
		type: "vec2"
	}, {
		name: "face",
		type: "float"
	}]
}), Jh = /*@__PURE__*/ z(([e, t, n, r, i, a]) => {
	let o = B(n), s = H(t), c = Gl(Kh(o), Nh, a), l = sl(c), u = il(c), d = H(Yh(e, s, u, r, i, a)).toVar();
	return vs(l.notEqual(0), () => {
		let t = H(Yh(e, s, u.add(1), r, i, a)).toVar();
		d.assign(Wl(d, t, l));
	}), d;
}), Yh = /*@__PURE__*/ z(([e, t, n, r, i, a]) => {
	let o = B(n).toVar(), s = H(t), c = B(Wh(s)).toVar(), l = B(Al(Hh.sub(o), 0)).toVar();
	o.assign(Al(o, Hh));
	let u = B($c(o)).toVar(), d = V(Gh(s, c).mul(u.sub(2)).add(1)).toVar();
	return vs(c.greaterThan(2), () => {
		d.y.addAssign(u), c.subAssign(3);
	}), d.x.addAssign(c.mul(u)), d.x.addAssign(l.mul(q(3, Uh))), d.y.addAssign(q(4, $c(a).sub(u))), d.x.mulAssign(r), d.y.mulAssign(i), e.sample(d).grad(V(), V());
}), Xh = /*@__PURE__*/ z(({ envMap: e, mipInt: t, outputDirection: n, theta: r, axis: i, CUBEUV_TEXEL_WIDTH: a, CUBEUV_TEXEL_HEIGHT: o, CUBEUV_MAX_MIP: s }) => {
	let c = ll(r);
	return Yh(e, n.mul(c).add(i.cross(n).mul(cl(r))).add(i.mul(i.dot(n).mul(c.oneMinus()))), t, a, o, s);
}), Zh = /*@__PURE__*/ z(({ n: e, latitudinal: t, poleAxis: n, outputDirection: r, weights: i, samples: a, dTheta: o, mipInt: s, envMap: c, CUBEUV_TEXEL_WIDTH: l, CUBEUV_TEXEL_HEIGHT: u, CUBEUV_MAX_MIP: d }) => {
	let f = H(Zl(t, n, Il(n, r))).toVar();
	vs(f.equal(H(0)), () => {
		f.assign(H(r.z, 0, r.x.negate()));
	}), f.assign(ol(f));
	let p = H().toVar();
	return p.addAssign(i.element(0).mul(Xh({
		theta: 0,
		axis: f,
		outputDirection: r,
		mipInt: s,
		envMap: c,
		CUBEUV_TEXEL_WIDTH: l,
		CUBEUV_TEXEL_HEIGHT: u,
		CUBEUV_MAX_MIP: d
	}))), kp({
		start: xs(1),
		end: e
	}, ({ i: e }) => {
		vs(e.greaterThanEqual(a), () => {
			Ap();
		});
		let t = B(o.mul(B(e))).toVar();
		p.addAssign(i.element(e).mul(Xh({
			theta: t.mul(-1),
			axis: f,
			outputDirection: r,
			mipInt: s,
			envMap: c,
			CUBEUV_TEXEL_WIDTH: l,
			CUBEUV_TEXEL_HEIGHT: u,
			CUBEUV_MAX_MIP: d
		}))), p.addAssign(i.element(e).mul(Xh({
			theta: t,
			axis: f,
			outputDirection: r,
			mipInt: s,
			envMap: c,
			CUBEUV_TEXEL_WIDTH: l,
			CUBEUV_TEXEL_HEIGHT: u,
			CUBEUV_MAX_MIP: d
		})));
	}), U(p, 1);
}), Qh = 4, $h = [
	.125,
	.215,
	.35,
	.446,
	.526,
	.582
], eg = 20, tg = /*@__PURE__*/ new Ca(-1, 1, 1, -1, 0, 1), ng = /*@__PURE__*/ new Qr(90, 1), rg = /*@__PURE__*/ new j(), ig = null, ag = 0, og = 0, sg = (1 + Math.sqrt(5)) / 2, cg = 1 / sg, lg = [
	/*@__PURE__*/ new O(-sg, cg, 0),
	/*@__PURE__*/ new O(sg, cg, 0),
	/*@__PURE__*/ new O(-cg, 0, sg),
	/*@__PURE__*/ new O(cg, 0, sg),
	/*@__PURE__*/ new O(0, sg, -cg),
	/*@__PURE__*/ new O(0, sg, cg),
	/*@__PURE__*/ new O(-1, 1, -1),
	/*@__PURE__*/ new O(1, 1, -1),
	/*@__PURE__*/ new O(-1, 1, 1),
	/*@__PURE__*/ new O(1, 1, 1)
], ug = /*@__PURE__*/ new O(), dg = /* @__PURE__ */ new WeakMap(), fg = [
	3,
	1,
	5,
	0,
	4,
	2
], pg = /*@__PURE__*/ qh(Vu(), Bu("faceIndex")).normalize(), mg = /*@__PURE__*/ H(pg.x, pg.y, pg.z), hg = class {
	constructor(e) {
		this._renderer = e, this._pingPongRenderTarget = null, this._lodMax = 0, this._cubeSize = 0, this._lodPlanes = [], this._sizeLods = [], this._sigmas = [], this._lodMeshes = [], this._blurMaterial = null, this._cubemapMaterial = null, this._equirectMaterial = null, this._backgroundBox = null;
	}
	get _hasInitialized() {
		return this._renderer.hasInitialized();
	}
	fromScene(e, t = 0, n = .1, r = 100, i = {}) {
		let { size: a = 256, position: o = ug, renderTarget: s = null } = i;
		if (this._setSize(a), this._hasInitialized === !1) {
			console.warn("THREE.PMREMGenerator: .fromScene() called before the backend is initialized. Try using .fromSceneAsync() instead.");
			let a = s || this._allocateTarget();
			return i.renderTarget = a, this.fromSceneAsync(e, t, n, r, i), a;
		}
		ig = this._renderer.getRenderTarget(), ag = this._renderer.getActiveCubeFace(), og = this._renderer.getActiveMipmapLevel();
		let c = s || this._allocateTarget();
		return c.depthBuffer = !0, this._init(c), this._sceneToCubeUV(e, n, r, c, o), t > 0 && this._blur(c, 0, 0, t), this._applyPMREM(c), this._cleanup(c), c;
	}
	async fromSceneAsync(e, t = 0, n = .1, r = 100, i = {}) {
		return this._hasInitialized === !1 && await this._renderer.init(), this.fromScene(e, t, n, r, i);
	}
	fromEquirectangular(e, t = null) {
		if (this._hasInitialized === !1) {
			console.warn("THREE.PMREMGenerator: .fromEquirectangular() called before the backend is initialized. Try using .fromEquirectangularAsync() instead."), this._setSizeFromTexture(e);
			let n = t || this._allocateTarget();
			return this.fromEquirectangularAsync(e, n), n;
		}
		return this._fromTexture(e, t);
	}
	async fromEquirectangularAsync(e, t = null) {
		return this._hasInitialized === !1 && await this._renderer.init(), this._fromTexture(e, t);
	}
	fromCubemap(e, t = null) {
		if (this._hasInitialized === !1) {
			console.warn("THREE.PMREMGenerator: .fromCubemap() called before the backend is initialized. Try using .fromCubemapAsync() instead."), this._setSizeFromTexture(e);
			let n = t || this._allocateTarget();
			return this.fromCubemapAsync(e, t), n;
		}
		return this._fromTexture(e, t);
	}
	async fromCubemapAsync(e, t = null) {
		return this._hasInitialized === !1 && await this._renderer.init(), this._fromTexture(e, t);
	}
	async compileCubemapShader() {
		this._cubemapMaterial === null && (this._cubemapMaterial = xg(), await this._compileMaterial(this._cubemapMaterial));
	}
	async compileEquirectangularShader() {
		this._equirectMaterial === null && (this._equirectMaterial = Sg(), await this._compileMaterial(this._equirectMaterial));
	}
	dispose() {
		this._dispose(), this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose(), this._backgroundBox !== null && (this._backgroundBox.geometry.dispose(), this._backgroundBox.material.dispose());
	}
	_setSizeFromTexture(e) {
		e.mapping === 301 || e.mapping === 302 ? this._setSize(e.image.length === 0 ? 16 : e.image[0].width || e.image[0].image.width) : this._setSize(e.image.width / 4);
	}
	_setSize(e) {
		this._lodMax = Math.floor(Math.log2(e)), this._cubeSize = 2 ** this._lodMax;
	}
	_dispose() {
		this._blurMaterial !== null && this._blurMaterial.dispose(), this._pingPongRenderTarget !== null && this._pingPongRenderTarget.dispose();
		for (let e = 0; e < this._lodPlanes.length; e++) this._lodPlanes[e].dispose();
	}
	_cleanup(e) {
		this._renderer.setRenderTarget(ig, ag, og), e.scissorTest = !1, vg(e, 0, 0, e.width, e.height);
	}
	_fromTexture(e, t) {
		this._setSizeFromTexture(e), ig = this._renderer.getRenderTarget(), ag = this._renderer.getActiveCubeFace(), og = this._renderer.getActiveMipmapLevel();
		let n = t || this._allocateTarget();
		return this._init(n), this._textureToCubeUV(e, n), this._applyPMREM(n), this._cleanup(n), n;
	}
	_allocateTarget() {
		return _g(3 * Math.max(this._cubeSize, 112), 4 * this._cubeSize);
	}
	_init(e) {
		if (this._pingPongRenderTarget === null || this._pingPongRenderTarget.width !== e.width || this._pingPongRenderTarget.height !== e.height) {
			this._pingPongRenderTarget !== null && this._dispose(), this._pingPongRenderTarget = _g(e.width, e.height);
			let { _lodMax: t } = this;
			({sizeLods: this._sizeLods, lodPlanes: this._lodPlanes, sigmas: this._sigmas, lodMeshes: this._lodMeshes} = gg(t)), this._blurMaterial = bg(t, e.width, e.height);
		}
	}
	async _compileMaterial(e) {
		let t = new zr(this._lodPlanes[0], e);
		await this._renderer.compile(t, tg);
	}
	_sceneToCubeUV(e, t, n, r, i) {
		let a = ng;
		a.near = t, a.far = n;
		let o = [
			1,
			1,
			1,
			1,
			-1,
			1
		], s = [
			1,
			-1,
			1,
			-1,
			1,
			-1
		], c = this._renderer, l = c.autoClear;
		c.getClearColor(rg), c.autoClear = !1;
		let u = this._backgroundBox;
		if (u === null) {
			let e = new sr({
				name: "PMREM.Background",
				side: 1,
				depthWrite: !1,
				depthTest: !1
			});
			u = new zr(new Hr(), e);
		}
		let d = !1, f = e.background;
		f ? f.isColor && (u.material.color.copy(f), e.background = null, d = !0) : (u.material.color.copy(rg), d = !0), c.setRenderTarget(r), c.clear(), d && c.render(u, a);
		for (let t = 0; t < 6; t++) {
			let n = t % 3;
			n === 0 ? (a.up.set(0, o[t], 0), a.position.set(i.x, i.y, i.z), a.lookAt(i.x + s[t], i.y, i.z)) : n === 1 ? (a.up.set(0, 0, o[t]), a.position.set(i.x, i.y, i.z), a.lookAt(i.x, i.y + s[t], i.z)) : (a.up.set(0, o[t], 0), a.position.set(i.x, i.y, i.z), a.lookAt(i.x, i.y, i.z + s[t]));
			let l = this._cubeSize;
			vg(r, n * l, t > 2 ? l : 0, l, l), c.render(e, a);
		}
		c.autoClear = l, e.background = f;
	}
	_textureToCubeUV(e, t) {
		let n = this._renderer, r = e.mapping === 301 || e.mapping === 302;
		r ? this._cubemapMaterial === null && (this._cubemapMaterial = xg(e)) : this._equirectMaterial === null && (this._equirectMaterial = Sg(e));
		let i = r ? this._cubemapMaterial : this._equirectMaterial;
		i.fragmentNode.value = e;
		let a = this._lodMeshes[0];
		a.material = i;
		let o = this._cubeSize;
		vg(t, 0, 0, 3 * o, 2 * o), n.setRenderTarget(t), n.render(a, tg);
	}
	_applyPMREM(e) {
		let t = this._renderer, n = t.autoClear;
		t.autoClear = !1;
		let r = this._lodPlanes.length;
		for (let t = 1; t < r; t++) {
			let n = Math.sqrt(this._sigmas[t] * this._sigmas[t] - this._sigmas[t - 1] * this._sigmas[t - 1]), i = lg[(r - t - 1) % lg.length];
			this._blur(e, t - 1, t, n, i);
		}
		t.autoClear = n;
	}
	_blur(e, t, n, r, i) {
		let a = this._pingPongRenderTarget;
		this._halfBlur(e, a, t, n, r, "latitudinal", i), this._halfBlur(a, e, n, n, r, "longitudinal", i);
	}
	_halfBlur(e, t, n, r, i, a, o) {
		let s = this._renderer, c = this._blurMaterial;
		a !== "latitudinal" && a !== "longitudinal" && console.error("blur direction must be either latitudinal or longitudinal!");
		let l = this._lodMeshes[r];
		l.material = c;
		let u = dg.get(c), d = this._sizeLods[n] - 1, f = isFinite(i) ? Math.PI / (2 * d) : 2 * Math.PI / 39, p = i / f, m = isFinite(i) ? 1 + Math.floor(3 * p) : eg;
		m > eg && console.warn(`sigmaRadians, ${i}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${eg}`);
		let h = [], g = 0;
		for (let e = 0; e < eg; ++e) {
			let t = e / p, n = Math.exp(-t * t / 2);
			h.push(n), e === 0 ? g += n : e < m && (g += 2 * n);
		}
		for (let e = 0; e < h.length; e++) h[e] = h[e] / g;
		e.texture.frame = (e.texture.frame || 0) + 1, u.envMap.value = e.texture, u.samples.value = m, u.weights.array = h, u.latitudinal.value = +(a === "latitudinal"), o && (u.poleAxis.value = o);
		let { _lodMax: _ } = this;
		u.dTheta.value = f, u.mipInt.value = _ - n;
		let v = this._sizeLods[r];
		vg(t, 3 * v * (r > _ - Qh ? r - _ + Qh : 0), 4 * (this._cubeSize - v), 3 * v, 2 * v), s.setRenderTarget(t), s.render(l, tg);
	}
};
function gg(e) {
	let t = [], n = [], r = [], i = [], a = e, o = e - Qh + 1 + $h.length;
	for (let s = 0; s < o; s++) {
		let o = 2 ** a;
		n.push(o);
		let c = 1 / o;
		s > e - Qh ? c = $h[s - e + Qh - 1] : s === 0 && (c = 0), r.push(c);
		let l = 1 / (o - 2), u = -l, d = 1 + l, f = [
			u,
			u,
			d,
			u,
			d,
			d,
			u,
			u,
			d,
			d,
			u,
			d
		], p = /* @__PURE__ */ new Float32Array(108), m = /* @__PURE__ */ new Float32Array(72), h = /* @__PURE__ */ new Float32Array(36);
		for (let e = 0; e < 6; e++) {
			let t = e % 3 * 2 / 3 - 1, n = e > 2 ? 0 : -1, r = [
				t,
				n,
				0,
				t + 2 / 3,
				n,
				0,
				t + 2 / 3,
				n + 1,
				0,
				t,
				n,
				0,
				t + 2 / 3,
				n + 1,
				0,
				t,
				n + 1,
				0
			], i = fg[e];
			p.set(r, 18 * i), m.set(f, 12 * i);
			let a = [
				i,
				i,
				i,
				i,
				i,
				i
			];
			h.set(a, 6 * i);
		}
		let g = new Dr();
		g.setAttribute("position", new hr(p, 3)), g.setAttribute("uv", new hr(m, 2)), g.setAttribute("faceIndex", new hr(h, 1)), t.push(g), i.push(new zr(g, null)), a > Qh && a--;
	}
	return {
		lodPlanes: t,
		sizeLods: n,
		sigmas: r,
		lodMeshes: i
	};
}
function _g(e, t) {
	let n = new Ft(e, t, {
		magFilter: i,
		minFilter: i,
		generateMipmaps: !1,
		type: p,
		format: v,
		colorSpace: Pe
	});
	return n.texture.mapping = 306, n.texture.name = "PMREM.cubeUv", n.texture.isPMREMTexture = !0, n.scissorTest = !0, n;
}
function vg(e, t, n, r, i) {
	e.viewport.set(t, n, r, i), e.scissor.set(t, n, r, i);
}
function yg(e) {
	let t = new lm();
	return t.depthTest = !1, t.depthWrite = !1, t.blending = 0, t.name = `PMREM_${e}`, t;
}
function bg(e, t, n) {
	let r = Qu(Array(eg).fill(0)), i = K(new O(0, 1, 0)), a = K(0), o = B(eg), s = K(0), c = {
		n: o,
		latitudinal: s,
		weights: r,
		poleAxis: i,
		outputDirection: mg,
		dTheta: a,
		samples: K(1),
		envMap: Y(null),
		mipInt: K(0),
		CUBEUV_TEXEL_WIDTH: B(1 / t),
		CUBEUV_TEXEL_HEIGHT: B(1 / n),
		CUBEUV_MAX_MIP: B(e)
	}, l = yg("blur");
	return l.fragmentNode = Zh({
		...c,
		latitudinal: s.equal(1)
	}), dg.set(l, c), l;
}
function xg(e) {
	let t = yg("cubemap");
	return t.fragmentNode = tf(e, mg), t;
}
function Sg(e) {
	let t = yg("equirect");
	return t.fragmentNode = Y(e, _m(mg), 0), t;
}
var Cg = /* @__PURE__ */ new WeakMap();
function wg(e) {
	let t = Math.log2(e) - 2, n = 1 / e;
	return {
		texelWidth: 1 / (3 * Math.max(2 ** t, 112)),
		texelHeight: n,
		maxMip: t
	};
}
function Tg(e, t, n) {
	let r = Eg(t), i = r.get(e);
	if ((i === void 0 ? -1 : i.pmremVersion) !== e.pmremVersion) {
		let t = e.image;
		if (e.isCubeTexture) {
			if (Og(t)) i = n.fromCubemap(e, i);
			else return null;
		} else if (kg(t)) i = n.fromEquirectangular(e, i);
		else return null;
		i.pmremVersion = e.pmremVersion, r.set(e, i);
	}
	return i.texture;
}
function Eg(e) {
	let t = Cg.get(e);
	return t === void 0 && (t = /* @__PURE__ */ new WeakMap(), Cg.set(e, t)), t;
}
var Dg = class extends xo {
	static get type() {
		return "PMREMNode";
	}
	constructor(e, t = null, n = null) {
		super("vec3"), this._value = e, this._pmrem = null, this.uvNode = t, this.levelNode = n, this._generator = null;
		let r = new Pt();
		r.isRenderTargetTexture = !0, this._texture = Y(r), this._width = K(0), this._height = K(0), this._maxMip = K(0), this.updateBeforeType = M.RENDER;
	}
	set value(e) {
		this._value = e, this._pmrem = null;
	}
	get value() {
		return this._value;
	}
	updateFromTexture(e) {
		let t = wg(e.image.height);
		this._texture.value = e, this._width.value = t.texelWidth, this._height.value = t.texelHeight, this._maxMip.value = t.maxMip;
	}
	updateBefore(e) {
		let t = this._pmrem, n = t ? t.pmremVersion : -1, r = this._value;
		n !== r.pmremVersion && (t = r.isPMREMTexture === !0 ? r : Tg(r, e.renderer, this._generator), t !== null && (this._pmrem = t, this.updateFromTexture(t)));
	}
	setup(e) {
		this._generator === null && (this._generator = new hg(e.renderer)), this.updateBefore(e);
		let t = this.uvNode;
		t === null && e.context.getUV && (t = e.context.getUV(this)), t = Jd.mul(H(t.x, t.y.negate(), t.z));
		let n = this.levelNode;
		return n === null && e.context.getTextureLevel && (n = e.context.getTextureLevel(this)), Jh(this._texture, t, n, this._width, this._height, this._maxMip);
	}
	dispose() {
		super.dispose(), this._generator !== null && this._generator.dispose();
	}
};
function Og(e) {
	if (e == null) return !1;
	let t = 0;
	for (let n = 0; n < 6; n++) e[n] !== void 0 && t++;
	return t === 6;
}
function kg(e) {
	return e != null && e.height > 0;
}
var Ag = /*@__PURE__*/ I(Dg).setParameterLength(1, 3), jg = /* @__PURE__ */ new WeakMap(), Mg = class extends Ip {
	static get type() {
		return "EnvironmentNode";
	}
	constructor(e = null) {
		super(), this.envNode = e;
	}
	setup(e) {
		let { material: t } = e, n = this.envNode;
		if (n.isTextureNode || n.isMaterialReferenceNode) {
			let e = n.isTextureNode ? n.value : t[n.property], r = jg.get(e);
			r === void 0 && (r = Ag(e), jg.set(e, r)), n = r;
		}
		let r = t.useAnisotropy === !0 || t.anisotropy > 0 ? Of : zd, i = n.context(Ng(Bs, r)).mul(qd), a = n.context(Pg(Bd)).mul(Math.PI).mul(qd), o = ju(i), s = ju(a);
		e.context.radiance.addAssign(o), e.context.iblIrradiance.addAssign(s);
		let c = e.context.lightingModel.clearcoatRadiance;
		if (c) {
			let e = ju(n.context(Ng(Us, Vd)).mul(qd));
			c.addAssign(e);
		}
	}
}, Ng = (e, t) => {
	let n = null;
	return {
		getUV: () => (n === null && (n = jd.negate().reflect(t), n = e.mul(e).mix(n, t).normalize(), n = n.transformDirection(pd)), n),
		getTextureLevel: () => e
	};
}, Pg = (e) => ({
	getUV: () => e,
	getTextureLevel: () => B(1)
}), Fg = /*@__PURE__*/ new Hi(), Ig = class extends lm {
	static get type() {
		return "MeshStandardNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshStandardNodeMaterial = !0, this.lights = !0, this.emissiveNode = null, this.metalnessNode = null, this.roughnessNode = null, this.setDefaultValues(Fg), this.setValues(e);
	}
	setupEnvironment(e) {
		let t = super.setupEnvironment(e);
		return t === null && e.environmentNode && (t = e.environmentNode), t ? new Mg(t) : null;
	}
	setupLightingModel() {
		return new jh();
	}
	setupSpecular() {
		let e = Wl(H(.04), W.rgb, Vs);
		$s.assign(e), ec.assign(1);
	}
	setupVariants() {
		let e = this.metalnessNode ? B(this.metalnessNode) : Gf;
		Vs.assign(e);
		let t = this.roughnessNode ? B(this.roughnessNode) : Wf;
		t = Hm({ roughness: t }), Bs.assign(t), this.setupSpecular(), W.assign(U(W.rgb.mul(e.oneMinus()), W.a));
	}
	copy(e) {
		return this.emissiveNode = e.emissiveNode, this.metalnessNode = e.metalnessNode, this.roughnessNode = e.roughnessNode, super.copy(e);
	}
}, Lg = /*@__PURE__*/ new Ui(), Rg = class extends Ig {
	static get type() {
		return "MeshPhysicalNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshPhysicalNodeMaterial = !0, this.clearcoatNode = null, this.clearcoatRoughnessNode = null, this.clearcoatNormalNode = null, this.sheenNode = null, this.sheenRoughnessNode = null, this.iridescenceNode = null, this.iridescenceIORNode = null, this.iridescenceThicknessNode = null, this.specularIntensityNode = null, this.specularColorNode = null, this.iorNode = null, this.transmissionNode = null, this.thicknessNode = null, this.attenuationDistanceNode = null, this.attenuationColorNode = null, this.dispersionNode = null, this.anisotropyNode = null, this.setDefaultValues(Lg), this.setValues(e);
	}
	get useClearcoat() {
		return this.clearcoat > 0 || this.clearcoatNode !== null;
	}
	get useIridescence() {
		return this.iridescence > 0 || this.iridescenceNode !== null;
	}
	get useSheen() {
		return this.sheen > 0 || this.sheenNode !== null;
	}
	get useAnisotropy() {
		return this.anisotropy > 0 || this.anisotropyNode !== null;
	}
	get useTransmission() {
		return this.transmission > 0 || this.transmissionNode !== null;
	}
	get useDispersion() {
		return this.dispersion > 0 || this.dispersionNode !== null;
	}
	setupSpecular() {
		let e = this.iorNode ? B(this.iorNode) : ap;
		ac.assign(e), $s.assign(Wl(kl(Rl(ac.sub(1).div(ac.add(1))).mul(Vf), H(1)).mul(Bf), W.rgb, Vs)), ec.assign(Wl(Bf, 1, Vs));
	}
	setupLightingModel() {
		return new jh(this.useClearcoat, this.useSheen, this.useIridescence, this.useAnisotropy, this.useTransmission, this.useDispersion);
	}
	setupVariants(e) {
		if (super.setupVariants(e), this.useClearcoat) {
			let e = this.clearcoatNode ? B(this.clearcoatNode) : qf, t = this.clearcoatRoughnessNode ? B(this.clearcoatRoughnessNode) : Jf;
			Hs.assign(e), Us.assign(Hm({ roughness: t }));
		}
		if (this.useSheen) {
			let e = this.sheenNode ? H(this.sheenNode) : Zf, t = this.sheenRoughnessNode ? B(this.sheenRoughnessNode) : Qf;
			Ws.assign(e), Gs.assign(t);
		}
		if (this.useIridescence) {
			let e = this.iridescenceNode ? B(this.iridescenceNode) : ep, t = this.iridescenceIORNode ? B(this.iridescenceIORNode) : tp, n = this.iridescenceThicknessNode ? B(this.iridescenceThicknessNode) : np;
			Ks.assign(e), qs.assign(t), Js.assign(n);
		}
		if (this.useAnisotropy) {
			let e = (this.anisotropyNode ? V(this.anisotropyNode) : $f).toVar();
			Xs.assign(e.length()), vs(Xs.equal(0), () => {
				e.assign(V(1, 0));
			}).Else(() => {
				e.divAssign(V(Xs)), Xs.assign(Xs.saturate());
			}), Ys.assign(Xs.pow2().mix(Bs.pow2(), 1)), Zs.assign(Df[0].mul(e.x).add(Df[1].mul(e.y))), Qs.assign(Df[1].mul(e.x).sub(Df[0].mul(e.y)));
		}
		if (this.useTransmission) {
			let e = this.transmissionNode ? B(this.transmissionNode) : rp, t = this.thicknessNode ? B(this.thicknessNode) : ip, n = this.attenuationDistanceNode ? B(this.attenuationDistanceNode) : op, r = this.attenuationColorNode ? H(this.attenuationColorNode) : sp;
			if (oc.assign(e), sc.assign(t), cc.assign(n), lc.assign(r), this.useDispersion) {
				let e = this.dispersionNode ? B(this.dispersionNode) : pp;
				uc.assign(e);
			}
		}
	}
	setupClearcoatNormal() {
		return this.clearcoatNormalNode ? H(this.clearcoatNormalNode) : Yf;
	}
	setup(e) {
		e.context.setupClearcoatNormal = () => ou(this.setupClearcoatNormal(e), "NORMAL", "vec3"), super.setup(e);
	}
	copy(e) {
		return this.clearcoatNode = e.clearcoatNode, this.clearcoatRoughnessNode = e.clearcoatRoughnessNode, this.clearcoatNormalNode = e.clearcoatNormalNode, this.sheenNode = e.sheenNode, this.sheenRoughnessNode = e.sheenRoughnessNode, this.iridescenceNode = e.iridescenceNode, this.iridescenceIORNode = e.iridescenceIORNode, this.iridescenceThicknessNode = e.iridescenceThicknessNode, this.specularIntensityNode = e.specularIntensityNode, this.specularColorNode = e.specularColorNode, this.transmissionNode = e.transmissionNode, this.thicknessNode = e.thicknessNode, this.attenuationDistanceNode = e.attenuationDistanceNode, this.attenuationColorNode = e.attenuationColorNode, this.dispersionNode = e.dispersionNode, this.anisotropyNode = e.anisotropyNode, super.copy(e);
	}
}, zg = /*@__PURE__*/ z(({ normal: e, lightDirection: t, builder: n }) => {
	let r = V(e.dot(t).mul(.5).add(.5), 0);
	if (n.material.gradientMap) return H(cf("gradientMap", "texture").context({ getUV: () => r }).r);
	{
		let e = r.fwidth().mul(.5);
		return Wl(H(.7), H(1), Jl(B(.7).sub(e.x), B(.7).add(e.x), r.x));
	}
}), Bg = class extends Dm {
	direct({ lightDirection: e, lightColor: t, reflectedLight: n }, r) {
		let i = zg({
			normal: Pd,
			lightDirection: e,
			builder: r
		}).mul(t);
		n.directDiffuse.addAssign(i.mul(Mm({ diffuseColor: W.rgb })));
	}
	indirect(e) {
		let { ambientOcclusion: t, irradiance: n, reflectedLight: r } = e.context;
		r.indirectDiffuse.addAssign(n.mul(Mm({ diffuseColor: W }))), r.indirectDiffuse.mulAssign(t);
	}
}, Vg = /*@__PURE__*/ new Gi(), Hg = class extends lm {
	static get type() {
		return "MeshToonNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshToonNodeMaterial = !0, this.lights = !0, this.setDefaultValues(Vg), this.setValues(e);
	}
	setupLightingModel() {
		return new Bg();
	}
}, Ug = /*@__PURE__*/ z(() => {
	let e = H(jd.z, 0, jd.x.negate()).normalize(), t = jd.cross(e);
	return V(e.dot(zd), t.dot(zd)).mul(.495).add(.5);
}).once(["NORMAL", "VERTEX"])().toVar("matcapUV"), Wg = /*@__PURE__*/ new Ji(), Gg = class extends lm {
	static get type() {
		return "MeshMatcapNodeMaterial";
	}
	constructor(e) {
		super(), this.isMeshMatcapNodeMaterial = !0, this.setDefaultValues(Wg), this.setValues(e);
	}
	setupVariants(e) {
		let t = Ug, n;
		n = e.material.matcap ? cf("matcap", "texture").context({ getUV: () => t }) : H(Wl(.2, .8, t.y)), W.rgb.mulAssign(n.rgb);
	}
}, Kg = /*@__PURE__*/ I(class extends xo {
	static get type() {
		return "RotateNode";
	}
	constructor(e, t) {
		super(), this.positionNode = e, this.rotationNode = t;
	}
	getNodeType(e) {
		return this.positionNode.getNodeType(e);
	}
	setup(e) {
		let { rotationNode: t, positionNode: n } = this;
		if (this.getNodeType(e) === "vec2") {
			let e = t.cos(), r = t.sin();
			return Ns(e, r, r.negate(), e).mul(n);
		}
		{
			let e = t, r = Fs(U(1, 0, 0, 0), U(0, ll(e.x), cl(e.x).negate(), 0), U(0, cl(e.x), ll(e.x), 0), U(0, 0, 0, 1)), i = Fs(U(ll(e.y), 0, cl(e.y), 0), U(0, 1, 0, 0), U(cl(e.y).negate(), 0, ll(e.y), 0), U(0, 0, 0, 1)), a = Fs(U(ll(e.z), cl(e.z).negate(), 0, 0), U(cl(e.z), ll(e.z), 0, 0), U(0, 0, 1, 0), U(0, 0, 0, 1));
			return r.mul(i).mul(a).mul(U(n, 1)).xyz;
		}
	}
}).setParameterLength(2), qg = /*@__PURE__*/ new di(), Jg = class extends lm {
	static get type() {
		return "SpriteNodeMaterial";
	}
	constructor(e) {
		super(), this.isSpriteNodeMaterial = !0, this._useSizeAttenuation = !0, this.positionNode = null, this.rotationNode = null, this.scaleNode = null, this.transparent = !0, this.setDefaultValues(qg), this.setValues(e);
	}
	setupPositionView(e) {
		let { object: t, camera: n } = e, { positionNode: r, rotationNode: i, scaleNode: a, sizeAttenuation: o } = this, s = xd.mul(H(r || 0)), c = V(yd[0].xyz.length(), yd[1].xyz.length());
		a !== null && (c = c.mul(V(a))), n.isPerspectiveCamera && o === !1 && (c = c.mul(s.z.negate()));
		let l = Td.xy;
		if (t.center && t.center.isVector2 === !0) {
			let e = _u("center", "vec2", t);
			l = l.sub(e.sub(.5));
		}
		l = l.mul(c);
		let u = B(i || Xf), d = Kg(l, u);
		return U(s.xy.add(d), s.zw);
	}
	copy(e) {
		return this.positionNode = e.positionNode, this.rotationNode = e.rotationNode, this.scaleNode = e.scaleNode, super.copy(e);
	}
	get sizeAttenuation() {
		return this._useSizeAttenuation;
	}
	set sizeAttenuation(e) {
		this._useSizeAttenuation !== e && (this._useSizeAttenuation = e, this.needsUpdate = !0);
	}
}, Yg = /*@__PURE__*/ new Pi(), Xg = /*@__PURE__*/ new D(), Zg = class extends Jg {
	static get type() {
		return "PointsNodeMaterial";
	}
	constructor(e) {
		super(), this.sizeNode = null, this.isPointsNodeMaterial = !0, this.setDefaultValues(Yg), this.setValues(e);
	}
	setupPositionView() {
		let { positionNode: e } = this;
		return xd.mul(H(e || Ed)).xyz;
	}
	setupVertexSprite(e) {
		let { material: t, camera: n } = e, { rotationNode: r, scaleNode: i, sizeNode: a, sizeAttenuation: o } = this, s = super.setupVertex(e);
		if (t.isNodeMaterial !== !0) return s;
		let c = a === null ? fp : V(a);
		c = c.mul(rd), n.isPerspectiveCamera && o === !0 && (c = c.mul(Qg.div(Ad.z.negate()))), i && i.isNode && (c = c.mul(V(i)));
		let l = Td.xy;
		if (r && r.isNode) {
			let e = B(r);
			l = Kg(l, e);
		}
		return l = l.mul(c), l = l.div(cd.div(2)), l = l.mul(s.w), s = s.add(U(l, 0, 0)), s;
	}
	setupVertex(e) {
		return e.object.isPoints ? super.setupVertex(e) : this.setupVertexSprite(e);
	}
	get alphaToCoverage() {
		return this._useAlphaToCoverage;
	}
	set alphaToCoverage(e) {
		this._useAlphaToCoverage !== e && (this._useAlphaToCoverage = e, this.needsUpdate = !0);
	}
}, Qg = /*@__PURE__*/ K(1).onFrameUpdate(function({ renderer: e }) {
	let t = e.getSize(Xg);
	this.value = .5 * t.y;
}), $g = class extends Dm {
	constructor() {
		super(), this.shadowNode = B(1).toVar("shadowMask");
	}
	direct({ lightNode: e }) {
		e.shadowNode !== null && this.shadowNode.mulAssign(e.shadowNode);
	}
	finish({ context: e }) {
		W.a.mulAssign(this.shadowNode.oneMinus()), e.outgoingLight.rgb.assign(W.rgb);
	}
}, e_ = /*@__PURE__*/ new Vi(), t_ = class extends lm {
	static get type() {
		return "ShadowNodeMaterial";
	}
	constructor(e) {
		super(), this.isShadowNodeMaterial = !0, this.lights = !0, this.transparent = !0, this.setDefaultValues(e_), this.setValues(e);
	}
	setupLightingModel() {
		return new $g();
	}
};
Ls("vec3"), Ls("vec3"), Ls("vec3");
var n_ = class {
	constructor(e, t) {
		this.nodes = e, this.info = t, this._context = typeof self < "u" ? self : null, this._animationLoop = null, this._requestId = null;
	}
	start() {
		let e = (t, n) => {
			this._requestId = this._context.requestAnimationFrame(e), this.info.autoReset === !0 && this.info.reset(), this.nodes.nodeFrame.update(), this.info.frame = this.nodes.nodeFrame.frameId, this._animationLoop !== null && this._animationLoop(t, n);
		};
		e();
	}
	stop() {
		this._context.cancelAnimationFrame(this._requestId), this._requestId = null;
	}
	getAnimationLoop() {
		return this._animationLoop;
	}
	setAnimationLoop(e) {
		this._animationLoop = e;
	}
	getContext() {
		return this._context;
	}
	setContext(e) {
		this._context = e;
	}
	dispose() {
		this.stop();
	}
}, r_ = class {
	constructor() {
		this.weakMap = /* @__PURE__ */ new WeakMap();
	}
	get(e) {
		let t = this.weakMap;
		for (let n = 0; n < e.length - 1; n++) if (t = t.get(e[n]), t === void 0) return;
		return t.get(e[e.length - 1]);
	}
	set(e, t) {
		let n = this.weakMap;
		for (let t = 0; t < e.length - 1; t++) {
			let r = e[t];
			n.has(r) === !1 && n.set(r, /* @__PURE__ */ new WeakMap()), n = n.get(r);
		}
		return n.set(e[e.length - 1], t), this;
	}
	delete(e) {
		let t = this.weakMap;
		for (let n = 0; n < e.length - 1; n++) if (t = t.get(e[n]), t === void 0) return !1;
		return t.delete(e[e.length - 1]);
	}
}, i_ = 0;
function a_(e) {
	let t = Object.keys(e), n = Object.getPrototypeOf(e);
	for (; n;) {
		let e = Object.getOwnPropertyDescriptors(n);
		for (let n in e) if (e[n] !== void 0) {
			let r = e[n];
			r && typeof r.get == "function" && t.push(n);
		}
		n = Object.getPrototypeOf(n);
	}
	return t;
}
var o_ = class {
	constructor(e, t, n, r, i, a, o, s, c, l) {
		this.id = i_++, this._nodes = e, this._geometries = t, this.renderer = n, this.object = r, this.material = i, this.scene = a, this.camera = o, this.lightsNode = s, this.context = c, this.geometry = r.geometry, this.version = i.version, this.drawRange = null, this.attributes = null, this.attributesId = null, this.pipeline = null, this.group = null, this.vertexBuffers = null, this.drawParams = null, this.bundle = null, this.clippingContext = l, this.clippingContextCacheKey = l === null ? "" : l.cacheKey, this.initialNodesCacheKey = this.getDynamicCacheKey(), this.initialCacheKey = this.getCacheKey(), this._nodeBuilderState = null, this._bindings = null, this._monitor = null, this.onDispose = null, this.isRenderObject = !0, this.onMaterialDispose = () => {
			this.dispose();
		}, this.onGeometryDispose = () => {
			this.attributes = null, this.attributesId = null;
		}, this.material.addEventListener("dispose", this.onMaterialDispose), this.geometry.addEventListener("dispose", this.onGeometryDispose);
	}
	updateClipping(e) {
		this.clippingContext = e;
	}
	get clippingNeedsUpdate() {
		return this.clippingContext === null || this.clippingContext.cacheKey === this.clippingContextCacheKey ? !1 : (this.clippingContextCacheKey = this.clippingContext.cacheKey, !0);
	}
	get hardwareClippingPlanes() {
		return this.material.hardwareClipping === !0 ? this.clippingContext.unionClippingCount : 0;
	}
	getNodeBuilderState() {
		return this._nodeBuilderState ||= this._nodes.getForRender(this);
	}
	getMonitor() {
		return this._monitor ||= this.getNodeBuilderState().observer;
	}
	getBindings() {
		return this._bindings ||= this.getNodeBuilderState().createBindings();
	}
	getBindingGroup(e) {
		for (let t of this.getBindings()) if (t.name === e) return t;
	}
	getIndex() {
		return this._geometries.getIndex(this);
	}
	getIndirect() {
		return this._geometries.getIndirect(this);
	}
	getChainArray() {
		return [
			this.object,
			this.material,
			this.context,
			this.lightsNode
		];
	}
	setGeometry(e) {
		this.geometry = e, this.attributes = null, this.attributesId = null;
	}
	getAttributes() {
		if (this.attributes !== null) return this.attributes;
		let e = this.getNodeBuilderState().nodeAttributes, t = this.geometry, n = [], r = /* @__PURE__ */ new Set(), i = {};
		for (let a of e) {
			let e;
			if (a.node && a.node.attribute ? e = a.node.attribute : (e = t.getAttribute(a.name), i[a.name] = e.version), e === void 0) continue;
			n.push(e);
			let o = e.isInterleavedBufferAttribute ? e.data : e;
			r.add(o);
		}
		return this.attributes = n, this.attributesId = i, this.vertexBuffers = Array.from(r.values()), n;
	}
	getVertexBuffers() {
		return this.vertexBuffers === null && this.getAttributes(), this.vertexBuffers;
	}
	getDrawParameters() {
		let { object: e, material: t, geometry: n, group: r, drawRange: i } = this, a = this.drawParams ||= {
			vertexCount: 0,
			firstVertex: 0,
			instanceCount: 0,
			firstInstance: 0
		}, o = this.getIndex(), s = o !== null, c = 1;
		if (n.isInstancedBufferGeometry === !0 ? c = n.instanceCount : e.count !== void 0 && (c = Math.max(0, e.count)), c === 0) return null;
		if (a.instanceCount = c, e.isBatchedMesh === !0) return a;
		let l = 1;
		t.wireframe !== !0 || e.isPoints || e.isLineSegments || e.isLine || e.isLineLoop || (l = 2);
		let u = i.start * l, d = (i.start + i.count) * l;
		r !== null && (u = Math.max(u, r.start * l), d = Math.min(d, (r.start + r.count) * l));
		let f = n.attributes.position, p = Infinity;
		s ? p = o.count : f != null && (p = f.count), u = Math.max(u, 0), d = Math.min(d, p);
		let m = d - u;
		return m < 0 || m === Infinity ? null : (a.vertexCount = m, a.firstVertex = u, a);
	}
	getGeometryCacheKey() {
		let { geometry: e } = this, t = "";
		for (let n of Object.keys(e.attributes).sort()) {
			let r = e.attributes[n];
			t += n + ",", r.data && (t += r.data.stride + ","), r.offset && (t += r.offset + ","), r.itemSize && (t += r.itemSize + ","), r.normalized && (t += "n,");
		}
		for (let n of Object.keys(e.morphAttributes).sort()) {
			let r = e.morphAttributes[n];
			t += "morph-" + n + ",";
			for (let e = 0, n = r.length; e < n; e++) {
				let n = r[e];
				t += n.id + ",";
			}
		}
		return e.index && (t += "index,"), t;
	}
	getMaterialCacheKey() {
		let { object: e, material: t, renderer: n } = this, r = t.customProgramCacheKey();
		for (let e of a_(t)) {
			if (/^(is[A-Z]|_)|^(visible|version|uuid|name|opacity|userData)$/.test(e)) continue;
			let i = t[e], a;
			if (i !== null) {
				let e = typeof i;
				e === "number" ? a = i === 0 ? "0" : "1" : e === "object" ? (a = "{", i.isTexture && (a += i.mapping, n.backend.isWebGPUBackend === !0 && (a += i.magFilter, a += i.minFilter, a += i.wrapS, a += i.wrapT, a += i.wrapR)), a += "}") : a = String(i);
			} else a = String(i);
			r += a + ",";
		}
		return r += this.clippingContextCacheKey + ",", e.geometry && (r += this.getGeometryCacheKey()), e.skeleton && (r += e.skeleton.bones.length + ","), e.isBatchedMesh && (r += e._matricesTexture.uuid + ",", e._colorsTexture !== null && (r += e._colorsTexture.uuid + ",")), (e.isInstancedMesh || e.count > 1) && (r += e.uuid + ","), r += e.receiveShadow + ",", Za(r);
	}
	get needsGeometryUpdate() {
		if (this.geometry.id !== this.object.geometry.id) return !0;
		if (this.attributes !== null) {
			let e = this.attributesId;
			for (let t in e) {
				let n = this.geometry.getAttribute(t);
				if (n === void 0 || e[t] !== n.id) return !0;
			}
		}
		return !1;
	}
	get needsUpdate() {
		return this.initialNodesCacheKey !== this.getDynamicCacheKey() || this.clippingNeedsUpdate;
	}
	getDynamicCacheKey() {
		let e = 0;
		return this.material.isShadowPassMaterial !== !0 && (e = this._nodes.getCacheKey(this.scene, this.lightsNode)), this.camera.isArrayCamera && (e = $a(e, this.camera.cameras.length)), this.object.receiveShadow && (e = $a(e, 1)), e;
	}
	getCacheKey() {
		return this.getMaterialCacheKey() + this.getDynamicCacheKey();
	}
	dispose() {
		this.material.removeEventListener("dispose", this.onMaterialDispose), this.geometry.removeEventListener("dispose", this.onGeometryDispose), this.onDispose();
	}
}, s_ = [], c_ = class {
	constructor(e, t, n, r, i, a) {
		this.renderer = e, this.nodes = t, this.geometries = n, this.pipelines = r, this.bindings = i, this.info = a, this.chainMaps = {};
	}
	get(e, t, n, r, i, a, o, s) {
		let c = this.getChainMap(s);
		s_[0] = e, s_[1] = t, s_[2] = a, s_[3] = i;
		let l = c.get(s_);
		return l === void 0 ? (l = this.createRenderObject(this.nodes, this.geometries, this.renderer, e, t, n, r, i, a, o, s), c.set(s_, l)) : (l.updateClipping(o), l.needsGeometryUpdate && l.setGeometry(e.geometry), (l.version !== t.version || l.needsUpdate) && (l.initialCacheKey === l.getCacheKey() ? l.version = t.version : (l.dispose(), l = this.get(e, t, n, r, i, a, o, s)))), s_.length = 0, l;
	}
	getChainMap(e = "default") {
		return this.chainMaps[e] || (this.chainMaps[e] = new r_());
	}
	dispose() {
		this.chainMaps = {};
	}
	createRenderObject(e, t, n, r, i, a, o, s, c, l, u) {
		let d = this.getChainMap(u), f = new o_(e, t, n, r, i, a, o, s, c, l);
		return f.onDispose = () => {
			this.pipelines.delete(f), this.bindings.delete(f), this.nodes.delete(f), d.delete(f.getChainArray());
		}, f;
	}
}, l_ = class {
	constructor() {
		this.data = /* @__PURE__ */ new WeakMap();
	}
	get(e) {
		let t = this.data.get(e);
		return t === void 0 && (t = {}, this.data.set(e, t)), t;
	}
	delete(e) {
		let t = null;
		return this.data.has(e) && (t = this.data.get(e), this.data.delete(e)), t;
	}
	has(e) {
		return this.data.has(e);
	}
	dispose() {
		this.data = /* @__PURE__ */ new WeakMap();
	}
}, u_ = {
	VERTEX: 1,
	INDEX: 2,
	STORAGE: 3,
	INDIRECT: 4
}, d_ = 16, f_ = 211, p_ = 212, m_ = class extends l_ {
	constructor(e) {
		super(), this.backend = e;
	}
	delete(e) {
		let t = super.delete(e);
		return t !== null && this.backend.destroyAttribute(e), t;
	}
	update(e, t) {
		let n = this.get(e);
		if (n.version === void 0) t === u_.VERTEX ? this.backend.createAttribute(e) : t === u_.INDEX ? this.backend.createIndexAttribute(e) : t === u_.STORAGE ? this.backend.createStorageAttribute(e) : t === u_.INDIRECT && this.backend.createIndirectStorageAttribute(e), n.version = this._getBufferAttribute(e).version;
		else {
			let t = this._getBufferAttribute(e);
			(n.version < t.version || t.usage === 35048) && (this.backend.updateAttribute(e), n.version = t.version);
		}
	}
	_getBufferAttribute(e) {
		return e.isInterleavedBufferAttribute && (e = e.data), e;
	}
};
function h_(e) {
	return e.index === null ? e.attributes.position.version : e.index.version;
}
function g_(e) {
	let t = [], n = e.index, r = e.attributes.position;
	if (n !== null) {
		let e = n.array;
		for (let n = 0, r = e.length; n < r; n += 3) {
			let r = e[n + 0], i = e[n + 1], a = e[n + 2];
			t.push(r, i, i, a, a, r);
		}
	} else {
		let e = r.array;
		for (let n = 0, r = e.length / 3 - 1; n < r; n += 3) {
			let e = n + 0, r = n + 1, i = n + 2;
			t.push(e, r, r, i, i, e);
		}
	}
	let i = new (_t(t) ? _r : gr)(t, 1);
	return i.version = h_(e), i;
}
var __ = class extends l_ {
	constructor(e, t) {
		super(), this.attributes = e, this.info = t, this.wireframes = /* @__PURE__ */ new WeakMap(), this.attributeCall = /* @__PURE__ */ new WeakMap();
	}
	has(e) {
		let t = e.geometry;
		return super.has(t) && this.get(t).initialized === !0;
	}
	updateForRender(e) {
		this.has(e) === !1 && this.initGeometry(e), this.updateAttributes(e);
	}
	initGeometry(e) {
		let t = e.geometry, n = this.get(t);
		n.initialized = !0, this.info.memory.geometries++;
		let r = () => {
			this.info.memory.geometries--;
			let n = t.index, i = e.getAttributes();
			n !== null && this.attributes.delete(n);
			for (let e of i) this.attributes.delete(e);
			let a = this.wireframes.get(t);
			a !== void 0 && this.attributes.delete(a), t.removeEventListener("dispose", r);
		};
		t.addEventListener("dispose", r);
	}
	updateAttributes(e) {
		let t = e.getAttributes();
		for (let e of t) e.isStorageBufferAttribute || e.isStorageInstancedBufferAttribute ? this.updateAttribute(e, u_.STORAGE) : this.updateAttribute(e, u_.VERTEX);
		let n = this.getIndex(e);
		n !== null && this.updateAttribute(n, u_.INDEX);
		let r = e.geometry.indirect;
		r !== null && this.updateAttribute(r, u_.INDIRECT);
	}
	updateAttribute(e, t) {
		let n = this.info.render.calls;
		e.isInterleavedBufferAttribute ? this.attributeCall.get(e) === void 0 ? (this.attributes.update(e, t), this.attributeCall.set(e, n)) : this.attributeCall.get(e.data) !== n && (this.attributes.update(e, t), this.attributeCall.set(e.data, n), this.attributeCall.set(e, n)) : this.attributeCall.get(e) !== n && (this.attributes.update(e, t), this.attributeCall.set(e, n));
	}
	getIndirect(e) {
		return e.geometry.indirect;
	}
	getIndex(e) {
		let { geometry: t, material: n } = e, r = t.index;
		if (n.wireframe === !0) {
			let e = this.wireframes, n = e.get(t);
			n === void 0 ? (n = g_(t), e.set(t, n)) : n.version !== h_(t) && (this.attributes.delete(n), n = g_(t), e.set(t, n)), r = n;
		}
		return r;
	}
}, v_ = class {
	constructor() {
		this.autoReset = !0, this.frame = 0, this.calls = 0, this.render = {
			calls: 0,
			frameCalls: 0,
			drawCalls: 0,
			triangles: 0,
			points: 0,
			lines: 0,
			timestamp: 0
		}, this.compute = {
			calls: 0,
			frameCalls: 0,
			timestamp: 0
		}, this.memory = {
			geometries: 0,
			textures: 0
		};
	}
	update(e, t, n) {
		this.render.drawCalls++, e.isMesh || e.isSprite ? this.render.triangles += t / 3 * n : e.isPoints ? this.render.points += n * t : e.isLineSegments ? this.render.lines += t / 2 * n : e.isLine ? this.render.lines += n * (t - 1) : console.error("THREE.WebGPUInfo: Unknown object type.");
	}
	reset() {
		this.render.drawCalls = 0, this.render.frameCalls = 0, this.compute.frameCalls = 0, this.render.triangles = 0, this.render.points = 0, this.render.lines = 0;
	}
	dispose() {
		this.reset(), this.calls = 0, this.render.calls = 0, this.compute.calls = 0, this.render.timestamp = 0, this.compute.timestamp = 0, this.memory.geometries = 0, this.memory.textures = 0;
	}
}, y_ = class {
	constructor(e) {
		this.cacheKey = e, this.usedTimes = 0;
	}
}, b_ = class extends y_ {
	constructor(e, t, n) {
		super(e), this.vertexProgram = t, this.fragmentProgram = n;
	}
}, x_ = class extends y_ {
	constructor(e, t) {
		super(e), this.computeProgram = t, this.isComputePipeline = !0;
	}
}, S_ = 0, C_ = class {
	constructor(e, t, n, r = null, i = null) {
		this.id = S_++, this.code = e, this.stage = t, this.name = n, this.transforms = r, this.attributes = i, this.usedTimes = 0;
	}
}, w_ = class extends l_ {
	constructor(e, t) {
		super(), this.backend = e, this.nodes = t, this.bindings = null, this.caches = /* @__PURE__ */ new Map(), this.programs = {
			vertex: /* @__PURE__ */ new Map(),
			fragment: /* @__PURE__ */ new Map(),
			compute: /* @__PURE__ */ new Map()
		};
	}
	getForCompute(e, t) {
		let { backend: n } = this, r = this.get(e);
		if (this._needsComputeUpdate(e)) {
			let i = r.pipeline;
			i && (i.usedTimes--, i.computeProgram.usedTimes--);
			let a = this.nodes.getForCompute(e), o = this.programs.compute.get(a.computeShader);
			o === void 0 && (i && i.computeProgram.usedTimes === 0 && this._releaseProgram(i.computeProgram), o = new C_(a.computeShader, "compute", e.name, a.transforms, a.nodeAttributes), this.programs.compute.set(a.computeShader, o), n.createProgram(o));
			let s = this._getComputeCacheKey(e, o), c = this.caches.get(s);
			c === void 0 && (i && i.usedTimes === 0 && this._releasePipeline(i), c = this._getComputePipeline(e, o, s, t)), c.usedTimes++, o.usedTimes++, r.version = e.version, r.pipeline = c;
		}
		return r.pipeline;
	}
	getForRender(e, t = null) {
		let { backend: n } = this, r = this.get(e);
		if (this._needsRenderUpdate(e)) {
			let i = r.pipeline;
			i && (i.usedTimes--, i.vertexProgram.usedTimes--, i.fragmentProgram.usedTimes--);
			let a = e.getNodeBuilderState(), o = e.material ? e.material.name : "", s = this.programs.vertex.get(a.vertexShader);
			s === void 0 && (i && i.vertexProgram.usedTimes === 0 && this._releaseProgram(i.vertexProgram), s = new C_(a.vertexShader, "vertex", o), this.programs.vertex.set(a.vertexShader, s), n.createProgram(s));
			let c = this.programs.fragment.get(a.fragmentShader);
			c === void 0 && (i && i.fragmentProgram.usedTimes === 0 && this._releaseProgram(i.fragmentProgram), c = new C_(a.fragmentShader, "fragment", o), this.programs.fragment.set(a.fragmentShader, c), n.createProgram(c));
			let l = this._getRenderCacheKey(e, s, c), u = this.caches.get(l);
			u === void 0 ? (i && i.usedTimes === 0 && this._releasePipeline(i), u = this._getRenderPipeline(e, s, c, l, t)) : e.pipeline = u, u.usedTimes++, s.usedTimes++, c.usedTimes++, r.pipeline = u;
		}
		return r.pipeline;
	}
	delete(e) {
		let t = this.get(e).pipeline;
		return t && (t.usedTimes--, t.usedTimes === 0 && this._releasePipeline(t), t.isComputePipeline ? (t.computeProgram.usedTimes--, t.computeProgram.usedTimes === 0 && this._releaseProgram(t.computeProgram)) : (t.fragmentProgram.usedTimes--, t.vertexProgram.usedTimes--, t.vertexProgram.usedTimes === 0 && this._releaseProgram(t.vertexProgram), t.fragmentProgram.usedTimes === 0 && this._releaseProgram(t.fragmentProgram))), super.delete(e);
	}
	dispose() {
		super.dispose(), this.caches = /* @__PURE__ */ new Map(), this.programs = {
			vertex: /* @__PURE__ */ new Map(),
			fragment: /* @__PURE__ */ new Map(),
			compute: /* @__PURE__ */ new Map()
		};
	}
	updateForRender(e) {
		this.getForRender(e);
	}
	_getComputePipeline(e, t, n, r) {
		n ||= this._getComputeCacheKey(e, t);
		let i = this.caches.get(n);
		return i === void 0 && (i = new x_(n, t), this.caches.set(n, i), this.backend.createComputePipeline(i, r)), i;
	}
	_getRenderPipeline(e, t, n, r, i) {
		r ||= this._getRenderCacheKey(e, t, n);
		let a = this.caches.get(r);
		return a === void 0 && (a = new b_(r, t, n), this.caches.set(r, a), e.pipeline = a, this.backend.createRenderPipeline(e, i)), a;
	}
	_getComputeCacheKey(e, t) {
		return e.id + "," + t.id;
	}
	_getRenderCacheKey(e, t, n) {
		return t.id + "," + n.id + "," + this.backend.getRenderCacheKey(e);
	}
	_releasePipeline(e) {
		this.caches.delete(e.cacheKey);
	}
	_releaseProgram(e) {
		let t = e.code, n = e.stage;
		this.programs[n].delete(t);
	}
	_needsComputeUpdate(e) {
		let t = this.get(e);
		return t.pipeline === void 0 || t.version !== e.version;
	}
	_needsRenderUpdate(e) {
		return this.get(e).pipeline === void 0 || this.backend.needsRenderUpdate(e);
	}
}, T_ = class extends l_ {
	constructor(e, t, n, r, i, a) {
		super(), this.backend = e, this.textures = n, this.pipelines = i, this.attributes = r, this.nodes = t, this.info = a, this.pipelines.bindings = this;
	}
	getForRender(e) {
		let t = e.getBindings();
		for (let e of t) {
			let n = this.get(e);
			n.bindGroup === void 0 && (this._init(e), this.backend.createBindings(e, t, 0), n.bindGroup = e);
		}
		return t;
	}
	getForCompute(e) {
		let t = this.nodes.getForCompute(e).bindings;
		for (let e of t) {
			let n = this.get(e);
			n.bindGroup === void 0 && (this._init(e), this.backend.createBindings(e, t, 0), n.bindGroup = e);
		}
		return t;
	}
	updateForCompute(e) {
		this._updateBindings(this.getForCompute(e));
	}
	updateForRender(e) {
		this._updateBindings(this.getForRender(e));
	}
	_updateBindings(e) {
		for (let t of e) this._update(t, e);
	}
	_init(e) {
		for (let t of e.bindings) if (t.isSampledTexture) this.textures.updateTexture(t.texture);
		else if (t.isStorageBuffer) {
			let e = t.attribute, n = e.isIndirectStorageBufferAttribute ? u_.INDIRECT : u_.STORAGE;
			this.attributes.update(e, n);
		}
	}
	_update(e, t) {
		let { backend: n } = this, r = !1, i = !0, a = 0, o = 0;
		for (let t of e.bindings) if (!(t.isNodeUniformsGroup && this.nodes.updateGroup(t) === !1)) {
			if (t.isStorageBuffer) {
				let e = t.attribute, n = e.isIndirectStorageBufferAttribute ? u_.INDIRECT : u_.STORAGE;
				this.attributes.update(e, n);
			}
			if (t.isUniformBuffer) t.update() && n.updateBinding(t);
			else if (t.isSampledTexture) {
				let e = t.update(), s = t.texture, c = this.textures.get(s);
				if (e && (this.textures.updateTexture(s), t.generation !== c.generation && (t.generation = c.generation, r = !0, i = !1)), n.get(s).externalTexture !== void 0 || c.isDefaultTexture ? i = !1 : (a = a * 10 + s.id, o += s.version), s.isStorageTexture === !0) {
					let e = this.get(s);
					t.store === !0 ? e.needsMipmap = !0 : this.textures.needsMipmaps(s) && e.needsMipmap === !0 && (this.backend.generateMipmaps(s), e.needsMipmap = !1);
				}
			} else t.isSampler && t.update();
		}
		r === !0 && this.backend.updateBindings(e, t, i ? a : 0, o);
	}
};
function E_(e, t) {
	return e.groupOrder === t.groupOrder ? e.renderOrder === t.renderOrder ? e.z === t.z ? e.id - t.id : e.z - t.z : e.renderOrder - t.renderOrder : e.groupOrder - t.groupOrder;
}
function D_(e, t) {
	return e.groupOrder === t.groupOrder ? e.renderOrder === t.renderOrder ? e.z === t.z ? e.id - t.id : t.z - e.z : e.renderOrder - t.renderOrder : e.groupOrder - t.groupOrder;
}
function O_(e) {
	return (e.transmission > 0 || e.transmissionNode) && e.side === 2 && e.forceSinglePass === !1;
}
var k_ = class {
	constructor(e, t, n) {
		this.renderItems = [], this.renderItemsIndex = 0, this.opaque = [], this.transparentDoublePass = [], this.transparent = [], this.bundles = [], this.lightsNode = e.getNode(t, n), this.lightsArray = [], this.scene = t, this.camera = n, this.occlusionQueryCount = 0;
	}
	begin() {
		return this.renderItemsIndex = 0, this.opaque.length = 0, this.transparentDoublePass.length = 0, this.transparent.length = 0, this.bundles.length = 0, this.lightsArray.length = 0, this.occlusionQueryCount = 0, this;
	}
	getNextRenderItem(e, t, n, r, i, a, o) {
		let s = this.renderItems[this.renderItemsIndex];
		return s === void 0 ? (s = {
			id: e.id,
			object: e,
			geometry: t,
			material: n,
			groupOrder: r,
			renderOrder: e.renderOrder,
			z: i,
			group: a,
			clippingContext: o
		}, this.renderItems[this.renderItemsIndex] = s) : (s.id = e.id, s.object = e, s.geometry = t, s.material = n, s.groupOrder = r, s.renderOrder = e.renderOrder, s.z = i, s.group = a, s.clippingContext = o), this.renderItemsIndex++, s;
	}
	push(e, t, n, r, i, a, o) {
		let s = this.getNextRenderItem(e, t, n, r, i, a, o);
		e.occlusionTest === !0 && this.occlusionQueryCount++, n.transparent === !0 || n.transmission > 0 ? (O_(n) && this.transparentDoublePass.push(s), this.transparent.push(s)) : this.opaque.push(s);
	}
	unshift(e, t, n, r, i, a, o) {
		let s = this.getNextRenderItem(e, t, n, r, i, a, o);
		n.transparent === !0 || n.transmission > 0 ? (O_(n) && this.transparentDoublePass.unshift(s), this.transparent.unshift(s)) : this.opaque.unshift(s);
	}
	pushBundle(e) {
		this.bundles.push(e);
	}
	pushLight(e) {
		this.lightsArray.push(e);
	}
	sort(e, t) {
		this.opaque.length > 1 && this.opaque.sort(e || E_), this.transparentDoublePass.length > 1 && this.transparentDoublePass.sort(t || D_), this.transparent.length > 1 && this.transparent.sort(t || D_);
	}
	finish() {
		this.lightsNode.setLights(this.lightsArray);
		for (let e = this.renderItemsIndex, t = this.renderItems.length; e < t; e++) {
			let t = this.renderItems[e];
			if (t.id === null) break;
			t.id = null, t.object = null, t.geometry = null, t.material = null, t.groupOrder = null, t.renderOrder = null, t.z = null, t.group = null, t.clippingContext = null;
		}
	}
}, A_ = [], j_ = class {
	constructor(e) {
		this.lighting = e, this.lists = new r_();
	}
	get(e, t) {
		let n = this.lists;
		A_[0] = e, A_[1] = t;
		let r = n.get(A_);
		return r === void 0 && (r = new k_(this.lighting, e, t), n.set(A_, r)), A_.length = 0, r;
	}
	dispose() {
		this.lists = new r_();
	}
}, M_ = 0, N_ = class {
	constructor() {
		this.id = M_++, this.color = !0, this.clearColor = !0, this.clearColorValue = {
			r: 0,
			g: 0,
			b: 0,
			a: 1
		}, this.depth = !0, this.clearDepth = !0, this.clearDepthValue = 1, this.stencil = !1, this.clearStencil = !0, this.clearStencilValue = 1, this.viewport = !1, this.viewportValue = new A(), this.scissor = !1, this.scissorValue = new A(), this.renderTarget = null, this.textures = null, this.depthTexture = null, this.activeCubeFace = 0, this.activeMipmapLevel = 0, this.sampleCount = 1, this.width = 0, this.height = 0, this.occlusionQueryCount = 0, this.clippingContext = null, this.isRenderContext = !0;
	}
	getCacheKey() {
		return P_(this);
	}
};
function P_(e) {
	let { textures: t, activeCubeFace: n, activeMipmapLevel: r } = e, i = [n, r];
	for (let e of t) i.push(e.id);
	return Qa(i);
}
var F_ = [], I_ = /*@__PURE__*/ new si(), L_ = /*@__PURE__*/ new Jr(), R_ = class {
	constructor() {
		this.chainMaps = {};
	}
	get(e, t, n = null) {
		F_[0] = e, F_[1] = t;
		let r;
		if (n === null) r = "default";
		else {
			let e = n.texture.format;
			r = `${n.textures.length}:${e}:${n.samples}:${n.depthBuffer}:${n.stencilBuffer}`;
		}
		let i = this._getChainMap(r), a = i.get(F_);
		return a === void 0 && (a = new N_(), i.set(F_, a)), F_.length = 0, n !== null && (a.sampleCount = n.samples === 0 ? 1 : n.samples), a;
	}
	getForClear(e = null) {
		return this.get(I_, L_, e);
	}
	_getChainMap(e) {
		return this.chainMaps[e] || (this.chainMaps[e] = new r_());
	}
	dispose() {
		this.chainMaps = {};
	}
}, z_ = /*@__PURE__*/ new O(), B_ = class extends l_ {
	constructor(e, t, n) {
		super(), this.renderer = e, this.backend = t, this.info = n;
	}
	updateRenderTarget(e, t = 0) {
		let n = this.get(e), r = e.samples === 0 ? 1 : e.samples, i = n.depthTextureMips ||= {}, a = e.textures, o = this.getSize(a[0]), s = o.width >> t, c = o.height >> t, l = e.depthTexture || i[t], u = e.depthBuffer === !0 || e.stencilBuffer === !0, f = !1;
		l === void 0 && u && (l = new Ii(), l.format = e.stencilBuffer ? b : y, l.type = e.stencilBuffer ? m : d, l.image.width = s, l.image.height = c, l.image.depth = o.depth, l.isArrayTexture = e.multiview === !0 && o.depth > 1, i[t] = l), (n.width !== o.width || o.height !== n.height) && (f = !0, l && (l.needsUpdate = !0, l.image.width = s, l.image.height = c, l.image.depth = l.isArrayTexture ? l.image.depth : 1)), n.width = o.width, n.height = o.height, n.textures = a, n.depthTexture = l || null, n.depth = e.depthBuffer, n.stencil = e.stencilBuffer, n.renderTarget = e, n.sampleCount !== r && (f = !0, l && (l.needsUpdate = !0), n.sampleCount = r);
		let p = { sampleCount: r };
		if (e.isXRRenderTarget !== !0) {
			for (let e = 0; e < a.length; e++) {
				let t = a[e];
				f && (t.needsUpdate = !0), this.updateTexture(t, p);
			}
			l && this.updateTexture(l, p);
		}
		if (n.initialized !== !0) {
			n.initialized = !0;
			let t = () => {
				e.removeEventListener("dispose", t);
				for (let e = 0; e < a.length; e++) this._destroyTexture(a[e]);
				l && this._destroyTexture(l), this.delete(e), this.backend.delete(e);
			};
			e.addEventListener("dispose", t);
		}
	}
	updateTexture(e, t = {}) {
		let n = this.get(e);
		if (n.initialized === !0 && n.version === e.version) return;
		let r = e.isRenderTargetTexture || e.isDepthTexture || e.isFramebufferTexture, i = this.backend;
		if (r && n.initialized === !0 && (i.destroySampler(e), i.destroyTexture(e)), e.isFramebufferTexture) {
			let t = this.renderer.getRenderTarget();
			e.type = t ? t.texture.type : o;
		}
		let { width: a, height: s, depth: c } = this.getSize(e);
		if (t.width = a, t.height = s, t.depth = c, t.needsMipmaps = this.needsMipmaps(e), t.levels = t.needsMipmaps ? this.getMipLevels(e, a, s) : 1, e.isCubeTexture && e.mipmaps.length > 0 && t.levels++, r || e.isStorageTexture === !0 || e.isExternalTexture === !0) i.createSampler(e), i.createTexture(e, t), n.generation = e.version;
		else if (n.initialized !== !0 && i.createSampler(e), e.version > 0) {
			let r = e.image;
			if (r === void 0) console.warn("THREE.Renderer: Texture marked for update but image is undefined.");
			else if (r.complete === !1) console.warn("THREE.Renderer: Texture marked for update but image is incomplete.");
			else {
				if (e.images) {
					let n = [];
					for (let t of e.images) n.push(t);
					t.images = n;
				} else t.image = r;
				(n.isDefaultTexture === void 0 || n.isDefaultTexture === !0) && (i.createTexture(e, t), n.isDefaultTexture = !1, n.generation = e.version), e.source.dataReady === !0 && i.updateTexture(e, t), t.needsMipmaps && e.mipmaps.length === 0 && i.generateMipmaps(e), e.onUpdate && e.onUpdate(e);
			}
		} else i.createDefaultTexture(e), n.isDefaultTexture = !0, n.generation = e.version;
		if (n.initialized !== !0) {
			n.initialized = !0, n.generation = e.version, this.info.memory.textures++, e.isVideoTexture && k.getTransfer(e.colorSpace) !== "srgb" && console.warn("WebGPURenderer: Video textures must use a color space with a sRGB transfer function, e.g. SRGBColorSpace.");
			let t = () => {
				e.removeEventListener("dispose", t), this._destroyTexture(e);
			};
			e.addEventListener("dispose", t);
		}
		n.version = e.version;
	}
	getSize(e, t = z_) {
		let n = e.images ? e.images[0] : e.image;
		return n ? (n.image !== void 0 && (n = n.image), typeof HTMLVideoElement < "u" && n instanceof HTMLVideoElement ? (t.width = n.videoWidth || 1, t.height = n.videoHeight || 1, t.depth = 1) : n instanceof VideoFrame ? (t.width = n.displayWidth || 1, t.height = n.displayHeight || 1, t.depth = 1) : (t.width = n.width || 1, t.height = n.height || 1, t.depth = e.isCubeTexture ? 6 : n.depth || 1)) : t.width = t.height = t.depth = 1, t;
	}
	getMipLevels(e, t, n) {
		let r;
		return r = e.mipmaps.length > 0 ? e.mipmaps.length : e.isCompressedTexture === !0 ? 1 : Math.floor(Math.log2(Math.max(t, n))) + 1, r;
	}
	needsMipmaps(e) {
		return e.generateMipmaps === !0 || e.mipmaps.length > 0;
	}
	_destroyTexture(e) {
		this.has(e) === !0 && (this.backend.destroySampler(e), this.backend.destroyTexture(e), this.delete(e), this.info.memory.textures--);
	}
}, V_ = class extends j {
	constructor(e, t, n, r = 1) {
		super(e, t, n), this.a = r;
	}
	set(e, t, n, r = 1) {
		return this.a = r, super.set(e, t, n);
	}
	copy(e) {
		return e.a !== void 0 && (this.a = e.a), super.copy(e);
	}
	clone() {
		return new this.constructor(this.r, this.g, this.b, this.a);
	}
}, H_ = class extends Is {
	static get type() {
		return "ParameterNode";
	}
	constructor(e, t = null) {
		super(e, t), this.isParameterNode = !0;
	}
	getHash() {
		return this.uuid;
	}
	generate() {
		return this.name;
	}
}, U_ = /*@__PURE__*/ I(class extends N {
	static get type() {
		return "StackNode";
	}
	constructor(e = null) {
		super(), this.nodes = [], this.outputNode = null, this.parent = e, this._currentCond = null, this._expressionNode = null, this.isStackNode = !0;
	}
	getNodeType(e) {
		return this.hasOutput ? this.outputNode.getNodeType(e) : "void";
	}
	getMemberType(e, t) {
		return this.hasOutput ? this.outputNode.getMemberType(e, t) : "void";
	}
	add(e) {
		return e.isNode === !0 ? (this.nodes.push(e), this) : (console.error("THREE.TSL: Invalid node added to stack."), this);
	}
	If(e, t) {
		let n = new us(t);
		return this._currentCond = Zl(e, n), this.add(this._currentCond);
	}
	ElseIf(e, t) {
		let n = Zl(e, new us(t));
		return this._currentCond.elseNode = n, this._currentCond = n, this;
	}
	Else(e) {
		return this._currentCond.elseNode = new us(e), this;
	}
	Switch(e) {
		return this._expressionNode = F(e), this;
	}
	Case(...e) {
		let t = [];
		if (e.length >= 2) for (let n = 0; n < e.length - 1; n++) t.push(this._expressionNode.equal(F(e[n])));
		else console.error("THREE.TSL: Invalid parameter length. Case() requires at least two parameters.");
		let n = e[e.length - 1], r = new us(n), i = t[0];
		for (let e = 1; e < t.length; e++) i = i.or(t[e]);
		let a = Zl(i, r);
		return this._currentCond === null ? (this._currentCond = a, this.add(this._currentCond)) : (this._currentCond.elseNode = a, this._currentCond = a, this);
	}
	Default(e) {
		return this.Else(e), this;
	}
	setup(e) {
		let t = e.getNodeProperties(this), n = 0;
		for (let r of this.getChildren()) r.isVarNode && r.intent === !0 && e.getNodeProperties(r).assign !== !0 || (t["node" + n++] = r);
		return t.outputNode || null;
	}
	get hasOutput() {
		return this.outputNode && this.outputNode.isNode;
	}
	build(e, ...t) {
		let n = e.currentStack, r = _s();
		gs(this), e.currentStack = this;
		let i = e.buildStage;
		for (let t of this.nodes) if (!(t.isVarNode && t.intent === !0 && e.getNodeProperties(t).assign !== !0)) {
			if (i === "setup") t.build(e);
			else if (i === "analyze") t.build(e, this);
			else if (i === "generate") {
				let n = e.getDataFromNode(t, "any").stages, r = n && n[e.shaderStage];
				if (t.isVarNode && r && r.length === 1 && r[0] && r[0].isStackNode) continue;
				t.build(e, "void");
			}
		}
		let a;
		return a = this.hasOutput ? this.outputNode.build(e, ...t) : super.build(e, ...t), gs(r), e.currentStack = n, a;
	}
}).setParameterLength(0, 1);
new Ti(), new O(), new O(), new O(), new fn(), new O(0, 0, -1), new A(), new O(), new O(), new A(), new D();
var W_ = new Ft();
id.flipX(), W_.depthTexture = new Ii(1, 1);
var G_ = /*@__PURE__*/ new Ca(-1, 1, 1, -1, 0, 1), K_ = /*@__PURE__*/ new class extends Dr {
	constructor(e = !1) {
		super();
		let t = e === !1 ? [
			0,
			-1,
			0,
			1,
			2,
			1
		] : [
			0,
			2,
			0,
			0,
			2,
			0
		];
		this.setAttribute("position", new yr([
			-1,
			3,
			0,
			-1,
			-1,
			0,
			3,
			-1,
			0
		], 3)), this.setAttribute("uv", new yr(t, 2));
	}
}(), q_ = class extends zr {
	constructor(e = null) {
		super(K_, e), this.camera = G_, this.isQuadMesh = !0;
	}
	async renderAsync(e) {
		return e.renderAsync(this, G_);
	}
	render(e) {
		e.render(this, G_);
	}
}, J_ = class e extends N {
	static get type() {
		return "EventNode";
	}
	constructor(t, n) {
		super("void"), this.eventType = t, this.callback = n, t === e.OBJECT ? this.updateType = M.OBJECT : t === e.MATERIAL && (this.updateType = M.RENDER);
	}
	update(e) {
		this.callback(e);
	}
};
J_.OBJECT = "object", J_.MATERIAL = "material";
var Y_ = /*@__PURE__*/ new Sn(), X_ = /*@__PURE__*/ new fn(), Z_ = class e extends N {
	static get type() {
		return "SceneNode";
	}
	constructor(t = e.BACKGROUND_BLURRINESS, n = null) {
		super(), this.scope = t, this.scene = n;
	}
	setup(t) {
		let n = this.scope, r = this.scene === null ? t.scene : this.scene, i;
		return n === e.BACKGROUND_BLURRINESS ? i = af("backgroundBlurriness", "float", r) : n === e.BACKGROUND_INTENSITY ? i = af("backgroundIntensity", "float", r) : n === e.BACKGROUND_ROTATION ? i = K("mat4").setName("backgroundRotation").setGroup(G).onRenderUpdate(() => {
			let e = r.background;
			return e !== null && e.isTexture && e.mapping !== 300 ? (Y_.copy(r.backgroundRotation), Y_.x *= -1, Y_.y *= -1, Y_.z *= -1, X_.makeRotationFromEuler(Y_)) : X_.identity(), X_;
		}) : console.error("THREE.SceneNode: Unknown scope:", n), i;
	}
};
Z_.BACKGROUND_BLURRINESS = "backgroundBlurriness", Z_.BACKGROUND_INTENSITY = "backgroundIntensity", Z_.BACKGROUND_ROTATION = "backgroundRotation";
var Q_ = /*@__PURE__*/ L(Z_, Z_.BACKGROUND_BLURRINESS), $_ = /*@__PURE__*/ L(Z_, Z_.BACKGROUND_INTENSITY), ev = /*@__PURE__*/ L(Z_, Z_.BACKGROUND_ROTATION), tv = z(({ texture: e, uv: t }) => {
	let n = 1e-4, r = H().toVar();
	return vs(t.x.lessThan(n), () => {
		r.assign(H(1, 0, 0));
	}).ElseIf(t.y.lessThan(n), () => {
		r.assign(H(0, 1, 0));
	}).ElseIf(t.z.lessThan(n), () => {
		r.assign(H(0, 0, 1));
	}).ElseIf(t.x.greaterThan(.9999), () => {
		r.assign(H(-1, 0, 0));
	}).ElseIf(t.y.greaterThan(.9999), () => {
		r.assign(H(0, -1, 0));
	}).ElseIf(t.z.greaterThan(.9999), () => {
		r.assign(H(0, 0, -1));
	}).Else(() => {
		let n = .01, i = e.sample(t.add(H(-.01, 0, 0))).r.sub(e.sample(t.add(H(n, 0, 0))).r), a = e.sample(t.add(H(0, -.01, 0))).r.sub(e.sample(t.add(H(0, n, 0))).r), o = e.sample(t.add(H(0, 0, -.01))).r.sub(e.sample(t.add(H(0, 0, n))).r);
		r.assign(H(i, a, o));
	}), r.normalize();
}), nv = /*@__PURE__*/ I(class extends Gu {
	static get type() {
		return "Texture3DNode";
	}
	constructor(e, t = null, n = null) {
		super(e, t, n), this.isTexture3DNode = !0;
	}
	getInputType() {
		return "texture3D";
	}
	getDefaultUV() {
		return H(.5, .5, .5);
	}
	setUpdateMatrix() {}
	setupUV(e, t) {
		let n = this.value;
		return e.isFlipY() && (n.isRenderTargetTexture === !0 || n.isFramebufferTexture === !0) && (t = this.sampler ? t.flipY() : t.setY(xs(Hu(this, this.levelNode).y).sub(t.y).sub(1))), t;
	}
	generateUV(e, t) {
		return t.build(e, "vec3");
	}
	generateOffset(e, t) {
		return t.build(e, "ivec3");
	}
	normal(e) {
		return tv({
			texture: this,
			uv: e
		});
	}
}).setParameterLength(1, 3), rv = /*@__PURE__*/ new D(), iv = class extends Gu {
	static get type() {
		return "PassTextureNode";
	}
	constructor(e, t) {
		super(t), this.passNode = e, this.setUpdateMatrix(!1);
	}
	setup(e) {
		return this.passNode.build(e), super.setup(e);
	}
	clone() {
		return new this.constructor(this.passNode, this.value);
	}
}, av = class extends iv {
	static get type() {
		return "PassMultipleTextureNode";
	}
	constructor(e, t, n = !1) {
		super(e, null), this.textureName = t, this.previousTexture = n;
	}
	updateTexture() {
		this.value = this.previousTexture ? this.passNode.getPreviousTexture(this.textureName) : this.passNode.getTexture(this.textureName);
	}
	setup(e) {
		return this.updateTexture(), super.setup(e);
	}
	clone() {
		let e = new this.constructor(this.passNode, this.textureName, this.previousTexture);
		return e.uvNode = this.uvNode, e.levelNode = this.levelNode, e.biasNode = this.biasNode, e.sampler = this.sampler, e.depthNode = this.depthNode, e.compareNode = this.compareNode, e.gradNode = this.gradNode, e;
	}
}, ov = class e extends xo {
	static get type() {
		return "PassNode";
	}
	constructor(e, t, n, r = {}) {
		super("vec4"), this.scope = e, this.scene = t, this.camera = n, this.options = r, this._pixelRatio = 1, this._width = 1, this._height = 1;
		let i = new Ii();
		i.isRenderTargetTexture = !0, i.name = "depth";
		let a = new Ft(this._width * this._pixelRatio, this._height * this._pixelRatio, {
			type: p,
			...r
		});
		a.texture.name = "output", a.depthTexture = i, this.renderTarget = a, this._textures = {
			output: a.texture,
			depth: i
		}, this._textureNodes = {}, this._linearDepthNodes = {}, this._viewZNodes = {}, this._previousTextures = {}, this._previousTextureNodes = {}, this._cameraNear = K(0), this._cameraFar = K(0), this._mrt = null, this._layers = null, this._resolution = 1, this._viewport = null, this._scissor = null, this.isPassNode = !0, this.updateBeforeType = M.FRAME, this.global = !0;
	}
	setResolution(e) {
		return this._resolution = e, this;
	}
	getResolution() {
		return this._resolution;
	}
	setLayers(e) {
		return this._layers = e, this;
	}
	getLayers() {
		return this._layers;
	}
	setMRT(e) {
		return this._mrt = e, this;
	}
	getMRT() {
		return this._mrt;
	}
	getTexture(e) {
		let t = this._textures[e];
		return t === void 0 && (t = this.renderTarget.texture.clone(), t.name = e, this._textures[e] = t, this.renderTarget.textures.push(t)), t;
	}
	getPreviousTexture(e) {
		let t = this._previousTextures[e];
		return t === void 0 && (t = this.getTexture(e).clone(), this._previousTextures[e] = t), t;
	}
	toggleTexture(e) {
		let t = this._previousTextures[e];
		if (t !== void 0) {
			let n = this._textures[e], r = this.renderTarget.textures.indexOf(n);
			this.renderTarget.textures[r] = t, this._textures[e] = t, this._previousTextures[e] = n, this._textureNodes[e].updateTexture(), this._previousTextureNodes[e].updateTexture();
		}
	}
	getTextureNode(e = "output") {
		let t = this._textureNodes[e];
		return t === void 0 && (t = F(new av(this, e)), t.updateTexture(), this._textureNodes[e] = t), t;
	}
	getPreviousTextureNode(e = "output") {
		let t = this._previousTextureNodes[e];
		return t === void 0 && (this._textureNodes[e] === void 0 && this.getTextureNode(e), t = F(new av(this, e, !0)), t.updateTexture(), this._previousTextureNodes[e] = t), t;
	}
	getViewZNode(e = "depth") {
		let t = this._viewZNodes[e];
		if (t === void 0) {
			let n = this._cameraNear, r = this._cameraFar;
			this._viewZNodes[e] = t = Jp(this.getTextureNode(e), n, r);
		}
		return t;
	}
	getLinearDepthNode(e = "depth") {
		let t = this._linearDepthNodes[e];
		if (t === void 0) {
			let n = this._cameraNear, r = this._cameraFar, i = this.getViewZNode(e);
			this._linearDepthNodes[e] = t = Kp(i, n, r);
		}
		return t;
	}
	async compileAsync(e) {
		let t = e.getRenderTarget(), n = e.getMRT();
		e.setRenderTarget(this.renderTarget), e.setMRT(this._mrt), await e.compileAsync(this.scene, this.camera), e.setRenderTarget(t), e.setMRT(n);
	}
	setup({ renderer: t }) {
		return this.renderTarget.samples = this.options.samples === void 0 ? t.samples : this.options.samples, this.renderTarget.texture.type = t.getColorBufferType(), this.scope === e.COLOR ? this.getTextureNode() : this.getLinearDepthNode();
	}
	updateBefore(e) {
		let { renderer: t } = e, { scene: n } = this, r, i, a = t.getOutputRenderTarget();
		a && a.isXRRenderTarget === !0 ? (i = 1, r = t.xr.getCamera(), t.xr.updateCamera(r), rv.set(a.width, a.height)) : (r = this.camera, i = t.getPixelRatio(), t.getSize(rv)), this._pixelRatio = i, this.setSize(rv.width, rv.height);
		let o = t.getRenderTarget(), s = t.getMRT(), c = r.layers.mask;
		this._cameraNear.value = r.near, this._cameraFar.value = r.far, this._layers !== null && (r.layers.mask = this._layers.mask);
		for (let e in this._previousTextures) this.toggleTexture(e);
		t.setRenderTarget(this.renderTarget), t.setMRT(this._mrt), t.render(n, r), t.setRenderTarget(o), t.setMRT(s), r.layers.mask = c;
	}
	setSize(e, t) {
		this._width = e, this._height = t;
		let n = this._width * this._pixelRatio * this._resolution, r = this._height * this._pixelRatio * this._resolution;
		this.renderTarget.setSize(n, r), this._scissor !== null && this.renderTarget.scissor.copy(this._scissor), this._viewport !== null && this.renderTarget.viewport.copy(this._viewport);
	}
	setScissor(e, t, n, r) {
		e === null ? this._scissor = null : (this._scissor === null && (this._scissor = new A()), e.isVector4 ? this._scissor.copy(e) : this._scissor.set(e, t, n, r), this._scissor.multiplyScalar(this._pixelRatio * this._resolution).floor());
	}
	setViewport(e, t, n, r) {
		e === null ? this._viewport = null : (this._viewport === null && (this._viewport = new A()), e.isVector4 ? this._viewport.copy(e) : this._viewport.set(e, t, n, r), this._viewport.multiplyScalar(this._pixelRatio * this._resolution).floor());
	}
	setPixelRatio(e) {
		this._pixelRatio = e, this.setSize(this._width, this._height);
	}
	dispose() {
		this.renderTarget.dispose();
	}
};
ov.COLOR = "color", ov.DEPTH = "depth";
var sv = /*@__PURE__*/ z(([e, t]) => e.mul(t).clamp()).setLayout({
	name: "linearToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), cv = /*@__PURE__*/ z(([e, t]) => (e = e.mul(t), e.div(e.add(1)).clamp())).setLayout({
	name: "reinhardToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), lv = /*@__PURE__*/ z(([e, t]) => {
	e = e.mul(t), e = e.sub(.004).max(0);
	let n = e.mul(e.mul(6.2).add(.5)), r = e.mul(e.mul(6.2).add(1.7)).add(.06);
	return n.div(r).pow(2.2);
}).setLayout({
	name: "cineonToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), uv = /*@__PURE__*/ z(([e]) => {
	let t = e.mul(e.add(.0245786)).sub(90537e-9), n = e.mul(e.add(.432951).mul(.983729)).add(.238081);
	return t.div(n);
}), dv = /*@__PURE__*/ z(([e, t]) => {
	let n = Ps(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777), r = Ps(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602);
	return e = e.mul(t).div(.6), e = n.mul(e), e = uv(e), e = r.mul(e), e.clamp();
}).setLayout({
	name: "acesFilmicToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), fv = /*@__PURE__*/ Ps(H(1.6605, -.1246, -.0182), H(-.5876, 1.1329, -.1006), H(-.0728, -.0083, 1.1187)), pv = /*@__PURE__*/ Ps(H(.6274, .0691, .0164), H(.3293, .9195, .088), H(.0433, .0113, .8956)), mv = /*@__PURE__*/ z(([e]) => {
	let t = H(e).toVar(), n = H(t.mul(t)).toVar(), r = H(n.mul(n)).toVar();
	return B(15.5).mul(r.mul(n)).sub(q(40.14, r.mul(t))).add(q(31.96, r).sub(q(6.868, n.mul(t))).add(q(.4298, n).add(q(.1191, t).sub(.00232))));
}), hv = /*@__PURE__*/ z(([e, t]) => {
	let n = H(e).toVar(), r = Ps(H(.856627153315983, .137318972929847, .11189821299995), H(.0951212405381588, .761241990602591, .0767994186031903), H(.0482516061458583, .101439036467562, .811302368396859)), i = Ps(H(1.1271005818144368, -.1413297634984383, -.14132976349843826), H(-.11060664309660323, 1.157823702216272, -.11060664309660294), H(-.016493938717834573, -.016493938717834257, 1.2519364065950405)), a = B(-12.47393), o = B(4.026069);
	return n.mulAssign(t), n.assign(pv.mul(n)), n.assign(r.mul(n)), n.assign(Al(n, 1e-10)), n.assign(tl(n)), n.assign(n.sub(a).div(o.sub(a))), n.assign(Gl(n, 0, 1)), n.assign(mv(n)), n.assign(i.mul(n)), n.assign(Ll(Al(H(0), n), H(2.2))), n.assign(fv.mul(n)), n.assign(Gl(n, 0, 1)), n;
}).setLayout({
	name: "agxToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), gv = /*@__PURE__*/ z(([e, t]) => {
	let n = B(.76), r = B(.15);
	e = e.mul(t);
	let i = kl(e.r, kl(e.g, e.b)), a = Zl(i.lessThan(.08), i.sub(q(6.25, i.mul(i))), .04);
	e.subAssign(a);
	let o = Al(e.r, Al(e.g, e.b));
	vs(o.lessThan(n), () => e);
	let s = Cc(1, n), c = Cc(1, s.mul(s).div(o.add(s.sub(n))));
	e.mulAssign(c.div(o));
	let l = Cc(1, wc(1, r.mul(o.sub(c)).add(1)));
	return Wl(e, H(c), l);
}).setLayout({
	name: "neutralToneMapping",
	type: "vec3",
	inputs: [{
		name: "color",
		type: "vec3"
	}, {
		name: "exposure",
		type: "float"
	}]
}), _v = class extends N {
	static get type() {
		return "CodeNode";
	}
	constructor(e = "", t = [], n = "") {
		super("code"), this.isCodeNode = !0, this.global = !0, this.code = e, this.includes = t, this.language = n;
	}
	setIncludes(e) {
		return this.includes = e, this;
	}
	getIncludes() {
		return this.includes;
	}
	generate(e) {
		let t = this.getIncludes(e);
		for (let n of t) n.build(e);
		let n = e.getCodeFromNode(this, this.getNodeType(e));
		return n.code = this.code, n.code;
	}
	serialize(e) {
		super.serialize(e), e.code = this.code, e.language = this.language;
	}
	deserialize(e) {
		super.deserialize(e), this.code = e.code, this.language = e.language;
	}
}, vv = class extends _v {
	static get type() {
		return "FunctionNode";
	}
	constructor(e = "", t = [], n = "") {
		super(e, t, n);
	}
	getNodeType(e) {
		return this.getNodeFunction(e).type;
	}
	getMemberType(e, t) {
		let n = this.getNodeType(e);
		return e.getStructTypeNode(n).getMemberType(e, t);
	}
	getInputs(e) {
		return this.getNodeFunction(e).inputs;
	}
	getNodeFunction(e) {
		let t = e.getDataFromNode(this), n = t.nodeFunction;
		return n === void 0 && (n = e.parser.parseFunction(this.code), t.nodeFunction = n), n;
	}
	generate(e, t) {
		super.generate(e);
		let n = this.getNodeFunction(e), r = n.name, i = n.type, a = e.getCodeFromNode(this, i);
		r !== "" && (a.name = r);
		let o = e.getPropertyName(a);
		return a.code = this.getNodeFunction(e).getCode(o) + "\n", t === "property" ? o : e.format(`${o}()`, i, t);
	}
};
new class extends Map {
	get(e, t = null, ...n) {
		if (this.has(e)) return super.get(e);
		if (t !== null) {
			let r = t(...n);
			return this.set(e, r), r;
		}
	}
}();
function yv(e) {
	let t, n = e.context.getViewZ;
	return n !== void 0 && (t = n(this)), (t || Ad.z).negate();
}
var bv = z(([e, t], n) => Jl(e, t, yv(n))), xv = z(([e], t) => {
	let n = yv(t);
	return e.mul(e, n, n).negate().exp().oneMinus();
}), Sv = z(([e, t]) => U(t.toFloat().mix(nc.rgb, e.toVec3()), nc.a));
I(class extends N {
	constructor(e) {
		super(), this.scope = e;
	}
	generate(e) {
		let { scope: t } = this, { renderer: n } = e;
		n.backend.isWebGLBackend === !0 ? e.addFlowCode(`\t// ${t}Barrier \n`) : e.addLineFlowCode(`${t}Barrier()`, this);
	}
});
var Cv = class extends N {
	static get type() {
		return "AtomicFunctionNode";
	}
	constructor(e, t, n) {
		super("uint"), this.method = e, this.pointerNode = t, this.valueNode = n, this.parents = !0;
	}
	getInputType(e) {
		return this.pointerNode.getNodeType(e);
	}
	getNodeType(e) {
		return this.getInputType(e);
	}
	generate(e) {
		let t = e.getNodeProperties(this), n = t.parents, r = this.method, i = this.getNodeType(e), a = this.getInputType(e), o = this.pointerNode, s = this.valueNode, c = [];
		c.push(`&${o.build(e, a)}`), s !== null && c.push(s.build(e, a));
		let l = `${e.getMethod(r, i)}( ${c.join(", ")} )`;
		if (n && n.length === 1 && n[0].isStackNode === !0) e.addLineFlowCode(l, this);
		else return t.constNode === void 0 && (t.constNode = Iu(l, i).toConst()), t.constNode.build(e);
	}
};
Cv.ATOMIC_LOAD = "atomicLoad", Cv.ATOMIC_STORE = "atomicStore", Cv.ATOMIC_ADD = "atomicAdd", Cv.ATOMIC_SUB = "atomicSub", Cv.ATOMIC_MAX = "atomicMax", Cv.ATOMIC_MIN = "atomicMin", Cv.ATOMIC_AND = "atomicAnd", Cv.ATOMIC_OR = "atomicOr", Cv.ATOMIC_XOR = "atomicXor", I(Cv);
var wv = class e extends xo {
	static get type() {
		return "SubgroupFunctionNode";
	}
	constructor(e, t = null, n = null) {
		super(), this.method = e, this.aNode = t, this.bNode = n;
	}
	getInputType(e) {
		let t = this.aNode ? this.aNode.getNodeType(e) : null, n = this.bNode ? this.bNode.getNodeType(e) : null;
		return (e.isMatrix(t) ? 0 : e.getTypeLength(t)) > (e.isMatrix(n) ? 0 : e.getTypeLength(n)) ? t : n;
	}
	getNodeType(t) {
		let n = this.method;
		return n === e.SUBGROUP_ELECT ? "bool" : n === e.SUBGROUP_BALLOT ? "uvec4" : this.getInputType(t);
	}
	generate(t, n) {
		let r = this.method, i = this.getNodeType(t), a = this.getInputType(t), o = this.aNode, s = this.bNode, c = [];
		if (r === e.SUBGROUP_BROADCAST || r === e.SUBGROUP_SHUFFLE || r === e.QUAD_BROADCAST) {
			let e = s.getNodeType(t);
			c.push(o.build(t, i), s.build(t, e === "float" ? "int" : i));
		} else r === e.SUBGROUP_SHUFFLE_XOR || r === e.SUBGROUP_SHUFFLE_DOWN || r === e.SUBGROUP_SHUFFLE_UP ? c.push(o.build(t, i), s.build(t, "uint")) : (o !== null && c.push(o.build(t, a)), s !== null && c.push(s.build(t, a)));
		let l = c.length === 0 ? "()" : `( ${c.join(", ")} )`;
		return t.format(`${t.getMethod(r, i)}${l}`, i, n);
	}
	serialize(e) {
		super.serialize(e), e.method = this.method;
	}
	deserialize(e) {
		super.deserialize(e), this.method = e.method;
	}
};
wv.SUBGROUP_ELECT = "subgroupElect", wv.SUBGROUP_BALLOT = "subgroupBallot", wv.SUBGROUP_ADD = "subgroupAdd", wv.SUBGROUP_INCLUSIVE_ADD = "subgroupInclusiveAdd", wv.SUBGROUP_EXCLUSIVE_AND = "subgroupExclusiveAdd", wv.SUBGROUP_MUL = "subgroupMul", wv.SUBGROUP_INCLUSIVE_MUL = "subgroupInclusiveMul", wv.SUBGROUP_EXCLUSIVE_MUL = "subgroupExclusiveMul", wv.SUBGROUP_AND = "subgroupAnd", wv.SUBGROUP_OR = "subgroupOr", wv.SUBGROUP_XOR = "subgroupXor", wv.SUBGROUP_MIN = "subgroupMin", wv.SUBGROUP_MAX = "subgroupMax", wv.SUBGROUP_ALL = "subgroupAll", wv.SUBGROUP_ANY = "subgroupAny", wv.SUBGROUP_BROADCAST_FIRST = "subgroupBroadcastFirst", wv.QUAD_SWAP_X = "quadSwapX", wv.QUAD_SWAP_Y = "quadSwapY", wv.QUAD_SWAP_DIAGONAL = "quadSwapDiagonal", wv.SUBGROUP_BROADCAST = "subgroupBroadcast", wv.SUBGROUP_SHUFFLE = "subgroupShuffle", wv.SUBGROUP_SHUFFLE_XOR = "subgroupShuffleXor", wv.SUBGROUP_SHUFFLE_UP = "subgroupShuffleUp", wv.SUBGROUP_SHUFFLE_DOWN = "subgroupShuffleDown", wv.QUAD_BROADCAST = "quadBroadcast";
var Tv;
function Ev(e) {
	Tv ||= /* @__PURE__ */ new WeakMap();
	let t = Tv.get(e);
	return t === void 0 && Tv.set(e, t = {}), t;
}
function Dv(e) {
	let t = Ev(e);
	return t.shadowMatrix ||= K("mat4").setGroup(G).onRenderUpdate((t) => ((e.castShadow !== !0 || t.renderer.shadowMap.enabled === !1) && e.shadow.updateMatrices(e), e.shadow.matrix));
}
function Ov(e, t = Od) {
	let n = Dv(e).mul(t);
	return n.xyz.div(n.w);
}
function kv(e) {
	let t = Ev(e);
	return t.position ||= K(new O()).setGroup(G).onRenderUpdate((t, n) => n.value.setFromMatrixPosition(e.matrixWorld));
}
function Av(e) {
	let t = Ev(e);
	return t.targetPosition ||= K(new O()).setGroup(G).onRenderUpdate((t, n) => n.value.setFromMatrixPosition(e.target.matrixWorld));
}
function jv(e) {
	let t = Ev(e);
	return t.viewPosition ||= K(new O()).setGroup(G).onRenderUpdate(({ camera: t }, n) => {
		n.value = n.value || new O(), n.value.setFromMatrixPosition(e.matrixWorld), n.value.applyMatrix4(t.matrixWorldInverse);
	});
}
var Mv = (e) => pd.transformDirection(kv(e).sub(Av(e))), Nv = (e) => e.sort((e, t) => e.id - t.id), Pv = (e, t) => {
	for (let n of t) if (n.isAnalyticLightNode && n.light.id === e) return n;
	return null;
}, Fv = /*@__PURE__*/ new WeakMap(), Iv = [], Lv = class extends N {
	static get type() {
		return "LightsNode";
	}
	constructor() {
		super("vec3"), this.totalDiffuseNode = Ls("vec3", "totalDiffuse"), this.totalSpecularNode = Ls("vec3", "totalSpecular"), this.outgoingLightNode = Ls("vec3", "outgoingLight"), this._lights = [], this._lightNodes = null, this._lightNodesHash = null, this.global = !0;
	}
	customCacheKey() {
		let e = this._lights;
		for (let t = 0; t < e.length; t++) {
			let n = e[t];
			if (Iv.push(n.id), Iv.push(+!!n.castShadow), n.isSpotLight === !0) {
				let e = n.map === null ? -1 : n.map.id, t = n.colorNode ? n.colorNode.getCacheKey() : -1;
				Iv.push(e, t);
			}
		}
		let t = Qa(Iv);
		return Iv.length = 0, t;
	}
	getHash(e) {
		if (this._lightNodesHash === null) {
			this._lightNodes === null && this.setupLightsNode(e);
			let t = [];
			for (let e of this._lightNodes) t.push(e.getHash());
			this._lightNodesHash = "lights-" + t.join(",");
		}
		return this._lightNodesHash;
	}
	analyze(e) {
		let t = e.getNodeProperties(this);
		for (let n of t.nodes) n.build(e);
		t.outputNode.build(e);
	}
	setupLightsNode(e) {
		let t = [], n = this._lightNodes, r = Nv(this._lights), i = e.renderer.library;
		for (let e of r) if (e.isNode) t.push(F(e));
		else {
			let r = null;
			if (n !== null && (r = Pv(e.id, n)), r === null) {
				let n = i.getLightNodeClass(e.constructor);
				if (n === null) {
					console.warn(`LightsNode.setupNodeLights: Light node not found for ${e.constructor.name}`);
					continue;
				}
				let r = null;
				Fv.has(e) ? r = Fv.get(e) : (r = F(new n(e)), Fv.set(e, r)), t.push(r);
			}
		}
		this._lightNodes = t;
	}
	setupDirectLight(e, t, n) {
		let { lightingModel: r, reflectedLight: i } = e.context;
		r.direct({
			...n,
			lightNode: t,
			reflectedLight: i
		}, e);
	}
	setupDirectRectAreaLight(e, t, n) {
		let { lightingModel: r, reflectedLight: i } = e.context;
		r.directRectArea({
			...n,
			lightNode: t,
			reflectedLight: i
		}, e);
	}
	setupLights(e, t) {
		for (let n of t) n.build(e);
	}
	getLightNodes(e) {
		return this._lightNodes === null && this.setupLightsNode(e), this._lightNodes;
	}
	setup(e) {
		let t = e.lightsNode;
		e.lightsNode = this;
		let n = this.outgoingLightNode, r = e.context, i = r.lightingModel, a = e.getNodeProperties(this);
		if (i) {
			let { totalDiffuseNode: t, totalSpecularNode: o } = this;
			r.outgoingLight = n, a.nodes = e.addStack().nodes, i.start(e);
			let { backdrop: s, backdropAlpha: c } = r, { directDiffuse: l, directSpecular: u, indirectDiffuse: d, indirectSpecular: f } = r.reflectedLight, p = l.add(d);
			s !== null && (p = H(c === null ? s : c.mix(p, s)), r.material.transparent = !0), t.assign(p), o.assign(u.add(f)), n.assign(t.add(o)), i.finish(e), n = n.bypass(e.removeStack());
		} else a.nodes = [];
		return e.lightsNode = t, n;
	}
	setLights(e) {
		return this._lights = e, this._lightNodes = null, this._lightNodesHash = null, this;
	}
	getLights() {
		return this._lights;
	}
	get hasLights() {
		return this._lights.length > 0;
	}
}, Rv = class extends N {
	static get type() {
		return "ShadowBaseNode";
	}
	constructor(e) {
		super(), this.light = e, this.updateBeforeType = M.RENDER, this.isShadowBaseNode = !0;
	}
	setupShadowPosition({ context: e, material: t }) {
		zv.assign(t.receivedShadowPositionNode || e.shadowPositionWorld || Od);
	}
}, zv = /*@__PURE__*/ Ls("vec3", "shadowPositionWorld");
function Bv(e, t = {}) {
	return t.toneMapping = e.toneMapping, t.toneMappingExposure = e.toneMappingExposure, t.outputColorSpace = e.outputColorSpace, t.renderTarget = e.getRenderTarget(), t.activeCubeFace = e.getActiveCubeFace(), t.activeMipmapLevel = e.getActiveMipmapLevel(), t.renderObjectFunction = e.getRenderObjectFunction(), t.pixelRatio = e.getPixelRatio(), t.mrt = e.getMRT(), t.clearColor = e.getClearColor(t.clearColor || new j()), t.clearAlpha = e.getClearAlpha(), t.autoClear = e.autoClear, t.scissorTest = e.getScissorTest(), t;
}
function Vv(e, t) {
	return t = Bv(e, t), e.setMRT(null), e.setRenderObjectFunction(null), e.setClearColor(0, 1), e.autoClear = !0, t;
}
function Hv(e, t) {
	e.toneMapping = t.toneMapping, e.toneMappingExposure = t.toneMappingExposure, e.outputColorSpace = t.outputColorSpace, e.setRenderTarget(t.renderTarget, t.activeCubeFace, t.activeMipmapLevel), e.setRenderObjectFunction(t.renderObjectFunction), e.setPixelRatio(t.pixelRatio), e.setMRT(t.mrt), e.setClearColor(t.clearColor, t.clearAlpha), e.autoClear = t.autoClear, e.setScissorTest(t.scissorTest);
}
function Uv(e, t = {}) {
	return t.background = e.background, t.backgroundNode = e.backgroundNode, t.overrideMaterial = e.overrideMaterial, t;
}
function Wv(e, t) {
	return t = Uv(e, t), e.background = null, e.backgroundNode = null, e.overrideMaterial = null, t;
}
function Gv(e, t) {
	e.background = t.background, e.backgroundNode = t.backgroundNode, e.overrideMaterial = t.overrideMaterial;
}
function Kv(e, t, n) {
	return n = Vv(e, n), n = Wv(t, n), n;
}
function qv(e, t, n) {
	Hv(e, n), Gv(t, n);
}
var Jv = /*@__PURE__*/ new WeakMap(), Yv = /*@__PURE__*/ z(({ depthTexture: e, shadowCoord: t, depthLayer: n }) => {
	let r = Y(e, t.xy).setName("t_basic");
	return e.isArrayTexture && (r = r.depth(n)), r.compare(t.z);
}), Xv = /*@__PURE__*/ z(({ depthTexture: e, shadowCoord: t, shadow: n, depthLayer: r }) => {
	let i = (t, n) => {
		let i = Y(e, t);
		return e.isArrayTexture && (i = i.depth(r)), i.compare(n);
	}, a = af("mapSize", "vec2", n).setGroup(G), o = af("radius", "float", n).setGroup(G), s = V(1).div(a), c = s.x.negate().mul(o), l = s.y.negate().mul(o), u = s.x.mul(o), d = s.y.mul(o), f = c.div(2), p = l.div(2), m = u.div(2), h = d.div(2);
	return Sc(i(t.xy.add(V(c, l)), t.z), i(t.xy.add(V(0, l)), t.z), i(t.xy.add(V(u, l)), t.z), i(t.xy.add(V(f, p)), t.z), i(t.xy.add(V(0, p)), t.z), i(t.xy.add(V(m, p)), t.z), i(t.xy.add(V(c, 0)), t.z), i(t.xy.add(V(f, 0)), t.z), i(t.xy, t.z), i(t.xy.add(V(m, 0)), t.z), i(t.xy.add(V(u, 0)), t.z), i(t.xy.add(V(f, h)), t.z), i(t.xy.add(V(0, h)), t.z), i(t.xy.add(V(m, h)), t.z), i(t.xy.add(V(c, d)), t.z), i(t.xy.add(V(0, d)), t.z), i(t.xy.add(V(u, d)), t.z)).mul(1 / 17);
}), Zv = /*@__PURE__*/ z(({ depthTexture: e, shadowCoord: t, shadow: n, depthLayer: r }) => {
	let i = (t, n) => {
		let i = Y(e, t);
		return e.isArrayTexture && (i = i.depth(r)), i.compare(n);
	}, a = af("mapSize", "vec2", n).setGroup(G), o = V(1).div(a), s = o.x, c = o.y, l = t.xy, u = sl(l.mul(a).add(.5));
	return l.subAssign(u.mul(o)), Sc(i(l, t.z), i(l.add(V(s, 0)), t.z), i(l.add(V(0, c)), t.z), i(l.add(o), t.z), Wl(i(l.add(V(s.negate(), 0)), t.z), i(l.add(V(s.mul(2), 0)), t.z), u.x), Wl(i(l.add(V(s.negate(), c)), t.z), i(l.add(V(s.mul(2), c)), t.z), u.x), Wl(i(l.add(V(0, c.negate())), t.z), i(l.add(V(0, c.mul(2))), t.z), u.y), Wl(i(l.add(V(s, c.negate())), t.z), i(l.add(V(s, c.mul(2))), t.z), u.y), Wl(Wl(i(l.add(V(s.negate(), c.negate())), t.z), i(l.add(V(s.mul(2), c.negate())), t.z), u.x), Wl(i(l.add(V(s.negate(), c.mul(2))), t.z), i(l.add(V(s.mul(2), c.mul(2))), t.z), u.x), u.y)).mul(1 / 9);
}), Qv = /*@__PURE__*/ z(({ depthTexture: e, shadowCoord: t, depthLayer: n }) => {
	let r = B(1).toVar(), i = Y(e).sample(t.xy);
	e.isArrayTexture && (i = i.depth(n)), i = i.rg;
	let a = jl(t.z, i.x);
	return vs(a.notEqual(B(1)), () => {
		let e = t.z.sub(i.x), n = Al(0, i.y.mul(i.y)), o = n.div(n.add(e.mul(e)));
		o = Gl(Cc(o, .3).div(.95 - .3)), r.assign(Gl(Al(a, o)));
	}), r;
}), $v = /*@__PURE__*/ z(([e, t, n]) => {
	let r = Od.sub(e).length();
	return r = r.sub(t).div(n.sub(t)), r = r.saturate(), r;
}), ey = (e) => {
	let t = e.shadow.camera, n = af("near", "float", t).setGroup(G), r = af("far", "float", t).setGroup(G);
	return $v(_d(e), n, r);
}, ty = (e) => {
	let t = Jv.get(e);
	if (t === void 0) {
		let n = e.isPointLight ? ey(e) : null;
		t = new lm(), t.colorNode = U(0, 0, 0, 1), t.depthNode = n, t.isShadowPassMaterial = !0, t.name = "ShadowMaterial", t.fog = !1, Jv.set(e, t);
	}
	return t;
}, ny = /*@__PURE__*/ new r_(), ry = [], iy = (e, t, n, r) => {
	ry[0] = e, ry[1] = t;
	let i = ny.get(ry);
	return (i === void 0 || i.shadowType !== n || i.useVelocity !== r) && (i = (i, a, o, s, c, l, ...u) => {
		(i.castShadow === !0 || i.receiveShadow && n === 3) && (r && (so(i).useVelocity = !0), i.onBeforeShadow(e, i, o, t.camera, s, a.overrideMaterial, l), e.renderObject(i, a, o, s, c, l, ...u), i.onAfterShadow(e, i, o, t.camera, s, a.overrideMaterial, l));
	}, i.shadowType = n, i.useVelocity = r, ny.set(ry, i)), ry[0] = null, ry[1] = null, i;
}, ay = /*@__PURE__*/ z(({ samples: e, radius: t, size: n, shadowPass: r, depthLayer: i }) => {
	let a = B(0).toVar("meanVertical"), o = B(0).toVar("squareMeanVertical"), s = e.lessThanEqual(B(1)).select(B(0), B(2).div(e.sub(1))), c = e.lessThanEqual(B(1)).select(B(0), B(-1));
	return kp({
		start: xs(0),
		end: xs(e),
		type: "int",
		condition: "<"
	}, ({ i: e }) => {
		let l = c.add(B(e).mul(s)), u = r.sample(Sc(od.xy, V(0, l).mul(t)).div(n));
		r.value.isArrayTexture && (u = u.depth(i)), u = u.x, a.addAssign(u), o.addAssign(u.mul(u));
	}), a.divAssign(e), o.divAssign(e), V(a, nl(o.sub(a.mul(a))));
}), oy = /*@__PURE__*/ z(({ samples: e, radius: t, size: n, shadowPass: r, depthLayer: i }) => {
	let a = B(0).toVar("meanHorizontal"), o = B(0).toVar("squareMeanHorizontal"), s = e.lessThanEqual(B(1)).select(B(0), B(2).div(e.sub(1))), c = e.lessThanEqual(B(1)).select(B(0), B(-1));
	return kp({
		start: xs(0),
		end: xs(e),
		type: "int",
		condition: "<"
	}, ({ i: e }) => {
		let l = c.add(B(e).mul(s)), u = r.sample(Sc(od.xy, V(l, 0).mul(t)).div(n));
		r.value.isArrayTexture && (u = u.depth(i)), a.addAssign(u.x), o.addAssign(Sc(u.y.mul(u.y), u.x.mul(u.x)));
	}), a.divAssign(e), o.divAssign(e), V(a, nl(o.sub(a.mul(a))));
}), sy = [
	Yv,
	Xv,
	Zv,
	Qv
], cy, ly = /*@__PURE__*/ new q_(), uy = class extends Rv {
	static get type() {
		return "ShadowNode";
	}
	constructor(e, t = null) {
		super(e), this.shadow = t || e.shadow, this.shadowMap = null, this.vsmShadowMapVertical = null, this.vsmShadowMapHorizontal = null, this.vsmMaterialVertical = null, this.vsmMaterialHorizontal = null, this._node = null, this._cameraFrameId = /* @__PURE__ */ new WeakMap(), this.isShadowNode = !0, this.depthLayer = 0;
	}
	setupShadowFilter(e, { filterFn: t, depthTexture: n, shadowCoord: r, shadow: i, depthLayer: a }) {
		let o = r.x.greaterThanEqual(0).and(r.x.lessThanEqual(1)).and(r.y.greaterThanEqual(0)).and(r.y.lessThanEqual(1)).and(r.z.lessThanEqual(1)), s = t({
			depthTexture: n,
			shadowCoord: r,
			shadow: i,
			depthLayer: a
		});
		return o.select(s, B(1));
	}
	setupShadowCoord(e, t) {
		let { shadow: n } = this, { renderer: r } = e, i = af("bias", "float", n).setGroup(G), a = t, o;
		if (n.camera.isOrthographicCamera || r.logarithmicDepthBuffer !== !0) a = a.xyz.div(a.w), o = a.z, r.coordinateSystem === 2001 && (o = o.mul(2).sub(1));
		else {
			let e = a.w;
			a = a.xy.div(e);
			let t = af("near", "float", n.camera).setGroup(G), r = af("far", "float", n.camera).setGroup(G);
			o = Yp(e.negate(), t, r);
		}
		return a = H(a.x, a.y.oneMinus(), o.add(i)), a;
	}
	getShadowFilterFn(e) {
		return sy[e];
	}
	setupRenderTarget(e, t) {
		let n = new Ii(e.mapSize.width, e.mapSize.height);
		n.name = "ShadowDepthTexture", n.compareFunction = 513;
		let r = t.createRenderTarget(e.mapSize.width, e.mapSize.height);
		return r.texture.name = "ShadowMap", r.texture.type = e.mapType, r.depthTexture = n, {
			shadowMap: r,
			depthTexture: n
		};
	}
	setupShadow(e) {
		let { renderer: t } = e, { light: n, shadow: r } = this, i = t.shadowMap.type, { depthTexture: a, shadowMap: o } = this.setupRenderTarget(r, e);
		if (r.camera.updateProjectionMatrix(), i === 3 && r.isPointLightShadow !== !0) {
			a.compareFunction = null, o.depth > 1 ? (o._vsmShadowMapVertical || (o._vsmShadowMapVertical = e.createRenderTarget(r.mapSize.width, r.mapSize.height, {
				format: C,
				type: p,
				depth: o.depth,
				depthBuffer: !1
			}), o._vsmShadowMapVertical.texture.name = "VSMVertical"), this.vsmShadowMapVertical = o._vsmShadowMapVertical, o._vsmShadowMapHorizontal || (o._vsmShadowMapHorizontal = e.createRenderTarget(r.mapSize.width, r.mapSize.height, {
				format: C,
				type: p,
				depth: o.depth,
				depthBuffer: !1
			}), o._vsmShadowMapHorizontal.texture.name = "VSMHorizontal"), this.vsmShadowMapHorizontal = o._vsmShadowMapHorizontal) : (this.vsmShadowMapVertical = e.createRenderTarget(r.mapSize.width, r.mapSize.height, {
				format: C,
				type: p,
				depthBuffer: !1
			}), this.vsmShadowMapHorizontal = e.createRenderTarget(r.mapSize.width, r.mapSize.height, {
				format: C,
				type: p,
				depthBuffer: !1
			}));
			let t = Y(a);
			a.isArrayTexture && (t = t.depth(this.depthLayer));
			let n = Y(this.vsmShadowMapVertical.texture);
			a.isArrayTexture && (n = n.depth(this.depthLayer));
			let i = af("blurSamples", "float", r).setGroup(G), s = af("radius", "float", r).setGroup(G), c = af("mapSize", "vec2", r).setGroup(G), l = this.vsmMaterialVertical ||= new lm();
			l.fragmentNode = ay({
				samples: i,
				radius: s,
				size: c,
				shadowPass: t,
				depthLayer: this.depthLayer
			}).context(e.getSharedContext()), l.name = "VSMVertical", l = this.vsmMaterialHorizontal ||= new lm(), l.fragmentNode = oy({
				samples: i,
				radius: s,
				size: c,
				shadowPass: n,
				depthLayer: this.depthLayer
			}).context(e.getSharedContext()), l.name = "VSMHorizontal";
		}
		let s = af("intensity", "float", r).setGroup(G), c = af("normalBias", "float", r).setGroup(G), l = Dv(n).mul(zv.add(Bd.mul(c))), u = this.setupShadowCoord(e, l), d = r.filterNode || this.getShadowFilterFn(t.shadowMap.type) || null;
		if (d === null) throw Error("THREE.WebGPURenderer: Shadow map type not supported yet.");
		let f = i === 3 && r.isPointLightShadow !== !0 ? this.vsmShadowMapHorizontal.texture : a, m = this.setupShadowFilter(e, {
			filterFn: d,
			shadowTexture: o.texture,
			depthTexture: f,
			shadowCoord: u,
			shadow: r,
			depthLayer: this.depthLayer
		}), h = Y(o.texture, u);
		a.isArrayTexture && (h = h.depth(this.depthLayer));
		let g = Wl(1, m.rgb.mix(h, 1), s.mul(h.a)).toVar();
		return this.shadowMap = o, this.shadow.map = o, g;
	}
	setup(e) {
		if (e.renderer.shadowMap.enabled !== !1) return z(() => {
			let t = this._node;
			return this.setupShadowPosition(e), t === null && (this._node = t = this.setupShadow(e)), e.material.shadowNode && console.warn("THREE.NodeMaterial: \".shadowNode\" is deprecated. Use \".castShadowNode\" instead."), e.material.receivedShadowNode && (t = e.material.receivedShadowNode(t)), t;
		})();
	}
	renderShadow(e) {
		let { shadow: t, shadowMap: n, light: r } = this, { renderer: i, scene: a } = e;
		t.updateMatrices(r), n.setSize(t.mapSize.width, t.mapSize.height, n.depth), i.render(a, t.camera);
	}
	updateShadow(e) {
		let { shadowMap: t, light: n, shadow: r } = this, { renderer: i, scene: a, camera: o } = e, s = i.shadowMap.type, c = t.depthTexture.version;
		this._depthVersionCached = c;
		let l = r.camera.layers.mask;
		r.camera.layers.mask & 4294967294 || (r.camera.layers.mask = o.layers.mask);
		let u = i.getRenderObjectFunction(), d = i.getMRT(), f = d ? d.has("velocity") : !1;
		cy = Kv(i, a, cy), a.overrideMaterial = ty(n), i.setRenderObjectFunction(iy(i, r, s, f)), i.setClearColor(0, 0), i.setRenderTarget(t), this.renderShadow(e), i.setRenderObjectFunction(u), s === 3 && r.isPointLightShadow !== !0 && this.vsmPass(i), r.camera.layers.mask = l, qv(i, a, cy);
	}
	vsmPass(e) {
		let { shadow: t } = this, n = this.shadowMap.depth;
		this.vsmShadowMapVertical.setSize(t.mapSize.width, t.mapSize.height, n), this.vsmShadowMapHorizontal.setSize(t.mapSize.width, t.mapSize.height, n), e.setRenderTarget(this.vsmShadowMapVertical), ly.material = this.vsmMaterialVertical, ly.render(e), e.setRenderTarget(this.vsmShadowMapHorizontal), ly.material = this.vsmMaterialHorizontal, ly.render(e);
	}
	dispose() {
		this.shadowMap.dispose(), this.shadowMap = null, this.vsmShadowMapVertical !== null && (this.vsmShadowMapVertical.dispose(), this.vsmShadowMapVertical = null, this.vsmMaterialVertical.dispose(), this.vsmMaterialVertical = null), this.vsmShadowMapHorizontal !== null && (this.vsmShadowMapHorizontal.dispose(), this.vsmShadowMapHorizontal = null, this.vsmMaterialHorizontal.dispose(), this.vsmMaterialHorizontal = null), super.dispose();
	}
	updateBefore(e) {
		let { shadow: t } = this, n = t.needsUpdate || t.autoUpdate;
		n && (this._cameraFrameId[e.camera] === e.frameId && (n = !1), this._cameraFrameId[e.camera] = e.frameId), n && (this.updateShadow(e), this.shadowMap.depthTexture.version === this._depthVersionCached && (t.needsUpdate = !1));
	}
}, dy = (e, t) => F(new uy(e, t)), fy = /*@__PURE__*/ new j(), py = /*@__PURE__*/ z(([e, t]) => {
	let n = e.toVar(), r = ml(n), i = wc(1, Al(r.x, Al(r.y, r.z)));
	r.mulAssign(i), n.mulAssign(i.mul(t.mul(2).oneMinus()));
	let a = V(n.xy).toVar(), o = t.mul(1.5).oneMinus();
	return vs(r.z.greaterThanEqual(o), () => {
		vs(n.z.greaterThan(0), () => {
			a.x.assign(Cc(4, n.x));
		});
	}).ElseIf(r.x.greaterThanEqual(o), () => {
		let e = hl(n.x);
		a.x.assign(n.z.mul(e).add(e.mul(2)));
	}).ElseIf(r.y.greaterThanEqual(o), () => {
		let e = hl(n.y);
		a.x.assign(n.x.add(e.mul(2)).add(2)), a.y.assign(n.z.mul(e).sub(2));
	}), V(.125, .25).mul(a).add(V(.375, .75)).flipY();
}).setLayout({
	name: "cubeToUV",
	type: "vec2",
	inputs: [{
		name: "pos",
		type: "vec3"
	}, {
		name: "texelSizeY",
		type: "float"
	}]
}), my = /*@__PURE__*/ z(({ depthTexture: e, bd3D: t, dp: n, texelSize: r }) => Y(e, py(t, r.y)).compare(n)), hy = /*@__PURE__*/ z(({ depthTexture: e, bd3D: t, dp: n, texelSize: r, shadow: i }) => {
	let a = af("radius", "float", i).setGroup(G), o = V(-1, 1).mul(a).mul(r.y);
	return Y(e, py(t.add(o.xyy), r.y)).compare(n).add(Y(e, py(t.add(o.yyy), r.y)).compare(n)).add(Y(e, py(t.add(o.xyx), r.y)).compare(n)).add(Y(e, py(t.add(o.yyx), r.y)).compare(n)).add(Y(e, py(t, r.y)).compare(n)).add(Y(e, py(t.add(o.xxy), r.y)).compare(n)).add(Y(e, py(t.add(o.yxy), r.y)).compare(n)).add(Y(e, py(t.add(o.xxx), r.y)).compare(n)).add(Y(e, py(t.add(o.yxx), r.y)).compare(n)).mul(1 / 9);
}), gy = /*@__PURE__*/ z(({ filterFn: e, depthTexture: t, shadowCoord: n, shadow: r }) => {
	let i = n.xyz.toVar(), a = i.length(), o = K("float").setGroup(G).onRenderUpdate(() => r.camera.near), s = K("float").setGroup(G).onRenderUpdate(() => r.camera.far), c = af("bias", "float", r).setGroup(G), l = K(r.mapSize).setGroup(G), u = B(1).toVar();
	return vs(a.sub(s).lessThanEqual(0).and(a.sub(o).greaterThanEqual(0)), () => {
		let n = a.sub(o).div(s.sub(o)).toVar();
		n.addAssign(c);
		let d = i.normalize(), f = V(1).div(l.mul(V(4, 2)));
		u.assign(e({
			depthTexture: t,
			bd3D: d,
			dp: n,
			texelSize: f,
			shadow: r
		}));
	}), u;
}), _y = /*@__PURE__*/ new A(), vy = /*@__PURE__*/ new D(), yy = /*@__PURE__*/ new D(), by = class extends uy {
	static get type() {
		return "PointShadowNode";
	}
	constructor(e, t = null) {
		super(e, t);
	}
	getShadowFilterFn(e) {
		return e === 0 ? my : hy;
	}
	setupShadowCoord(e, t) {
		return t;
	}
	setupShadowFilter(e, { filterFn: t, shadowTexture: n, depthTexture: r, shadowCoord: i, shadow: a }) {
		return gy({
			filterFn: t,
			shadowTexture: n,
			depthTexture: r,
			shadowCoord: i,
			shadow: a
		});
	}
	renderShadow(e) {
		let { shadow: t, shadowMap: n, light: r } = this, { renderer: i, scene: a } = e, o = t.getFrameExtents();
		yy.copy(t.mapSize), yy.multiply(o), n.setSize(yy.width, yy.height), vy.copy(t.mapSize);
		let s = i.autoClear, c = i.getClearColor(fy), l = i.getClearAlpha();
		i.autoClear = !1, i.setClearColor(t.clearColor, t.clearAlpha), i.clear();
		let u = t.getViewportCount();
		for (let e = 0; e < u; e++) {
			let o = t.getViewport(e), s = vy.x * o.x, c = yy.y - vy.y - vy.y * o.y;
			_y.set(s, c, vy.x * o.z, vy.y * o.w), n.viewport.copy(_y), t.updateMatrices(r, e), i.render(a, t.camera);
		}
		i.autoClear = s, i.setClearColor(c, l);
	}
}, xy = (e, t) => F(new by(e, t)), Sy = class extends Ip {
	static get type() {
		return "AnalyticLightNode";
	}
	constructor(e = null) {
		super(), this.light = e, this.color = new j(), this.colorNode = e && e.colorNode || K(this.color).setGroup(G), this.baseColorNode = null, this.shadowNode = null, this.shadowColorNode = null, this.isAnalyticLightNode = !0, this.updateType = M.FRAME;
	}
	getHash() {
		return this.light.uuid;
	}
	getLightVector(e) {
		return jv(this.light).sub(e.context.positionView || Ad);
	}
	setupDirect() {}
	setupDirectRectArea() {}
	setupShadowNode() {
		return dy(this.light);
	}
	setupShadow(e) {
		let { renderer: t } = e;
		if (t.shadowMap.enabled === !1) return;
		let n = this.shadowColorNode;
		if (n === null) {
			let e = this.light.shadow.shadowNode, t;
			t = e === void 0 ? this.setupShadowNode() : F(e), this.shadowNode = t, this.shadowColorNode = n = this.colorNode.mul(t), this.baseColorNode = this.colorNode;
		}
		this.colorNode = n;
	}
	setup(e) {
		this.colorNode = this.baseColorNode || this.colorNode, this.light.castShadow ? e.object.receiveShadow && this.setupShadow(e) : this.shadowNode !== null && (this.shadowNode.dispose(), this.shadowNode = null, this.shadowColorNode = null);
		let t = this.setupDirect(e), n = this.setupDirectRectArea(e);
		t && e.lightsNode.setupDirectLight(e, this, t), n && e.lightsNode.setupDirectRectAreaLight(e, this, n);
	}
	update() {
		let { light: e } = this;
		this.color.copy(e.color).multiplyScalar(e.intensity);
	}
}, Cy = /*@__PURE__*/ z(({ lightDistance: e, cutoffDistance: t, decayExponent: n }) => {
	let r = e.pow(n).max(.01).reciprocal();
	return t.greaterThan(0).select(r.mul(e.div(t).pow4().oneMinus().clamp().pow2()), r);
}), wy = ({ color: e, lightVector: t, cutoffDistance: n, decayExponent: r }) => {
	let i = t.normalize(), a = Cy({
		lightDistance: t.length(),
		cutoffDistance: n,
		decayExponent: r
	});
	return {
		lightDirection: i,
		lightColor: e.mul(a)
	};
}, Ty = class extends Sy {
	static get type() {
		return "PointLightNode";
	}
	constructor(e = null) {
		super(e), this.cutoffDistanceNode = K(0).setGroup(G), this.decayExponentNode = K(2).setGroup(G);
	}
	update(e) {
		let { light: t } = this;
		super.update(e), this.cutoffDistanceNode.value = t.distance, this.decayExponentNode.value = t.decay;
	}
	setupShadowNode() {
		return xy(this.light);
	}
	setupDirect(e) {
		return wy({
			color: this.colorNode,
			lightVector: this.getLightVector(e),
			cutoffDistance: this.cutoffDistanceNode,
			decayExponent: this.decayExponentNode
		});
	}
};
z(([e = Vu()], { renderer: t, material: n }) => {
	let r = Ul(e.mul(2).sub(1)), i;
	if (n.alphaToCoverage && t.samples > 1) {
		let e = B(r.fwidth()).toVar();
		i = Jl(e.oneMinus(), e.add(1), r).oneMinus();
	} else i = Zl(r.greaterThan(1), 0, 1);
	return i;
});
var Ey = /*@__PURE__*/ z(([e, t]) => {
	let n = e.x, r = e.y, i = e.z, a = t.element(0).mul(.886227);
	return a = a.add(t.element(1).mul(1.023328).mul(r)), a = a.add(t.element(2).mul(1.023328).mul(i)), a = a.add(t.element(3).mul(1.023328).mul(n)), a = a.add(t.element(4).mul(.858086).mul(n).mul(r)), a = a.add(t.element(5).mul(.858086).mul(r).mul(i)), a = a.add(t.element(6).mul(i.mul(i).mul(.743125).sub(.247708))), a = a.add(t.element(7).mul(.858086).mul(n).mul(i)), a = a.add(t.element(8).mul(.429043).mul(q(n, n).sub(q(r, r)))), a;
}), Dy = /*@__PURE__*/ new V_(), Oy = class extends l_ {
	constructor(e, t) {
		super(), this.renderer = e, this.nodes = t;
	}
	update(e, t, n) {
		let r = this.renderer, i = this.nodes.getBackgroundNode(e) || e.background, a = !1;
		if (i === null) r._clearColor.getRGB(Dy), Dy.a = r._clearColor.a;
		else if (i.isColor === !0) i.getRGB(Dy), Dy.a = 1, a = !0;
		else if (i.isNode === !0) {
			let n = this.get(e), a = i;
			Dy.copy(r._clearColor);
			let o = n.backgroundMesh;
			if (o === void 0) {
				let e = $l(U(a).mul($_), {
					getUV: () => ev.mul(Rd),
					getTextureLevel: () => Q_
				}), t = _p;
				t = t.setZ(t.w);
				let r = new lm();
				r.name = "Background.material", r.side = 1, r.depthTest = !1, r.depthWrite = !1, r.allowOverride = !1, r.fog = !1, r.lights = !1, r.vertexNode = t, r.colorNode = e, n.backgroundMeshNode = e, n.backgroundMesh = o = new zr(new Bi(1, 32, 32), r), o.frustumCulled = !1, o.name = "Background.mesh", o.onBeforeRender = function(e, t, n) {
					this.matrixWorld.copyPosition(n.matrixWorld);
				};
				function s() {
					i.removeEventListener("dispose", s), o.material.dispose(), o.geometry.dispose();
				}
				i.addEventListener("dispose", s);
			}
			let s = a.getCacheKey();
			n.backgroundCacheKey !== s && (n.backgroundMeshNode.node = U(a).mul($_), n.backgroundMeshNode.needsUpdate = !0, o.material.needsUpdate = !0, n.backgroundCacheKey = s), t.unshift(o, o.geometry, o.material, 0, 0, null, null);
		} else console.error("THREE.Renderer: Unsupported background configuration.", i);
		let o = r.xr.getEnvironmentBlendMode();
		if (o === "additive" ? Dy.set(0, 0, 0, 1) : o === "alpha-blend" && Dy.set(0, 0, 0, 0), r.autoClear === !0 || a === !0) {
			let e = n.clearColorValue;
			e.r = Dy.r, e.g = Dy.g, e.b = Dy.b, e.a = Dy.a, (r.backend.isWebGLBackend === !0 || r.alpha === !0) && (e.r *= e.a, e.g *= e.a, e.b *= e.a), n.depthClearValue = r._clearDepth, n.stencilClearValue = r._clearStencil, n.clearColor = r.autoClearColor === !0, n.clearDepth = r.autoClearDepth === !0, n.clearStencil = r.autoClearStencil === !0;
		} else n.clearColor = !1, n.clearDepth = !1, n.clearStencil = !1;
	}
}, ky = 0, Ay = class {
	constructor(e = "", t = [], n = 0, r = []) {
		this.name = e, this.bindings = t, this.index = n, this.bindingsReference = r, this.id = ky++;
	}
}, jy = class {
	constructor(e, t, n, r, i, a, o, s, c, l = []) {
		this.vertexShader = e, this.fragmentShader = t, this.computeShader = n, this.transforms = l, this.nodeAttributes = r, this.bindings = i, this.updateNodes = a, this.updateBeforeNodes = o, this.updateAfterNodes = s, this.observer = c, this.usedTimes = 0;
	}
	createBindings() {
		let e = [];
		for (let t of this.bindings) if (t.bindings[0].groupNode.shared !== !0) {
			let n = new Ay(t.name, [], t.index, t.bindingsReference);
			e.push(n);
			for (let e of t.bindings) n.bindings.push(e.clone());
		} else e.push(t);
		return e;
	}
}, My = class {
	constructor(e, t, n = null) {
		this.isNodeAttribute = !0, this.name = e, this.type = t, this.node = n;
	}
}, Ny = class {
	constructor(e, t, n) {
		this.isNodeUniform = !0, this.name = e, this.type = t, this.node = n;
	}
	get value() {
		return this.node.value;
	}
	set value(e) {
		this.node.value = e;
	}
	get id() {
		return this.node.id;
	}
	get groupNode() {
		return this.node.groupNode;
	}
}, Py = class {
	constructor(e, t, n = !1, r = null) {
		this.isNodeVar = !0, this.name = e, this.type = t, this.readOnly = n, this.count = r;
	}
}, Fy = class extends Py {
	constructor(e, t, n = null, r = null) {
		super(e, t), this.needsInterpolation = !1, this.isNodeVarying = !0, this.interpolationType = n, this.interpolationSampling = r;
	}
}, Iy = class {
	constructor(e, t, n = "") {
		this.name = e, this.type = t, this.code = n, Object.defineProperty(this, "isNodeCode", { value: !0 });
	}
}, Ly = 0, Ry = class {
	constructor(e = null) {
		this.id = Ly++, this.nodesData = /* @__PURE__ */ new WeakMap(), this.parent = e;
	}
	getData(e) {
		let t = this.nodesData.get(e);
		return t === void 0 && this.parent !== null && (t = this.parent.getData(e)), t;
	}
	setData(e, t) {
		this.nodesData.set(e, t);
	}
}, zy = class {
	constructor(e, t) {
		this.name = e, this.members = t, this.output = !1;
	}
}, By = class {
	constructor(e, t) {
		this.name = e, this.value = t, this.boundary = 0, this.itemSize = 0, this.offset = 0;
	}
	setValue(e) {
		this.value = e;
	}
	getValue() {
		return this.value;
	}
}, Vy = class extends By {
	constructor(e, t = 0) {
		super(e, t), this.isNumberUniform = !0, this.boundary = 4, this.itemSize = 1;
	}
}, Hy = class extends By {
	constructor(e, t = new D()) {
		super(e, t), this.isVector2Uniform = !0, this.boundary = 8, this.itemSize = 2;
	}
}, Uy = class extends By {
	constructor(e, t = new O()) {
		super(e, t), this.isVector3Uniform = !0, this.boundary = 16, this.itemSize = 3;
	}
}, Wy = class extends By {
	constructor(e, t = new A()) {
		super(e, t), this.isVector4Uniform = !0, this.boundary = 16, this.itemSize = 4;
	}
}, Gy = class extends By {
	constructor(e, t = new j()) {
		super(e, t), this.isColorUniform = !0, this.boundary = 16, this.itemSize = 3;
	}
}, Ky = class extends By {
	constructor(e, t = new Wa()) {
		super(e, t), this.isMatrix2Uniform = !0, this.boundary = 8, this.itemSize = 4;
	}
}, qy = class extends By {
	constructor(e, t = new ht()) {
		super(e, t), this.isMatrix3Uniform = !0, this.boundary = 48, this.itemSize = 12;
	}
}, Jy = class extends By {
	constructor(e, t = new fn()) {
		super(e, t), this.isMatrix4Uniform = !0, this.boundary = 64, this.itemSize = 16;
	}
}, Yy = class extends Vy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, Xy = class extends Hy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, Zy = class extends Uy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, Qy = class extends Wy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, $y = class extends Gy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, eb = class extends Ky {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, tb = class extends qy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, nb = class extends Jy {
	constructor(e) {
		super(e.name, e.value), this.nodeUniform = e;
	}
	getValue() {
		return this.nodeUniform.value;
	}
	getType() {
		return this.nodeUniform.type;
	}
}, rb = /* @__PURE__ */ new WeakMap(), ib = /* @__PURE__ */ new Map([
	[Int8Array, "int"],
	[Int16Array, "int"],
	[Int32Array, "int"],
	[Uint8Array, "uint"],
	[Uint16Array, "uint"],
	[Uint32Array, "uint"],
	[Float32Array, "float"]
]), ab = (e) => /e/g.test(e) ? String(e).replace(/\+/g, "") : (e = Number(e), e + (e % 1 ? "" : ".0")), ob = class {
	constructor(e, t, n) {
		this.object = e, this.material = e && e.material || null, this.geometry = e && e.geometry || null, this.renderer = t, this.parser = n, this.scene = null, this.camera = null, this.nodes = [], this.sequentialNodes = [], this.updateNodes = [], this.updateBeforeNodes = [], this.updateAfterNodes = [], this.hashNodes = {}, this.observer = null, this.lightsNode = null, this.environmentNode = null, this.fogNode = null, this.clippingContext = null, this.vertexShader = null, this.fragmentShader = null, this.computeShader = null, this.flowNodes = {
			vertex: [],
			fragment: [],
			compute: []
		}, this.flowCode = {
			vertex: "",
			fragment: "",
			compute: ""
		}, this.uniforms = {
			vertex: [],
			fragment: [],
			compute: [],
			index: 0
		}, this.structs = {
			vertex: [],
			fragment: [],
			compute: [],
			index: 0
		}, this.types = {
			vertex: [],
			fragment: [],
			compute: [],
			index: 0
		}, this.bindings = {
			vertex: {},
			fragment: {},
			compute: {}
		}, this.bindingsIndexes = {}, this.bindGroups = null, this.attributes = [], this.bufferAttributes = [], this.varyings = [], this.codes = {}, this.vars = {}, this.declarations = {}, this.flow = { code: "" }, this.chaining = [], this.stack = U_(), this.stacks = [], this.tab = "	", this.currentFunctionNode = null, this.context = { material: this.material }, this.cache = new Ry(), this.globalCache = this.cache, this.flowsData = /* @__PURE__ */ new WeakMap(), this.shaderStage = null, this.buildStage = null, this.subBuildLayers = [], this.currentStack = null, this.subBuildFn = null;
	}
	getBindGroupsCache() {
		let e = rb.get(this.renderer);
		return e === void 0 && (e = new r_(), rb.set(this.renderer, e)), e;
	}
	createRenderTarget(e, t, n) {
		return new Ft(e, t, n);
	}
	createCubeRenderTarget(e, t) {
		return new vm(e, t);
	}
	includes(e) {
		return this.nodes.includes(e);
	}
	getOutputStructName() {}
	_getBindGroup(e, t) {
		let n = this.getBindGroupsCache(), r = [], i = !0;
		for (let e of t) r.push(e), i &&= e.groupNode.shared !== !0;
		let a;
		return i ? (a = n.get(r), a === void 0 && (a = new Ay(e, r, this.bindingsIndexes[e].group, r), n.set(r, a))) : a = new Ay(e, r, this.bindingsIndexes[e].group, r), a;
	}
	getBindGroupArray(e, t) {
		let n = this.bindings[t], r = n[e];
		return r === void 0 && (this.bindingsIndexes[e] === void 0 && (this.bindingsIndexes[e] = {
			binding: 0,
			group: Object.keys(this.bindingsIndexes).length
		}), n[e] = r = []), r;
	}
	getBindings() {
		let e = this.bindGroups;
		if (e === null) {
			let t = {}, n = this.bindings;
			for (let e of ho) for (let r in n[e]) {
				let i = n[e][r];
				(t[r] || (t[r] = [])).push(...i);
			}
			e = [];
			for (let n in t) {
				let r = t[n], i = this._getBindGroup(n, r);
				e.push(i);
			}
			this.bindGroups = e;
		}
		return e;
	}
	sortBindingGroups() {
		let e = this.getBindings();
		e.sort((e, t) => e.bindings[0].groupNode.order - t.bindings[0].groupNode.order);
		for (let t = 0; t < e.length; t++) {
			let n = e[t];
			this.bindingsIndexes[n.name].group = t, n.index = t;
		}
	}
	setHashNode(e, t) {
		this.hashNodes[t] = e;
	}
	addNode(e) {
		this.nodes.includes(e) === !1 && (this.nodes.push(e), this.setHashNode(e, e.getHash(this)));
	}
	addSequentialNode(e) {
		this.sequentialNodes.includes(e) === !1 && this.sequentialNodes.push(e);
	}
	buildUpdateNodes() {
		for (let e of this.nodes) e.getUpdateType() !== M.NONE && this.updateNodes.push(e);
		for (let e of this.sequentialNodes) {
			let t = e.getUpdateBeforeType(), n = e.getUpdateAfterType();
			t !== M.NONE && this.updateBeforeNodes.push(e), n !== M.NONE && this.updateAfterNodes.push(e);
		}
	}
	get currentNode() {
		return this.chaining[this.chaining.length - 1];
	}
	isFilteredTexture(e) {
		return e.magFilter === 1006 || e.magFilter === 1007 || e.magFilter === 1005 || e.magFilter === 1008 || e.minFilter === 1006 || e.minFilter === 1007 || e.minFilter === 1005 || e.minFilter === 1008;
	}
	addChain(e) {
		this.chaining.push(e);
	}
	removeChain(e) {
		if (this.chaining.pop() !== e) throw Error("NodeBuilder: Invalid node chaining!");
	}
	getMethod(e) {
		return e;
	}
	getTernary() {
		return null;
	}
	getNodeFromHash(e) {
		return this.hashNodes[e];
	}
	addFlow(e, t) {
		return this.flowNodes[e].push(t), t;
	}
	setContext(e) {
		this.context = e;
	}
	getContext() {
		return this.context;
	}
	getSharedContext() {
		return { ...this.context }, this.context;
	}
	setCache(e) {
		this.cache = e;
	}
	getCache() {
		return this.cache;
	}
	getCacheFromNode(e, t = !0) {
		let n = this.getDataFromNode(e);
		return n.cache === void 0 && (n.cache = new Ry(t ? this.getCache() : null)), n.cache;
	}
	isAvailable() {
		return !1;
	}
	getVertexIndex() {
		console.warn("Abstract function.");
	}
	getInstanceIndex() {
		console.warn("Abstract function.");
	}
	getDrawIndex() {
		console.warn("Abstract function.");
	}
	getFrontFacing() {
		console.warn("Abstract function.");
	}
	getFragCoord() {
		console.warn("Abstract function.");
	}
	isFlipY() {
		return !1;
	}
	increaseUsage(e) {
		let t = this.getDataFromNode(e);
		return t.usageCount = t.usageCount === void 0 ? 1 : t.usageCount + 1, t.usageCount;
	}
	generateTexture() {
		console.warn("Abstract function.");
	}
	generateTextureLod() {
		console.warn("Abstract function.");
	}
	generateArrayDeclaration(e, t) {
		return this.getType(e) + "[ " + t + " ]";
	}
	generateArray(e, t, n = null) {
		let r = this.generateArrayDeclaration(e, t) + "( ";
		for (let i = 0; i < t; i++) {
			let a = n ? n[i] : null;
			r += a === null ? this.generateConst(e) : a.build(this, e), i < t - 1 && (r += ", ");
		}
		return r += " )", r;
	}
	generateStruct(e, t, n = null) {
		let r = [];
		for (let e of t) {
			let { name: t, type: i } = e;
			n && n[t] && n[t].isNode ? r.push(n[t].build(this, i)) : r.push(this.generateConst(i));
		}
		return e + "( " + r.join(", ") + " )";
	}
	generateConst(e, t = null) {
		if (t === null && (e === "float" || e === "int" || e === "uint" ? t = 0 : e === "bool" ? t = !1 : e === "color" ? t = new j() : e === "vec2" ? t = new D() : e === "vec3" ? t = new O() : e === "vec4" && (t = new A())), e === "float") return ab(t);
		if (e === "int") return `${Math.round(t)}`;
		if (e === "uint") return t >= 0 ? `${Math.round(t)}u` : "0u";
		if (e === "bool") return t ? "true" : "false";
		if (e === "color") return `${this.getType("vec3")}( ${ab(t.r)}, ${ab(t.g)}, ${ab(t.b)} )`;
		let n = this.getTypeLength(e), r = this.getComponentType(e), i = (e) => this.generateConst(r, e);
		if (n === 2) return `${this.getType(e)}( ${i(t.x)}, ${i(t.y)} )`;
		if (n === 3) return `${this.getType(e)}( ${i(t.x)}, ${i(t.y)}, ${i(t.z)} )`;
		if (n === 4 && e !== "mat2") return `${this.getType(e)}( ${i(t.x)}, ${i(t.y)}, ${i(t.z)}, ${i(t.w)} )`;
		if (n >= 4 && t && (t.isMatrix2 || t.isMatrix3 || t.isMatrix4)) return `${this.getType(e)}( ${t.elements.map(i).join(", ")} )`;
		if (n > 4) return `${this.getType(e)}()`;
		throw Error(`NodeBuilder: Type '${e}' not found in generate constant attempt.`);
	}
	getType(e) {
		return e === "color" ? "vec3" : e;
	}
	hasGeometryAttribute(e) {
		return this.geometry && this.geometry.getAttribute(e) !== void 0;
	}
	getAttribute(e, t) {
		let n = this.attributes;
		for (let t of n) if (t.name === e) return t;
		let r = new My(e, t);
		return this.registerDeclaration(r), n.push(r), r;
	}
	getPropertyName(e) {
		return e.name;
	}
	isVector(e) {
		return /vec\d/.test(e);
	}
	isMatrix(e) {
		return /mat\d/.test(e);
	}
	isReference(e) {
		return e === "void" || e === "property" || e === "sampler" || e === "samplerComparison" || e === "texture" || e === "cubeTexture" || e === "storageTexture" || e === "depthTexture" || e === "texture3D";
	}
	needsToWorkingColorSpace() {
		return !1;
	}
	getComponentTypeFromTexture(e) {
		let t = e.type;
		if (e.isDataTexture) {
			if (t === 1013) return "int";
			if (t === 1014) return "uint";
		}
		return "float";
	}
	getElementType(e) {
		return e === "mat2" ? "vec2" : e === "mat3" ? "vec3" : e === "mat4" ? "vec4" : this.getComponentType(e);
	}
	getComponentType(e) {
		if (e = this.getVectorType(e), e === "float" || e === "bool" || e === "int" || e === "uint") return e;
		let t = /(b|i|u|)(vec|mat)([2-4])/.exec(e);
		return t === null ? null : t[1] === "b" ? "bool" : t[1] === "i" ? "int" : t[1] === "u" ? "uint" : "float";
	}
	getVectorType(e) {
		return e === "color" ? "vec3" : e === "texture" || e === "cubeTexture" || e === "storageTexture" || e === "texture3D" ? "vec4" : e;
	}
	getTypeFromLength(e, t = "float") {
		if (e === 1) return t;
		let n = io(e), r = t === "float" ? "" : t[0];
		return /mat2/.test(t) === !0 && (n = n.replace("vec", "mat")), r + n;
	}
	getTypeFromArray(e) {
		return ib.get(e.constructor);
	}
	isInteger(e) {
		return /int|uint|(i|u)vec/.test(e);
	}
	getTypeFromAttribute(e) {
		let t = e;
		e.isInterleavedBufferAttribute && (t = e.data);
		let n = t.array, r = e.itemSize, i = e.normalized, a;
		return !(e instanceof vr) && i !== !0 && (a = this.getTypeFromArray(n)), this.getTypeFromLength(r, a);
	}
	getTypeLength(e) {
		let t = this.getVectorType(e), n = /vec([2-4])/.exec(t);
		return n === null ? t === "float" || t === "bool" || t === "int" || t === "uint" ? 1 : /mat2/.test(e) === !0 ? 4 : /mat3/.test(e) === !0 ? 9 : /mat4/.test(e) === !0 ? 16 : 0 : Number(n[1]);
	}
	getVectorFromMatrix(e) {
		return e.replace("mat", "vec");
	}
	changeComponentType(e, t) {
		return this.getTypeFromLength(this.getTypeLength(e), t);
	}
	getIntegerType(e) {
		let t = this.getComponentType(e);
		return t === "int" || t === "uint" ? e : this.changeComponentType(e, "int");
	}
	addStack() {
		this.stack = U_(this.stack);
		let e = _s();
		return this.stacks.push(e), gs(this.stack), this.stack;
	}
	removeStack() {
		let e = this.stack;
		return this.stack = e.parent, gs(this.stacks.pop()), e;
	}
	getDataFromNode(e, t = this.shaderStage, n = null) {
		n = n === null ? e.isGlobal(this) ? this.globalCache : this.cache : n;
		let r = n.getData(e);
		r === void 0 && (r = {}, n.setData(e, r)), r[t] === void 0 && (r[t] = {});
		let i = r[t], a = r.any ? r.any.subBuilds : null, o = this.getClosestSubBuild(a);
		return o && (i.subBuildsCache === void 0 && (i.subBuildsCache = {}), i = i.subBuildsCache[o] || (i.subBuildsCache[o] = {}), i.subBuilds = a), i;
	}
	getNodeProperties(e, t = "any") {
		let n = this.getDataFromNode(e, t);
		return n.properties ||= { outputNode: null };
	}
	getBufferAttributeFromNode(e, t) {
		let n = this.getDataFromNode(e), r = n.bufferAttribute;
		return r === void 0 && (r = new My("nodeAttribute" + this.uniforms.index++, t, e), this.bufferAttributes.push(r), n.bufferAttribute = r), r;
	}
	getStructTypeNode(e, t = this.shaderStage) {
		return this.types[t][e] || null;
	}
	getStructTypeFromNode(e, t, n = null, r = this.shaderStage) {
		let i = this.getDataFromNode(e, r, this.globalCache), a = i.structType;
		if (a === void 0) {
			let o = this.structs.index++;
			n === null && (n = "StructType" + o), a = new zy(n, t), this.structs[r].push(a), this.types[r][n] = e, i.structType = a;
		}
		return a;
	}
	getOutputStructTypeFromNode(e, t) {
		let n = this.getStructTypeFromNode(e, t, "OutputType", "fragment");
		return n.output = !0, n;
	}
	getUniformFromNode(e, t, n = this.shaderStage, r = null) {
		let i = this.getDataFromNode(e, n, this.globalCache), a = i.uniform;
		if (a === void 0) {
			let o = this.uniforms.index++;
			a = new Ny(r || "nodeUniform" + o, t, e), this.uniforms[n].push(a), this.registerDeclaration(a), i.uniform = a;
		}
		return a;
	}
	getVarFromNode(e, t = null, n = e.getNodeType(this), r = this.shaderStage, i = !1) {
		let a = this.getDataFromNode(e, r), o = this.getSubBuildProperty("variable", a.subBuilds), s = a[o];
		if (s === void 0) {
			let c = i ? "_const" : "_var", l = this.vars[r] || (this.vars[r] = []), u = this.vars[c] || (this.vars[c] = 0);
			t === null && (t = (i ? "nodeConst" : "nodeVar") + u, this.vars[c]++), o !== "variable" && (t = this.getSubBuildProperty(t, a.subBuilds));
			let d = e.getArrayCount(this);
			s = new Py(t, n, i, d), i || l.push(s), this.registerDeclaration(s), a[o] = s;
		}
		return s;
	}
	isDeterministic(e) {
		if (e.isMathNode) return this.isDeterministic(e.aNode) && (!e.bNode || this.isDeterministic(e.bNode)) && (!e.cNode || this.isDeterministic(e.cNode));
		if (e.isOperatorNode) return this.isDeterministic(e.aNode) && (!e.bNode || this.isDeterministic(e.bNode));
		if (e.isArrayNode) {
			if (e.values !== null) {
				for (let t of e.values) if (!this.isDeterministic(t)) return !1;
			}
			return !0;
		}
		return !!e.isConstNode;
	}
	getVaryingFromNode(e, t = null, n = e.getNodeType(this), r = null, i = null) {
		let a = this.getDataFromNode(e, "any"), o = this.getSubBuildProperty("varying", a.subBuilds), s = a[o];
		if (s === void 0) {
			let e = this.varyings, c = e.length;
			t === null && (t = "nodeVarying" + c), o !== "varying" && (t = this.getSubBuildProperty(t, a.subBuilds)), s = new Fy(t, n, r, i), e.push(s), this.registerDeclaration(s), a[o] = s;
		}
		return s;
	}
	registerDeclaration(e) {
		let t = this.shaderStage, n = this.declarations[t] || (this.declarations[t] = {}), r = this.getPropertyName(e), i = 1, a = r;
		for (; n[a] !== void 0;) a = r + "_" + i++;
		i > 1 && (e.name = a, console.warn(`THREE.TSL: Declaration name '${r}' of '${e.type}' already in use. Renamed to '${a}'.`)), n[a] = e;
	}
	getCodeFromNode(e, t, n = this.shaderStage) {
		let r = this.getDataFromNode(e), i = r.code;
		if (i === void 0) {
			let e = this.codes[n] || (this.codes[n] = []), a = e.length;
			i = new Iy("nodeCode" + a, t), e.push(i), r.code = i;
		}
		return i;
	}
	addFlowCodeHierarchy(e, t) {
		let { flowCodes: n, flowCodeBlock: r } = this.getDataFromNode(e), i = !0, a = t;
		for (; a;) {
			if (r.get(a) === !0) {
				i = !1;
				break;
			}
			a = this.getDataFromNode(a).parentNodeBlock;
		}
		if (i) for (let e of n) this.addLineFlowCode(e);
	}
	addLineFlowCodeBlock(e, t, n) {
		let r = this.getDataFromNode(e), i = r.flowCodes ||= [], a = r.flowCodeBlock ||= /* @__PURE__ */ new WeakMap();
		i.push(t), a.set(n, !0);
	}
	addLineFlowCode(e, t = null) {
		return e === "" || (t !== null && this.context.nodeBlock && this.addLineFlowCodeBlock(t, e, this.context.nodeBlock), e = this.tab + e, /;\s*$/.test(e) || (e += ";\n"), this.flow.code += e), this;
	}
	addFlowCode(e) {
		return this.flow.code += e, this;
	}
	addFlowTab() {
		return this.tab += "	", this;
	}
	removeFlowTab() {
		return this.tab = this.tab.slice(0, -1), this;
	}
	getFlowData(e) {
		return this.flowsData.get(e);
	}
	flowNode(e) {
		let t = e.getNodeType(this), n = this.flowChildNode(e, t);
		return this.flowsData.set(e, n), n;
	}
	addInclude(e) {
		this.currentFunctionNode !== null && this.currentFunctionNode.includes.push(e);
	}
	buildFunctionNode(e) {
		let t = new vv(), n = this.currentFunctionNode;
		return this.currentFunctionNode = t, t.code = this.buildFunctionCode(e), this.currentFunctionNode = n, t;
	}
	flowShaderNode(e) {
		let t = e.layout, n = { [Symbol.iterator]() {
			let e = 0, t = Object.values(this);
			return { next: () => ({
				value: t[e],
				done: e++ >= t.length
			}) };
		} };
		for (let e of t.inputs) n[e.name] = new H_(e.type, e.name);
		e.layout = null;
		let r = e.call(n), i = this.flowStagesNode(r, t.type);
		return e.layout = t, i;
	}
	flowBuildStage(e, t, n = null) {
		let r = this.getBuildStage();
		this.setBuildStage(t);
		let i = e.build(this, n);
		return this.setBuildStage(r), i;
	}
	flowStagesNode(e, t = null) {
		let n = this.flow, r = this.vars, i = this.declarations, a = this.cache, o = this.buildStage, s = this.stack, c = { code: "" };
		this.flow = c, this.vars = {}, this.declarations = {}, this.cache = new Ry(), this.stack = U_();
		for (let n of mo) this.setBuildStage(n), c.result = e.build(this, t);
		return c.vars = this.getVars(this.shaderStage), this.flow = n, this.vars = r, this.declarations = i, this.cache = a, this.stack = s, this.setBuildStage(o), c;
	}
	getFunctionOperator() {
		return null;
	}
	buildFunctionCode() {
		console.warn("Abstract function.");
	}
	flowChildNode(e, t = null) {
		let n = this.flow, r = { code: "" };
		return this.flow = r, r.result = e.build(this, t), this.flow = n, r;
	}
	flowNodeFromShaderStage(e, t, n = null, r = null) {
		let i = this.tab, a = this.cache, o = this.shaderStage, s = this.context;
		this.setShaderStage(e);
		let c = { ...this.context };
		delete c.nodeBlock, this.cache = this.globalCache, this.tab = "	", this.context = c;
		let l = null;
		if (this.buildStage === "generate") {
			let i = this.flowChildNode(t, n);
			r !== null && (i.code += `${this.tab + r} = ${i.result};\n`), this.flowCode[e] = this.flowCode[e] + i.code, l = i;
		} else l = t.build(this);
		return this.setShaderStage(o), this.cache = a, this.tab = i, this.context = s, l;
	}
	getAttributesArray() {
		return this.attributes.concat(this.bufferAttributes);
	}
	getAttributes() {
		console.warn("Abstract function.");
	}
	getVaryings() {
		console.warn("Abstract function.");
	}
	getVar(e, t, n = null) {
		return `${n === null ? this.getType(e) : this.generateArrayDeclaration(e, n)} ${t}`;
	}
	getVars(e) {
		let t = "", n = this.vars[e];
		if (n !== void 0) for (let e of n) t += `${this.getVar(e.type, e.name)}; `;
		return t;
	}
	getUniforms() {
		console.warn("Abstract function.");
	}
	getCodes(e) {
		let t = this.codes[e], n = "";
		if (t !== void 0) for (let e of t) n += e.code + "\n";
		return n;
	}
	getHash() {
		return this.vertexShader + this.fragmentShader + this.computeShader;
	}
	setShaderStage(e) {
		this.shaderStage = e;
	}
	getShaderStage() {
		return this.shaderStage;
	}
	setBuildStage(e) {
		this.buildStage = e;
	}
	getBuildStage() {
		return this.buildStage;
	}
	buildCode() {
		console.warn("Abstract function.");
	}
	get subBuild() {
		return this.subBuildLayers[this.subBuildLayers.length - 1] || null;
	}
	addSubBuild(e) {
		this.subBuildLayers.push(e);
	}
	removeSubBuild() {
		return this.subBuildLayers.pop();
	}
	getClosestSubBuild(e) {
		let t;
		if (t = e && e.isNode ? e.isShaderCallNodeInternal ? e.shaderNode.subBuilds : e.isStackNode ? [e.subBuild] : this.getDataFromNode(e, "any").subBuilds : e instanceof Set ? [...e] : e, !t) return null;
		let n = this.subBuildLayers;
		for (let e = t.length - 1; e >= 0; e--) {
			let r = t[e];
			if (n.includes(r)) return r;
		}
		return null;
	}
	getSubBuildOutput(e) {
		return this.getSubBuildProperty("outputNode", e);
	}
	getSubBuildProperty(e = "", t = null) {
		let n;
		n = t === null ? this.subBuildFn : this.getClosestSubBuild(t);
		let r;
		return r = n ? e ? n + "_" + e : n : e, r;
	}
	build() {
		let { object: e, material: t, renderer: n } = this;
		if (t !== null) {
			let e = n.library.fromMaterial(t);
			e === null && (console.error(`NodeMaterial: Material "${t.type}" is not compatible.`), e = new lm()), e.build(this);
		} else this.addFlow("compute", e);
		for (let e of mo) {
			this.setBuildStage(e), this.context.vertex && this.context.vertex.isNode && this.flowNodeFromShaderStage("vertex", this.context.vertex);
			for (let t of ho) {
				this.setShaderStage(t);
				let n = this.flowNodes[t];
				for (let t of n) e === "generate" ? this.flowNode(t) : t.build(this);
			}
		}
		return this.setBuildStage(null), this.setShaderStage(null), this.buildCode(), this.buildUpdateNodes(), this;
	}
	getNodeUniform(e, t) {
		if (t === "float" || t === "int" || t === "uint") return new Yy(e);
		if (t === "vec2" || t === "ivec2" || t === "uvec2") return new Xy(e);
		if (t === "vec3" || t === "ivec3" || t === "uvec3") return new Zy(e);
		if (t === "vec4" || t === "ivec4" || t === "uvec4") return new Qy(e);
		if (t === "color") return new $y(e);
		if (t === "mat2") return new eb(e);
		if (t === "mat3") return new tb(e);
		if (t === "mat4") return new nb(e);
		throw Error(`Uniform "${t}" not declared.`);
	}
	format(e, t, n) {
		if (t = this.getVectorType(t), n = this.getVectorType(n), t === n || n === null || this.isReference(n)) return e;
		let r = this.getTypeLength(t), i = this.getTypeLength(n);
		return r === 16 && i === 9 ? `${this.getType(n)}( ${e}[ 0 ].xyz, ${e}[ 1 ].xyz, ${e}[ 2 ].xyz )` : r === 9 && i === 4 ? `${this.getType(n)}( ${e}[ 0 ].xy, ${e}[ 1 ].xy )` : r > 4 || i > 4 || i === 0 ? e : r === i ? `${this.getType(n)}( ${e} )` : r > i ? (e = n === "bool" ? `all( ${e} )` : `${e}.${"xyz".slice(0, i)}`, this.format(e, this.getTypeFromLength(i, this.getComponentType(t)), n)) : i === 4 && r > 1 ? `${this.getType(n)}( ${this.format(e, t, "vec3")}, 1.0 )` : r === 2 ? `${this.getType(n)}( ${this.format(e, t, "vec2")}, 0.0 )` : (r === 1 && i > 1 && t !== this.getComponentType(n) && (e = `${this.getType(this.getComponentType(n))}( ${e} )`), `${this.getType(n)}( ${e} )`);
	}
	getSignature() {
		return "// Three.js r180 - Node System\n";
	}
}, sb = class {
	constructor() {
		this.time = 0, this.deltaTime = 0, this.frameId = 0, this.renderId = 0, this.updateMap = /* @__PURE__ */ new WeakMap(), this.updateBeforeMap = /* @__PURE__ */ new WeakMap(), this.updateAfterMap = /* @__PURE__ */ new WeakMap(), this.renderer = null, this.material = null, this.camera = null, this.object = null, this.scene = null;
	}
	_getMaps(e, t) {
		let n = e.get(t);
		return n === void 0 && (n = {
			renderMap: /* @__PURE__ */ new WeakMap(),
			frameMap: /* @__PURE__ */ new WeakMap()
		}, e.set(t, n)), n;
	}
	updateBeforeNode(e) {
		let t = e.getUpdateBeforeType(), n = e.updateReference(this);
		if (t === M.FRAME) {
			let { frameMap: t } = this._getMaps(this.updateBeforeMap, n);
			t.get(n) !== this.frameId && e.updateBefore(this) !== !1 && t.set(n, this.frameId);
		} else if (t === M.RENDER) {
			let { renderMap: t } = this._getMaps(this.updateBeforeMap, n);
			t.get(n) !== this.renderId && e.updateBefore(this) !== !1 && t.set(n, this.renderId);
		} else t === M.OBJECT && e.updateBefore(this);
	}
	updateAfterNode(e) {
		let t = e.getUpdateAfterType(), n = e.updateReference(this);
		if (t === M.FRAME) {
			let { frameMap: t } = this._getMaps(this.updateAfterMap, n);
			t.get(n) !== this.frameId && e.updateAfter(this) !== !1 && t.set(n, this.frameId);
		} else if (t === M.RENDER) {
			let { renderMap: t } = this._getMaps(this.updateAfterMap, n);
			t.get(n) !== this.renderId && e.updateAfter(this) !== !1 && t.set(n, this.renderId);
		} else t === M.OBJECT && e.updateAfter(this);
	}
	updateNode(e) {
		let t = e.getUpdateType(), n = e.updateReference(this);
		if (t === M.FRAME) {
			let { frameMap: t } = this._getMaps(this.updateMap, n);
			t.get(n) !== this.frameId && e.update(this) !== !1 && t.set(n, this.frameId);
		} else if (t === M.RENDER) {
			let { renderMap: t } = this._getMaps(this.updateMap, n);
			t.get(n) !== this.renderId && e.update(this) !== !1 && t.set(n, this.renderId);
		} else t === M.OBJECT && e.update(this);
	}
	update() {
		this.frameId++, this.lastTime === void 0 && (this.lastTime = performance.now()), this.deltaTime = (performance.now() - this.lastTime) / 1e3, this.lastTime = performance.now(), this.time += this.deltaTime;
	}
}, cb = class {
	constructor(e, t, n = null, r = "", i = !1) {
		this.type = e, this.name = t, this.count = n, this.qualifier = r, this.isConst = i;
	}
};
cb.isNodeFunctionInput = !0;
var lb = class extends Sy {
	static get type() {
		return "DirectionalLightNode";
	}
	constructor(e = null) {
		super(e);
	}
	setupDirect() {
		let e = this.colorNode;
		return {
			lightDirection: Mv(this.light),
			lightColor: e
		};
	}
}, ub = /*@__PURE__*/ new fn(), db = /*@__PURE__*/ new fn(), fb = null, pb = class extends Sy {
	static get type() {
		return "RectAreaLightNode";
	}
	constructor(e = null) {
		super(e), this.halfHeight = K(new O()).setGroup(G), this.halfWidth = K(new O()).setGroup(G), this.updateType = M.RENDER;
	}
	update(e) {
		super.update(e);
		let { light: t } = this, n = e.camera.matrixWorldInverse;
		db.identity(), ub.copy(t.matrixWorld), ub.premultiply(n), db.extractRotation(ub), this.halfWidth.value.set(t.width * .5, 0, 0), this.halfHeight.value.set(0, t.height * .5, 0), this.halfWidth.value.applyMatrix4(db), this.halfHeight.value.applyMatrix4(db);
	}
	setupDirectRectArea(e) {
		let t, n;
		e.isAvailable("float32Filterable") ? (t = Y(fb.LTC_FLOAT_1), n = Y(fb.LTC_FLOAT_2)) : (t = Y(fb.LTC_HALF_1), n = Y(fb.LTC_HALF_2));
		let { colorNode: r, light: i } = this;
		return {
			lightColor: r,
			lightPosition: jv(i),
			halfWidth: this.halfWidth,
			halfHeight: this.halfHeight,
			ltc_1: t,
			ltc_2: n
		};
	}
	static setLTC(e) {
		fb = e;
	}
}, mb = class extends Sy {
	static get type() {
		return "SpotLightNode";
	}
	constructor(e = null) {
		super(e), this.coneCosNode = K(0).setGroup(G), this.penumbraCosNode = K(0).setGroup(G), this.cutoffDistanceNode = K(0).setGroup(G), this.decayExponentNode = K(0).setGroup(G), this.colorNode = K(this.color).setGroup(G);
	}
	update(e) {
		super.update(e);
		let { light: t } = this;
		this.coneCosNode.value = Math.cos(t.angle), this.penumbraCosNode.value = Math.cos(t.angle * (1 - t.penumbra)), this.cutoffDistanceNode.value = t.distance, this.decayExponentNode.value = t.decay;
	}
	getSpotAttenuation(e, t) {
		let { coneCosNode: n, penumbraCosNode: r } = this;
		return Jl(n, r, t);
	}
	getLightCoord(e) {
		let t = e.getNodeProperties(this), n = t.projectionUV;
		return n === void 0 && (n = Ov(this.light, e.context.positionWorld), t.projectionUV = n), n;
	}
	setupDirect(e) {
		let { colorNode: t, cutoffDistanceNode: n, decayExponentNode: r, light: i } = this, a = this.getLightVector(e), o = a.normalize(), s = o.dot(Mv(i)), c = this.getSpotAttenuation(e, s), l = Cy({
			lightDistance: a.length(),
			cutoffDistance: n,
			decayExponent: r
		}), u = t.mul(c).mul(l), d, f;
		return i.colorNode ? (f = this.getLightCoord(e), d = i.colorNode(f)) : i.map && (f = this.getLightCoord(e), d = Y(i.map, f.xy).onRenderUpdate(() => i.map)), d && (u = f.mul(2).sub(1).abs().lessThan(1).all().select(u.mul(d), u)), {
			lightColor: u,
			lightDirection: o
		};
	}
}, hb = class extends mb {
	static get type() {
		return "IESSpotLightNode";
	}
	getSpotAttenuation(e, t) {
		let n = this.light.iesMap, r = null;
		return r = n && n.isTexture === !0 ? Y(n, V(t.acos().mul(1 / Math.PI), 0), 0).r : super.getSpotAttenuation(t), r;
	}
}, gb = /*@__PURE__*/ z(([e, t]) => {
	let n = e.abs().sub(t);
	return gl(Al(n, 0)).add(kl(Al(n.x, n.y), 0));
}), _b = class extends mb {
	static get type() {
		return "ProjectorLightNode";
	}
	update(e) {
		super.update(e);
		let t = this.light;
		if (this.penumbraCosNode.value = Math.min(Math.cos(t.angle * (1 - t.penumbra)), .99999), t.aspect === null) {
			let e = 1;
			t.map !== null && (e = t.map.width / t.map.height), t.shadow.aspect = e;
		} else t.shadow.aspect = t.aspect;
	}
	getSpotAttenuation(e) {
		let t = B(0), n = this.penumbraCosNode, r = Dv(this.light).mul(e.context.positionWorld || Od);
		return vs(r.w.greaterThan(0), () => {
			let e = gb(r.xyz.div(r.w).xy.sub(V(.5)), V(.5)), i = wc(-1, Cc(1, fl(n)).sub(1));
			t.assign(Kl(e.mul(-2).mul(i)));
		}), t;
	}
}, vb = class extends Sy {
	static get type() {
		return "AmbientLightNode";
	}
	constructor(e = null) {
		super(e);
	}
	setup({ context: e }) {
		e.irradiance.addAssign(this.colorNode);
	}
}, yb = class extends Sy {
	static get type() {
		return "HemisphereLightNode";
	}
	constructor(e = null) {
		super(e), this.lightPositionNode = kv(e), this.lightDirectionNode = this.lightPositionNode.normalize(), this.groundColorNode = K(new j()).setGroup(G);
	}
	update(e) {
		let { light: t } = this;
		super.update(e), this.lightPositionNode.object3d = t, this.groundColorNode.value.copy(t.groundColor).multiplyScalar(t.intensity);
	}
	setup(e) {
		let { colorNode: t, groundColorNode: n, lightDirectionNode: r } = this, i = Wl(n, t, Bd.dot(r).mul(.5).add(.5));
		e.context.irradiance.addAssign(i);
	}
}, bb = class extends Sy {
	static get type() {
		return "LightProbeNode";
	}
	constructor(e = null) {
		super(e);
		let t = [];
		for (let e = 0; e < 9; e++) t.push(new O());
		this.lightProbe = Qu(t);
	}
	update(e) {
		let { light: t } = this;
		super.update(e);
		for (let e = 0; e < 9; e++) this.lightProbe.array[e].copy(t.sh.coefficients[e]).multiplyScalar(t.intensity);
	}
	setup(e) {
		let t = Ey(Bd, this.lightProbe);
		e.context.irradiance.addAssign(t);
	}
}, xb = class {
	parseFunction() {
		console.warn("Abstract function.");
	}
}, Sb = class {
	constructor(e, t, n = "", r = "") {
		this.type = e, this.inputs = t, this.name = n, this.precision = r;
	}
	getCode() {
		console.warn("Abstract function.");
	}
};
Sb.isNodeFunction = !0;
var Cb = /^\s*(highp|mediump|lowp)?\s*([a-z_0-9]+)\s*([a-z_0-9]+)?\s*\(([\s\S]*?)\)/i, wb = /[a-z_0-9]+/gi, Tb = "#pragma main", Eb = (e) => {
	e = e.trim();
	let t = e.indexOf(Tb), n = t === -1 ? e : e.slice(t + 12), r = n.match(Cb);
	if (r !== null && r.length === 5) {
		let i = r[4], a = [], o = null;
		for (; (o = wb.exec(i)) !== null;) a.push(o);
		let s = [], c = 0;
		for (; c < a.length;) {
			let e = a[c][0] === "const";
			e === !0 && c++;
			let t = a[c][0];
			t === "in" || t === "out" || t === "inout" ? c++ : t = "";
			let n = a[c++][0], r = Number.parseInt(a[c][0]);
			Number.isNaN(r) === !1 ? c++ : r = null;
			let i = a[c++][0];
			s.push(new cb(n, i, r, t, e));
		}
		let l = n.substring(r[0].length), u = r[3] === void 0 ? "" : r[3];
		return {
			type: r[2],
			inputs: s,
			name: u,
			precision: r[1] === void 0 ? "" : r[1],
			inputsCode: i,
			blockCode: l,
			headerCode: t === -1 ? "" : e.slice(0, t)
		};
	}
	throw Error("FunctionNode: Function is not a GLSL code.");
}, Db = class extends Sb {
	constructor(e) {
		let { type: t, inputs: n, name: r, precision: i, inputsCode: a, blockCode: o, headerCode: s } = Eb(e);
		super(t, n, r, i), this.inputsCode = a, this.blockCode = o, this.headerCode = s;
	}
	getCode(e = this.name) {
		let t, n = this.blockCode;
		if (n !== "") {
			let { type: r, inputsCode: i, headerCode: a, precision: o } = this, s = `${r} ${e} ( ${i.trim()} )`;
			o !== "" && (s = `${o} ${s}`), t = a + s + n;
		} else t = "";
		return t;
	}
}, Ob = class extends xb {
	parseFunction(e) {
		return new Db(e);
	}
}, kb = /* @__PURE__ */ new WeakMap(), Ab = [], jb = [], Mb = class extends l_ {
	constructor(e, t) {
		super(), this.renderer = e, this.backend = t, this.nodeFrame = new sb(), this.nodeBuilderCache = /* @__PURE__ */ new Map(), this.callHashCache = new r_(), this.groupsData = new r_(), this.cacheLib = {};
	}
	updateGroup(e) {
		let t = e.groupNode, n = t.name;
		if (n === hc.name) return !0;
		if (n === G.name) {
			let t = this.get(e), n = this.nodeFrame.renderId;
			return t.renderId !== n && (t.renderId = n, !0);
		}
		if (n === mc.name) {
			let t = this.get(e), n = this.nodeFrame.frameId;
			return t.frameId !== n && (t.frameId = n, !0);
		}
		Ab[0] = t, Ab[1] = e;
		let r = this.groupsData.get(Ab);
		return r === void 0 && this.groupsData.set(Ab, r = {}), Ab.length = 0, r.version !== t.version && (r.version = t.version, !0);
	}
	getForRenderCacheKey(e) {
		return e.initialCacheKey;
	}
	getForRender(e) {
		let t = this.get(e), n = t.nodeBuilderState;
		if (n === void 0) {
			let { nodeBuilderCache: r } = this, i = this.getForRenderCacheKey(e);
			if (n = r.get(i), n === void 0) {
				let t = this.backend.createNodeBuilder(e.object, this.renderer);
				t.scene = e.scene, t.material = e.material, t.camera = e.camera, t.context.material = e.material, t.lightsNode = e.lightsNode, t.environmentNode = this.getEnvironmentNode(e.scene), t.fogNode = this.getFogNode(e.scene), t.clippingContext = e.clippingContext, this.renderer.getOutputRenderTarget() && this.renderer.getOutputRenderTarget().multiview && t.enableMultiview(), t.build(), n = this._createNodeBuilderState(t), r.set(i, n);
			}
			n.usedTimes++, t.nodeBuilderState = n;
		}
		return n;
	}
	delete(e) {
		if (e.isRenderObject) {
			let t = this.get(e).nodeBuilderState;
			t.usedTimes--, t.usedTimes === 0 && this.nodeBuilderCache.delete(this.getForRenderCacheKey(e));
		}
		return super.delete(e);
	}
	getForCompute(e) {
		let t = this.get(e), n = t.nodeBuilderState;
		if (n === void 0) {
			let r = this.backend.createNodeBuilder(e, this.renderer);
			r.build(), n = this._createNodeBuilderState(r), t.nodeBuilderState = n;
		}
		return n;
	}
	_createNodeBuilderState(e) {
		return new jy(e.vertexShader, e.fragmentShader, e.computeShader, e.getAttributesArray(), e.getBindings(), e.updateNodes, e.updateBeforeNodes, e.updateAfterNodes, e.observer, e.transforms);
	}
	getEnvironmentNode(e) {
		this.updateEnvironment(e);
		let t = null;
		if (e.environmentNode && e.environmentNode.isNode) t = e.environmentNode;
		else {
			let n = this.get(e);
			n.environmentNode && (t = n.environmentNode);
		}
		return t;
	}
	getBackgroundNode(e) {
		this.updateBackground(e);
		let t = null;
		if (e.backgroundNode && e.backgroundNode.isNode) t = e.backgroundNode;
		else {
			let n = this.get(e);
			n.backgroundNode && (t = n.backgroundNode);
		}
		return t;
	}
	getFogNode(e) {
		return this.updateFog(e), e.fogNode || this.get(e).fogNode || null;
	}
	getCacheKey(e, t) {
		Ab[0] = e, Ab[1] = t;
		let n = this.renderer.info.calls, r = this.callHashCache.get(Ab) || {};
		if (r.callId !== n) {
			let i = this.getEnvironmentNode(e), a = this.getFogNode(e);
			t && jb.push(t.getCacheKey(!0)), i && jb.push(i.getCacheKey()), a && jb.push(a.getCacheKey()), jb.push(this.renderer.getOutputRenderTarget() && this.renderer.getOutputRenderTarget().multiview ? 1 : 0), jb.push(+!!this.renderer.shadowMap.enabled), r.callId = n, r.cacheKey = Qa(jb), this.callHashCache.set(Ab, r), jb.length = 0;
		}
		return Ab.length = 0, r.cacheKey;
	}
	get isToneMappingState() {
		return !this.renderer.getRenderTarget();
	}
	updateBackground(e) {
		let t = this.get(e), n = e.background;
		if (n) {
			let r = e.backgroundBlurriness === 0 && t.backgroundBlurriness > 0 || e.backgroundBlurriness > 0 && t.backgroundBlurriness === 0;
			(t.background !== n || r) && (t.backgroundNode = this.getCacheNode("background", n, () => {
				if (n.isCubeTexture === !0 || n.mapping === 303 || n.mapping === 304 || n.mapping === 306) {
					if (e.backgroundBlurriness > 0 || n.mapping === 306) return Ag(n);
					{
						let e;
						return e = n.isCubeTexture === !0 ? tf(n) : Y(n), wm(e);
					}
				}
				if (n.isTexture === !0) return Y(n, id.flipY()).setUpdateMatrix(!0);
				n.isColor !== !0 && console.error("WebGPUNodes: Unsupported background configuration.", n);
			}, r), t.background = n, t.backgroundBlurriness = e.backgroundBlurriness);
		} else t.backgroundNode && (delete t.backgroundNode, delete t.background);
	}
	getCacheNode(e, t, n, r = !1) {
		let i = this.cacheLib[e] || (this.cacheLib[e] = /* @__PURE__ */ new WeakMap()), a = i.get(t);
		return (a === void 0 || r) && (a = n(), i.set(t, a)), a;
	}
	updateFog(e) {
		let t = this.get(e), n = e.fog;
		n ? t.fog !== n && (t.fogNode = this.getCacheNode("fog", n, () => {
			if (n.isFogExp2) return Sv(af("color", "color", n).setGroup(G), xv(af("density", "float", n).setGroup(G)));
			if (n.isFog) return Sv(af("color", "color", n).setGroup(G), bv(af("near", "float", n).setGroup(G), af("far", "float", n).setGroup(G)));
			console.error("THREE.Renderer: Unsupported fog configuration.", n);
		}), t.fog = n) : (delete t.fogNode, delete t.fog);
	}
	updateEnvironment(e) {
		let t = this.get(e), n = e.environment;
		n ? t.environment !== n && (t.environmentNode = this.getCacheNode("environment", n, () => {
			if (n.isCubeTexture === !0) return tf(n);
			if (n.isTexture === !0) return Y(n);
			console.error("Nodes: Unsupported environment configuration.", n);
		}), t.environment = n) : t.environmentNode && (delete t.environmentNode, delete t.environment);
	}
	getNodeFrame(e = this.renderer, t = null, n = null, r = null, i = null) {
		let a = this.nodeFrame;
		return a.renderer = e, a.scene = t, a.object = n, a.camera = r, a.material = i, a;
	}
	getNodeFrameForRender(e) {
		return this.getNodeFrame(e.renderer, e.scene, e.object, e.camera, e.material);
	}
	getOutputCacheKey() {
		let e = this.renderer;
		return e.toneMapping + "," + e.currentColorSpace + "," + e.xr.isPresenting;
	}
	hasOutputChange(e) {
		return kb.get(e) !== this.getOutputCacheKey();
	}
	getOutputNode(e) {
		let t = this.renderer, n = this.getOutputCacheKey(), r = e.isArrayTexture ? nv(e, H(id, $u("gl_ViewID_OVR"))).renderOutput(t.toneMapping, t.currentColorSpace) : Y(e, id).renderOutput(t.toneMapping, t.currentColorSpace);
		return kb.set(e, n), r;
	}
	updateBefore(e) {
		let t = e.getNodeBuilderState();
		for (let n of t.updateBeforeNodes) this.getNodeFrameForRender(e).updateBeforeNode(n);
	}
	updateAfter(e) {
		let t = e.getNodeBuilderState();
		for (let n of t.updateAfterNodes) this.getNodeFrameForRender(e).updateAfterNode(n);
	}
	updateForCompute(e) {
		let t = this.getNodeFrame(), n = this.getForCompute(e);
		for (let e of n.updateNodes) t.updateNode(e);
	}
	updateForRender(e) {
		let t = this.getNodeFrameForRender(e), n = e.getNodeBuilderState();
		for (let e of n.updateNodes) t.updateNode(e);
	}
	needsRefresh(e) {
		let t = this.getNodeFrameForRender(e);
		return e.getMonitor().needsRefresh(e, t);
	}
	dispose() {
		super.dispose(), this.nodeFrame = new sb(), this.nodeBuilderCache = /* @__PURE__ */ new Map(), this.cacheLib = {};
	}
}, Nb = /*@__PURE__*/ new Ti(), Pb = class e {
	constructor(e = null) {
		this.version = 0, this.clipIntersection = null, this.cacheKey = "", this.shadowPass = !1, this.viewNormalMatrix = new ht(), this.clippingGroupContexts = /* @__PURE__ */ new WeakMap(), this.intersectionPlanes = [], this.unionPlanes = [], this.parentVersion = null, e !== null && (this.viewNormalMatrix = e.viewNormalMatrix, this.clippingGroupContexts = e.clippingGroupContexts, this.shadowPass = e.shadowPass, this.viewMatrix = e.viewMatrix);
	}
	projectPlanes(e, t, n) {
		let r = e.length;
		for (let i = 0; i < r; i++) {
			Nb.copy(e[i]).applyMatrix4(this.viewMatrix, this.viewNormalMatrix);
			let r = t[n + i], a = Nb.normal;
			r.x = -a.x, r.y = -a.y, r.z = -a.z, r.w = Nb.constant;
		}
	}
	updateGlobal(e, t) {
		this.shadowPass = e.overrideMaterial !== null && e.overrideMaterial.isShadowPassMaterial, this.viewMatrix = t.matrixWorldInverse, this.viewNormalMatrix.getNormalMatrix(this.viewMatrix);
	}
	update(e, t) {
		let n = !1;
		e.version !== this.parentVersion && (this.intersectionPlanes = Array.from(e.intersectionPlanes), this.unionPlanes = Array.from(e.unionPlanes), this.parentVersion = e.version), this.clipIntersection !== t.clipIntersection && (this.clipIntersection = t.clipIntersection, this.clipIntersection ? this.unionPlanes.length = e.unionPlanes.length : this.intersectionPlanes.length = e.intersectionPlanes.length);
		let r = t.clippingPlanes, i = r.length, a, o;
		if (this.clipIntersection ? (a = this.intersectionPlanes, o = e.intersectionPlanes.length) : (a = this.unionPlanes, o = e.unionPlanes.length), a.length !== o + i) {
			a.length = o + i;
			for (let e = 0; e < i; e++) a[o + e] = new A();
			n = !0;
		}
		this.projectPlanes(r, a, o), n && (this.version++, this.cacheKey = `${this.intersectionPlanes.length}:${this.unionPlanes.length}`);
	}
	getGroupContext(t) {
		if (this.shadowPass && !t.clipShadows) return this;
		let n = this.clippingGroupContexts.get(t);
		return n === void 0 && (n = new e(this), this.clippingGroupContexts.set(t, n)), n.update(this, t), n;
	}
	get unionClippingCount() {
		return this.unionPlanes.length;
	}
}, Fb = class {
	constructor(e, t) {
		this.bundleGroup = e, this.camera = t;
	}
}, Ib = [], Lb = class {
	constructor() {
		this.bundles = new r_();
	}
	get(e, t) {
		let n = this.bundles;
		Ib[0] = e, Ib[1] = t;
		let r = n.get(Ib);
		return r === void 0 && (r = new Fb(e, t), n.set(Ib, r)), Ib.length = 0, r;
	}
	dispose() {
		this.bundles = new r_();
	}
}, Rb = class {
	constructor() {
		this.lightNodes = /* @__PURE__ */ new WeakMap(), this.materialNodes = /* @__PURE__ */ new Map(), this.toneMappingNodes = /* @__PURE__ */ new Map();
	}
	fromMaterial(e) {
		if (e.isNodeMaterial) return e;
		let t = null, n = this.getMaterialNodeClass(e.type);
		if (n !== null) {
			t = new n();
			for (let n in e) t[n] = e[n];
		}
		return t;
	}
	addToneMapping(e, t) {
		this.addType(e, t, this.toneMappingNodes);
	}
	getToneMappingFunction(e) {
		return this.toneMappingNodes.get(e) || null;
	}
	getMaterialNodeClass(e) {
		return this.materialNodes.get(e) || null;
	}
	addMaterial(e, t) {
		this.addType(e, t, this.materialNodes);
	}
	getLightNodeClass(e) {
		return this.lightNodes.get(e) || null;
	}
	addLight(e, t) {
		this.addClass(e, t, this.lightNodes);
	}
	addType(e, t, n) {
		if (n.has(t)) console.warn(`Redefinition of node ${t}`);
		else {
			if (typeof e != "function") throw Error(`Node class ${e.name} is not a class.`);
			if (typeof t == "function" || typeof t == "object") throw Error(`Base class ${t} is not a class.`);
			n.set(t, e);
		}
	}
	addClass(e, t, n) {
		if (n.has(t)) console.warn(`Redefinition of node ${t.name}`);
		else {
			if (typeof e != "function") throw Error(`Node class ${e.name} is not a class.`);
			if (typeof t != "function") throw Error(`Base class ${t.name} is not a class.`);
			n.set(t, e);
		}
	}
}, zb = /*@__PURE__*/ new Lv(), Bb = [], Vb = class extends r_ {
	constructor() {
		super();
	}
	createNode(e = []) {
		return new Lv().setLights(e);
	}
	getNode(e, t) {
		if (e.isQuadMesh) return zb;
		Bb[0] = e, Bb[1] = t;
		let n = this.get(Bb);
		return n === void 0 && (n = this.createNode(), this.set(Bb, n)), Bb.length = 0, n;
	}
}, Hb = class extends Ft {
	constructor(e = 1, t = 1, n = {}) {
		super(e, t, n), this.isXRRenderTarget = !0, this._hasExternalTextures = !1, this._autoAllocateDepthBuffer = !0, this._isOpaqueFramebuffer = !1;
	}
	copy(e) {
		return super.copy(e), this._hasExternalTextures = e._hasExternalTextures, this._autoAllocateDepthBuffer = e._autoAllocateDepthBuffer, this._isOpaqueFramebuffer = e._isOpaqueFramebuffer, this;
	}
}, Ub = /*@__PURE__*/ new O(), Wb = /*@__PURE__*/ new O(), Gb = class extends Be {
	constructor(e, t = !1) {
		super(), this.enabled = !1, this.isPresenting = !1, this.cameraAutoUpdate = !0, this._renderer = e, this._cameraL = new Qr(), this._cameraL.viewport = new A(), this._cameraR = new Qr(), this._cameraR.viewport = new A(), this._cameras = [this._cameraL, this._cameraR], this._cameraXR = new Aa(), this._currentDepthNear = null, this._currentDepthFar = null, this._controllers = [], this._controllerInputSources = [], this._xrRenderTarget = null, this._layers = [], this._sessionUsesLayers = !1, this._supportsGlBinding = typeof XRWebGLBinding < "u", this._frameBufferTargets = null, this._createXRLayer = Qb.bind(this), this._gl = null, this._currentAnimationContext = null, this._currentAnimationLoop = null, this._currentPixelRatio = null, this._currentSize = new D(), this._onSessionEvent = Yb.bind(this), this._onSessionEnd = Xb.bind(this), this._onInputSourcesChange = Zb.bind(this), this._onAnimationFrame = $b.bind(this), this._referenceSpace = null, this._referenceSpaceType = "local-floor", this._customReferenceSpace = null, this._framebufferScaleFactor = 1, this._foveation = 1, this._session = null, this._glBaseLayer = null, this._glBinding = null, this._glProjLayer = null, this._xrFrame = null, this._supportsLayers = this._supportsGlBinding && "createProjectionLayer" in XRWebGLBinding.prototype, this._useMultiviewIfPossible = t, this._useMultiview = !1;
	}
	getController(e) {
		return this._getController(e).getTargetRaySpace();
	}
	getControllerGrip(e) {
		return this._getController(e).getGripSpace();
	}
	getHand(e) {
		return this._getController(e).getHandSpace();
	}
	getFoveation() {
		if (this._glProjLayer !== null || this._glBaseLayer !== null) return this._foveation;
	}
	setFoveation(e) {
		this._foveation = e, this._glProjLayer !== null && (this._glProjLayer.fixedFoveation = e), this._glBaseLayer !== null && this._glBaseLayer.fixedFoveation !== void 0 && (this._glBaseLayer.fixedFoveation = e);
	}
	getFramebufferScaleFactor() {
		return this._framebufferScaleFactor;
	}
	setFramebufferScaleFactor(e) {
		this._framebufferScaleFactor = e, this.isPresenting === !0 && console.warn("THREE.XRManager: Cannot change framebuffer scale while presenting.");
	}
	getReferenceSpaceType() {
		return this._referenceSpaceType;
	}
	setReferenceSpaceType(e) {
		this._referenceSpaceType = e, this.isPresenting === !0 && console.warn("THREE.XRManager: Cannot change reference space type while presenting.");
	}
	getReferenceSpace() {
		return this._customReferenceSpace || this._referenceSpace;
	}
	setReferenceSpace(e) {
		this._customReferenceSpace = e;
	}
	getCamera() {
		return this._cameraXR;
	}
	getEnvironmentBlendMode() {
		if (this._session !== null) return this._session.environmentBlendMode;
	}
	getBinding() {
		return this._glBinding === null && this._supportsGlBinding && (this._glBinding = new XRWebGLBinding(this._session, this._gl)), this._glBinding;
	}
	getFrame() {
		return this._xrFrame;
	}
	useMultiview() {
		return this._useMultiview;
	}
	createQuadLayer(e, t, n, r, i, a, s, c = {}) {
		let l = new zi(e, t), u = new Hb(i, a, {
			format: v,
			type: o,
			depthTexture: new Ii(i, a, c.stencil ? m : d, void 0, void 0, void 0, void 0, void 0, void 0, c.stencil ? b : y),
			stencilBuffer: c.stencil,
			resolveDepthBuffer: !1,
			resolveStencilBuffer: !1
		});
		u._autoAllocateDepthBuffer = !0;
		let f = new sr({
			color: 16777215,
			side: 0
		});
		f.map = u.texture, f.map.offset.y = 1, f.map.repeat.y = -1;
		let p = new zr(l, f);
		p.position.copy(n), p.quaternion.copy(r);
		let h = {
			type: "quad",
			width: e,
			height: t,
			translation: n,
			quaternion: r,
			pixelwidth: i,
			pixelheight: a,
			plane: p,
			material: f,
			rendercall: s,
			renderTarget: u
		};
		if (this._layers.push(h), this._session !== null) {
			h.plane.material = new sr({
				color: 16777215,
				side: 0
			}), h.plane.material.blending = 5, h.plane.material.blendEquation = 100, h.plane.material.blendSrc = 200, h.plane.material.blendDst = 200, h.xrlayer = this._createXRLayer(h);
			let e = this._session.renderState.layers;
			e.unshift(h.xrlayer), this._session.updateRenderState({ layers: e });
		} else u.isXRRenderTarget = !1;
		return p;
	}
	createCylinderLayer(e, t, n, r, i, a, s, c, l = {}) {
		let u = new Li(e, e, e * t / n, 64, 64, !0, Math.PI - t / 2, t), f = new Hb(a, s, {
			format: v,
			type: o,
			depthTexture: new Ii(a, s, l.stencil ? m : d, void 0, void 0, void 0, void 0, void 0, void 0, l.stencil ? b : y),
			stencilBuffer: l.stencil,
			resolveDepthBuffer: !1,
			resolveStencilBuffer: !1
		});
		f._autoAllocateDepthBuffer = !0;
		let p = new sr({
			color: 16777215,
			side: 1
		});
		p.map = f.texture, p.map.offset.y = 1, p.map.repeat.y = -1;
		let h = new zr(u, p);
		h.position.copy(r), h.quaternion.copy(i);
		let g = {
			type: "cylinder",
			radius: e,
			centralAngle: t,
			aspectratio: n,
			translation: r,
			quaternion: i,
			pixelwidth: a,
			pixelheight: s,
			plane: h,
			material: p,
			rendercall: c,
			renderTarget: f
		};
		if (this._layers.push(g), this._session !== null) {
			g.plane.material = new sr({
				color: 16777215,
				side: 1
			}), g.plane.material.blending = 5, g.plane.material.blendEquation = 100, g.plane.material.blendSrc = 200, g.plane.material.blendDst = 200, g.xrlayer = this._createXRLayer(g);
			let e = this._session.renderState.layers;
			e.unshift(g.xrlayer), this._session.updateRenderState({ layers: e });
		} else f.isXRRenderTarget = !1;
		return h;
	}
	renderLayers() {
		let e = new O(), t = new ft(), n = this._renderer, r = this.isPresenting, i = n.getOutputRenderTarget(), a = n._frameBufferTarget;
		this.isPresenting = !1;
		let o = new D();
		n.getSize(o);
		let s = n._quad;
		for (let r of this._layers) if (r.renderTarget.isXRRenderTarget = this._session !== null, r.renderTarget._hasExternalTextures = r.renderTarget.isXRRenderTarget, r.renderTarget.isXRRenderTarget && this._sessionUsesLayers) {
			r.xrlayer.transform = new XRRigidTransform(r.plane.getWorldPosition(e), r.plane.getWorldQuaternion(t));
			let i = this._glBinding.getSubImage(r.xrlayer, this._xrFrame);
			n.backend.setXRRenderTargetTextures(r.renderTarget, i.colorTexture, void 0), n._setXRLayerSize(r.renderTarget.width, r.renderTarget.height), n.setOutputRenderTarget(r.renderTarget), n.setRenderTarget(null), n._frameBufferTarget = null, this._frameBufferTargets ||= /* @__PURE__ */ new WeakMap();
			let { frameBufferTarget: a, quad: o } = this._frameBufferTargets.get(r.renderTarget) || {
				frameBufferTarget: null,
				quad: null
			};
			a ? (n._frameBufferTarget = a, n._quad = o) : (n._quad = new q_(new lm()), this._frameBufferTargets.set(r.renderTarget, {
				frameBufferTarget: n._getFrameBufferTarget(),
				quad: n._quad
			})), r.rendercall(), n._frameBufferTarget = null;
		} else n.setRenderTarget(r.renderTarget), r.rendercall();
		n.setRenderTarget(null), n.setOutputRenderTarget(i), n._frameBufferTarget = a, n._setXRLayerSize(o.x, o.y), n._quad = s, this.isPresenting = r;
	}
	getSession() {
		return this._session;
	}
	async setSession(e) {
		let t = this._renderer, n = t.backend;
		this._gl = t.getContext();
		let r = this._gl, i = r.getContextAttributes();
		if (this._session = e, e !== null) {
			if (n.isWebGPUBackend === !0) throw Error("THREE.XRManager: XR is currently not supported with a WebGPU backend. Use WebGL by passing \"{ forceWebGL: true }\" to the constructor of the renderer.");
			if (e.addEventListener("select", this._onSessionEvent), e.addEventListener("selectstart", this._onSessionEvent), e.addEventListener("selectend", this._onSessionEvent), e.addEventListener("squeeze", this._onSessionEvent), e.addEventListener("squeezestart", this._onSessionEvent), e.addEventListener("squeezeend", this._onSessionEvent), e.addEventListener("end", this._onSessionEnd), e.addEventListener("inputsourceschange", this._onInputSourcesChange), await n.makeXRCompatible(), this._currentPixelRatio = t.getPixelRatio(), t.getSize(this._currentSize), this._currentAnimationContext = t._animation.getContext(), this._currentAnimationLoop = t._animation.getAnimationLoop(), t._animation.stop(), this._supportsLayers === !0) {
				let n = null, a = null, s = null;
				t.depth && (s = t.stencil ? r.DEPTH24_STENCIL8 : r.DEPTH_COMPONENT24, n = t.stencil ? b : y, a = t.stencil ? m : d);
				let c = {
					colorFormat: r.RGBA8,
					depthFormat: s,
					scaleFactor: this._framebufferScaleFactor,
					clearOnAccess: !1
				};
				this._useMultiviewIfPossible && t.hasFeature("OVR_multiview2") && (c.textureType = "texture-array", this._useMultiview = !0), this._glBinding = this.getBinding();
				let l = this._glBinding.createProjectionLayer(c), u = [l];
				this._glProjLayer = l, t.setPixelRatio(1), t._setXRLayerSize(l.textureWidth, l.textureHeight);
				let f = this._useMultiview ? 2 : 1, p = new Ii(l.textureWidth, l.textureHeight, a, void 0, void 0, void 0, void 0, void 0, void 0, n, f);
				if (this._xrRenderTarget = new Hb(l.textureWidth, l.textureHeight, {
					format: v,
					type: o,
					colorSpace: t.outputColorSpace,
					depthTexture: p,
					stencilBuffer: t.stencil,
					samples: i.antialias ? 4 : 0,
					resolveDepthBuffer: l.ignoreDepthValues === !1,
					resolveStencilBuffer: l.ignoreDepthValues === !1,
					depth: this._useMultiview ? 2 : 1,
					multiview: this._useMultiview
				}), this._xrRenderTarget._hasExternalTextures = !0, this._xrRenderTarget.depth = this._useMultiview ? 2 : 1, this._sessionUsesLayers = e.enabledFeatures.includes("layers"), this._referenceSpace = await e.requestReferenceSpace(this.getReferenceSpaceType()), this._sessionUsesLayers) for (let e of this._layers) e.plane.material = new sr({
					color: 16777215,
					side: +(e.type === "cylinder")
				}), e.plane.material.blending = 5, e.plane.material.blendEquation = 100, e.plane.material.blendSrc = 200, e.plane.material.blendDst = 200, e.xrlayer = this._createXRLayer(e), u.unshift(e.xrlayer);
				e.updateRenderState({ layers: u });
			} else {
				let n = {
					antialias: t.samples > 0,
					alpha: !0,
					depth: t.depth,
					stencil: t.stencil,
					framebufferScaleFactor: this.getFramebufferScaleFactor()
				}, i = new XRWebGLLayer(e, r, n);
				this._glBaseLayer = i, e.updateRenderState({ baseLayer: i }), t.setPixelRatio(1), t._setXRLayerSize(i.framebufferWidth, i.framebufferHeight), this._xrRenderTarget = new Hb(i.framebufferWidth, i.framebufferHeight, {
					format: v,
					type: o,
					colorSpace: t.outputColorSpace,
					stencilBuffer: t.stencil,
					resolveDepthBuffer: i.ignoreDepthValues === !1,
					resolveStencilBuffer: i.ignoreDepthValues === !1
				}), this._xrRenderTarget._isOpaqueFramebuffer = !0, this._referenceSpace = await e.requestReferenceSpace(this.getReferenceSpaceType());
			}
			this.setFoveation(this.getFoveation()), t._animation.setAnimationLoop(this._onAnimationFrame), t._animation.setContext(e), t._animation.start(), this.isPresenting = !0, this.dispatchEvent({ type: "sessionstart" });
		}
	}
	updateCamera(e) {
		let t = this._session;
		if (t === null) return;
		let n = e.near, r = e.far, i = this._cameraXR, a = this._cameraL, o = this._cameraR;
		i.near = o.near = a.near = n, i.far = o.far = a.far = r, i.isMultiViewCamera = this._useMultiview, (this._currentDepthNear !== i.near || this._currentDepthFar !== i.far) && (t.updateRenderState({
			depthNear: i.near,
			depthFar: i.far
		}), this._currentDepthNear = i.near, this._currentDepthFar = i.far), i.layers.mask = e.layers.mask | 6, a.layers.mask = i.layers.mask & 3, o.layers.mask = i.layers.mask & 5;
		let s = e.parent, c = i.cameras;
		qb(i, s);
		for (let e = 0; e < c.length; e++) qb(c[e], s);
		c.length === 2 ? Kb(i, a, o) : i.projectionMatrix.copy(a.projectionMatrix), Jb(e, i, s);
	}
	_getController(e) {
		let t = this._controllers[e];
		return t === void 0 && (t = new oi(), this._controllers[e] = t), t;
	}
};
function Kb(e, t, n) {
	Ub.setFromMatrixPosition(t.matrixWorld), Wb.setFromMatrixPosition(n.matrixWorld);
	let r = Ub.distanceTo(Wb), i = t.projectionMatrix.elements, a = n.projectionMatrix.elements, o = i[14] / (i[10] - 1), s = i[14] / (i[10] + 1), c = (i[9] + 1) / i[5], l = (i[9] - 1) / i[5], u = (i[8] - 1) / i[0], d = (a[8] + 1) / a[0], f = o * u, p = o * d, m = r / (-u + d), h = m * -u;
	if (t.matrixWorld.decompose(e.position, e.quaternion, e.scale), e.translateX(h), e.translateZ(m), e.matrixWorld.compose(e.position, e.quaternion, e.scale), e.matrixWorldInverse.copy(e.matrixWorld).invert(), i[10] === -1) e.projectionMatrix.copy(t.projectionMatrix), e.projectionMatrixInverse.copy(t.projectionMatrixInverse);
	else {
		let t = o + m, n = s + m, i = f - h, a = p + (r - h), u = c * s / n * t, d = l * s / n * t;
		e.projectionMatrix.makePerspective(i, a, u, d, t, n), e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
	}
}
function qb(e, t) {
	t === null ? e.matrixWorld.copy(e.matrix) : e.matrixWorld.multiplyMatrices(t.matrixWorld, e.matrix), e.matrixWorldInverse.copy(e.matrixWorld).invert();
}
function Jb(e, t, n) {
	n === null ? e.matrix.copy(t.matrixWorld) : (e.matrix.copy(n.matrixWorld), e.matrix.invert(), e.matrix.multiply(t.matrixWorld)), e.matrix.decompose(e.position, e.quaternion, e.scale), e.updateMatrixWorld(!0), e.projectionMatrix.copy(t.projectionMatrix), e.projectionMatrixInverse.copy(t.projectionMatrixInverse), e.isPerspectiveCamera && (e.fov = We * 2 * Math.atan(1 / e.projectionMatrix.elements[5]), e.zoom = 1);
}
function Yb(e) {
	let t = this._controllerInputSources.indexOf(e.inputSource);
	if (t === -1) return;
	let n = this._controllers[t];
	if (n !== void 0) {
		let t = this.getReferenceSpace();
		n.update(e.inputSource, e.frame, t), n.dispatchEvent({
			type: e.type,
			data: e.inputSource
		});
	}
}
function Xb() {
	let e = this._session, t = this._renderer;
	e.removeEventListener("select", this._onSessionEvent), e.removeEventListener("selectstart", this._onSessionEvent), e.removeEventListener("selectend", this._onSessionEvent), e.removeEventListener("squeeze", this._onSessionEvent), e.removeEventListener("squeezestart", this._onSessionEvent), e.removeEventListener("squeezeend", this._onSessionEvent), e.removeEventListener("end", this._onSessionEnd), e.removeEventListener("inputsourceschange", this._onInputSourcesChange);
	for (let e = 0; e < this._controllers.length; e++) {
		let t = this._controllerInputSources[e];
		t !== null && (this._controllerInputSources[e] = null, this._controllers[e].disconnect(t));
	}
	if (this._currentDepthNear = null, this._currentDepthFar = null, t._resetXRState(), this._session = null, this._xrRenderTarget = null, this._sessionUsesLayers === !0) for (let e of this._layers) e.renderTarget = new Hb(e.pixelwidth, e.pixelheight, {
		format: v,
		type: o,
		depthTexture: new Ii(e.pixelwidth, e.pixelheight, e.stencilBuffer ? m : d, void 0, void 0, void 0, void 0, void 0, void 0, e.stencilBuffer ? b : y),
		stencilBuffer: e.stencilBuffer,
		resolveDepthBuffer: !1,
		resolveStencilBuffer: !1
	}), e.renderTarget.isXRRenderTarget = !1, e.plane.material = e.material, e.material.map = e.renderTarget.texture, e.material.map.offset.y = 1, e.material.map.repeat.y = -1, delete e.xrlayer;
	this.isPresenting = !1, this._useMultiview = !1, t._animation.stop(), t._animation.setAnimationLoop(this._currentAnimationLoop), t._animation.setContext(this._currentAnimationContext), t._animation.start(), t.setPixelRatio(this._currentPixelRatio), t.setSize(this._currentSize.width, this._currentSize.height, !1), this.dispatchEvent({ type: "sessionend" });
}
function Zb(e) {
	let t = this._controllers, n = this._controllerInputSources;
	for (let r = 0; r < e.removed.length; r++) {
		let i = e.removed[r], a = n.indexOf(i);
		a >= 0 && (n[a] = null, t[a].disconnect(i));
	}
	for (let r = 0; r < e.added.length; r++) {
		let i = e.added[r], a = n.indexOf(i);
		if (a === -1) {
			for (let e = 0; e < t.length; e++) if (e >= n.length) {
				n.push(i), a = e;
				break;
			} else if (n[e] === null) {
				n[e] = i, a = e;
				break;
			}
			if (a === -1) break;
		}
		let o = t[a];
		o && o.connect(i);
	}
}
function Qb(e) {
	return e.type === "quad" ? this._glBinding.createQuadLayer({
		transform: new XRRigidTransform(e.translation, e.quaternion),
		width: e.width / 2,
		height: e.height / 2,
		space: this._referenceSpace,
		viewPixelWidth: e.pixelwidth,
		viewPixelHeight: e.pixelheight,
		clearOnAccess: !1
	}) : this._glBinding.createCylinderLayer({
		transform: new XRRigidTransform(e.translation, e.quaternion),
		radius: e.radius,
		centralAngle: e.centralAngle,
		aspectRatio: e.aspectRatio,
		space: this._referenceSpace,
		viewPixelWidth: e.pixelwidth,
		viewPixelHeight: e.pixelheight,
		clearOnAccess: !1
	});
}
function $b(e, t) {
	if (t === void 0) return;
	let n = this._cameraXR, r = this._renderer, i = r.backend, a = this._glBaseLayer, o = this.getReferenceSpace(), s = t.getViewerPose(o);
	if (this._xrFrame = t, s !== null) {
		let e = s.views;
		this._glBaseLayer !== null && i.setXRTarget(a.framebuffer);
		let t = !1;
		e.length !== n.cameras.length && (n.cameras.length = 0, t = !0);
		for (let r = 0; r < e.length; r++) {
			let o = e[r], s;
			if (this._supportsLayers === !0) {
				let e = this._glBinding.getViewSubImage(this._glProjLayer, o);
				s = e.viewport, r === 0 && i.setXRRenderTargetTextures(this._xrRenderTarget, e.colorTexture, this._glProjLayer.ignoreDepthValues && !this._useMultiview ? void 0 : e.depthStencilTexture);
			} else s = a.getViewport(o);
			let c = this._cameras[r];
			c === void 0 && (c = new Qr(), c.layers.enable(r), c.viewport = new A(), this._cameras[r] = c), c.matrix.fromArray(o.transform.matrix), c.matrix.decompose(c.position, c.quaternion, c.scale), c.projectionMatrix.fromArray(o.projectionMatrix), c.projectionMatrixInverse.copy(c.projectionMatrix).invert(), c.viewport.set(s.x, s.y, s.width, s.height), r === 0 && (n.matrix.copy(c.matrix), n.matrix.decompose(n.position, n.quaternion, n.scale)), t === !0 && n.cameras.push(c);
		}
		r.setOutputRenderTarget(this._xrRenderTarget);
	}
	for (let e = 0; e < this._controllers.length; e++) {
		let n = this._controllerInputSources[e], r = this._controllers[e];
		n !== null && r !== void 0 && r.update(n, t, o);
	}
	this._currentAnimationLoop && this._currentAnimationLoop(e, t), t.detectedPlanes && this.dispatchEvent({
		type: "planesdetected",
		data: t
	}), this._xrFrame = null;
}
var ex = /*@__PURE__*/ new si(), tx = /*@__PURE__*/ new D(), nx = /*@__PURE__*/ new A(), rx = /*@__PURE__*/ new ki(), ix = /*@__PURE__*/ new Mi(), ax = /*@__PURE__*/ new fn(), ox = /*@__PURE__*/ new A(), sx = class {
	constructor(e, t = {}) {
		this.isRenderer = !0;
		let { logarithmicDepthBuffer: n = !1, alpha: r = !0, depth: i = !0, stencil: a = !1, antialias: o = !1, samples: s = 0, getFallback: c = null, colorBufferType: l = p, multiview: u = !1 } = t;
		this.domElement = e.getDomElement(), this.backend = e, this.samples = s || o === !0 ? 4 : 0, this.autoClear = !0, this.autoClearColor = !0, this.autoClearDepth = !0, this.autoClearStencil = !0, this.alpha = r, this.logarithmicDepthBuffer = n, this.outputColorSpace = Ne, this.toneMapping = 0, this.toneMappingExposure = 1, this.sortObjects = !0, this.depth = i, this.stencil = a, this.info = new v_(), this.overrideNodes = {
			modelViewMatrix: null,
			modelNormalViewMatrix: null
		}, this.library = new Rb(), this.lighting = new Vb(), this._getFallback = c, this._pixelRatio = 1, this._width = this.domElement.width, this._height = this.domElement.height, this._viewport = new A(0, 0, this._width, this._height), this._scissor = new A(0, 0, this._width, this._height), this._scissorTest = !1, this._attributes = null, this._geometries = null, this._nodes = null, this._animation = null, this._bindings = null, this._objects = null, this._pipelines = null, this._bundles = null, this._renderLists = null, this._renderContexts = null, this._textures = null, this._background = null, this._quad = new q_(new lm()), this._quad.material.name = "Renderer_output", this._currentRenderContext = null, this._opaqueSort = null, this._transparentSort = null, this._frameBufferTarget = null;
		let d = this.alpha === !0 ? 0 : 1;
		this._clearColor = new V_(0, 0, 0, d), this._clearDepth = 1, this._clearStencil = 0, this._renderTarget = null, this._activeCubeFace = 0, this._activeMipmapLevel = 0, this._outputRenderTarget = null, this._mrt = null, this._renderObjectFunction = null, this._currentRenderObjectFunction = null, this._currentRenderBundle = null, this._handleObjectFunction = this._renderObjectDirect, this._isDeviceLost = !1, this.onDeviceLost = this._onDeviceLost, this._colorBufferType = l, this._initialized = !1, this._initPromise = null, this._compilationPromises = null, this.transparent = !0, this.opaque = !0, this.shadowMap = {
			enabled: !1,
			type: 1
		}, this.xr = new Gb(this, u), this.debug = {
			checkShaderErrors: !0,
			onShaderError: null,
			getShaderAsync: async (e, t, n) => {
				await this.compileAsync(e, t);
				let r = this._renderLists.get(e, t), i = this._renderContexts.get(e, t, this._renderTarget), a = e.overrideMaterial || n.material, { fragmentShader: o, vertexShader: s } = this._objects.get(n, a, e, t, r.lightsNode, i, i.clippingContext).getNodeBuilderState();
				return {
					fragmentShader: o,
					vertexShader: s
				};
			}
		};
	}
	async init() {
		if (this._initialized) throw Error("Renderer: Backend has already been initialized.");
		return this._initPromise === null && (this._initPromise = new Promise(async (e, t) => {
			let n = this.backend;
			try {
				await n.init(this);
			} catch (e) {
				if (this._getFallback !== null) try {
					this.backend = n = this._getFallback(e), await n.init(this);
				} catch (e) {
					t(e);
					return;
				}
				else {
					t(e);
					return;
				}
			}
			this._nodes = new Mb(this, n), this._animation = new n_(this._nodes, this.info), this._attributes = new m_(n), this._background = new Oy(this, this._nodes), this._geometries = new __(this._attributes, this.info), this._textures = new B_(this, n, this.info), this._pipelines = new w_(n, this._nodes), this._bindings = new T_(n, this._nodes, this._textures, this._attributes, this._pipelines, this.info), this._objects = new c_(this, this._nodes, this._geometries, this._pipelines, this._bindings, this.info), this._renderLists = new j_(this.lighting), this._bundles = new Lb(), this._renderContexts = new R_(), this._animation.start(), this._initialized = !0, e(this);
		})), this._initPromise;
	}
	get coordinateSystem() {
		return this.backend.coordinateSystem;
	}
	async compileAsync(e, t, n = null) {
		if (this._isDeviceLost === !0) return;
		this._initialized === !1 && await this.init();
		let r = this._nodes.nodeFrame, i = r.renderId, a = this._currentRenderContext, o = this._currentRenderObjectFunction, s = this._compilationPromises, c = e.isScene === !0 ? e : ex;
		n === null && (n = e);
		let l = this._renderTarget, u = this._renderContexts.get(n, t, l), d = this._activeMipmapLevel, f = [];
		this._currentRenderContext = u, this._currentRenderObjectFunction = this.renderObject, this._handleObjectFunction = this._createObjectPipeline, this._compilationPromises = f, r.renderId++, r.update(), u.depth = this.depth, u.stencil = this.stencil, u.clippingContext ||= new Pb(), u.clippingContext.updateGlobal(c, t), c.onBeforeRender(this, e, t, l);
		let p = this._renderLists.get(e, t);
		if (p.begin(), this._projectObject(e, t, 0, p, u.clippingContext), n !== e && n.traverseVisible(function(e) {
			e.isLight && e.layers.test(t.layers) && p.pushLight(e);
		}), p.finish(), l !== null) {
			this._textures.updateRenderTarget(l, d);
			let e = this._textures.get(l);
			u.textures = e.textures, u.depthTexture = e.depthTexture;
		} else u.textures = null, u.depthTexture = null;
		this._background.update(c, p, u);
		let m = p.opaque, h = p.transparent, g = p.transparentDoublePass, _ = p.lightsNode;
		this.opaque === !0 && m.length > 0 && this._renderObjects(m, t, c, _), this.transparent === !0 && h.length > 0 && this._renderTransparents(h, g, t, c, _), r.renderId = i, this._currentRenderContext = a, this._currentRenderObjectFunction = o, this._compilationPromises = s, this._handleObjectFunction = this._renderObjectDirect, await Promise.all(f);
	}
	async renderAsync(e, t) {
		this._initialized === !1 && await this.init(), this._renderScene(e, t);
	}
	async waitForGPU() {
		await this.backend.waitForGPU();
	}
	set highPrecision(e) {
		e === !0 ? (this.overrideNodes.modelViewMatrix = Cd, this.overrideNodes.modelNormalViewMatrix = wd) : this.highPrecision && (this.overrideNodes.modelViewMatrix = null, this.overrideNodes.modelNormalViewMatrix = null);
	}
	get highPrecision() {
		return this.overrideNodes.modelViewMatrix === Cd && this.overrideNodes.modelNormalViewMatrix === wd;
	}
	setMRT(e) {
		return this._mrt = e, this;
	}
	getMRT() {
		return this._mrt;
	}
	getColorBufferType() {
		return this._colorBufferType;
	}
	_onDeviceLost(e) {
		let t = `THREE.WebGPURenderer: ${e.api} Device Lost:\n\nMessage: ${e.message}`;
		e.reason && (t += `\nReason: ${e.reason}`), console.error(t), this._isDeviceLost = !0;
	}
	_renderBundle(e, t, n) {
		let { bundleGroup: r, camera: i, renderList: a } = e, o = this._currentRenderContext, s = this._bundles.get(r, i), c = this.backend.get(s);
		c.renderContexts === void 0 && (c.renderContexts = /* @__PURE__ */ new Set());
		let l = r.version !== c.version, u = c.renderContexts.has(o) === !1 || l;
		if (c.renderContexts.add(o), u) {
			this.backend.beginBundle(o), (c.renderObjects === void 0 || l) && (c.renderObjects = []), this._currentRenderBundle = s;
			let { transparentDoublePass: e, transparent: u, opaque: d } = a;
			this.opaque === !0 && d.length > 0 && this._renderObjects(d, i, t, n), this.transparent === !0 && u.length > 0 && this._renderTransparents(u, e, i, t, n), this._currentRenderBundle = null, this.backend.finishBundle(o, s), c.version = r.version;
		} else {
			let { renderObjects: e } = c;
			for (let t = 0, n = e.length; t < n; t++) {
				let n = e[t];
				this._nodes.needsRefresh(n) && (this._nodes.updateBefore(n), this._nodes.updateForRender(n), this._bindings.updateForRender(n), this._nodes.updateAfter(n));
			}
		}
		this.backend.addBundle(o, s);
	}
	render(e, t) {
		if (this._initialized === !1) return console.warn("THREE.Renderer: .render() called before the backend is initialized. Try using .renderAsync() instead."), this.renderAsync(e, t);
		this._renderScene(e, t);
	}
	_getFrameBufferTarget() {
		let { currentToneMapping: e, currentColorSpace: t } = this, n = e !== 0, r = t !== k.workingColorSpace;
		if (n === !1 && r === !1) return null;
		let { width: a, height: o } = this.getDrawingBufferSize(tx), { depth: s, stencil: c } = this, l = this._frameBufferTarget;
		l === null && (l = new Ft(a, o, {
			depthBuffer: s,
			stencilBuffer: c,
			type: this._colorBufferType,
			format: v,
			colorSpace: k.workingColorSpace,
			generateMipmaps: !1,
			minFilter: i,
			magFilter: i,
			samples: this.samples
		}), l.isPostProcessingRenderTarget = !0, this._frameBufferTarget = l);
		let u = this.getOutputRenderTarget();
		return l.depthBuffer = s, l.stencilBuffer = c, u === null ? l.setSize(a, o, 1) : l.setSize(u.width, u.height, u.depth), l.viewport.copy(this._viewport), l.scissor.copy(this._scissor), l.viewport.multiplyScalar(this._pixelRatio), l.scissor.multiplyScalar(this._pixelRatio), l.scissorTest = this._scissorTest, l.multiview = u !== null && u.multiview, l.resolveDepthBuffer = u === null || u.resolveDepthBuffer, l._autoAllocateDepthBuffer = u !== null && u._autoAllocateDepthBuffer, l;
	}
	_renderScene(e, t, n = !0) {
		if (this._isDeviceLost === !0) return;
		let r = n ? this._getFrameBufferTarget() : null, i = this._nodes.nodeFrame, a = i.renderId, o = this._currentRenderContext, s = this._currentRenderObjectFunction, c = e.isScene === !0 ? e : ex, l = this._renderTarget || this._outputRenderTarget, u = this._activeCubeFace, d = this._activeMipmapLevel, f;
		r === null ? f = l : (f = r, this.setRenderTarget(f));
		let p = this._renderContexts.get(e, t, f);
		this._currentRenderContext = p, this._currentRenderObjectFunction = this._renderObjectFunction || this.renderObject, this.info.calls++, this.info.render.calls++, this.info.render.frameCalls++, i.renderId = this.info.calls;
		let m = this.coordinateSystem, h = this.xr;
		if (t.coordinateSystem !== m && h.isPresenting === !1 && (t.coordinateSystem = m, t.updateProjectionMatrix(), t.isArrayCamera)) for (let e of t.cameras) e.coordinateSystem = m, e.updateProjectionMatrix();
		e.matrixWorldAutoUpdate === !0 && e.updateMatrixWorld(), t.parent === null && t.matrixWorldAutoUpdate === !0 && t.updateMatrixWorld(), h.enabled === !0 && h.isPresenting === !0 && (h.cameraAutoUpdate === !0 && h.updateCamera(t), t = h.getCamera());
		let g = this._viewport, _ = this._scissor, v = this._pixelRatio;
		f !== null && (g = f.viewport, _ = f.scissor, v = 1), this.getDrawingBufferSize(tx), nx.set(0, 0, tx.width, tx.height);
		let y = g.minDepth === void 0 ? 0 : g.minDepth, b = g.maxDepth === void 0 ? 1 : g.maxDepth;
		p.viewportValue.copy(g).multiplyScalar(v).floor(), p.viewportValue.width >>= d, p.viewportValue.height >>= d, p.viewportValue.minDepth = y, p.viewportValue.maxDepth = b, p.viewport = p.viewportValue.equals(nx) === !1, p.scissorValue.copy(_).multiplyScalar(v).floor(), p.scissor = this._scissorTest && p.scissorValue.equals(nx) === !1, p.scissorValue.width >>= d, p.scissorValue.height >>= d, p.clippingContext ||= new Pb(), p.clippingContext.updateGlobal(c, t), c.onBeforeRender(this, e, t, f);
		let x = t.isArrayCamera ? ix : rx;
		t.isArrayCamera || (ax.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), x.setFromProjectionMatrix(ax, t.coordinateSystem, t.reversedDepth));
		let S = this._renderLists.get(e, t);
		if (S.begin(), this._projectObject(e, t, 0, S, p.clippingContext), S.finish(), this.sortObjects === !0 && S.sort(this._opaqueSort, this._transparentSort), f !== null) {
			this._textures.updateRenderTarget(f, d);
			let e = this._textures.get(f);
			p.textures = e.textures, p.depthTexture = e.depthTexture, p.width = e.width, p.height = e.height, p.renderTarget = f, p.depth = f.depthBuffer, p.stencil = f.stencilBuffer;
		} else p.textures = null, p.depthTexture = null, p.width = tx.width, p.height = tx.height, p.depth = this.depth, p.stencil = this.stencil;
		p.width >>= d, p.height >>= d, p.activeCubeFace = u, p.activeMipmapLevel = d, p.occlusionQueryCount = S.occlusionQueryCount, p.scissorValue.max(ox.set(0, 0, 0, 0)), p.scissorValue.x + p.scissorValue.width > p.width && (p.scissorValue.width = Math.max(p.width - p.scissorValue.x, 0)), p.scissorValue.y + p.scissorValue.height > p.height && (p.scissorValue.height = Math.max(p.height - p.scissorValue.y, 0)), this._background.update(c, S, p), p.camera = t, this.backend.beginRender(p);
		let { bundles: C, lightsNode: ee, transparentDoublePass: te, transparent: ne, opaque: re } = S;
		return C.length > 0 && this._renderBundles(C, c, ee), this.opaque === !0 && re.length > 0 && this._renderObjects(re, t, c, ee), this.transparent === !0 && ne.length > 0 && this._renderTransparents(ne, te, t, c, ee), this.backend.finishRender(p), i.renderId = a, this._currentRenderContext = o, this._currentRenderObjectFunction = s, r !== null && (this.setRenderTarget(l, u, d), this._renderOutput(f)), c.onAfterRender(this, e, t, f), p;
	}
	_setXRLayerSize(e, t) {
		this._width = e, this._height = t, this.setViewport(0, 0, e, t);
	}
	_renderOutput(e) {
		let t = this._quad;
		this._nodes.hasOutputChange(e.texture) && (t.material.fragmentNode = this._nodes.getOutputNode(e.texture), t.material.needsUpdate = !0);
		let n = this.autoClear, r = this.xr.enabled;
		this.autoClear = !1, this.xr.enabled = !1, this._renderScene(t, t.camera, !1), this.autoClear = n, this.xr.enabled = r;
	}
	getMaxAnisotropy() {
		return this.backend.getMaxAnisotropy();
	}
	getActiveCubeFace() {
		return this._activeCubeFace;
	}
	getActiveMipmapLevel() {
		return this._activeMipmapLevel;
	}
	async setAnimationLoop(e) {
		this._initialized === !1 && await this.init(), this._animation.setAnimationLoop(e);
	}
	async getArrayBufferAsync(e) {
		return await this.backend.getArrayBufferAsync(e);
	}
	getContext() {
		return this.backend.getContext();
	}
	getPixelRatio() {
		return this._pixelRatio;
	}
	getDrawingBufferSize(e) {
		return e.set(this._width * this._pixelRatio, this._height * this._pixelRatio).floor();
	}
	getSize(e) {
		return e.set(this._width, this._height);
	}
	setPixelRatio(e = 1) {
		this._pixelRatio !== e && (this._pixelRatio = e, this.setSize(this._width, this._height, !1));
	}
	setDrawingBufferSize(e, t, n) {
		this.xr && this.xr.isPresenting || (this._width = e, this._height = t, this._pixelRatio = n, this.domElement.width = Math.floor(e * n), this.domElement.height = Math.floor(t * n), this.setViewport(0, 0, e, t), this._initialized && this.backend.updateSize());
	}
	setSize(e, t, n = !0) {
		this.xr && this.xr.isPresenting || (this._width = e, this._height = t, this.domElement.width = Math.floor(e * this._pixelRatio), this.domElement.height = Math.floor(t * this._pixelRatio), n === !0 && (this.domElement.style.width = e + "px", this.domElement.style.height = t + "px"), this.setViewport(0, 0, e, t), this._initialized && this.backend.updateSize());
	}
	setOpaqueSort(e) {
		this._opaqueSort = e;
	}
	setTransparentSort(e) {
		this._transparentSort = e;
	}
	getScissor(e) {
		let t = this._scissor;
		return e.x = t.x, e.y = t.y, e.width = t.width, e.height = t.height, e;
	}
	setScissor(e, t, n, r) {
		let i = this._scissor;
		e.isVector4 ? i.copy(e) : i.set(e, t, n, r);
	}
	getScissorTest() {
		return this._scissorTest;
	}
	setScissorTest(e) {
		this._scissorTest = e, this.backend.setScissorTest(e);
	}
	getViewport(e) {
		return e.copy(this._viewport);
	}
	setViewport(e, t, n, r, i = 0, a = 1) {
		let o = this._viewport;
		e.isVector4 ? o.copy(e) : o.set(e, t, n, r), o.minDepth = i, o.maxDepth = a;
	}
	getClearColor(e) {
		return e.copy(this._clearColor);
	}
	setClearColor(e, t = 1) {
		this._clearColor.set(e), this._clearColor.a = t;
	}
	getClearAlpha() {
		return this._clearColor.a;
	}
	setClearAlpha(e) {
		this._clearColor.a = e;
	}
	getClearDepth() {
		return this._clearDepth;
	}
	setClearDepth(e) {
		this._clearDepth = e;
	}
	getClearStencil() {
		return this._clearStencil;
	}
	setClearStencil(e) {
		this._clearStencil = e;
	}
	isOccluded(e) {
		let t = this._currentRenderContext;
		return t && this.backend.isOccluded(t, e);
	}
	clear(e = !0, t = !0, n = !0) {
		if (this._initialized === !1) return console.warn("THREE.Renderer: .clear() called before the backend is initialized. Try using .clearAsync() instead."), this.clearAsync(e, t, n);
		let r = this._renderTarget || this._getFrameBufferTarget(), i = null;
		if (r !== null) {
			this._textures.updateRenderTarget(r);
			let e = this._textures.get(r);
			i = this._renderContexts.getForClear(r), i.textures = e.textures, i.depthTexture = e.depthTexture, i.width = e.width, i.height = e.height, i.renderTarget = r, i.depth = r.depthBuffer, i.stencil = r.stencilBuffer, i.clearColorValue = this.backend.getClearColor(), i.activeCubeFace = this.getActiveCubeFace(), i.activeMipmapLevel = this.getActiveMipmapLevel();
		}
		this.backend.clear(e, t, n, i), r !== null && this._renderTarget === null && this._renderOutput(r);
	}
	clearColor() {
		return this.clear(!0, !1, !1);
	}
	clearDepth() {
		return this.clear(!1, !0, !1);
	}
	clearStencil() {
		return this.clear(!1, !1, !0);
	}
	async clearAsync(e = !0, t = !0, n = !0) {
		this._initialized === !1 && await this.init(), this.clear(e, t, n);
	}
	async clearColorAsync() {
		this.clearAsync(!0, !1, !1);
	}
	async clearDepthAsync() {
		this.clearAsync(!1, !0, !1);
	}
	async clearStencilAsync() {
		this.clearAsync(!1, !1, !0);
	}
	get currentToneMapping() {
		return this.isOutputTarget ? this.toneMapping : 0;
	}
	get currentColorSpace() {
		return this.isOutputTarget ? this.outputColorSpace : k.workingColorSpace;
	}
	get isOutputTarget() {
		return this._renderTarget === this._outputRenderTarget || this._renderTarget === null;
	}
	dispose() {
		this._initialized === !0 && (this.info.dispose(), this.backend.dispose(), this._animation.dispose(), this._objects.dispose(), this._pipelines.dispose(), this._nodes.dispose(), this._bindings.dispose(), this._renderLists.dispose(), this._renderContexts.dispose(), this._textures.dispose(), this._frameBufferTarget !== null && this._frameBufferTarget.dispose(), Object.values(this.backend.timestampQueryPool).forEach((e) => {
			e !== null && e.dispose();
		})), this.setRenderTarget(null), this.setAnimationLoop(null);
	}
	setRenderTarget(e, t = 0, n = 0) {
		this._renderTarget = e, this._activeCubeFace = t, this._activeMipmapLevel = n;
	}
	getRenderTarget() {
		return this._renderTarget;
	}
	setOutputRenderTarget(e) {
		this._outputRenderTarget = e;
	}
	getOutputRenderTarget() {
		return this._outputRenderTarget;
	}
	_resetXRState() {
		this.backend.setXRTarget(null), this.setOutputRenderTarget(null), this.setRenderTarget(null), this._frameBufferTarget.dispose(), this._frameBufferTarget = null;
	}
	setRenderObjectFunction(e) {
		this._renderObjectFunction = e;
	}
	getRenderObjectFunction() {
		return this._renderObjectFunction;
	}
	compute(e, t = null) {
		if (this._isDeviceLost === !0) return;
		if (this._initialized === !1) return console.warn("THREE.Renderer: .compute() called before the backend is initialized. Try using .computeAsync() instead."), this.computeAsync(e);
		let n = this._nodes.nodeFrame, r = n.renderId;
		this.info.calls++, this.info.compute.calls++, this.info.compute.frameCalls++, n.renderId = this.info.calls;
		let i = this.backend, a = this._pipelines, o = this._bindings, s = this._nodes, c = Array.isArray(e) ? e : [e];
		if (c[0] === void 0 || c[0].isComputeNode !== !0) throw Error("THREE.Renderer: .compute() expects a ComputeNode.");
		i.beginCompute(e);
		for (let n of c) {
			if (a.has(n) === !1) {
				let e = () => {
					n.removeEventListener("dispose", e), a.delete(n), o.delete(n), s.delete(n);
				};
				n.addEventListener("dispose", e);
				let t = n.onInitFunction;
				t !== null && t.call(n, { renderer: this });
			}
			s.updateForCompute(n), o.updateForCompute(n);
			let r = o.getForCompute(n), c = a.getForCompute(n, r);
			i.compute(e, n, r, c, t);
		}
		i.finishCompute(e), n.renderId = r;
	}
	async computeAsync(e, t = null) {
		this._initialized === !1 && await this.init(), this.compute(e, t);
	}
	async hasFeatureAsync(e) {
		return this._initialized === !1 && await this.init(), this.backend.hasFeature(e);
	}
	async resolveTimestampsAsync(e = "render") {
		return this._initialized === !1 && await this.init(), this.backend.resolveTimestampsAsync(e);
	}
	hasFeature(e) {
		return this._initialized === !1 ? (console.warn("THREE.Renderer: .hasFeature() called before the backend is initialized. Try using .hasFeatureAsync() instead."), !1) : this.backend.hasFeature(e);
	}
	hasInitialized() {
		return this._initialized;
	}
	async initTextureAsync(e) {
		this._initialized === !1 && await this.init(), this._textures.updateTexture(e);
	}
	initTexture(e) {
		this._initialized === !1 && console.warn("THREE.Renderer: .initTexture() called before the backend is initialized. Try using .initTextureAsync() instead."), this._textures.updateTexture(e);
	}
	copyFramebufferToTexture(e, t = null) {
		if (t !== null) {
			if (t.isVector2) t = ox.set(t.x, t.y, e.image.width, e.image.height).floor();
			else if (t.isVector4) t = ox.copy(t).floor();
			else {
				console.error("THREE.Renderer.copyFramebufferToTexture: Invalid rectangle.");
				return;
			}
		} else t = ox.set(0, 0, e.image.width, e.image.height);
		let n = this._currentRenderContext, r;
		n === null ? (r = this._renderTarget || this._getFrameBufferTarget(), r !== null && (this._textures.updateRenderTarget(r), n = this._textures.get(r))) : r = n.renderTarget, this._textures.updateTexture(e, { renderTarget: r }), this.backend.copyFramebufferToTexture(e, n, t);
	}
	copyTextureToTexture(e, t, n = null, r = null, i = 0, a = 0) {
		this._textures.updateTexture(e), this._textures.updateTexture(t), this.backend.copyTextureToTexture(e, t, n, r, i, a);
	}
	async readRenderTargetPixelsAsync(e, t, n, r, i, a = 0, o = 0) {
		return this.backend.copyTextureToBuffer(e.textures[a], t, n, r, i, o);
	}
	_projectObject(e, t, n, r, i) {
		if (e.visible === !1) return;
		if (e.layers.test(t.layers)) {
			if (e.isGroup) n = e.renderOrder, e.isClippingGroup && e.enabled && (i = i.getGroupContext(e));
			else if (e.isLOD) e.autoUpdate === !0 && e.update(t);
			else if (e.isLight) r.pushLight(e);
			else if (e.isSprite) {
				let a = t.isArrayCamera ? ix : rx;
				if (!e.frustumCulled || a.intersectsSprite(e, t)) {
					this.sortObjects === !0 && ox.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ax);
					let { geometry: t, material: a } = e;
					a.visible && r.push(e, t, a, n, ox.z, null, i);
				}
			} else if (e.isLineLoop) console.error("THREE.Renderer: Objects of type THREE.LineLoop are not supported. Please use THREE.Line or THREE.LineSegments.");
			else if (e.isMesh || e.isLine || e.isPoints) {
				let a = t.isArrayCamera ? ix : rx;
				if (!e.frustumCulled || a.intersectsObject(e, t)) {
					let { geometry: t, material: a } = e;
					if (this.sortObjects === !0 && (t.boundingSphere === null && t.computeBoundingSphere(), ox.copy(t.boundingSphere.center).applyMatrix4(e.matrixWorld).applyMatrix4(ax)), Array.isArray(a)) {
						let o = t.groups;
						for (let s = 0, c = o.length; s < c; s++) {
							let c = o[s], l = a[c.materialIndex];
							l && l.visible && r.push(e, t, l, n, ox.z, c, i);
						}
					} else a.visible && r.push(e, t, a, n, ox.z, null, i);
				}
			}
		}
		if (e.isBundleGroup === !0 && this.backend.beginBundle !== void 0) {
			let n = r;
			r = this._renderLists.get(e, t), r.begin(), n.pushBundle({
				bundleGroup: e,
				camera: t,
				renderList: r
			}), r.finish();
		}
		let a = e.children;
		for (let e = 0, o = a.length; e < o; e++) this._projectObject(a[e], t, n, r, i);
	}
	_renderBundles(e, t, n) {
		for (let r of e) this._renderBundle(r, t, n);
	}
	_renderTransparents(e, t, n, r, i) {
		if (t.length > 0) {
			for (let { material: e } of t) e.side = 1;
			this._renderObjects(t, n, r, i, "backSide");
			for (let { material: e } of t) e.side = 0;
			this._renderObjects(e, n, r, i);
			for (let { material: e } of t) e.side = 2;
		} else this._renderObjects(e, n, r, i);
	}
	_renderObjects(e, t, n, r, i = null) {
		for (let a = 0, o = e.length; a < o; a++) {
			let { object: o, geometry: s, material: c, group: l, clippingContext: u } = e[a];
			this._currentRenderObjectFunction(o, n, t, s, c, l, r, u, i);
		}
	}
	renderObject(e, t, n, r, i, a, o, s = null, c = null) {
		let l, u, d;
		if (e.onBeforeRender(this, t, n, r, i, a), i.allowOverride === !0 && t.overrideMaterial !== null) {
			let e = t.overrideMaterial;
			i.positionNode && i.positionNode.isNode && (l = e.positionNode, e.positionNode = i.positionNode), e.alphaTest = i.alphaTest, e.alphaMap = i.alphaMap, e.transparent = i.transparent || i.transmission > 0, e.isShadowPassMaterial && (e.side = i.shadowSide === null ? i.side : i.shadowSide, i.depthNode && i.depthNode.isNode && (d = e.depthNode, e.depthNode = i.depthNode), i.castShadowNode && i.castShadowNode.isNode && (u = e.colorNode, e.colorNode = i.castShadowNode), i.castShadowPositionNode && i.castShadowPositionNode.isNode && (l = e.positionNode, e.positionNode = i.castShadowPositionNode)), i = e;
		}
		i.transparent === !0 && i.side === 2 && i.forceSinglePass === !1 ? (i.side = 1, this._handleObjectFunction(e, i, t, n, o, a, s, "backSide"), i.side = 0, this._handleObjectFunction(e, i, t, n, o, a, s, c), i.side = 2) : this._handleObjectFunction(e, i, t, n, o, a, s, c), l !== void 0 && (t.overrideMaterial.positionNode = l), d !== void 0 && (t.overrideMaterial.depthNode = d), u !== void 0 && (t.overrideMaterial.colorNode = u), e.onAfterRender(this, t, n, r, i, a);
	}
	_renderObjectDirect(e, t, n, r, i, a, o, s) {
		let c = this._objects.get(e, t, n, r, i, this._currentRenderContext, o, s);
		c.drawRange = e.geometry.drawRange, c.group = a;
		let l = this._nodes.needsRefresh(c);
		l && (this._nodes.updateBefore(c), this._geometries.updateForRender(c), this._nodes.updateForRender(c), this._bindings.updateForRender(c)), this._pipelines.updateForRender(c), this._currentRenderBundle !== null && (this.backend.get(this._currentRenderBundle).renderObjects.push(c), c.bundle = this._currentRenderBundle.bundleGroup), this.backend.draw(c, this.info), l && this._nodes.updateAfter(c);
	}
	_createObjectPipeline(e, t, n, r, i, a, o, s) {
		let c = this._objects.get(e, t, n, r, i, this._currentRenderContext, o, s);
		c.drawRange = e.geometry.drawRange, c.group = a, this._nodes.updateBefore(c), this._geometries.updateForRender(c), this._nodes.updateForRender(c), this._bindings.updateForRender(c), this._pipelines.getForRender(c, this._compilationPromises), this._nodes.updateAfter(c);
	}
	get compile() {
		return this.compileAsync;
	}
}, cx = class {
	constructor(e = "") {
		this.name = e, this.visibility = 0;
	}
	setVisibility(e) {
		this.visibility |= e;
	}
	clone() {
		return Object.assign(new this.constructor(), this);
	}
};
function lx(e) {
	return e + (d_ - e % d_) % d_;
}
var ux = class extends cx {
	constructor(e, t = null) {
		super(e), this.isBuffer = !0, this.bytesPerElement = Float32Array.BYTES_PER_ELEMENT, this._buffer = t;
	}
	get byteLength() {
		return lx(this._buffer.byteLength);
	}
	get buffer() {
		return this._buffer;
	}
	update() {
		return !0;
	}
}, dx = class extends ux {
	constructor(e, t = null) {
		super(e, t), this.isUniformBuffer = !0;
	}
}, fx = 0, px = class extends dx {
	constructor(e, t) {
		super("UniformBuffer_" + fx++, e ? e.value : null), this.nodeUniform = e, this.groupNode = t;
	}
	get buffer() {
		return this.nodeUniform.value;
	}
}, mx = class extends dx {
	constructor(e) {
		super(e), this.isUniformsGroup = !0, this._values = null, this.uniforms = [];
	}
	addUniform(e) {
		return this.uniforms.push(e), this;
	}
	removeUniform(e) {
		let t = this.uniforms.indexOf(e);
		return t !== -1 && this.uniforms.splice(t, 1), this;
	}
	get values() {
		return this._values === null && (this._values = Array.from(this.buffer)), this._values;
	}
	get buffer() {
		let e = this._buffer;
		if (e === null) {
			let t = this.byteLength;
			e = new Float32Array(new ArrayBuffer(t)), this._buffer = e;
		}
		return e;
	}
	get byteLength() {
		let e = this.bytesPerElement, t = 0;
		for (let n = 0, r = this.uniforms.length; n < r; n++) {
			let r = this.uniforms[n], i = r.boundary, a = r.itemSize * e, o = t % d_, s = o % i, c = o + s;
			t += s, c !== 0 && d_ - c < a && (t += d_ - c), r.offset = t / e, t += a;
		}
		return Math.ceil(t / d_) * d_;
	}
	update() {
		let e = !1;
		for (let t of this.uniforms) this.updateByType(t) === !0 && (e = !0);
		return e;
	}
	updateByType(e) {
		if (e.isNumberUniform) return this.updateNumber(e);
		if (e.isVector2Uniform) return this.updateVector2(e);
		if (e.isVector3Uniform) return this.updateVector3(e);
		if (e.isVector4Uniform) return this.updateVector4(e);
		if (e.isColorUniform) return this.updateColor(e);
		if (e.isMatrix3Uniform) return this.updateMatrix3(e);
		if (e.isMatrix4Uniform) return this.updateMatrix4(e);
		console.error("THREE.WebGPUUniformsGroup: Unsupported uniform type.", e);
	}
	updateNumber(e) {
		let t = !1, n = this.values, r = e.getValue(), i = e.offset, a = e.getType();
		if (n[i] !== r) {
			let e = this._getBufferForType(a);
			e[i] = n[i] = r, t = !0;
		}
		return t;
	}
	updateVector2(e) {
		let t = !1, n = this.values, r = e.getValue(), i = e.offset, a = e.getType();
		if (n[i + 0] !== r.x || n[i + 1] !== r.y) {
			let e = this._getBufferForType(a);
			e[i + 0] = n[i + 0] = r.x, e[i + 1] = n[i + 1] = r.y, t = !0;
		}
		return t;
	}
	updateVector3(e) {
		let t = !1, n = this.values, r = e.getValue(), i = e.offset, a = e.getType();
		if (n[i + 0] !== r.x || n[i + 1] !== r.y || n[i + 2] !== r.z) {
			let e = this._getBufferForType(a);
			e[i + 0] = n[i + 0] = r.x, e[i + 1] = n[i + 1] = r.y, e[i + 2] = n[i + 2] = r.z, t = !0;
		}
		return t;
	}
	updateVector4(e) {
		let t = !1, n = this.values, r = e.getValue(), i = e.offset, a = e.getType();
		if (n[i + 0] !== r.x || n[i + 1] !== r.y || n[i + 2] !== r.z || n[i + 4] !== r.w) {
			let e = this._getBufferForType(a);
			e[i + 0] = n[i + 0] = r.x, e[i + 1] = n[i + 1] = r.y, e[i + 2] = n[i + 2] = r.z, e[i + 3] = n[i + 3] = r.w, t = !0;
		}
		return t;
	}
	updateColor(e) {
		let t = !1, n = this.values, r = e.getValue(), i = e.offset;
		if (n[i + 0] !== r.r || n[i + 1] !== r.g || n[i + 2] !== r.b) {
			let e = this.buffer;
			e[i + 0] = n[i + 0] = r.r, e[i + 1] = n[i + 1] = r.g, e[i + 2] = n[i + 2] = r.b, t = !0;
		}
		return t;
	}
	updateMatrix3(e) {
		let t = !1, n = this.values, r = e.getValue().elements, i = e.offset;
		if (n[i + 0] !== r[0] || n[i + 1] !== r[1] || n[i + 2] !== r[2] || n[i + 4] !== r[3] || n[i + 5] !== r[4] || n[i + 6] !== r[5] || n[i + 8] !== r[6] || n[i + 9] !== r[7] || n[i + 10] !== r[8]) {
			let e = this.buffer;
			e[i + 0] = n[i + 0] = r[0], e[i + 1] = n[i + 1] = r[1], e[i + 2] = n[i + 2] = r[2], e[i + 4] = n[i + 4] = r[3], e[i + 5] = n[i + 5] = r[4], e[i + 6] = n[i + 6] = r[5], e[i + 8] = n[i + 8] = r[6], e[i + 9] = n[i + 9] = r[7], e[i + 10] = n[i + 10] = r[8], t = !0;
		}
		return t;
	}
	updateMatrix4(e) {
		let t = !1, n = this.values, r = e.getValue().elements, i = e.offset;
		return gx(n, r, i) === !1 && (this.buffer.set(r, i), hx(n, r, i), t = !0), t;
	}
	_getBufferForType(e) {
		return e === "int" || e === "ivec2" || e === "ivec3" || e === "ivec4" ? new Int32Array(this.buffer.buffer) : e === "uint" || e === "uvec2" || e === "uvec3" || e === "uvec4" ? new Uint32Array(this.buffer.buffer) : this.buffer;
	}
};
function hx(e, t, n) {
	for (let r = 0, i = t.length; r < i; r++) e[n + r] = t[r];
}
function gx(e, t, n) {
	for (let r = 0, i = t.length; r < i; r++) if (e[n + r] !== t[r]) return !1;
	return !0;
}
var _x = 0, vx = class extends mx {
	constructor(e, t) {
		super(e), this.id = _x++, this.groupNode = t, this.isNodeUniformsGroup = !0;
	}
}, yx = class extends cx {
	constructor(e, t) {
		super(e), this.texture = t, this.version = t ? t.version : 0, this.generation = null, this.isSampler = !0;
	}
	set texture(e) {
		if (this._texture === e) return;
		let t = () => {
			this._texture = null, this.generation = null, this.version = 0;
		};
		this._texture && this._texture.removeEventListener("dispose", t), this._texture = e, this.generation = null, this.version = 0, this._texture && this._texture.addEventListener("dispose", t);
	}
	get texture() {
		return this._texture;
	}
	update() {
		let { texture: e, version: t } = this;
		return t !== e.version && (this.version = e.version, !0);
	}
	clone() {
		let e = super.clone();
		return e._texture = null, e.texture = this.texture, e;
	}
}, bx = 0, xx = class extends yx {
	constructor(e, t) {
		super(e, t), this.id = bx++, this.store = !1, this.isSampledTexture = !0;
	}
}, Sx = class extends xx {
	constructor(e, t, n, r = null) {
		super(e, t ? t.value : null), this.textureNode = t, this.groupNode = n, this.access = r;
	}
	update() {
		let { textureNode: e } = this;
		return this.texture === e.value ? super.update() : (this.texture = e.value, !0);
	}
}, Cx = class extends Sx {
	constructor(e, t, n, r = null) {
		super(e, t, n, r), this.isSampledCubeTexture = !0;
	}
}, wx = class extends Sx {
	constructor(e, t, n, r = null) {
		super(e, t, n, r), this.isSampledTexture3D = !0;
	}
}, Tx = {
	textureDimensions: "textureSize",
	equals: "equal",
	bitcast_float_int: "floatBitsToInt",
	bitcast_int_float: "intBitsToFloat",
	bitcast_uint_float: "uintBitsToFloat",
	bitcast_float_uint: "floatBitsToUint"
}, Ex = {
	low: "lowp",
	medium: "mediump",
	high: "highp"
}, Dx = {
	swizzleAssign: !0,
	storageBuffer: !1
}, Ox = {
	perspective: "smooth",
	linear: "noperspective"
}, kx = { centroid: "centroid" }, Ax = "\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\nprecision highp samplerCube;\nprecision highp sampler2DArray;\n\nprecision highp usampler2D;\nprecision highp usampler3D;\nprecision highp usamplerCube;\nprecision highp usampler2DArray;\n\nprecision highp isampler2D;\nprecision highp isampler3D;\nprecision highp isamplerCube;\nprecision highp isampler2DArray;\n\nprecision lowp sampler2DShadow;\nprecision lowp sampler2DArrayShadow;\nprecision lowp samplerCubeShadow;\n", jx = class extends ob {
	constructor(e, t) {
		super(e, t, new Ob()), this.uniformGroups = {}, this.transforms = [], this.extensions = {}, this.builtins = {
			vertex: [],
			fragment: [],
			compute: []
		};
	}
	needsToWorkingColorSpace(e) {
		return e.isVideoTexture === !0 && e.colorSpace !== "";
	}
	getMethod(e) {
		return Tx[e] || e;
	}
	getBitcastMethod(e, t) {
		return Tx[`bitcast_${t}_${e}`];
	}
	getTernary(e, t, n) {
		return `${e} ? ${t} : ${n}`;
	}
	getOutputStructName() {
		return "";
	}
	buildFunctionCode(e) {
		let t = e.layout, n = this.flowShaderNode(e), r = [];
		for (let e of t.inputs) r.push(this.getType(e.type) + " " + e.name);
		return `${this.getType(t.type)} ${t.name}( ${r.join(", ")} ) {

	${n.vars}

${n.code}
	return ${n.result};

}`;
	}
	setupPBO(e) {
		let t = e.value;
		if (t.pbo === void 0) {
			let e = t.array, n = t.count * t.itemSize, { itemSize: r } = t, i = t.array.constructor.name.toLowerCase().includes("int"), a = i ? S : x;
			r === 2 ? a = i ? ee : C : r === 3 ? a = i ? 1032 : _ : r === 4 && (a = i ? te : v);
			let p = {
				Float32Array: f,
				Uint8Array: o,
				Uint16Array: l,
				Uint32Array: d,
				Int8Array: s,
				Int16Array: c,
				Int32Array: u,
				Uint8ClampedArray: o
			}, m = 2 ** Math.ceil(Math.log2(Math.sqrt(n / r))), h = Math.ceil(n / r / m);
			m * h * r < n && h++;
			let g = m * h * r, y = new e.constructor(g);
			y.set(e, 0), t.array = y;
			let b = new fi(t.array, m, h, a, p[t.array.constructor.name] || 1015);
			b.needsUpdate = !0, b.isPBOTexture = !0;
			let ne = new Gu(b, null, null);
			ne.setPrecision("high"), t.pboNode = ne, t.pbo = ne.value, this.getUniformFromNode(t.pboNode, "texture", this.shaderStage, this.context.nodeName);
		}
	}
	getPropertyName(e, t = this.shaderStage) {
		return e.isNodeUniform && e.node.isTextureNode !== !0 && e.node.isBufferNode !== !0 ? t.charAt(0) + "_" + e.name : super.getPropertyName(e, t);
	}
	generatePBO(e) {
		let { node: t, indexNode: n } = e, r = t.value;
		if (this.renderer.backend.has(r)) {
			let e = this.renderer.backend.get(r);
			e.pbo = r.pbo;
		}
		let i = this.getUniformFromNode(r.pboNode, "texture", this.shaderStage, this.context.nodeName), a = this.getPropertyName(i);
		this.increaseUsage(n);
		let o = n.build(this, "uint"), s = this.getDataFromNode(e), c = s.propertyName;
		if (c === void 0) {
			let n = this.getVarFromNode(e);
			c = this.getPropertyName(n);
			let i = this.getDataFromNode(t), l = i.propertySizeName;
			l === void 0 && (l = c + "Size", this.getVarFromNode(t, l, "uint"), this.addLineFlowCode(`${l} = uint( textureSize( ${a}, 0 ).x )`, e), i.propertySizeName = l);
			let { itemSize: u } = r, d = "." + go.join("").slice(0, u), f = `ivec2(${o} % ${l}, ${o} / ${l})`, p = this.generateTextureLoad(null, a, f, null, null, "0"), m = "vec4";
			r.pbo.type === 1014 ? m = "uvec4" : r.pbo.type === 1013 && (m = "ivec4"), this.addLineFlowCode(`${c} = ${m}(${p})${d}`, e), s.propertyName = c;
		}
		return c;
	}
	generateTextureLoad(e, t, n, r, i, a = "0") {
		let o;
		return o = r ? i ? `texelFetchOffset( ${t}, ivec3( ${n}, ${r} ), ${a}, ${i} )` : `texelFetch( ${t}, ivec3( ${n}, ${r} ), ${a} )` : i ? `texelFetchOffset( ${t}, ${n}, ${a}, ${i} )` : `texelFetch( ${t}, ${n}, ${a} )`, e !== null && e.isDepthTexture && (o += ".x"), o;
	}
	generateTexture(e, t, n, r, i) {
		return r && (n = `vec3( ${n}, ${r} )`), e.isDepthTexture ? i ? `textureOffset( ${t}, ${n}, ${i} ).x` : `texture( ${t}, ${n} ).x` : i ? `textureOffset( ${t}, ${n}, ${i} )` : `texture( ${t}, ${n} )`;
	}
	generateTextureLevel(e, t, n, r, i) {
		return i ? `textureLodOffset( ${t}, ${n}, ${r}, ${i} )` : `textureLod( ${t}, ${n}, ${r} )`;
	}
	generateTextureBias(e, t, n, r, i) {
		return i ? `textureOffset( ${t}, ${n}, ${i}, ${r} )` : `texture( ${t}, ${n}, ${r} )`;
	}
	generateTextureGrad(e, t, n, r, i) {
		return i ? `textureGradOffset( ${t}, ${n}, ${r[0]}, ${r[1]}, ${i} )` : `textureGrad( ${t}, ${n}, ${r[0]}, ${r[1]} )`;
	}
	generateTextureCompare(e, t, n, r, i, a, o = this.shaderStage) {
		if (o === "fragment") return i ? a ? `textureOffset( ${t}, vec4( ${n}, ${i}, ${r} ), ${a} )` : `texture( ${t}, vec4( ${n}, ${i}, ${r} ) )` : a ? `textureOffset( ${t}, vec3( ${n}, ${r} ), ${a} )` : `texture( ${t}, vec3( ${n}, ${r} ) )`;
		console.error(`WebGPURenderer: THREE.DepthTexture.compareFunction() does not support ${o} shader.`);
	}
	getVars(e) {
		let t = [], n = this.vars[e];
		if (n !== void 0) for (let e of n) t.push(`${this.getVar(e.type, e.name, e.count)};`);
		return t.join("\n	");
	}
	getUniforms(e) {
		let t = this.uniforms[e], n = [], r = {};
		for (let i of t) {
			let t = null, a = !1;
			if (i.type === "texture" || i.type === "texture3D") {
				let e = i.node.value, n = "";
				(e.isDataTexture === !0 || e.isData3DTexture === !0) && (e.type === 1014 ? n = "u" : e.type === 1013 && (n = "i")), t = i.type === "texture3D" && e.isArrayTexture === !1 ? `${n}sampler3D ${i.name};` : e.compareFunction ? e.isArrayTexture === !0 ? `sampler2DArrayShadow ${i.name};` : `sampler2DShadow ${i.name};` : e.isArrayTexture === !0 || e.isDataArrayTexture === !0 || e.isCompressedArrayTexture === !0 ? `${n}sampler2DArray ${i.name};` : `${n}sampler2D ${i.name};`;
			} else if (i.type === "cubeTexture") t = `samplerCube ${i.name};`;
			else if (i.type === "buffer") {
				let e = i.node, n = this.getType(e.bufferType), r = e.bufferCount, a = r > 0 ? r : "";
				t = `${e.name} {\n\t${n} ${i.name}[${a}];\n};\n`;
			} else t = `${this.getVectorType(i.type)} ${this.getPropertyName(i, e)};`, a = !0;
			let o = i.node.precision;
			if (o !== null && (t = Ex[o] + " " + t), a) {
				t = "	" + t;
				let e = i.groupNode.name;
				(r[e] || (r[e] = [])).push(t);
			} else t = "uniform " + t, n.push(t);
		}
		let i = "";
		for (let t in r) {
			let n = r[t];
			i += this._getGLSLUniformStruct(e + "_" + t, n.join("\n")) + "\n";
		}
		return i += n.join("\n"), i;
	}
	getTypeFromAttribute(e) {
		let t = super.getTypeFromAttribute(e);
		if (/^[iu]/.test(t) && e.gpuType !== 1013) {
			let n = e;
			e.isInterleavedBufferAttribute && (n = e.data);
			let r = n.array;
			r instanceof Uint32Array || r instanceof Int32Array || (t = t.slice(1));
		}
		return t;
	}
	getAttributes(e) {
		let t = "";
		if (e === "vertex" || e === "compute") {
			let e = this.getAttributesArray(), n = 0;
			for (let r of e) t += `layout( location = ${n++} ) in ${r.type} ${r.name};\n`;
		}
		return t;
	}
	getStructMembers(e) {
		let t = [];
		for (let n of e.members) t.push(`\t${n.type} ${n.name};`);
		return t.join("\n");
	}
	getStructs(e) {
		let t = [], n = this.structs[e], r = [];
		for (let e of n) if (e.output) for (let t of e.members) r.push(`layout( location = ${t.index} ) out ${t.type} ${t.name};`);
		else {
			let n = "struct " + e.name + " {\n";
			n += this.getStructMembers(e), n += "\n};\n", t.push(n);
		}
		return r.length === 0 && r.push("layout( location = 0 ) out vec4 fragColor;"), "\n" + r.join("\n") + "\n\n" + t.join("\n");
	}
	getVaryings(e) {
		let t = "", n = this.varyings;
		if (e === "vertex" || e === "compute") for (let r of n) {
			e === "compute" && (r.needsInterpolation = !0);
			let n = this.getType(r.type);
			if (r.needsInterpolation) {
				if (r.interpolationType) {
					let e = Ox[r.interpolationType] || r.interpolationType, i = kx[r.interpolationSampling] || "";
					t += `${e} ${i} out ${n} ${r.name};\n`;
				} else {
					let e = n.includes("int") || n.includes("uv") || n.includes("iv") ? "flat " : "";
					t += `${e}out ${n} ${r.name};\n`;
				}
			} else t += `${n} ${r.name};\n`;
		}
		else if (e === "fragment") {
			for (let e of n) if (e.needsInterpolation) {
				let n = this.getType(e.type);
				if (e.interpolationType) {
					let r = Ox[e.interpolationType] || e.interpolationType, i = kx[e.interpolationSampling] || "";
					t += `${r} ${i} in ${n} ${e.name};\n`;
				} else {
					let r = n.includes("int") || n.includes("uv") || n.includes("iv") ? "flat " : "";
					t += `${r}in ${n} ${e.name};\n`;
				}
			}
		}
		for (let n of this.builtins[e]) t += `${n};\n`;
		return t;
	}
	getVertexIndex() {
		return "uint( gl_VertexID )";
	}
	getInstanceIndex() {
		return "uint( gl_InstanceID )";
	}
	getInvocationLocalIndex() {
		return `uint( gl_InstanceID ) % ${this.object.workgroupSize.reduce((e, t) => e * t, 1)}u`;
	}
	getDrawIndex() {
		return this.renderer.backend.extensions.has("WEBGL_multi_draw") ? "uint( gl_DrawID )" : null;
	}
	getFrontFacing() {
		return "gl_FrontFacing";
	}
	getFragCoord() {
		return "gl_FragCoord.xy";
	}
	getFragDepth() {
		return "gl_FragDepth";
	}
	enableExtension(e, t, n = this.shaderStage) {
		let r = this.extensions[n] || (this.extensions[n] = /* @__PURE__ */ new Map());
		r.has(e) === !1 && r.set(e, {
			name: e,
			behavior: t
		});
	}
	getExtensions(e) {
		let t = [];
		if (e === "vertex") {
			let t = this.renderer.backend.extensions;
			this.object.isBatchedMesh && t.has("WEBGL_multi_draw") && this.enableExtension("GL_ANGLE_multi_draw", "require", e);
		}
		let n = this.extensions[e];
		if (n !== void 0) for (let { name: e, behavior: r } of n.values()) t.push(`#extension ${e} : ${r}`);
		return t.join("\n");
	}
	getClipDistance() {
		return "gl_ClipDistance";
	}
	isAvailable(e) {
		let t = Dx[e];
		if (t === void 0) {
			let n;
			switch (t = !1, e) {
				case "float32Filterable":
					n = "OES_texture_float_linear";
					break;
				case "clipDistance": n = "WEBGL_clip_cull_distance";
			}
			if (n !== void 0) {
				let e = this.renderer.backend.extensions;
				e.has(n) && (e.get(n), t = !0);
			}
			Dx[e] = t;
		}
		return t;
	}
	isFlipY() {
		return !0;
	}
	enableHardwareClipping(e) {
		this.enableExtension("GL_ANGLE_clip_cull_distance", "require"), this.builtins.vertex.push(`out float gl_ClipDistance[ ${e} ]`);
	}
	enableMultiview() {
		this.enableExtension("GL_OVR_multiview2", "require", "fragment"), this.enableExtension("GL_OVR_multiview2", "require", "vertex"), this.builtins.vertex.push("layout(num_views = 2) in");
	}
	registerTransform(e, t) {
		this.transforms.push({
			varyingName: e,
			attributeNode: t
		});
	}
	getTransforms() {
		let e = this.transforms, t = "";
		for (let n = 0; n < e.length; n++) {
			let r = e[n], i = this.getPropertyName(r.attributeNode);
			i && (t += `${r.varyingName} = ${i};\n\t`);
		}
		return t;
	}
	_getGLSLUniformStruct(e, t) {
		return `
layout( std140 ) uniform ${e} {
${t}
};`;
	}
	_getGLSLVertexCode(e) {
		return `#version 300 es

${this.getSignature()}

// extensions
${e.extensions}

// precision
${Ax}

// uniforms
${e.uniforms}

// varyings
${e.varyings}

// attributes
${e.attributes}

// codes
${e.codes}

void main() {

	// vars
	${e.vars}

	// transforms
	${e.transforms}

	// flow
	${e.flow}

	gl_PointSize = 1.0;

}
`;
	}
	_getGLSLFragmentCode(e) {
		return `#version 300 es

${this.getSignature()}

// extensions
${e.extensions}

// precision
${Ax}

// uniforms
${e.uniforms}

// varyings
${e.varyings}

// codes
${e.codes}

// structs
${e.structs}

void main() {

	// vars
	${e.vars}

	// flow
	${e.flow}

}
`;
	}
	buildCode() {
		let e = this.material === null ? { compute: {} } : {
			fragment: {},
			vertex: {}
		};
		this.sortBindingGroups();
		for (let t in e) {
			let n = "// code\n\n";
			n += this.flowCode[t];
			let r = this.flowNodes[t], i = r[r.length - 1];
			for (let e of r) {
				let r = this.getFlowData(e), a = e.name;
				a && (n.length > 0 && (n += "\n"), n += `\t// flow -> ${a}\n\t`), n += `${r.code}\n\t`, e === i && t !== "compute" && (n += "// result\n	", t === "vertex" ? (n += "gl_Position = ", n += `${r.result};`) : t === "fragment" && (e.outputNode.isOutputStructNode || (n += "fragColor = ", n += `${r.result};`)));
			}
			let a = e[t];
			a.extensions = this.getExtensions(t), a.uniforms = this.getUniforms(t), a.attributes = this.getAttributes(t), a.varyings = this.getVaryings(t), a.vars = this.getVars(t), a.structs = this.getStructs(t), a.codes = this.getCodes(t), a.transforms = this.getTransforms(t), a.flow = n;
		}
		this.material === null ? this.computeShader = this._getGLSLVertexCode(e.compute) : (this.vertexShader = this._getGLSLVertexCode(e.vertex), this.fragmentShader = this._getGLSLFragmentCode(e.fragment));
	}
	getUniformFromNode(e, t, n, r = null) {
		let i = super.getUniformFromNode(e, t, n, r), a = this.getDataFromNode(e, n, this.globalCache), o = a.uniformGPU;
		if (o === void 0) {
			let r = e.groupNode, s = r.name, c = this.getBindGroupArray(s, n);
			if (t === "texture") o = new Sx(i.name, i.node, r), c.push(o);
			else if (t === "cubeTexture") o = new Cx(i.name, i.node, r), c.push(o);
			else if (t === "texture3D") o = new wx(i.name, i.node, r), c.push(o);
			else if (t === "buffer") {
				e.name = `NodeBuffer_${e.id}`, i.name = `buffer${e.id}`;
				let t = new px(e, r);
				t.name = e.name, c.push(t), o = t;
			} else {
				let e = this.uniformGroups[n] || (this.uniformGroups[n] = {}), a = e[s];
				a === void 0 && (a = new vx(n + "_" + s, r), e[s] = a, c.push(a)), o = this.getNodeUniform(i, t), a.addUniform(o);
			}
			a.uniformGPU = o;
		}
		return i;
	}
}, Mx = null, Nx = null, Px = class {
	constructor(e = {}) {
		this.parameters = Object.assign({}, e), this.data = /* @__PURE__ */ new WeakMap(), this.renderer = null, this.domElement = null, this.timestampQueryPool = {
			render: null,
			compute: null
		}, this.trackTimestamp = e.trackTimestamp === !0;
	}
	async init(e) {
		this.renderer = e;
	}
	get coordinateSystem() {}
	beginRender() {}
	finishRender() {}
	beginCompute() {}
	finishCompute() {}
	draw() {}
	compute() {}
	createProgram() {}
	destroyProgram() {}
	createBindings() {}
	updateBindings() {}
	updateBinding() {}
	createRenderPipeline() {}
	createComputePipeline() {}
	needsRenderUpdate() {}
	getRenderCacheKey() {}
	createNodeBuilder() {}
	createSampler() {}
	destroySampler() {}
	createDefaultTexture() {}
	createTexture() {}
	updateTexture() {}
	generateMipmaps() {}
	destroyTexture() {}
	async copyTextureToBuffer() {}
	copyTextureToTexture() {}
	copyFramebufferToTexture() {}
	createAttribute() {}
	createIndexAttribute() {}
	createStorageAttribute() {}
	updateAttribute() {}
	destroyAttribute() {}
	getContext() {}
	updateSize() {}
	updateViewport() {}
	getTimestampUID(e) {
		let t = this.get(e), n = e.isComputeNode === !0 ? "c" : "r";
		return n += ":" + t.frameCalls + ":" + e.id, n;
	}
	isOccluded() {}
	async resolveTimestampsAsync(e = "render") {
		if (!this.trackTimestamp) {
			xt("WebGPURenderer: Timestamp tracking is disabled.");
			return;
		}
		let t = this.timestampQueryPool[e];
		if (!t) {
			xt(`WebGPURenderer: No timestamp query pool for type '${e}' found.`);
			return;
		}
		let n = await t.resolveQueriesAsync();
		return this.renderer.info[e].timestamp = n, n;
	}
	async waitForGPU() {}
	async getArrayBufferAsync() {}
	async hasFeatureAsync() {}
	hasFeature() {}
	getMaxAnisotropy() {}
	getDrawingBufferSize() {
		return Mx ||= new D(), this.renderer.getDrawingBufferSize(Mx);
	}
	setScissorTest() {}
	getClearColor() {
		let e = this.renderer;
		return Nx ||= new V_(), e.getClearColor(Nx), Nx.getRGB(Nx), Nx;
	}
	getDomElement() {
		let e = this.domElement;
		return e === null && (e = this.parameters.canvas === void 0 ? yt() : this.parameters.canvas, "setAttribute" in e && e.setAttribute("data-engine", "three.js r180 webgpu"), this.domElement = e), e;
	}
	set(e, t) {
		this.data.set(e, t);
	}
	get(e) {
		let t = this.data.get(e);
		return t === void 0 && (t = {}, this.data.set(e, t)), t;
	}
	has(e) {
		return this.data.has(e);
	}
	delete(e) {
		this.data.delete(e);
	}
	dispose() {}
}, Fx = 0, Ix = class {
	constructor(e, t) {
		this.buffers = [e.bufferGPU, t], this.type = e.type, this.bufferType = e.bufferType, this.pbo = e.pbo, this.byteLength = e.byteLength, this.bytesPerElement = e.BYTES_PER_ELEMENT, this.version = e.version, this.isInteger = e.isInteger, this.activeBufferIndex = 0, this.baseId = e.id;
	}
	get id() {
		return `${this.baseId}|${this.activeBufferIndex}`;
	}
	get bufferGPU() {
		return this.buffers[this.activeBufferIndex];
	}
	get transformBuffer() {
		return this.buffers[this.activeBufferIndex ^ 1];
	}
	switchBuffers() {
		this.activeBufferIndex ^= 1;
	}
}, Lx = class {
	constructor(e) {
		this.backend = e;
	}
	createAttribute(e, t) {
		let n = this.backend, { gl: r } = n, i = e.array, a = e.usage || r.STATIC_DRAW, o = e.isInterleavedBufferAttribute ? e.data : e, s = n.get(o), c = s.bufferGPU;
		c === void 0 && (c = this._createBuffer(r, t, i, a), s.bufferGPU = c, s.bufferType = t, s.version = o.version);
		let l;
		if (i instanceof Float32Array) l = r.FLOAT;
		else if (typeof Float16Array < "u" && i instanceof Float16Array) l = r.HALF_FLOAT;
		else if (i instanceof Uint16Array) l = e.isFloat16BufferAttribute ? r.HALF_FLOAT : r.UNSIGNED_SHORT;
		else if (i instanceof Int16Array) l = r.SHORT;
		else if (i instanceof Uint32Array) l = r.UNSIGNED_INT;
		else if (i instanceof Int32Array) l = r.INT;
		else if (i instanceof Int8Array) l = r.BYTE;
		else if (i instanceof Uint8Array) l = r.UNSIGNED_BYTE;
		else if (i instanceof Uint8ClampedArray) l = r.UNSIGNED_BYTE;
		else throw Error("THREE.WebGLBackend: Unsupported buffer data format: " + i);
		let u = {
			bufferGPU: c,
			bufferType: t,
			type: l,
			byteLength: i.byteLength,
			bytesPerElement: i.BYTES_PER_ELEMENT,
			version: e.version,
			pbo: e.pbo,
			isInteger: l === r.INT || l === r.UNSIGNED_INT || e.gpuType === 1013,
			id: Fx++
		};
		if (e.isStorageBufferAttribute || e.isStorageInstancedBufferAttribute) {
			let e = this._createBuffer(r, t, i, a);
			u = new Ix(u, e);
		}
		n.set(e, u);
	}
	updateAttribute(e) {
		let t = this.backend, { gl: n } = t, r = e.array, i = e.isInterleavedBufferAttribute ? e.data : e, a = t.get(i), o = a.bufferType, s = e.isInterleavedBufferAttribute ? e.data.updateRanges : e.updateRanges;
		if (n.bindBuffer(o, a.bufferGPU), s.length === 0) n.bufferSubData(o, 0, r);
		else {
			for (let e = 0, t = s.length; e < t; e++) {
				let t = s[e];
				n.bufferSubData(o, t.start * r.BYTES_PER_ELEMENT, r, t.start, t.count);
			}
			i.clearUpdateRanges();
		}
		n.bindBuffer(o, null), a.version = i.version;
	}
	destroyAttribute(e) {
		let t = this.backend, { gl: n } = t;
		e.isInterleavedBufferAttribute && t.delete(e.data);
		let r = t.get(e);
		n.deleteBuffer(r.bufferGPU), t.delete(e);
	}
	async getArrayBufferAsync(e) {
		let t = this.backend, { gl: n } = t, r = e.isInterleavedBufferAttribute ? e.data : e, { bufferGPU: i } = t.get(r), a = e.array, o = a.byteLength;
		n.bindBuffer(n.COPY_READ_BUFFER, i);
		let s = n.createBuffer();
		n.bindBuffer(n.COPY_WRITE_BUFFER, s), n.bufferData(n.COPY_WRITE_BUFFER, o, n.STREAM_READ), n.copyBufferSubData(n.COPY_READ_BUFFER, n.COPY_WRITE_BUFFER, 0, 0, o), await t.utils._clientWaitAsync();
		let c = new e.array.constructor(a.length);
		return n.bindBuffer(n.COPY_WRITE_BUFFER, s), n.getBufferSubData(n.COPY_WRITE_BUFFER, 0, c), n.deleteBuffer(s), n.bindBuffer(n.COPY_READ_BUFFER, null), n.bindBuffer(n.COPY_WRITE_BUFFER, null), c.buffer;
	}
	_createBuffer(e, t, n, r) {
		let i = e.createBuffer();
		return e.bindBuffer(t, i), e.bufferData(t, n, r), e.bindBuffer(t, null), i;
	}
}, Rx, zx, Bx = class {
	constructor(e) {
		this.backend = e, this.gl = this.backend.gl, this.enabled = {}, this.currentFlipSided = null, this.currentCullFace = null, this.currentProgram = null, this.currentBlendingEnabled = !1, this.currentBlending = null, this.currentBlendSrc = null, this.currentBlendDst = null, this.currentBlendSrcAlpha = null, this.currentBlendDstAlpha = null, this.currentPremultipledAlpha = null, this.currentPolygonOffsetFactor = null, this.currentPolygonOffsetUnits = null, this.currentColorMask = null, this.currentDepthFunc = null, this.currentDepthMask = null, this.currentStencilFunc = null, this.currentStencilRef = null, this.currentStencilFuncMask = null, this.currentStencilFail = null, this.currentStencilZFail = null, this.currentStencilZPass = null, this.currentStencilMask = null, this.currentLineWidth = null, this.currentClippingPlanes = 0, this.currentVAO = null, this.currentIndex = null, this.currentBoundFramebuffers = {}, this.currentDrawbuffers = /* @__PURE__ */ new WeakMap(), this.maxTextures = this.gl.getParameter(this.gl.MAX_TEXTURE_IMAGE_UNITS), this.currentTextureSlot = null, this.currentBoundTextures = {}, this.currentBoundBufferBases = {}, this._init();
	}
	_init() {
		let e = this.gl;
		Rx = {
			100: e.FUNC_ADD,
			101: e.FUNC_SUBTRACT,
			102: e.FUNC_REVERSE_SUBTRACT
		}, zx = {
			200: e.ZERO,
			201: e.ONE,
			202: e.SRC_COLOR,
			204: e.SRC_ALPHA,
			210: e.SRC_ALPHA_SATURATE,
			208: e.DST_COLOR,
			206: e.DST_ALPHA,
			203: e.ONE_MINUS_SRC_COLOR,
			205: e.ONE_MINUS_SRC_ALPHA,
			209: e.ONE_MINUS_DST_COLOR,
			207: e.ONE_MINUS_DST_ALPHA
		};
		let t = e.getParameter(e.SCISSOR_BOX), n = e.getParameter(e.VIEWPORT);
		this.currentScissor = new A().fromArray(t), this.currentViewport = new A().fromArray(n), this._tempVec4 = new A();
	}
	enable(e) {
		let { enabled: t } = this;
		t[e] !== !0 && (this.gl.enable(e), t[e] = !0);
	}
	disable(e) {
		let { enabled: t } = this;
		t[e] !== !1 && (this.gl.disable(e), t[e] = !1);
	}
	setFlipSided(e) {
		if (this.currentFlipSided !== e) {
			let { gl: t } = this;
			e ? t.frontFace(t.CW) : t.frontFace(t.CCW), this.currentFlipSided = e;
		}
	}
	setCullFace(e) {
		let { gl: t } = this;
		e === 0 ? this.disable(t.CULL_FACE) : (this.enable(t.CULL_FACE), e !== this.currentCullFace && (e === 1 ? t.cullFace(t.BACK) : e === 2 ? t.cullFace(t.FRONT) : t.cullFace(t.FRONT_AND_BACK))), this.currentCullFace = e;
	}
	setLineWidth(e) {
		let { currentLineWidth: t, gl: n } = this;
		e !== t && (n.lineWidth(e), this.currentLineWidth = e);
	}
	setBlending(e, t, n, r, i, a, o, s) {
		let { gl: c } = this;
		if (e === 0) this.currentBlendingEnabled === !0 && (this.disable(c.BLEND), this.currentBlendingEnabled = !1);
		else if (this.currentBlendingEnabled === !1 && (this.enable(c.BLEND), this.currentBlendingEnabled = !0), e !== 5) {
			if (e !== this.currentBlending || s !== this.currentPremultipledAlpha) {
				if ((this.currentBlendEquation !== 100 || this.currentBlendEquationAlpha !== 100) && (c.blendEquation(c.FUNC_ADD), this.currentBlendEquation = 100, this.currentBlendEquationAlpha = 100), s) switch (e) {
					case 1:
						c.blendFuncSeparate(c.ONE, c.ONE_MINUS_SRC_ALPHA, c.ONE, c.ONE_MINUS_SRC_ALPHA);
						break;
					case 2:
						c.blendFunc(c.ONE, c.ONE);
						break;
					case 3:
						c.blendFuncSeparate(c.ZERO, c.ONE_MINUS_SRC_COLOR, c.ZERO, c.ONE);
						break;
					case 4:
						c.blendFuncSeparate(c.DST_COLOR, c.ONE_MINUS_SRC_ALPHA, c.ZERO, c.ONE);
						break;
					default: console.error("THREE.WebGLState: Invalid blending: ", e);
				}
				else switch (e) {
					case 1:
						c.blendFuncSeparate(c.SRC_ALPHA, c.ONE_MINUS_SRC_ALPHA, c.ONE, c.ONE_MINUS_SRC_ALPHA);
						break;
					case 2:
						c.blendFuncSeparate(c.SRC_ALPHA, c.ONE, c.ONE, c.ONE);
						break;
					case 3:
						console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
						break;
					case 4:
						console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
						break;
					default: console.error("THREE.WebGLState: Invalid blending: ", e);
				}
				this.currentBlendSrc = null, this.currentBlendDst = null, this.currentBlendSrcAlpha = null, this.currentBlendDstAlpha = null, this.currentBlending = e, this.currentPremultipledAlpha = s;
			}
		} else i ||= t, a ||= n, o ||= r, (t !== this.currentBlendEquation || i !== this.currentBlendEquationAlpha) && (c.blendEquationSeparate(Rx[t], Rx[i]), this.currentBlendEquation = t, this.currentBlendEquationAlpha = i), (n !== this.currentBlendSrc || r !== this.currentBlendDst || a !== this.currentBlendSrcAlpha || o !== this.currentBlendDstAlpha) && (c.blendFuncSeparate(zx[n], zx[r], zx[a], zx[o]), this.currentBlendSrc = n, this.currentBlendDst = r, this.currentBlendSrcAlpha = a, this.currentBlendDstAlpha = o), this.currentBlending = e, this.currentPremultipledAlpha = !1;
	}
	setColorMask(e) {
		this.currentColorMask !== e && (this.gl.colorMask(e, e, e, e), this.currentColorMask = e);
	}
	setDepthTest(e) {
		let { gl: t } = this;
		e ? this.enable(t.DEPTH_TEST) : this.disable(t.DEPTH_TEST);
	}
	setDepthMask(e) {
		this.currentDepthMask !== e && (this.gl.depthMask(e), this.currentDepthMask = e);
	}
	setDepthFunc(e) {
		if (this.currentDepthFunc !== e) {
			let { gl: t } = this;
			switch (e) {
				case 0:
					t.depthFunc(t.NEVER);
					break;
				case 1:
					t.depthFunc(t.ALWAYS);
					break;
				case 2:
					t.depthFunc(t.LESS);
					break;
				case 3:
					t.depthFunc(t.LEQUAL);
					break;
				case 4:
					t.depthFunc(t.EQUAL);
					break;
				case 5:
					t.depthFunc(t.GEQUAL);
					break;
				case 6:
					t.depthFunc(t.GREATER);
					break;
				case 7:
					t.depthFunc(t.NOTEQUAL);
					break;
				default: t.depthFunc(t.LEQUAL);
			}
			this.currentDepthFunc = e;
		}
	}
	scissor(e, t, n, r) {
		let i = this._tempVec4.set(e, t, n, r);
		if (this.currentScissor.equals(i) === !1) {
			let { gl: e } = this;
			e.scissor(i.x, i.y, i.z, i.w), this.currentScissor.copy(i);
		}
	}
	viewport(e, t, n, r) {
		let i = this._tempVec4.set(e, t, n, r);
		if (this.currentViewport.equals(i) === !1) {
			let { gl: e } = this;
			e.viewport(i.x, i.y, i.z, i.w), this.currentViewport.copy(i);
		}
	}
	setScissorTest(e) {
		let t = this.gl;
		e ? t.enable(t.SCISSOR_TEST) : t.disable(t.SCISSOR_TEST);
	}
	setStencilTest(e) {
		let { gl: t } = this;
		e ? this.enable(t.STENCIL_TEST) : this.disable(t.STENCIL_TEST);
	}
	setStencilMask(e) {
		this.currentStencilMask !== e && (this.gl.stencilMask(e), this.currentStencilMask = e);
	}
	setStencilFunc(e, t, n) {
		(this.currentStencilFunc !== e || this.currentStencilRef !== t || this.currentStencilFuncMask !== n) && (this.gl.stencilFunc(e, t, n), this.currentStencilFunc = e, this.currentStencilRef = t, this.currentStencilFuncMask = n);
	}
	setStencilOp(e, t, n) {
		(this.currentStencilFail !== e || this.currentStencilZFail !== t || this.currentStencilZPass !== n) && (this.gl.stencilOp(e, t, n), this.currentStencilFail = e, this.currentStencilZFail = t, this.currentStencilZPass = n);
	}
	setMaterial(e, t, n) {
		let { gl: r } = this;
		e.side === 2 ? this.disable(r.CULL_FACE) : this.enable(r.CULL_FACE);
		let i = e.side === 1;
		t && (i = !i), this.setFlipSided(i), e.blending === 1 && e.transparent === !1 ? this.setBlending(0) : this.setBlending(e.blending, e.blendEquation, e.blendSrc, e.blendDst, e.blendEquationAlpha, e.blendSrcAlpha, e.blendDstAlpha, e.premultipliedAlpha), this.setDepthFunc(e.depthFunc), this.setDepthTest(e.depthTest), this.setDepthMask(e.depthWrite), this.setColorMask(e.colorWrite);
		let a = e.stencilWrite;
		if (this.setStencilTest(a), a && (this.setStencilMask(e.stencilWriteMask), this.setStencilFunc(e.stencilFunc, e.stencilRef, e.stencilFuncMask), this.setStencilOp(e.stencilFail, e.stencilZFail, e.stencilZPass)), this.setPolygonOffset(e.polygonOffset, e.polygonOffsetFactor, e.polygonOffsetUnits), e.alphaToCoverage === !0 && this.backend.renderer.samples > 1 ? this.enable(r.SAMPLE_ALPHA_TO_COVERAGE) : this.disable(r.SAMPLE_ALPHA_TO_COVERAGE), n > 0 && this.currentClippingPlanes !== n) {
			let e = 12288;
			for (let t = 0; t < 8; t++) t < n ? this.enable(e + t) : this.disable(e + t);
		}
	}
	setPolygonOffset(e, t, n) {
		let { gl: r } = this;
		e ? (this.enable(r.POLYGON_OFFSET_FILL), (this.currentPolygonOffsetFactor !== t || this.currentPolygonOffsetUnits !== n) && (r.polygonOffset(t, n), this.currentPolygonOffsetFactor = t, this.currentPolygonOffsetUnits = n)) : this.disable(r.POLYGON_OFFSET_FILL);
	}
	useProgram(e) {
		return this.currentProgram !== e && (this.gl.useProgram(e), this.currentProgram = e, !0);
	}
	setVertexState(e, t = null) {
		let n = this.gl;
		return this.currentVAO !== e || this.currentIndex !== t ? (n.bindVertexArray(e), t !== null && n.bindBuffer(n.ELEMENT_ARRAY_BUFFER, t), this.currentVAO = e, this.currentIndex = t, !0) : !1;
	}
	resetVertexState() {
		let e = this.gl;
		e.bindVertexArray(null), e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, null), this.currentVAO = null, this.currentIndex = null;
	}
	bindFramebuffer(e, t) {
		let { gl: n, currentBoundFramebuffers: r } = this;
		return r[e] !== t && (n.bindFramebuffer(e, t), r[e] = t, e === n.DRAW_FRAMEBUFFER && (r[n.FRAMEBUFFER] = t), e === n.FRAMEBUFFER && (r[n.DRAW_FRAMEBUFFER] = t), !0);
	}
	drawBuffers(e, t) {
		let { gl: n } = this, r = [], i = !1;
		if (e.textures !== null) {
			r = this.currentDrawbuffers.get(t), r === void 0 && (r = [], this.currentDrawbuffers.set(t, r));
			let a = e.textures;
			if (r.length !== a.length || r[0] !== n.COLOR_ATTACHMENT0) {
				for (let e = 0, t = a.length; e < t; e++) r[e] = n.COLOR_ATTACHMENT0 + e;
				r.length = a.length, i = !0;
			}
		} else r[0] !== n.BACK && (r[0] = n.BACK, i = !0);
		i && n.drawBuffers(r);
	}
	activeTexture(e) {
		let { gl: t, currentTextureSlot: n, maxTextures: r } = this;
		e === void 0 && (e = t.TEXTURE0 + r - 1), n !== e && (t.activeTexture(e), this.currentTextureSlot = e);
	}
	bindTexture(e, t, n) {
		let { gl: r, currentTextureSlot: i, currentBoundTextures: a, maxTextures: o } = this;
		n === void 0 && (n = i === null ? r.TEXTURE0 + o - 1 : i);
		let s = a[n];
		s === void 0 && (s = {
			type: void 0,
			texture: void 0
		}, a[n] = s), (s.type !== e || s.texture !== t) && (i !== n && (r.activeTexture(n), this.currentTextureSlot = n), r.bindTexture(e, t), s.type = e, s.texture = t);
	}
	bindBufferBase(e, t, n) {
		let { gl: r } = this, i = `${e}-${t}`;
		return this.currentBoundBufferBases[i] !== n && (r.bindBufferBase(e, t, n), this.currentBoundBufferBases[i] = n, !0);
	}
	unbindTexture() {
		let { gl: e, currentTextureSlot: t, currentBoundTextures: n } = this, r = n[t];
		r !== void 0 && r.type !== void 0 && (e.bindTexture(r.type, null), r.type = void 0, r.texture = void 0);
	}
}, Vx = class {
	constructor(e) {
		this.backend = e, this.gl = this.backend.gl, this.extensions = e.extensions;
	}
	convert(e, t = "") {
		let { gl: n, extensions: r } = this, i, a = k.getTransfer(t);
		if (e === 1009) return n.UNSIGNED_BYTE;
		if (e === 1017) return n.UNSIGNED_SHORT_4_4_4_4;
		if (e === 1018) return n.UNSIGNED_SHORT_5_5_5_1;
		if (e === 35902) return n.UNSIGNED_INT_5_9_9_9_REV;
		if (e === 35899) return n.UNSIGNED_INT_10F_11F_11F_REV;
		if (e === 1010) return n.BYTE;
		if (e === 1011) return n.SHORT;
		if (e === 1012) return n.UNSIGNED_SHORT;
		if (e === 1013) return n.INT;
		if (e === 1014) return n.UNSIGNED_INT;
		if (e === 1015) return n.FLOAT;
		if (e === 1016) return n.HALF_FLOAT;
		if (e === 1021) return n.ALPHA;
		if (e === 1022) return n.RGB;
		if (e === 1023) return n.RGBA;
		if (e === 1026) return n.DEPTH_COMPONENT;
		if (e === 1027) return n.DEPTH_STENCIL;
		if (e === 1028) return n.RED;
		if (e === 1029) return n.RED_INTEGER;
		if (e === 1030) return n.RG;
		if (e === 1031) return n.RG_INTEGER;
		if (e === 1033) return n.RGBA_INTEGER;
		if (e === 33776 || e === 33777 || e === 33778 || e === 33779) {
			if (a === "srgb") {
				if (i = r.get("WEBGL_compressed_texture_s3tc_srgb"), i !== null) {
					if (e === 33776) return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;
					if (e === 33777) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
					if (e === 33778) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
					if (e === 33779) return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
				} else return null;
			} else if (i = r.get("WEBGL_compressed_texture_s3tc"), i !== null) {
				if (e === 33776) return i.COMPRESSED_RGB_S3TC_DXT1_EXT;
				if (e === 33777) return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;
				if (e === 33778) return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;
				if (e === 33779) return i.COMPRESSED_RGBA_S3TC_DXT5_EXT;
			} else return null;
		}
		if (e === 35840 || e === 35841 || e === 35842 || e === 35843) {
			if (i = r.get("WEBGL_compressed_texture_pvrtc"), i !== null) {
				if (e === 35840) return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
				if (e === 35841) return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
				if (e === 35842) return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
				if (e === 35843) return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
			} else return null;
		}
		if (e === 36196 || e === 37492 || e === 37496) {
			if (i = r.get("WEBGL_compressed_texture_etc"), i !== null) {
				if (e === 36196 || e === 37492) return a === "srgb" ? i.COMPRESSED_SRGB8_ETC2 : i.COMPRESSED_RGB8_ETC2;
				if (e === 37496) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : i.COMPRESSED_RGBA8_ETC2_EAC;
			} else return null;
		}
		if (e === 37808 || e === 37809 || e === 37810 || e === 37811 || e === 37812 || e === 37813 || e === 37814 || e === 37815 || e === 37816 || e === 37817 || e === 37818 || e === 37819 || e === 37820 || e === 37821) {
			if (i = r.get("WEBGL_compressed_texture_astc"), i !== null) {
				if (e === 37808) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : i.COMPRESSED_RGBA_ASTC_4x4_KHR;
				if (e === 37809) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : i.COMPRESSED_RGBA_ASTC_5x4_KHR;
				if (e === 37810) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : i.COMPRESSED_RGBA_ASTC_5x5_KHR;
				if (e === 37811) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : i.COMPRESSED_RGBA_ASTC_6x5_KHR;
				if (e === 37812) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : i.COMPRESSED_RGBA_ASTC_6x6_KHR;
				if (e === 37813) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : i.COMPRESSED_RGBA_ASTC_8x5_KHR;
				if (e === 37814) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : i.COMPRESSED_RGBA_ASTC_8x6_KHR;
				if (e === 37815) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : i.COMPRESSED_RGBA_ASTC_8x8_KHR;
				if (e === 37816) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : i.COMPRESSED_RGBA_ASTC_10x5_KHR;
				if (e === 37817) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : i.COMPRESSED_RGBA_ASTC_10x6_KHR;
				if (e === 37818) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : i.COMPRESSED_RGBA_ASTC_10x8_KHR;
				if (e === 37819) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : i.COMPRESSED_RGBA_ASTC_10x10_KHR;
				if (e === 37820) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : i.COMPRESSED_RGBA_ASTC_12x10_KHR;
				if (e === 37821) return a === "srgb" ? i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : i.COMPRESSED_RGBA_ASTC_12x12_KHR;
			} else return null;
		}
		if (e === 36492) {
			if (i = r.get("EXT_texture_compression_bptc"), i !== null) {
				if (e === 36492) return a === "srgb" ? i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : i.COMPRESSED_RGBA_BPTC_UNORM_EXT;
			} else return null;
		}
		if (e === 36283 || e === 36284 || e === 36285 || e === 36286) {
			if (i = r.get("EXT_texture_compression_rgtc"), i !== null) {
				if (e === 36283) return i.COMPRESSED_RED_RGTC1_EXT;
				if (e === 36284) return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;
				if (e === 36285) return i.COMPRESSED_RED_GREEN_RGTC2_EXT;
				if (e === 36286) return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
			} else return null;
		}
		return e === 1020 ? n.UNSIGNED_INT_24_8 : n[e] === void 0 ? null : n[e];
	}
	_clientWaitAsync() {
		let { gl: e } = this, t = e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE, 0);
		return e.flush(), new Promise((n, r) => {
			function i() {
				let a = e.clientWaitSync(t, e.SYNC_FLUSH_COMMANDS_BIT, 0);
				a === e.WAIT_FAILED ? (e.deleteSync(t), r()) : a === e.TIMEOUT_EXPIRED ? requestAnimationFrame(i) : (e.deleteSync(t), n());
			}
			i();
		});
	}
}, Hx = !1, Ux, Wx, Gx, Kx = class {
	constructor(e) {
		this.backend = e, this.gl = e.gl, this.extensions = e.extensions, this.defaultTextures = {}, Hx === !1 && (this._init(), Hx = !0);
	}
	_init() {
		let o = this.gl;
		Ux = {
			[e]: o.REPEAT,
			[t]: o.CLAMP_TO_EDGE,
			[n]: o.MIRRORED_REPEAT
		}, Wx = {
			[r]: o.NEAREST,
			1004: o.NEAREST_MIPMAP_NEAREST,
			1005: o.NEAREST_MIPMAP_LINEAR,
			[i]: o.LINEAR,
			1007: o.LINEAR_MIPMAP_NEAREST,
			[a]: o.LINEAR_MIPMAP_LINEAR
		}, Gx = {
			512: o.NEVER,
			519: o.ALWAYS,
			513: o.LESS,
			515: o.LEQUAL,
			514: o.EQUAL,
			518: o.GEQUAL,
			516: o.GREATER,
			517: o.NOTEQUAL
		};
	}
	getGLTextureType(e) {
		let { gl: t } = this, n;
		return n = e.isCubeTexture === !0 ? t.TEXTURE_CUBE_MAP : e.isArrayTexture === !0 || e.isDataArrayTexture === !0 || e.isCompressedArrayTexture === !0 ? t.TEXTURE_2D_ARRAY : e.isData3DTexture === !0 ? t.TEXTURE_3D : t.TEXTURE_2D, n;
	}
	getInternalFormat(e, t, n, r, i = !1) {
		let { gl: a, extensions: o } = this;
		if (e !== null) {
			if (a[e] !== void 0) return a[e];
			console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '" + e + "'");
		}
		let s = t;
		if (t === a.RED && (n === a.FLOAT && (s = a.R32F), n === a.HALF_FLOAT && (s = a.R16F), n === a.UNSIGNED_BYTE && (s = a.R8), n === a.UNSIGNED_SHORT && (s = a.R16), n === a.UNSIGNED_INT && (s = a.R32UI), n === a.BYTE && (s = a.R8I), n === a.SHORT && (s = a.R16I), n === a.INT && (s = a.R32I)), t === a.RED_INTEGER && (n === a.UNSIGNED_BYTE && (s = a.R8UI), n === a.UNSIGNED_SHORT && (s = a.R16UI), n === a.UNSIGNED_INT && (s = a.R32UI), n === a.BYTE && (s = a.R8I), n === a.SHORT && (s = a.R16I), n === a.INT && (s = a.R32I)), t === a.RG && (n === a.FLOAT && (s = a.RG32F), n === a.HALF_FLOAT && (s = a.RG16F), n === a.UNSIGNED_BYTE && (s = a.RG8), n === a.UNSIGNED_SHORT && (s = a.RG16), n === a.UNSIGNED_INT && (s = a.RG32UI), n === a.BYTE && (s = a.RG8I), n === a.SHORT && (s = a.RG16I), n === a.INT && (s = a.RG32I)), t === a.RG_INTEGER && (n === a.UNSIGNED_BYTE && (s = a.RG8UI), n === a.UNSIGNED_SHORT && (s = a.RG16UI), n === a.UNSIGNED_INT && (s = a.RG32UI), n === a.BYTE && (s = a.RG8I), n === a.SHORT && (s = a.RG16I), n === a.INT && (s = a.RG32I)), t === a.RGB) {
			let e = i ? Fe : k.getTransfer(r);
			n === a.FLOAT && (s = a.RGB32F), n === a.HALF_FLOAT && (s = a.RGB16F), n === a.UNSIGNED_BYTE && (s = a.RGB8), n === a.UNSIGNED_SHORT && (s = a.RGB16), n === a.UNSIGNED_INT && (s = a.RGB32UI), n === a.BYTE && (s = a.RGB8I), n === a.SHORT && (s = a.RGB16I), n === a.INT && (s = a.RGB32I), n === a.UNSIGNED_BYTE && (s = e === "srgb" ? a.SRGB8 : a.RGB8), n === a.UNSIGNED_SHORT_5_6_5 && (s = a.RGB565), n === a.UNSIGNED_SHORT_5_5_5_1 && (s = a.RGB5_A1), n === a.UNSIGNED_SHORT_4_4_4_4 && (s = a.RGB4), n === a.UNSIGNED_INT_5_9_9_9_REV && (s = a.RGB9_E5), n === a.UNSIGNED_INT_10F_11F_11F_REV && (s = a.R11F_G11F_B10F);
		}
		if (t === a.RGB_INTEGER && (n === a.UNSIGNED_BYTE && (s = a.RGB8UI), n === a.UNSIGNED_SHORT && (s = a.RGB16UI), n === a.UNSIGNED_INT && (s = a.RGB32UI), n === a.BYTE && (s = a.RGB8I), n === a.SHORT && (s = a.RGB16I), n === a.INT && (s = a.RGB32I)), t === a.RGBA) {
			let e = i ? Fe : k.getTransfer(r);
			n === a.FLOAT && (s = a.RGBA32F), n === a.HALF_FLOAT && (s = a.RGBA16F), n === a.UNSIGNED_BYTE && (s = a.RGBA8), n === a.UNSIGNED_SHORT && (s = a.RGBA16), n === a.UNSIGNED_INT && (s = a.RGBA32UI), n === a.BYTE && (s = a.RGBA8I), n === a.SHORT && (s = a.RGBA16I), n === a.INT && (s = a.RGBA32I), n === a.UNSIGNED_BYTE && (s = e === "srgb" ? a.SRGB8_ALPHA8 : a.RGBA8), n === a.UNSIGNED_SHORT_4_4_4_4 && (s = a.RGBA4), n === a.UNSIGNED_SHORT_5_5_5_1 && (s = a.RGB5_A1);
		}
		return t === a.RGBA_INTEGER && (n === a.UNSIGNED_BYTE && (s = a.RGBA8UI), n === a.UNSIGNED_SHORT && (s = a.RGBA16UI), n === a.UNSIGNED_INT && (s = a.RGBA32UI), n === a.BYTE && (s = a.RGBA8I), n === a.SHORT && (s = a.RGBA16I), n === a.INT && (s = a.RGBA32I)), t === a.DEPTH_COMPONENT && (n === a.UNSIGNED_SHORT && (s = a.DEPTH_COMPONENT16), n === a.UNSIGNED_INT && (s = a.DEPTH_COMPONENT24), n === a.FLOAT && (s = a.DEPTH_COMPONENT32F)), t === a.DEPTH_STENCIL && n === a.UNSIGNED_INT_24_8 && (s = a.DEPTH24_STENCIL8), (s === a.R16F || s === a.R32F || s === a.RG16F || s === a.RG32F || s === a.RGBA16F || s === a.RGBA32F) && o.get("EXT_color_buffer_float"), s;
	}
	setTextureParameters(e, t) {
		let { gl: n, extensions: r, backend: i } = this, o = k.getPrimaries(k.workingColorSpace), s = t.colorSpace === "" ? null : k.getPrimaries(t.colorSpace), c = t.colorSpace === "" || o === s ? n.NONE : n.BROWSER_DEFAULT_WEBGL;
		n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL, t.flipY), n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha), n.pixelStorei(n.UNPACK_ALIGNMENT, t.unpackAlignment), n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL, c), n.texParameteri(e, n.TEXTURE_WRAP_S, Ux[t.wrapS]), n.texParameteri(e, n.TEXTURE_WRAP_T, Ux[t.wrapT]), e !== n.TEXTURE_3D && e !== n.TEXTURE_2D_ARRAY || t.isArrayTexture || n.texParameteri(e, n.TEXTURE_WRAP_R, Ux[t.wrapR]), n.texParameteri(e, n.TEXTURE_MAG_FILTER, Wx[t.magFilter]);
		let l = t.mipmaps !== void 0 && t.mipmaps.length > 0, u = t.minFilter === 1006 && l ? a : t.minFilter;
		if (n.texParameteri(e, n.TEXTURE_MIN_FILTER, Wx[u]), t.compareFunction && (n.texParameteri(e, n.TEXTURE_COMPARE_MODE, n.COMPARE_REF_TO_TEXTURE), n.texParameteri(e, n.TEXTURE_COMPARE_FUNC, Gx[t.compareFunction])), r.has("EXT_texture_filter_anisotropic") === !0) {
			if (t.magFilter === 1003 || t.minFilter !== 1005 && t.minFilter !== 1008 || t.type === 1015 && r.has("OES_texture_float_linear") === !1) return;
			if (t.anisotropy > 1) {
				let a = r.get("EXT_texture_filter_anisotropic");
				n.texParameterf(e, a.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, i.getMaxAnisotropy()));
			}
		}
	}
	createDefaultTexture(e) {
		let { gl: t, backend: n, defaultTextures: r } = this, i = this.getGLTextureType(e), a = r[i];
		a === void 0 && (a = t.createTexture(), n.state.bindTexture(i, a), t.texParameteri(i, t.TEXTURE_MIN_FILTER, t.NEAREST), t.texParameteri(i, t.TEXTURE_MAG_FILTER, t.NEAREST), r[i] = a), n.set(e, {
			textureGPU: a,
			glTextureType: i,
			isDefault: !0
		});
	}
	createTexture(e, t) {
		let { gl: n, backend: r } = this, { levels: i, width: a, height: o, depth: s } = t, c = r.utils.convert(e.format, e.colorSpace), l = r.utils.convert(e.type), u = this.getInternalFormat(e.internalFormat, c, l, e.colorSpace, e.isVideoTexture), d = n.createTexture(), f = this.getGLTextureType(e);
		r.state.bindTexture(f, d), this.setTextureParameters(f, e), e.isArrayTexture || e.isDataArrayTexture || e.isCompressedArrayTexture ? n.texStorage3D(n.TEXTURE_2D_ARRAY, i, u, a, o, s) : e.isData3DTexture ? n.texStorage3D(n.TEXTURE_3D, i, u, a, o, s) : e.isVideoTexture || n.texStorage2D(f, i, u, a, o), r.set(e, {
			textureGPU: d,
			glTextureType: f,
			glFormat: c,
			glType: l,
			glInternalFormat: u
		});
	}
	copyBufferToTexture(e, t) {
		let { gl: n, backend: r } = this, { textureGPU: i, glTextureType: a, glFormat: o, glType: s } = r.get(t), { width: c, height: l } = t.source.data;
		n.bindBuffer(n.PIXEL_UNPACK_BUFFER, e), r.state.bindTexture(a, i), n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL, !1), n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), n.texSubImage2D(a, 0, 0, 0, c, l, o, s, 0), n.bindBuffer(n.PIXEL_UNPACK_BUFFER, null), r.state.unbindTexture();
	}
	updateTexture(e, t) {
		let { gl: n } = this, { width: r, height: i } = t, { textureGPU: a, glTextureType: o, glFormat: s, glType: c, glInternalFormat: l } = this.backend.get(e);
		if (!(e.isRenderTargetTexture || a === void 0)) {
			if (this.backend.state.bindTexture(o, a), this.setTextureParameters(o, e), e.isCompressedTexture) {
				let r = e.mipmaps, i = t.image;
				for (let t = 0; t < r.length; t++) {
					let a = r[t];
					e.isCompressedArrayTexture ? e.format === n.RGBA ? n.texSubImage3D(n.TEXTURE_2D_ARRAY, t, 0, 0, 0, a.width, a.height, i.depth, s, c, a.data) : s === null ? console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : n.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY, t, 0, 0, 0, a.width, a.height, i.depth, s, a.data) : s === null ? console.warn("Unsupported compressed texture format") : n.compressedTexSubImage2D(n.TEXTURE_2D, t, 0, 0, a.width, a.height, s, a.data);
				}
			} else if (e.isCubeTexture) {
				let a = t.images, o = e.mipmaps;
				for (let e = 0; e < 6; e++) {
					let t = qx(a[e]);
					n.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X + e, 0, 0, 0, r, i, s, c, t);
					for (let t = 0; t < o.length; t++) {
						let r = o[t], i = qx(r.images[e]);
						n.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X + e, t + 1, 0, 0, i.width, i.height, s, c, i);
					}
				}
			} else if (e.isDataArrayTexture || e.isArrayTexture) {
				let r = t.image;
				if (e.layerUpdates.size > 0) {
					let t = Ga(r.width, r.height, e.format, e.type);
					for (let i of e.layerUpdates) {
						let e = r.data.subarray(i * t / r.data.BYTES_PER_ELEMENT, (i + 1) * t / r.data.BYTES_PER_ELEMENT);
						n.texSubImage3D(n.TEXTURE_2D_ARRAY, 0, 0, 0, i, r.width, r.height, 1, s, c, e);
					}
					e.clearLayerUpdates();
				} else n.texSubImage3D(n.TEXTURE_2D_ARRAY, 0, 0, 0, 0, r.width, r.height, r.depth, s, c, r.data);
			} else if (e.isData3DTexture) {
				let e = t.image;
				n.texSubImage3D(n.TEXTURE_3D, 0, 0, 0, 0, e.width, e.height, e.depth, s, c, e.data);
			} else if (e.isVideoTexture) e.update(), n.texImage2D(o, 0, l, s, c, t.image);
			else {
				let a = e.mipmaps;
				if (a.length > 0) for (let e = 0, t = a.length; e < t; e++) {
					let t = a[e], r = qx(t);
					n.texSubImage2D(o, e, 0, 0, t.width, t.height, s, c, r);
				}
				else {
					let e = qx(t.image);
					n.texSubImage2D(o, 0, 0, 0, r, i, s, c, e);
				}
			}
		}
	}
	generateMipmaps(e) {
		let { gl: t, backend: n } = this, { textureGPU: r, glTextureType: i } = n.get(e);
		n.state.bindTexture(i, r), t.generateMipmap(i);
	}
	deallocateRenderBuffers(e) {
		let { gl: t, backend: n } = this;
		if (e) {
			let r = n.get(e);
			if (r.renderBufferStorageSetup = void 0, r.framebuffers) {
				for (let e in r.framebuffers) t.deleteFramebuffer(r.framebuffers[e]);
				delete r.framebuffers;
			}
			if (r.depthRenderbuffer && (t.deleteRenderbuffer(r.depthRenderbuffer), delete r.depthRenderbuffer), r.stencilRenderbuffer && (t.deleteRenderbuffer(r.stencilRenderbuffer), delete r.stencilRenderbuffer), r.msaaFrameBuffer && (t.deleteFramebuffer(r.msaaFrameBuffer), delete r.msaaFrameBuffer), r.msaaRenderbuffers) {
				for (let e = 0; e < r.msaaRenderbuffers.length; e++) t.deleteRenderbuffer(r.msaaRenderbuffers[e]);
				delete r.msaaRenderbuffers;
			}
		}
	}
	destroyTexture(e) {
		let { gl: t, backend: n } = this, { textureGPU: r, renderTarget: i } = n.get(e);
		this.deallocateRenderBuffers(i), t.deleteTexture(r), n.delete(e);
	}
	copyTextureToTexture(e, t, n = null, r = null, i = 0, a = 0) {
		let { gl: o, backend: s } = this, { state: c } = this.backend, { textureGPU: l, glTextureType: u, glType: d, glFormat: f } = s.get(t);
		c.bindTexture(u, l);
		let p, m, h, g, _, v, y, b, x, S = e.isCompressedTexture ? e.mipmaps[a] : e.image;
		if (n !== null) p = n.max.x - n.min.x, m = n.max.y - n.min.y, h = n.isBox3 ? n.max.z - n.min.z : 1, g = n.min.x, _ = n.min.y, v = n.isBox3 ? n.min.z : 0;
		else {
			let t = 2 ** -i;
			p = Math.floor(S.width * t), m = Math.floor(S.height * t), h = e.isDataArrayTexture || e.isArrayTexture ? S.depth : e.isData3DTexture ? Math.floor(S.depth * t) : 1, g = 0, _ = 0, v = 0;
		}
		r === null ? (y = 0, b = 0, x = 0) : (y = r.x, b = r.y, x = r.z), o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL, t.flipY), o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL, t.premultiplyAlpha), o.pixelStorei(o.UNPACK_ALIGNMENT, t.unpackAlignment);
		let C = o.getParameter(o.UNPACK_ROW_LENGTH), ee = o.getParameter(o.UNPACK_IMAGE_HEIGHT), te = o.getParameter(o.UNPACK_SKIP_PIXELS), ne = o.getParameter(o.UNPACK_SKIP_ROWS), re = o.getParameter(o.UNPACK_SKIP_IMAGES);
		o.pixelStorei(o.UNPACK_ROW_LENGTH, S.width), o.pixelStorei(o.UNPACK_IMAGE_HEIGHT, S.height), o.pixelStorei(o.UNPACK_SKIP_PIXELS, g), o.pixelStorei(o.UNPACK_SKIP_ROWS, _), o.pixelStorei(o.UNPACK_SKIP_IMAGES, v);
		let ie = t.isDataArrayTexture || t.isData3DTexture || t.isArrayTexture;
		if (e.isRenderTargetTexture || e.isDepthTexture) {
			let n = s.get(e), r = s.get(t), i = s.get(n.renderTarget), a = s.get(r.renderTarget), l = i.framebuffers[n.cacheKey], u = a.framebuffers[r.cacheKey];
			c.bindFramebuffer(o.READ_FRAMEBUFFER, l), c.bindFramebuffer(o.DRAW_FRAMEBUFFER, u);
			let d = o.COLOR_BUFFER_BIT;
			e.isDepthTexture && (d = o.DEPTH_BUFFER_BIT), o.blitFramebuffer(g, _, p, m, y, b, p, m, d, o.NEAREST), c.bindFramebuffer(o.READ_FRAMEBUFFER, null), c.bindFramebuffer(o.DRAW_FRAMEBUFFER, null);
		} else ie ? e.isDataTexture || e.isData3DTexture ? o.texSubImage3D(u, a, y, b, x, p, m, h, f, d, S.data) : t.isCompressedArrayTexture ? o.compressedTexSubImage3D(u, a, y, b, x, p, m, h, f, S.data) : o.texSubImage3D(u, a, y, b, x, p, m, h, f, d, S) : e.isDataTexture ? o.texSubImage2D(u, a, y, b, p, m, f, d, S.data) : e.isCompressedTexture ? o.compressedTexSubImage2D(u, a, y, b, S.width, S.height, f, S.data) : o.texSubImage2D(u, a, y, b, p, m, f, d, S);
		o.pixelStorei(o.UNPACK_ROW_LENGTH, C), o.pixelStorei(o.UNPACK_IMAGE_HEIGHT, ee), o.pixelStorei(o.UNPACK_SKIP_PIXELS, te), o.pixelStorei(o.UNPACK_SKIP_ROWS, ne), o.pixelStorei(o.UNPACK_SKIP_IMAGES, re), a === 0 && t.generateMipmaps && o.generateMipmap(u), c.unbindTexture();
	}
	copyFramebufferToTexture(e, t, n) {
		let { gl: r } = this, { state: i } = this.backend, { textureGPU: a } = this.backend.get(e), { x: o, y: s, z: c, w: l } = n, u = e.isDepthTexture === !0 || t.renderTarget && t.renderTarget.samples > 0, d = t.renderTarget ? t.renderTarget.height : this.backend.getDrawingBufferSize().y;
		if (u) {
			let n = o !== 0 || s !== 0, u, f;
			if (e.isDepthTexture === !0 ? (u = r.DEPTH_BUFFER_BIT, f = r.DEPTH_ATTACHMENT, t.stencil && (u |= r.STENCIL_BUFFER_BIT)) : (u = r.COLOR_BUFFER_BIT, f = r.COLOR_ATTACHMENT0), n) {
				let e = this.backend.get(t.renderTarget), n = e.framebuffers[t.getCacheKey()], f = e.msaaFrameBuffer;
				i.bindFramebuffer(r.DRAW_FRAMEBUFFER, n), i.bindFramebuffer(r.READ_FRAMEBUFFER, f);
				let p = d - s - l;
				r.blitFramebuffer(o, p, o + c, p + l, o, p, o + c, p + l, u, r.NEAREST), i.bindFramebuffer(r.READ_FRAMEBUFFER, n), i.bindTexture(r.TEXTURE_2D, a), r.copyTexSubImage2D(r.TEXTURE_2D, 0, 0, 0, o, p, c, l), i.unbindTexture();
			} else {
				let e = r.createFramebuffer();
				i.bindFramebuffer(r.DRAW_FRAMEBUFFER, e), r.framebufferTexture2D(r.DRAW_FRAMEBUFFER, f, r.TEXTURE_2D, a, 0), r.blitFramebuffer(0, 0, c, l, 0, 0, c, l, u, r.NEAREST), r.deleteFramebuffer(e);
			}
		} else i.bindTexture(r.TEXTURE_2D, a), r.copyTexSubImage2D(r.TEXTURE_2D, 0, 0, 0, o, d - l - s, c, l), i.unbindTexture();
		e.generateMipmaps && this.generateMipmaps(e), this.backend._setFramebuffer(t);
	}
	setupRenderBufferStorage(e, t, n, r = !1) {
		let { gl: i } = this, a = t.renderTarget, { depthTexture: o, depthBuffer: s, stencilBuffer: c, width: l, height: u } = a;
		if (i.bindRenderbuffer(i.RENDERBUFFER, e), s && !c) {
			let t = i.DEPTH_COMPONENT24;
			r === !0 ? this.extensions.get("WEBGL_multisampled_render_to_texture").renderbufferStorageMultisampleEXT(i.RENDERBUFFER, a.samples, t, l, u) : n > 0 ? (o && o.isDepthTexture && o.type === i.FLOAT && (t = i.DEPTH_COMPONENT32F), i.renderbufferStorageMultisample(i.RENDERBUFFER, n, t, l, u)) : i.renderbufferStorage(i.RENDERBUFFER, t, l, u), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.RENDERBUFFER, e);
		} else s && c && (n > 0 ? i.renderbufferStorageMultisample(i.RENDERBUFFER, n, i.DEPTH24_STENCIL8, l, u) : i.renderbufferStorage(i.RENDERBUFFER, i.DEPTH_STENCIL, l, u), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.RENDERBUFFER, e));
		i.bindRenderbuffer(i.RENDERBUFFER, null);
	}
	async copyTextureToBuffer(e, t, n, r, i, a) {
		let { backend: o, gl: s } = this, { textureGPU: c, glFormat: l, glType: u } = this.backend.get(e), d = s.createFramebuffer();
		s.bindFramebuffer(s.READ_FRAMEBUFFER, d);
		let f = e.isCubeTexture ? s.TEXTURE_CUBE_MAP_POSITIVE_X + a : s.TEXTURE_2D;
		s.framebufferTexture2D(s.READ_FRAMEBUFFER, s.COLOR_ATTACHMENT0, f, c, 0);
		let p = this._getTypedArrayType(u), m = this._getBytesPerTexel(u, l), h = r * i * m, g = s.createBuffer();
		s.bindBuffer(s.PIXEL_PACK_BUFFER, g), s.bufferData(s.PIXEL_PACK_BUFFER, h, s.STREAM_READ), s.readPixels(t, n, r, i, l, u, 0), s.bindBuffer(s.PIXEL_PACK_BUFFER, null), await o.utils._clientWaitAsync();
		let _ = new p(h / p.BYTES_PER_ELEMENT);
		return s.bindBuffer(s.PIXEL_PACK_BUFFER, g), s.getBufferSubData(s.PIXEL_PACK_BUFFER, 0, _), s.bindBuffer(s.PIXEL_PACK_BUFFER, null), s.deleteFramebuffer(d), _;
	}
	_getTypedArrayType(e) {
		let { gl: t } = this;
		if (e === t.UNSIGNED_BYTE) return Uint8Array;
		if (e === t.UNSIGNED_SHORT_4_4_4_4 || e === t.UNSIGNED_SHORT_5_5_5_1 || e === t.UNSIGNED_SHORT_5_6_5 || e === t.UNSIGNED_SHORT) return Uint16Array;
		if (e === t.UNSIGNED_INT) return Uint32Array;
		if (e === t.HALF_FLOAT) return Uint16Array;
		if (e === t.FLOAT) return Float32Array;
		throw Error(`Unsupported WebGL type: ${e}`);
	}
	_getBytesPerTexel(e, t) {
		let { gl: n } = this, r = 0;
		if (e === n.UNSIGNED_BYTE && (r = 1), (e === n.UNSIGNED_SHORT_4_4_4_4 || e === n.UNSIGNED_SHORT_5_5_5_1 || e === n.UNSIGNED_SHORT_5_6_5 || e === n.UNSIGNED_SHORT || e === n.HALF_FLOAT) && (r = 2), (e === n.UNSIGNED_INT || e === n.FLOAT) && (r = 4), t === n.RGBA) return r * 4;
		if (t === n.RGB) return r * 3;
		if (t === n.ALPHA) return r;
	}
};
function qx(e) {
	return e.isDataTexture ? e.image.data : typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap || typeof OffscreenCanvas < "u" && e instanceof OffscreenCanvas ? e : e.data;
}
var Jx = class {
	constructor(e) {
		this.backend = e, this.gl = this.backend.gl, this.availableExtensions = this.gl.getSupportedExtensions(), this.extensions = {};
	}
	get(e) {
		let t = this.extensions[e];
		return t === void 0 && (t = this.gl.getExtension(e), this.extensions[e] = t), t;
	}
	has(e) {
		return this.availableExtensions.includes(e);
	}
}, Yx = class {
	constructor(e) {
		this.backend = e, this.maxAnisotropy = null;
	}
	getMaxAnisotropy() {
		if (this.maxAnisotropy !== null) return this.maxAnisotropy;
		let e = this.backend.gl, t = this.backend.extensions;
		if (t.has("EXT_texture_filter_anisotropic") === !0) {
			let n = t.get("EXT_texture_filter_anisotropic");
			this.maxAnisotropy = e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
		} else this.maxAnisotropy = 0;
		return this.maxAnisotropy;
	}
}, Xx = {
	WEBGL_multi_draw: "WEBGL_multi_draw",
	WEBGL_compressed_texture_astc: "texture-compression-astc",
	WEBGL_compressed_texture_etc: "texture-compression-etc2",
	WEBGL_compressed_texture_etc1: "texture-compression-etc1",
	WEBGL_compressed_texture_pvrtc: "texture-compression-pvrtc",
	WEBKIT_WEBGL_compressed_texture_pvrtc: "texture-compression-pvrtc",
	WEBGL_compressed_texture_s3tc: "texture-compression-bc",
	EXT_texture_compression_bptc: "texture-compression-bptc",
	EXT_disjoint_timer_query_webgl2: "timestamp-query",
	OVR_multiview2: "OVR_multiview2"
}, Zx = class {
	constructor(e) {
		this.gl = e.gl, this.extensions = e.extensions, this.info = e.renderer.info, this.mode = null, this.index = 0, this.type = null, this.object = null;
	}
	render(e, t) {
		let { gl: n, mode: r, object: i, type: a, info: o, index: s } = this;
		s === 0 ? n.drawArrays(r, e, t) : n.drawElements(r, t, a, e), o.update(i, t, 1);
	}
	renderInstances(e, t, n) {
		let { gl: r, mode: i, type: a, index: o, object: s, info: c } = this;
		n !== 0 && (o === 0 ? r.drawArraysInstanced(i, e, t, n) : r.drawElementsInstanced(i, t, a, e, n), c.update(s, t, n));
	}
	renderMultiDraw(e, t, n) {
		let { extensions: r, mode: i, object: a, info: o } = this;
		if (n === 0) return;
		let s = r.get("WEBGL_multi_draw");
		if (s === null) for (let r = 0; r < n; r++) this.render(e[r], t[r]);
		else {
			this.index === 0 ? s.multiDrawArraysWEBGL(i, e, 0, t, 0, n) : s.multiDrawElementsWEBGL(i, t, 0, this.type, e, 0, n);
			let r = 0;
			for (let e = 0; e < n; e++) r += t[e];
			o.update(a, r, 1);
		}
	}
	renderMultiDrawInstances(e, t, n, r) {
		let { extensions: i, mode: a, object: o, info: s } = this;
		if (n === 0) return;
		let c = i.get("WEBGL_multi_draw");
		if (c === null) for (let i = 0; i < n; i++) this.renderInstances(e[i], t[i], r[i]);
		else {
			this.index === 0 ? c.multiDrawArraysInstancedWEBGL(a, e, 0, t, 0, r, 0, n) : c.multiDrawElementsInstancedWEBGL(a, t, 0, this.type, e, 0, r, 0, n);
			let i = 0;
			for (let e = 0; e < n; e++) i += t[e] * r[e];
			s.update(o, i, 1);
		}
	}
}, Qx = class {
	constructor(e = 256) {
		this.trackTimestamp = !0, this.maxQueries = e, this.currentQueryIndex = 0, this.queryOffsets = /* @__PURE__ */ new Map(), this.isDisposed = !1, this.lastValue = 0, this.pendingResolve = !1;
	}
	allocateQueriesForContext() {}
	async resolveQueriesAsync() {}
	dispose() {}
}, $x = class extends Qx {
	constructor(e, t, n = 2048) {
		if (super(n), this.gl = e, this.type = t, this.ext = e.getExtension("EXT_disjoint_timer_query_webgl2") || e.getExtension("EXT_disjoint_timer_query"), !this.ext) console.warn("EXT_disjoint_timer_query not supported; timestamps will be disabled."), this.trackTimestamp = !1;
		else {
			this.queries = [];
			for (let t = 0; t < this.maxQueries; t++) this.queries.push(e.createQuery());
			this.activeQuery = null, this.queryStates = /* @__PURE__ */ new Map();
		}
	}
	allocateQueriesForContext(e) {
		if (!this.trackTimestamp) return null;
		if (this.currentQueryIndex + 2 > this.maxQueries) return xt(`WebGPUTimestampQueryPool [${this.type}]: Maximum number of queries exceeded, when using trackTimestamp it is necessary to resolves the queries via renderer.resolveTimestampsAsync( THREE.TimestampQuery.${this.type.toUpperCase()} ).`), null;
		let t = this.currentQueryIndex;
		return this.currentQueryIndex += 2, this.queryStates.set(t, "inactive"), this.queryOffsets.set(e, t), t;
	}
	beginQuery(e) {
		if (!this.trackTimestamp || this.isDisposed) return;
		let t = this.queryOffsets.get(e);
		if (t == null || this.activeQuery !== null) return;
		let n = this.queries[t];
		if (n) try {
			this.queryStates.get(t) === "inactive" && (this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, n), this.activeQuery = t, this.queryStates.set(t, "started"));
		} catch (e) {
			console.error("Error in beginQuery:", e), this.activeQuery = null, this.queryStates.set(t, "inactive");
		}
	}
	endQuery(e) {
		if (!this.trackTimestamp || this.isDisposed) return;
		let t = this.queryOffsets.get(e);
		if (t != null && this.activeQuery === t) try {
			this.gl.endQuery(this.ext.TIME_ELAPSED_EXT), this.queryStates.set(t, "ended"), this.activeQuery = null;
		} catch (e) {
			console.error("Error in endQuery:", e), this.queryStates.set(t, "inactive"), this.activeQuery = null;
		}
	}
	async resolveQueriesAsync() {
		if (!this.trackTimestamp || this.pendingResolve) return this.lastValue;
		this.pendingResolve = !0;
		try {
			let e = [];
			for (let [t, n] of this.queryStates) if (n === "ended") {
				let n = this.queries[t];
				e.push(this.resolveQuery(n));
			}
			if (e.length === 0) return this.lastValue;
			let t = (await Promise.all(e)).reduce((e, t) => e + t, 0);
			return this.lastValue = t, this.currentQueryIndex = 0, this.queryOffsets.clear(), this.queryStates.clear(), this.activeQuery = null, t;
		} catch (e) {
			return console.error("Error resolving queries:", e), this.lastValue;
		} finally {
			this.pendingResolve = !1;
		}
	}
	async resolveQuery(e) {
		return new Promise((t) => {
			if (this.isDisposed) {
				t(this.lastValue);
				return;
			}
			let n, r = !1, i = () => {
				n &&= (clearTimeout(n), null);
			}, a = (e) => {
				r || (r = !0, i(), t(e));
			}, o = () => {
				if (this.isDisposed) a(this.lastValue);
				else try {
					if (this.gl.getParameter(this.ext.GPU_DISJOINT_EXT)) {
						a(this.lastValue);
						return;
					}
					if (!this.gl.getQueryParameter(e, this.gl.QUERY_RESULT_AVAILABLE)) {
						n = setTimeout(o, 1);
						return;
					}
					let r = this.gl.getQueryParameter(e, this.gl.QUERY_RESULT);
					t(Number(r) / 1e6);
				} catch (e) {
					console.error("Error checking query:", e), t(this.lastValue);
				}
			};
			o();
		});
	}
	dispose() {
		if (!this.isDisposed && (this.isDisposed = !0, this.trackTimestamp)) {
			for (let e of this.queries) this.gl.deleteQuery(e);
			this.queries = [], this.queryStates.clear(), this.queryOffsets.clear(), this.lastValue = 0, this.activeQuery = null;
		}
	}
}, eS = class extends Px {
	constructor(e = {}) {
		super(e), this.isWebGLBackend = !0, this.attributeUtils = null, this.extensions = null, this.capabilities = null, this.textureUtils = null, this.bufferRenderer = null, this.gl = null, this.state = null, this.utils = null, this.vaoCache = {}, this.transformFeedbackCache = {}, this.discard = !1, this.disjoint = null, this.parallel = null, this._currentContext = null, this._knownBindings = /* @__PURE__ */ new WeakSet(), this._supportsInvalidateFramebuffer = typeof navigator > "u" ? !1 : /OculusBrowser/g.test(navigator.userAgent), this._xrFramebuffer = null;
	}
	init(e) {
		super.init(e);
		let t = this.parameters, n = {
			antialias: e.samples > 0,
			alpha: !0,
			depth: e.depth,
			stencil: e.stencil
		}, r = t.context === void 0 ? e.domElement.getContext("webgl2", n) : t.context;
		function i(t) {
			t.preventDefault();
			let n = {
				api: "WebGL",
				message: t.statusMessage || "Unknown reason",
				reason: null,
				originalEvent: t
			};
			e.onDeviceLost(n);
		}
		this._onContextLost = i, e.domElement.addEventListener("webglcontextlost", i, !1), this.gl = r, this.extensions = new Jx(this), this.capabilities = new Yx(this), this.attributeUtils = new Lx(this), this.textureUtils = new Kx(this), this.bufferRenderer = new Zx(this), this.state = new Bx(this), this.utils = new Vx(this), this.extensions.get("EXT_color_buffer_float"), this.extensions.get("WEBGL_clip_cull_distance"), this.extensions.get("OES_texture_float_linear"), this.extensions.get("EXT_color_buffer_half_float"), this.extensions.get("WEBGL_multisampled_render_to_texture"), this.extensions.get("WEBGL_render_shared_exponent"), this.extensions.get("WEBGL_multi_draw"), this.extensions.get("OVR_multiview2"), this.disjoint = this.extensions.get("EXT_disjoint_timer_query_webgl2"), this.parallel = this.extensions.get("KHR_parallel_shader_compile");
	}
	get coordinateSystem() {
		return Re;
	}
	async getArrayBufferAsync(e) {
		return await this.attributeUtils.getArrayBufferAsync(e);
	}
	async waitForGPU() {
		await this.utils._clientWaitAsync();
	}
	async makeXRCompatible() {
		this.gl.getContextAttributes().xrCompatible !== !0 && await this.gl.makeXRCompatible();
	}
	setXRTarget(e) {
		this._xrFramebuffer = e;
	}
	setXRRenderTargetTextures(e, t, n = null) {
		let r = this.gl;
		if (this.set(e.texture, {
			textureGPU: t,
			glInternalFormat: r.RGBA8
		}), n !== null) {
			let t = e.stencilBuffer ? r.DEPTH24_STENCIL8 : r.DEPTH_COMPONENT24;
			this.set(e.depthTexture, {
				textureGPU: n,
				glInternalFormat: t
			}), this.extensions.has("WEBGL_multisampled_render_to_texture") === !0 && e._autoAllocateDepthBuffer === !0 && e.multiview === !1 && console.warn("THREE.WebGLBackend: Render-to-texture extension was disabled because an external texture was provided"), e._autoAllocateDepthBuffer = !1;
		}
	}
	initTimestampQuery(e, t) {
		if (!this.disjoint || !this.trackTimestamp) return;
		this.timestampQueryPool[e] || (this.timestampQueryPool[e] = new $x(this.gl, e, 2048));
		let n = this.timestampQueryPool[e];
		n.allocateQueriesForContext(t) !== null && n.beginQuery(t);
	}
	prepareTimestampBuffer(e, t) {
		this.disjoint && this.trackTimestamp && this.timestampQueryPool[e].endQuery(t);
	}
	getContext() {
		return this.gl;
	}
	beginRender(e) {
		let { state: t } = this, n = this.get(e);
		if (n.frameCalls = this.renderer.info.render.frameCalls, e.viewport) this.updateViewport(e);
		else {
			let { width: e, height: n } = this.getDrawingBufferSize();
			t.viewport(0, 0, e, n);
		}
		if (e.scissor) {
			let { x: n, y: r, width: i, height: a } = e.scissorValue;
			t.scissor(n, e.height - a - r, i, a);
		}
		this.initTimestampQuery(ze.RENDER, this.getTimestampUID(e)), n.previousContext = this._currentContext, this._currentContext = e, this._setFramebuffer(e), this.clear(e.clearColor, e.clearDepth, e.clearStencil, e, !1);
		let r = e.occlusionQueryCount;
		r > 0 && (n.currentOcclusionQueries = n.occlusionQueries, n.currentOcclusionQueryObjects = n.occlusionQueryObjects, n.lastOcclusionObject = null, n.occlusionQueries = Array(r), n.occlusionQueryObjects = Array(r), n.occlusionQueryIndex = 0);
	}
	finishRender(e) {
		let { gl: t, state: n } = this, r = this.get(e), i = r.previousContext;
		n.resetVertexState();
		let a = e.occlusionQueryCount;
		a > 0 && (a > r.occlusionQueryIndex && t.endQuery(t.ANY_SAMPLES_PASSED), this.resolveOccludedAsync(e));
		let o = e.textures;
		if (o !== null) for (let e = 0; e < o.length; e++) {
			let t = o[e];
			t.generateMipmaps && this.generateMipmaps(t);
		}
		if (this._currentContext = i, this._resolveRenderTarget(e), i !== null) {
			if (this._setFramebuffer(i), i.viewport) this.updateViewport(i);
			else {
				let { width: e, height: t } = this.getDrawingBufferSize();
				n.viewport(0, 0, e, t);
			}
		}
		this.prepareTimestampBuffer(ze.RENDER, this.getTimestampUID(e));
	}
	resolveOccludedAsync(e) {
		let t = this.get(e), { currentOcclusionQueries: n, currentOcclusionQueryObjects: r } = t;
		if (n && r) {
			let e = /* @__PURE__ */ new WeakSet(), { gl: i } = this;
			t.currentOcclusionQueryObjects = null, t.currentOcclusionQueries = null;
			let a = () => {
				let o = 0;
				for (let t = 0; t < n.length; t++) {
					let a = n[t];
					a !== null && i.getQueryParameter(a, i.QUERY_RESULT_AVAILABLE) && (i.getQueryParameter(a, i.QUERY_RESULT) === 0 && e.add(r[t]), n[t] = null, i.deleteQuery(a), o++);
				}
				o < n.length ? requestAnimationFrame(a) : t.occluded = e;
			};
			a();
		}
	}
	isOccluded(e, t) {
		let n = this.get(e);
		return n.occluded && n.occluded.has(t);
	}
	updateViewport(e) {
		let { state: t } = this, { x: n, y: r, width: i, height: a } = e.viewportValue;
		t.viewport(n, e.height - a - r, i, a);
	}
	setScissorTest(e) {
		this.state.setScissorTest(e);
	}
	getClearColor() {
		let e = super.getClearColor();
		return e.r *= e.a, e.g *= e.a, e.b *= e.a, e;
	}
	clear(e, t, n, r = null, i = !0, a = !0) {
		let { gl: o, renderer: s } = this;
		r === null && (r = {
			textures: null,
			clearColorValue: this.getClearColor()
		});
		let c = 0;
		if (e && (c |= o.COLOR_BUFFER_BIT), t && (c |= o.DEPTH_BUFFER_BIT), n && (c |= o.STENCIL_BUFFER_BIT), c !== 0) {
			let l;
			l = r.clearColorValue ? r.clearColorValue : this.getClearColor();
			let u = s.getClearDepth(), d = s.getClearStencil();
			if (t && this.state.setDepthMask(!0), r.textures === null) o.clearColor(l.r, l.g, l.b, l.a), o.clear(c);
			else {
				if (i && this._setFramebuffer(r), e) for (let e = 0; e < r.textures.length; e++) e === 0 ? o.clearBufferfv(o.COLOR, e, [
					l.r,
					l.g,
					l.b,
					l.a
				]) : o.clearBufferfv(o.COLOR, e, [
					0,
					0,
					0,
					1
				]);
				t && n ? o.clearBufferfi(o.DEPTH_STENCIL, 0, u, d) : t ? o.clearBufferfv(o.DEPTH, 0, [u]) : n && o.clearBufferiv(o.STENCIL, 0, [d]), i && a && this._resolveRenderTarget(r);
			}
		}
	}
	beginCompute(e) {
		let { state: t, gl: n } = this, r = this.get(e);
		r.frameCalls = this.renderer.info.compute.frameCalls, t.bindFramebuffer(n.FRAMEBUFFER, null), this.initTimestampQuery(ze.COMPUTE, this.getTimestampUID(e));
	}
	compute(e, t, n, r, i = null) {
		let { state: a, gl: o } = this;
		this.discard === !1 && (o.enable(o.RASTERIZER_DISCARD), this.discard = !0);
		let { programGPU: s, transformBuffers: c, attributes: l } = this.get(r), u = this._getVaoKey(l), d = this.vaoCache[u];
		d === void 0 ? this.vaoCache[u] = this._createVao(l) : a.setVertexState(d), a.useProgram(s), this._bindUniforms(n);
		let f = this._getTransformFeedback(c);
		o.bindTransformFeedback(o.TRANSFORM_FEEDBACK, f), o.beginTransformFeedback(o.POINTS), i = i === null ? t.count : i, Array.isArray(i) && (xt("WebGLBackend.compute(): The count parameter must be a single number, not an array."), i = i[0]), l[0].isStorageInstancedBufferAttribute ? o.drawArraysInstanced(o.POINTS, 0, 1, i) : o.drawArrays(o.POINTS, 0, i), o.endTransformFeedback(), o.bindTransformFeedback(o.TRANSFORM_FEEDBACK, null);
		for (let e = 0; e < c.length; e++) {
			let t = c[e];
			t.pbo && this.has(t.pbo) && this.textureUtils.copyBufferToTexture(t.transformBuffer, t.pbo), t.switchBuffers();
		}
	}
	finishCompute(e) {
		let t = this.gl;
		this.discard = !1, t.disable(t.RASTERIZER_DISCARD), this.prepareTimestampBuffer(ze.COMPUTE, this.getTimestampUID(e)), this._currentContext && this._setFramebuffer(this._currentContext);
	}
	_isRenderCameraDepthArray(e) {
		return e.depthTexture && e.depthTexture.isArrayTexture && e.camera.isArrayCamera;
	}
	draw(e) {
		let { object: t, pipeline: n, material: r, context: i, hardwareClippingPlanes: a } = e, { programGPU: o } = this.get(n), { gl: s, state: c } = this, l = this.get(i), u = e.getDrawParameters();
		if (u === null) return;
		this._bindUniforms(e.getBindings());
		let d = t.isMesh && t.matrixWorld.determinant() < 0;
		c.setMaterial(r, d, a), c.useProgram(o);
		let f = e.getAttributes(), p = this.get(f), m = p.vaoGPU;
		if (m === void 0) {
			let e = this._getVaoKey(f);
			m = this.vaoCache[e], m === void 0 && (m = this._createVao(f), this.vaoCache[e] = m, p.vaoGPU = m);
		}
		let h = e.getIndex(), g = h === null ? null : this.get(h).bufferGPU;
		c.setVertexState(m, g);
		let _ = l.lastOcclusionObject;
		if (_ !== t && _ !== void 0) {
			if (_ !== null && _.occlusionTest === !0 && (s.endQuery(s.ANY_SAMPLES_PASSED), l.occlusionQueryIndex++), t.occlusionTest === !0) {
				let e = s.createQuery();
				s.beginQuery(s.ANY_SAMPLES_PASSED, e), l.occlusionQueries[l.occlusionQueryIndex] = e, l.occlusionQueryObjects[l.occlusionQueryIndex] = t;
			}
			l.lastOcclusionObject = t;
		}
		let v = this.bufferRenderer;
		t.isPoints ? v.mode = s.POINTS : t.isLineSegments ? v.mode = s.LINES : t.isLine ? v.mode = s.LINE_STRIP : t.isLineLoop ? v.mode = s.LINE_LOOP : r.wireframe === !0 ? (c.setLineWidth(r.wireframeLinewidth * this.renderer.getPixelRatio()), v.mode = s.LINES) : v.mode = s.TRIANGLES;
		let { vertexCount: y, instanceCount: b } = u, { firstVertex: x } = u;
		if (v.object = t, h !== null) {
			x *= h.array.BYTES_PER_ELEMENT;
			let e = this.get(h);
			v.index = h.count, v.type = e.type;
		} else v.index = 0;
		let S = () => {
			t.isBatchedMesh ? t._multiDrawInstances === null ? this.hasFeature("WEBGL_multi_draw") ? v.renderMultiDraw(t._multiDrawStarts, t._multiDrawCounts, t._multiDrawCount) : xt("THREE.WebGLRenderer: WEBGL_multi_draw not supported.") : (xt("THREE.WebGLBackend: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."), v.renderMultiDrawInstances(t._multiDrawStarts, t._multiDrawCounts, t._multiDrawCount, t._multiDrawInstances)) : b > 1 ? v.renderInstances(x, y, b) : v.render(x, y);
		};
		if (e.camera.isArrayCamera === !0 && e.camera.cameras.length > 0 && e.camera.isMultiViewCamera === !1) {
			let n = this.get(e.camera), r = e.camera.cameras, i = e.getBindingGroup("cameraIndex").bindings[0];
			if (n.indexesGPU === void 0 || n.indexesGPU.length !== r.length) {
				let e = new Uint32Array([
					0,
					0,
					0,
					0
				]), t = [];
				for (let n = 0, i = r.length; n < i; n++) {
					let r = s.createBuffer();
					e[0] = n, s.bindBuffer(s.UNIFORM_BUFFER, r), s.bufferData(s.UNIFORM_BUFFER, e, s.STATIC_DRAW), t.push(r);
				}
				n.indexesGPU = t;
			}
			let a = this.get(i), o = this.renderer.getPixelRatio(), l = this._currentContext.renderTarget, u = this._isRenderCameraDepthArray(this._currentContext), d = this._currentContext.activeCubeFace;
			if (u) {
				let e = this.get(l.depthTexture);
				if (e.clearedRenderId !== this.renderer._nodes.nodeFrame.renderId) {
					e.clearedRenderId = this.renderer._nodes.nodeFrame.renderId;
					let { stencilBuffer: t } = l;
					for (let e = 0, n = r.length; e < n; e++) this.renderer._activeCubeFace = e, this._currentContext.activeCubeFace = e, this._setFramebuffer(this._currentContext), this.clear(!1, !0, t, this._currentContext, !1, !1);
					this.renderer._activeCubeFace = d, this._currentContext.activeCubeFace = d;
				}
			}
			for (let i = 0, l = r.length; i < l; i++) {
				let l = r[i];
				if (t.layers.test(l.layers)) {
					u && (this.renderer._activeCubeFace = i, this._currentContext.activeCubeFace = i, this._setFramebuffer(this._currentContext));
					let t = l.viewport;
					if (t !== void 0) {
						let n = t.x * o, r = t.y * o, i = t.width * o, a = t.height * o;
						c.viewport(Math.floor(n), Math.floor(e.context.height - a - r), Math.floor(i), Math.floor(a));
					}
					c.bindBufferBase(s.UNIFORM_BUFFER, a.index, n.indexesGPU[i]), S();
				}
				this._currentContext.activeCubeFace = d, this.renderer._activeCubeFace = d;
			}
		} else S();
	}
	needsRenderUpdate() {
		return !1;
	}
	getRenderCacheKey() {
		return "";
	}
	createDefaultTexture(e) {
		this.textureUtils.createDefaultTexture(e);
	}
	createTexture(e, t) {
		this.textureUtils.createTexture(e, t);
	}
	updateTexture(e, t) {
		this.textureUtils.updateTexture(e, t);
	}
	generateMipmaps(e) {
		this.textureUtils.generateMipmaps(e);
	}
	destroyTexture(e) {
		this.textureUtils.destroyTexture(e);
	}
	async copyTextureToBuffer(e, t, n, r, i, a) {
		return this.textureUtils.copyTextureToBuffer(e, t, n, r, i, a);
	}
	createSampler() {}
	destroySampler() {}
	createNodeBuilder(e, t) {
		return new jx(e, t);
	}
	createProgram(e) {
		let t = this.gl, { stage: n, code: r } = e, i = n === "fragment" ? t.createShader(t.FRAGMENT_SHADER) : t.createShader(t.VERTEX_SHADER);
		t.shaderSource(i, r), t.compileShader(i), this.set(e, { shaderGPU: i });
	}
	destroyProgram(e) {
		this.delete(e);
	}
	createRenderPipeline(e, t) {
		let n = this.gl, r = e.pipeline, { fragmentProgram: i, vertexProgram: a } = r, o = n.createProgram(), s = this.get(i).shaderGPU, c = this.get(a).shaderGPU;
		if (n.attachShader(o, s), n.attachShader(o, c), n.linkProgram(o), this.set(r, {
			programGPU: o,
			fragmentShader: s,
			vertexShader: c
		}), t !== null && this.parallel) {
			let i = new Promise((t) => {
				let i = this.parallel, a = () => {
					n.getProgramParameter(o, i.COMPLETION_STATUS_KHR) ? (this._completeCompile(e, r), t()) : requestAnimationFrame(a);
				};
				a();
			});
			t.push(i);
		} else this._completeCompile(e, r);
	}
	_handleSource(e, t) {
		let n = e.split("\n"), r = [], i = Math.max(t - 6, 0), a = Math.min(t + 6, n.length);
		for (let e = i; e < a; e++) {
			let i = e + 1;
			r.push(`${i === t ? ">" : " "} ${i}: ${n[e]}`);
		}
		return r.join("\n");
	}
	_getShaderErrors(e, t, n) {
		let r = e.getShaderParameter(t, e.COMPILE_STATUS), i = (e.getShaderInfoLog(t) || "").trim();
		if (r && i === "") return "";
		let a = /ERROR: 0:(\d+)/.exec(i);
		if (a) {
			let r = parseInt(a[1]);
			return n.toUpperCase() + "\n\n" + i + "\n\n" + this._handleSource(e.getShaderSource(t), r);
		}
		return i;
	}
	_logProgramError(e, t, n) {
		if (this.renderer.debug.checkShaderErrors) {
			let r = this.gl, i = (r.getProgramInfoLog(e) || "").trim();
			if (r.getProgramParameter(e, r.LINK_STATUS) === !1) {
				if (typeof this.renderer.debug.onShaderError == "function") this.renderer.debug.onShaderError(r, e, n, t);
				else {
					let a = this._getShaderErrors(r, n, "vertex"), o = this._getShaderErrors(r, t, "fragment");
					console.error("THREE.WebGLProgram: Shader Error " + r.getError() + " - VALIDATE_STATUS " + r.getProgramParameter(e, r.VALIDATE_STATUS) + "\n\nProgram Info Log: " + i + "\n" + a + "\n" + o);
				}
			} else i !== "" && console.warn("THREE.WebGLProgram: Program Info Log:", i);
		}
	}
	_completeCompile(e, t) {
		let { state: n, gl: r } = this, { programGPU: i, fragmentShader: a, vertexShader: o } = this.get(t);
		r.getProgramParameter(i, r.LINK_STATUS) === !1 && this._logProgramError(i, a, o), n.useProgram(i);
		let s = e.getBindings();
		this._setupBindings(s, i), this.set(t, { programGPU: i });
	}
	createComputePipeline(e, t) {
		let { state: n, gl: r } = this, i = {
			stage: "fragment",
			code: "#version 300 es\nprecision highp float;\nvoid main() {}"
		};
		this.createProgram(i);
		let { computeProgram: a } = e, o = r.createProgram(), s = this.get(i).shaderGPU, c = this.get(a).shaderGPU, l = a.transforms, u = [], d = [];
		for (let e = 0; e < l.length; e++) {
			let t = l[e];
			u.push(t.varyingName), d.push(t.attributeNode);
		}
		r.attachShader(o, s), r.attachShader(o, c), r.transformFeedbackVaryings(o, u, r.SEPARATE_ATTRIBS), r.linkProgram(o), r.getProgramParameter(o, r.LINK_STATUS) === !1 && this._logProgramError(o, s, c), n.useProgram(o), this._setupBindings(t, o);
		let f = a.attributes, p = [], m = [];
		for (let e = 0; e < f.length; e++) {
			let t = f[e].node.attribute;
			p.push(t), this.has(t) || this.attributeUtils.createAttribute(t, r.ARRAY_BUFFER);
		}
		for (let e = 0; e < d.length; e++) {
			let t = d[e].attribute;
			this.has(t) || this.attributeUtils.createAttribute(t, r.ARRAY_BUFFER);
			let n = this.get(t);
			m.push(n);
		}
		this.set(e, {
			programGPU: o,
			transformBuffers: m,
			attributes: p
		});
	}
	createBindings(e, t) {
		if (this._knownBindings.has(t) === !1) {
			this._knownBindings.add(t);
			let e = 0, n = 0;
			for (let r of t) {
				this.set(r, {
					textures: n,
					uniformBuffers: e
				});
				for (let t of r.bindings) t.isUniformBuffer && e++, t.isSampledTexture && n++;
			}
		}
		this.updateBindings(e, t);
	}
	updateBindings(e) {
		let { gl: t } = this, n = this.get(e), r = n.uniformBuffers, i = n.textures;
		for (let n of e.bindings) {
			let e = this.get(n);
			if (n.isUniformsGroup || n.isUniformBuffer) {
				let i = n.buffer, { bufferGPU: a } = this.get(i);
				a === void 0 ? (a = t.createBuffer(), t.bindBuffer(t.UNIFORM_BUFFER, a), t.bufferData(t.UNIFORM_BUFFER, i, t.DYNAMIC_DRAW), this.set(i, { bufferGPU: a })) : (t.bindBuffer(t.UNIFORM_BUFFER, a), t.bufferSubData(t.UNIFORM_BUFFER, 0, i)), e.index = r++, e.bufferGPU = a, this.set(n, e);
			} else if (n.isSampledTexture) {
				let { textureGPU: t, glTextureType: r } = this.get(n.texture);
				e.index = i++, e.textureGPU = t, e.glTextureType = r, this.set(n, e);
			}
		}
	}
	updateBinding(e) {
		let t = this.gl;
		if (e.isUniformsGroup || e.isUniformBuffer) {
			let n = this.get(e).bufferGPU, r = e.buffer;
			t.bindBuffer(t.UNIFORM_BUFFER, n), t.bufferData(t.UNIFORM_BUFFER, r, t.DYNAMIC_DRAW);
		}
	}
	createIndexAttribute(e) {
		let t = this.gl;
		this.attributeUtils.createAttribute(e, t.ELEMENT_ARRAY_BUFFER);
	}
	createAttribute(e) {
		if (this.has(e)) return;
		let t = this.gl;
		this.attributeUtils.createAttribute(e, t.ARRAY_BUFFER);
	}
	createStorageAttribute(e) {
		if (this.has(e)) return;
		let t = this.gl;
		this.attributeUtils.createAttribute(e, t.ARRAY_BUFFER);
	}
	updateAttribute(e) {
		this.attributeUtils.updateAttribute(e);
	}
	destroyAttribute(e) {
		this.attributeUtils.destroyAttribute(e);
	}
	hasFeature(e) {
		let t = Object.keys(Xx).filter((t) => Xx[t] === e), n = this.extensions;
		for (let e = 0; e < t.length; e++) if (n.has(t[e])) return !0;
		return !1;
	}
	getMaxAnisotropy() {
		return this.capabilities.getMaxAnisotropy();
	}
	copyTextureToTexture(e, t, n = null, r = null, i = 0, a = 0) {
		this.textureUtils.copyTextureToTexture(e, t, n, r, i, a);
	}
	copyFramebufferToTexture(e, t, n) {
		this.textureUtils.copyFramebufferToTexture(e, t, n);
	}
	_setFramebuffer(e) {
		let { gl: t, state: n } = this, r = null;
		if (e.textures !== null) {
			let i = e.renderTarget, a = this.get(i), { samples: o, depthBuffer: s, stencilBuffer: c } = i, l = i.isWebGLCubeRenderTarget === !0, u = i.isRenderTarget3D === !0, d = i.depth > 1, f = i.isXRRenderTarget === !0, p = f === !0 && i._hasExternalTextures === !0, m = a.msaaFrameBuffer, h = a.depthRenderbuffer, g = this.extensions.get("WEBGL_multisampled_render_to_texture"), _ = this.extensions.get("OVR_multiview2"), v = this._useMultisampledExtension(i), y = P_(e), b;
			if (l ? (a.cubeFramebuffers ||= {}, b = a.cubeFramebuffers[y]) : f && p === !1 ? b = this._xrFramebuffer : (a.framebuffers ||= {}, b = a.framebuffers[y]), b === void 0) {
				b = t.createFramebuffer(), n.bindFramebuffer(t.FRAMEBUFFER, b);
				let r = e.textures, s = [];
				if (l) {
					a.cubeFramebuffers[y] = b;
					let { textureGPU: e } = this.get(r[0]), n = this.renderer._activeCubeFace, i = this.renderer._activeMipmapLevel;
					t.framebufferTexture2D(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_CUBE_MAP_POSITIVE_X + n, e, i);
				} else {
					a.framebuffers[y] = b;
					for (let n = 0; n < r.length; n++) {
						let a = r[n], s = this.get(a);
						s.renderTarget = e.renderTarget, s.cacheKey = y;
						let c = t.COLOR_ATTACHMENT0 + n;
						if (i.multiview) _.framebufferTextureMultisampleMultiviewOVR(t.FRAMEBUFFER, c, s.textureGPU, 0, o, 0, 2);
						else if (u || d) {
							let e = this.renderer._activeCubeFace, n = this.renderer._activeMipmapLevel;
							t.framebufferTextureLayer(t.FRAMEBUFFER, c, s.textureGPU, n, e);
						} else if (v) g.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER, c, t.TEXTURE_2D, s.textureGPU, 0, o);
						else {
							let e = this.renderer._activeMipmapLevel;
							t.framebufferTexture2D(t.FRAMEBUFFER, c, t.TEXTURE_2D, s.textureGPU, e);
						}
					}
				}
				let f = c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT;
				if (i._autoAllocateDepthBuffer === !0) {
					let n = t.createRenderbuffer();
					this.textureUtils.setupRenderBufferStorage(n, e, 0, v), a.xrDepthRenderbuffer = n, s.push(c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT), t.bindRenderbuffer(t.RENDERBUFFER, n), t.framebufferRenderbuffer(t.FRAMEBUFFER, f, t.RENDERBUFFER, n);
				} else if (e.depthTexture !== null) {
					s.push(c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT);
					let n = this.get(e.depthTexture);
					if (n.renderTarget = e.renderTarget, n.cacheKey = y, i.multiview) _.framebufferTextureMultisampleMultiviewOVR(t.FRAMEBUFFER, f, n.textureGPU, 0, o, 0, 2);
					else if (p && v) g.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER, f, t.TEXTURE_2D, n.textureGPU, 0, o);
					else if (e.depthTexture.isArrayTexture) {
						let e = this.renderer._activeCubeFace;
						t.framebufferTextureLayer(t.FRAMEBUFFER, f, n.textureGPU, 0, e);
					} else t.framebufferTexture2D(t.FRAMEBUFFER, f, t.TEXTURE_2D, n.textureGPU, 0);
				}
				a.depthInvalidationArray = s;
			} else {
				if (this._isRenderCameraDepthArray(e)) {
					n.bindFramebuffer(t.FRAMEBUFFER, b);
					let r = this.renderer._activeCubeFace, i = this.get(e.depthTexture), a = c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT;
					t.framebufferTextureLayer(t.FRAMEBUFFER, a, i.textureGPU, 0, r);
				}
				if ((f || v || i.multiview) && i._isOpaqueFramebuffer !== !0) {
					n.bindFramebuffer(t.FRAMEBUFFER, b);
					let r = this.get(e.textures[0]);
					i.multiview ? _.framebufferTextureMultisampleMultiviewOVR(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, r.textureGPU, 0, o, 0, 2) : v ? g.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_2D, r.textureGPU, 0, o) : t.framebufferTexture2D(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_2D, r.textureGPU, 0);
					let s = c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT;
					if (i._autoAllocateDepthBuffer === !0) {
						let e = a.xrDepthRenderbuffer;
						t.bindRenderbuffer(t.RENDERBUFFER, e), t.framebufferRenderbuffer(t.FRAMEBUFFER, s, t.RENDERBUFFER, e);
					} else {
						let n = this.get(e.depthTexture);
						i.multiview ? _.framebufferTextureMultisampleMultiviewOVR(t.FRAMEBUFFER, s, n.textureGPU, 0, o, 0, 2) : v ? g.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER, s, t.TEXTURE_2D, n.textureGPU, 0, o) : t.framebufferTexture2D(t.FRAMEBUFFER, s, t.TEXTURE_2D, n.textureGPU, 0);
					}
				}
			}
			if (o > 0 && v === !1 && !i.multiview) {
				if (m === void 0) {
					let r = [];
					m = t.createFramebuffer(), n.bindFramebuffer(t.FRAMEBUFFER, m);
					let i = [], l = e.textures;
					for (let n = 0; n < l.length; n++) {
						i[n] = t.createRenderbuffer(), t.bindRenderbuffer(t.RENDERBUFFER, i[n]), r.push(t.COLOR_ATTACHMENT0 + n);
						let a = e.textures[n], s = this.get(a);
						t.renderbufferStorageMultisample(t.RENDERBUFFER, o, s.glInternalFormat, e.width, e.height), t.framebufferRenderbuffer(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0 + n, t.RENDERBUFFER, i[n]);
					}
					if (t.bindRenderbuffer(t.RENDERBUFFER, null), a.msaaFrameBuffer = m, a.msaaRenderbuffers = i, s && h === void 0) {
						h = t.createRenderbuffer(), this.textureUtils.setupRenderBufferStorage(h, e, o), a.depthRenderbuffer = h;
						let n = c ? t.DEPTH_STENCIL_ATTACHMENT : t.DEPTH_ATTACHMENT;
						r.push(n);
					}
					a.invalidationArray = r;
				}
				r = a.msaaFrameBuffer;
			} else r = b;
			n.drawBuffers(e, b);
		}
		n.bindFramebuffer(t.FRAMEBUFFER, r);
	}
	_getVaoKey(e) {
		let t = "";
		for (let n = 0; n < e.length; n++) {
			let r = this.get(e[n]);
			t += ":" + r.id;
		}
		return t;
	}
	_createVao(e) {
		let { gl: t } = this, n = t.createVertexArray();
		t.bindVertexArray(n);
		for (let n = 0; n < e.length; n++) {
			let r = e[n], i = this.get(r);
			t.bindBuffer(t.ARRAY_BUFFER, i.bufferGPU), t.enableVertexAttribArray(n);
			let a, o;
			r.isInterleavedBufferAttribute === !0 ? (a = r.data.stride * i.bytesPerElement, o = r.offset * i.bytesPerElement) : (a = 0, o = 0), i.isInteger ? t.vertexAttribIPointer(n, r.itemSize, i.type, a, o) : t.vertexAttribPointer(n, r.itemSize, i.type, r.normalized, a, o), r.isInstancedBufferAttribute && !r.isInterleavedBufferAttribute ? t.vertexAttribDivisor(n, r.meshPerAttribute) : r.isInterleavedBufferAttribute && r.data.isInstancedInterleavedBuffer && t.vertexAttribDivisor(n, r.data.meshPerAttribute);
		}
		return t.bindBuffer(t.ARRAY_BUFFER, null), n;
	}
	_getTransformFeedback(e) {
		let t = "";
		for (let n = 0; n < e.length; n++) t += ":" + e[n].id;
		let n = this.transformFeedbackCache[t];
		if (n !== void 0) return n;
		let { gl: r } = this;
		n = r.createTransformFeedback(), r.bindTransformFeedback(r.TRANSFORM_FEEDBACK, n);
		for (let t = 0; t < e.length; t++) {
			let n = e[t];
			r.bindBufferBase(r.TRANSFORM_FEEDBACK_BUFFER, t, n.transformBuffer);
		}
		return r.bindTransformFeedback(r.TRANSFORM_FEEDBACK, null), this.transformFeedbackCache[t] = n, n;
	}
	_setupBindings(e, t) {
		let n = this.gl;
		for (let r of e) for (let e of r.bindings) {
			let r = this.get(e).index;
			if (e.isUniformsGroup || e.isUniformBuffer) {
				let i = n.getUniformBlockIndex(t, e.name);
				n.uniformBlockBinding(t, i, r);
			} else if (e.isSampledTexture) {
				let i = n.getUniformLocation(t, e.name);
				n.uniform1i(i, r);
			}
		}
	}
	_bindUniforms(e) {
		let { gl: t, state: n } = this;
		for (let r of e) for (let e of r.bindings) {
			let r = this.get(e), i = r.index;
			e.isUniformsGroup || e.isUniformBuffer ? n.bindBufferBase(t.UNIFORM_BUFFER, i, r.bufferGPU) : e.isSampledTexture && n.bindTexture(r.glTextureType, r.textureGPU, t.TEXTURE0 + i);
		}
	}
	_resolveRenderTarget(e) {
		let { gl: t, state: n } = this, r = e.renderTarget;
		if (e.textures !== null && r) {
			let i = this.get(r);
			if (r.samples > 0 && this._useMultisampledExtension(r) === !1) {
				let a = i.framebuffers[e.getCacheKey()], o = t.COLOR_BUFFER_BIT;
				r.resolveDepthBuffer && (r.depthBuffer && (o |= t.DEPTH_BUFFER_BIT), r.stencilBuffer && r.resolveStencilBuffer && (o |= t.STENCIL_BUFFER_BIT));
				let s = i.msaaFrameBuffer, c = i.msaaRenderbuffers, l = e.textures, u = l.length > 1;
				if (n.bindFramebuffer(t.READ_FRAMEBUFFER, s), n.bindFramebuffer(t.DRAW_FRAMEBUFFER, a), u) for (let e = 0; e < l.length; e++) t.framebufferRenderbuffer(t.READ_FRAMEBUFFER, t.COLOR_ATTACHMENT0 + e, t.RENDERBUFFER, null), t.framebufferTexture2D(t.DRAW_FRAMEBUFFER, t.COLOR_ATTACHMENT0 + e, t.TEXTURE_2D, null, 0);
				for (let n = 0; n < l.length; n++) {
					if (u) {
						let { textureGPU: e } = this.get(l[n]);
						t.framebufferRenderbuffer(t.READ_FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.RENDERBUFFER, c[n]), t.framebufferTexture2D(t.DRAW_FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_2D, e, 0);
					}
					if (e.scissor) {
						let { x: n, y: r, width: i, height: a } = e.scissorValue, s = e.height - a - r;
						t.blitFramebuffer(n, s, n + i, s + a, n, s, n + i, s + a, o, t.NEAREST);
					} else t.blitFramebuffer(0, 0, e.width, e.height, 0, 0, e.width, e.height, o, t.NEAREST);
				}
				if (u) for (let e = 0; e < l.length; e++) {
					let { textureGPU: n } = this.get(l[e]);
					t.framebufferRenderbuffer(t.READ_FRAMEBUFFER, t.COLOR_ATTACHMENT0 + e, t.RENDERBUFFER, c[e]), t.framebufferTexture2D(t.DRAW_FRAMEBUFFER, t.COLOR_ATTACHMENT0 + e, t.TEXTURE_2D, n, 0);
				}
				this._supportsInvalidateFramebuffer === !0 && t.invalidateFramebuffer(t.READ_FRAMEBUFFER, i.invalidationArray);
			} else if (r.resolveDepthBuffer === !1 && i.framebuffers) {
				let r = i.framebuffers[e.getCacheKey()];
				n.bindFramebuffer(t.DRAW_FRAMEBUFFER, r), t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER, i.depthInvalidationArray);
			}
		}
	}
	_useMultisampledExtension(e) {
		return e.multiview === !0 || e.samples > 0 && this.extensions.has("WEBGL_multisampled_render_to_texture") === !0 && e._autoAllocateDepthBuffer !== !1;
	}
	dispose() {
		let e = this.extensions.get("WEBGL_lose_context");
		e && e.loseContext(), this.renderer.domElement.removeEventListener("webglcontextlost", this._onContextLost);
	}
}, tS = {
	PointList: "point-list",
	LineList: "line-list",
	LineStrip: "line-strip",
	TriangleList: "triangle-list",
	TriangleStrip: "triangle-strip"
}, nS = {
	Never: "never",
	Less: "less",
	Equal: "equal",
	LessEqual: "less-equal",
	Greater: "greater",
	NotEqual: "not-equal",
	GreaterEqual: "greater-equal",
	Always: "always"
}, rS = { Store: "store" }, Z = {
	Load: "load",
	Clear: "clear"
}, iS = {
	CCW: "ccw",
	CW: "cw"
}, aS = {
	None: "none",
	Back: "back"
}, oS = {
	Uint16: "uint16",
	Uint32: "uint32"
}, Q = {
	R8Unorm: "r8unorm",
	R8Snorm: "r8snorm",
	R8Uint: "r8uint",
	R8Sint: "r8sint",
	R16Uint: "r16uint",
	R16Sint: "r16sint",
	R16Float: "r16float",
	RG8Unorm: "rg8unorm",
	RG8Snorm: "rg8snorm",
	RG8Uint: "rg8uint",
	RG8Sint: "rg8sint",
	R32Uint: "r32uint",
	R32Sint: "r32sint",
	R32Float: "r32float",
	RG16Uint: "rg16uint",
	RG16Sint: "rg16sint",
	RG16Float: "rg16float",
	RGBA8Unorm: "rgba8unorm",
	RGBA8UnormSRGB: "rgba8unorm-srgb",
	RGBA8Snorm: "rgba8snorm",
	RGBA8Uint: "rgba8uint",
	RGBA8Sint: "rgba8sint",
	BGRA8Unorm: "bgra8unorm",
	BGRA8UnormSRGB: "bgra8unorm-srgb",
	RGB9E5UFloat: "rgb9e5ufloat",
	RGB10A2Unorm: "rgb10a2unorm",
	RG11B10UFloat: "rg11b10ufloat",
	RG32Uint: "rg32uint",
	RG32Sint: "rg32sint",
	RG32Float: "rg32float",
	RGBA16Uint: "rgba16uint",
	RGBA16Sint: "rgba16sint",
	RGBA16Float: "rgba16float",
	RGBA32Uint: "rgba32uint",
	RGBA32Sint: "rgba32sint",
	RGBA32Float: "rgba32float",
	Depth16Unorm: "depth16unorm",
	Depth24Plus: "depth24plus",
	Depth24PlusStencil8: "depth24plus-stencil8",
	Depth32Float: "depth32float",
	Depth32FloatStencil8: "depth32float-stencil8",
	BC1RGBAUnorm: "bc1-rgba-unorm",
	BC1RGBAUnormSRGB: "bc1-rgba-unorm-srgb",
	BC2RGBAUnorm: "bc2-rgba-unorm",
	BC2RGBAUnormSRGB: "bc2-rgba-unorm-srgb",
	BC3RGBAUnorm: "bc3-rgba-unorm",
	BC3RGBAUnormSRGB: "bc3-rgba-unorm-srgb",
	BC4RUnorm: "bc4-r-unorm",
	BC4RSnorm: "bc4-r-snorm",
	BC5RGUnorm: "bc5-rg-unorm",
	BC5RGSnorm: "bc5-rg-snorm",
	BC6HRGBUFloat: "bc6h-rgb-ufloat",
	BC6HRGBFloat: "bc6h-rgb-float",
	BC7RGBAUnorm: "bc7-rgba-unorm",
	BC7RGBAUnormSRGB: "bc7-rgba-unorm-srgb",
	ETC2RGB8Unorm: "etc2-rgb8unorm",
	ETC2RGB8UnormSRGB: "etc2-rgb8unorm-srgb",
	ETC2RGB8A1Unorm: "etc2-rgb8a1unorm",
	ETC2RGB8A1UnormSRGB: "etc2-rgb8a1unorm-srgb",
	ETC2RGBA8Unorm: "etc2-rgba8unorm",
	ETC2RGBA8UnormSRGB: "etc2-rgba8unorm-srgb",
	EACR11Unorm: "eac-r11unorm",
	EACR11Snorm: "eac-r11snorm",
	EACRG11Unorm: "eac-rg11unorm",
	EACRG11Snorm: "eac-rg11snorm",
	ASTC4x4Unorm: "astc-4x4-unorm",
	ASTC4x4UnormSRGB: "astc-4x4-unorm-srgb",
	ASTC5x4Unorm: "astc-5x4-unorm",
	ASTC5x4UnormSRGB: "astc-5x4-unorm-srgb",
	ASTC5x5Unorm: "astc-5x5-unorm",
	ASTC5x5UnormSRGB: "astc-5x5-unorm-srgb",
	ASTC6x5Unorm: "astc-6x5-unorm",
	ASTC6x5UnormSRGB: "astc-6x5-unorm-srgb",
	ASTC6x6Unorm: "astc-6x6-unorm",
	ASTC6x6UnormSRGB: "astc-6x6-unorm-srgb",
	ASTC8x5Unorm: "astc-8x5-unorm",
	ASTC8x5UnormSRGB: "astc-8x5-unorm-srgb",
	ASTC8x6Unorm: "astc-8x6-unorm",
	ASTC8x6UnormSRGB: "astc-8x6-unorm-srgb",
	ASTC8x8Unorm: "astc-8x8-unorm",
	ASTC8x8UnormSRGB: "astc-8x8-unorm-srgb",
	ASTC10x5Unorm: "astc-10x5-unorm",
	ASTC10x5UnormSRGB: "astc-10x5-unorm-srgb",
	ASTC10x6Unorm: "astc-10x6-unorm",
	ASTC10x6UnormSRGB: "astc-10x6-unorm-srgb",
	ASTC10x8Unorm: "astc-10x8-unorm",
	ASTC10x8UnormSRGB: "astc-10x8-unorm-srgb",
	ASTC10x10Unorm: "astc-10x10-unorm",
	ASTC10x10UnormSRGB: "astc-10x10-unorm-srgb",
	ASTC12x10Unorm: "astc-12x10-unorm",
	ASTC12x10UnormSRGB: "astc-12x10-unorm-srgb",
	ASTC12x12Unorm: "astc-12x12-unorm",
	ASTC12x12UnormSRGB: "astc-12x12-unorm-srgb"
}, sS = {
	ClampToEdge: "clamp-to-edge",
	Repeat: "repeat",
	MirrorRepeat: "mirror-repeat"
}, cS = {
	Linear: "linear",
	Nearest: "nearest"
}, $ = {
	Zero: "zero",
	One: "one",
	Src: "src",
	OneMinusSrc: "one-minus-src",
	SrcAlpha: "src-alpha",
	OneMinusSrcAlpha: "one-minus-src-alpha",
	Dst: "dst",
	OneMinusDst: "one-minus-dst",
	DstAlpha: "dst-alpha",
	OneMinusDstAlpha: "one-minus-dst-alpha",
	SrcAlphaSaturated: "src-alpha-saturated",
	Constant: "constant",
	OneMinusConstant: "one-minus-constant"
}, lS = {
	Add: "add",
	Subtract: "subtract",
	ReverseSubtract: "reverse-subtract",
	Min: "min",
	Max: "max"
}, uS = {
	None: 0,
	All: 15
}, dS = {
	Keep: "keep",
	Zero: "zero",
	Replace: "replace",
	Invert: "invert",
	IncrementClamp: "increment-clamp",
	DecrementClamp: "decrement-clamp",
	IncrementWrap: "increment-wrap",
	DecrementWrap: "decrement-wrap"
}, fS = {
	Storage: "storage",
	ReadOnlyStorage: "read-only-storage"
}, pS = {
	WriteOnly: "write-only",
	ReadOnly: "read-only",
	ReadWrite: "read-write"
}, mS = {
	NonFiltering: "non-filtering",
	Comparison: "comparison"
}, hS = {
	Float: "float",
	UnfilterableFloat: "unfilterable-float",
	Depth: "depth",
	SInt: "sint",
	UInt: "uint"
}, gS = {
	TwoD: "2d",
	ThreeD: "3d"
}, _S = {
	TwoD: "2d",
	TwoDArray: "2d-array",
	Cube: "cube",
	ThreeD: "3d"
}, vS = { All: "all" }, yS = {
	Vertex: "vertex",
	Instance: "instance"
}, bS = {
	CoreFeaturesAndLimits: "core-features-and-limits",
	DepthClipControl: "depth-clip-control",
	Depth32FloatStencil8: "depth32float-stencil8",
	TextureCompressionBC: "texture-compression-bc",
	TextureCompressionBCSliced3D: "texture-compression-bc-sliced-3d",
	TextureCompressionETC2: "texture-compression-etc2",
	TextureCompressionASTC: "texture-compression-astc",
	TextureCompressionASTCSliced3D: "texture-compression-astc-sliced-3d",
	TimestampQuery: "timestamp-query",
	IndirectFirstInstance: "indirect-first-instance",
	ShaderF16: "shader-f16",
	RG11B10UFloat: "rg11b10ufloat-renderable",
	BGRA8UNormStorage: "bgra8unorm-storage",
	Float32Filterable: "float32-filterable",
	Float32Blendable: "float32-blendable",
	ClipDistances: "clip-distances",
	DualSourceBlending: "dual-source-blending",
	Subgroups: "subgroups",
	TextureFormatsTier1: "texture-formats-tier1",
	TextureFormatsTier2: "texture-formats-tier2"
}, xS = class extends yx {
	constructor(e, t, n) {
		super(e, t ? t.value : null), this.textureNode = t, this.groupNode = n;
	}
	update() {
		this.texture = this.textureNode.value;
	}
}, SS = class extends ux {
	constructor(e, t) {
		super(e, t ? t.array : null), this.attribute = t, this.isStorageBuffer = !0;
	}
}, CS = 0, wS = class extends SS {
	constructor(e, t) {
		super("StorageBuffer_" + CS++, e ? e.value : null), this.nodeUniform = e, this.access = e ? e.access : fo.READ_WRITE, this.groupNode = t;
	}
	get buffer() {
		return this.nodeUniform.value;
	}
}, TS = class extends l_ {
	constructor(e) {
		super(), this.device = e, this.mipmapSampler = e.createSampler({ minFilter: cS.Linear }), this.flipYSampler = e.createSampler({ minFilter: cS.Nearest }), this.transferPipelines = {}, this.flipYPipelines = {}, this.mipmapVertexShaderModule = e.createShaderModule({
			label: "mipmapVertex",
			code: "\nstruct VarysStruct {\n	@builtin( position ) Position: vec4<f32>,\n	@location( 0 ) vTex : vec2<f32>\n};\n\n@vertex\nfn main( @builtin( vertex_index ) vertexIndex : u32 ) -> VarysStruct {\n\n	var Varys : VarysStruct;\n\n	var pos = array< vec2<f32>, 4 >(\n		vec2<f32>( -1.0,  1.0 ),\n		vec2<f32>(  1.0,  1.0 ),\n		vec2<f32>( -1.0, -1.0 ),\n		vec2<f32>(  1.0, -1.0 )\n	);\n\n	var tex = array< vec2<f32>, 4 >(\n		vec2<f32>( 0.0, 0.0 ),\n		vec2<f32>( 1.0, 0.0 ),\n		vec2<f32>( 0.0, 1.0 ),\n		vec2<f32>( 1.0, 1.0 )\n	);\n\n	Varys.vTex = tex[ vertexIndex ];\n	Varys.Position = vec4<f32>( pos[ vertexIndex ], 0.0, 1.0 );\n\n	return Varys;\n\n}\n"
		}), this.mipmapFragmentShaderModule = e.createShaderModule({
			label: "mipmapFragment",
			code: "\n@group( 0 ) @binding( 0 )\nvar imgSampler : sampler;\n\n@group( 0 ) @binding( 1 )\nvar img : texture_2d<f32>;\n\n@fragment\nfn main( @location( 0 ) vTex : vec2<f32> ) -> @location( 0 ) vec4<f32> {\n\n	return textureSample( img, imgSampler, vTex );\n\n}\n"
		}), this.flipYFragmentShaderModule = e.createShaderModule({
			label: "flipYFragment",
			code: "\n@group( 0 ) @binding( 0 )\nvar imgSampler : sampler;\n\n@group( 0 ) @binding( 1 )\nvar img : texture_2d<f32>;\n\n@fragment\nfn main( @location( 0 ) vTex : vec2<f32> ) -> @location( 0 ) vec4<f32> {\n\n	return textureSample( img, imgSampler, vec2( vTex.x, 1.0 - vTex.y ) );\n\n}\n"
		});
	}
	getTransferPipeline(e) {
		let t = this.transferPipelines[e];
		return t === void 0 && (t = this.device.createRenderPipeline({
			label: `mipmap-${e}`,
			vertex: {
				module: this.mipmapVertexShaderModule,
				entryPoint: "main"
			},
			fragment: {
				module: this.mipmapFragmentShaderModule,
				entryPoint: "main",
				targets: [{ format: e }]
			},
			primitive: {
				topology: tS.TriangleStrip,
				stripIndexFormat: oS.Uint32
			},
			layout: "auto"
		}), this.transferPipelines[e] = t), t;
	}
	getFlipYPipeline(e) {
		let t = this.flipYPipelines[e];
		return t === void 0 && (t = this.device.createRenderPipeline({
			label: `flipY-${e}`,
			vertex: {
				module: this.mipmapVertexShaderModule,
				entryPoint: "main"
			},
			fragment: {
				module: this.flipYFragmentShaderModule,
				entryPoint: "main",
				targets: [{ format: e }]
			},
			primitive: {
				topology: tS.TriangleStrip,
				stripIndexFormat: oS.Uint32
			},
			layout: "auto"
		}), this.flipYPipelines[e] = t), t;
	}
	flipY(e, t, n = 0) {
		let r = t.format, { width: i, height: a } = t.size, o = this.getTransferPipeline(r), s = this.getFlipYPipeline(r), c = this.device.createTexture({
			size: {
				width: i,
				height: a,
				depthOrArrayLayers: 1
			},
			format: r,
			usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
		}), l = e.createView({
			baseMipLevel: 0,
			mipLevelCount: 1,
			dimension: _S.TwoD,
			baseArrayLayer: n
		}), u = c.createView({
			baseMipLevel: 0,
			mipLevelCount: 1,
			dimension: _S.TwoD,
			baseArrayLayer: 0
		}), d = this.device.createCommandEncoder({}), f = (e, t, n) => {
			let r = e.getBindGroupLayout(0), i = this.device.createBindGroup({
				layout: r,
				entries: [{
					binding: 0,
					resource: this.flipYSampler
				}, {
					binding: 1,
					resource: t
				}]
			}), a = d.beginRenderPass({ colorAttachments: [{
				view: n,
				loadOp: Z.Clear,
				storeOp: rS.Store,
				clearValue: [
					0,
					0,
					0,
					0
				]
			}] });
			a.setPipeline(e), a.setBindGroup(0, i), a.draw(4, 1, 0, 0), a.end();
		};
		f(o, l, u), f(s, u, l), this.device.queue.submit([d.finish()]), c.destroy();
	}
	generateMipmaps(e, t, n = 0) {
		let r = this.get(e);
		r.useCount === void 0 && (r.useCount = 0, r.layers = []);
		let i = r.layers[n] || this._mipmapCreateBundles(e, t, n), a = this.device.createCommandEncoder({});
		this._mipmapRunBundles(a, i), this.device.queue.submit([a.finish()]), r.useCount !== 0 && (r.layers[n] = i), r.useCount++;
	}
	_mipmapCreateBundles(e, t, n) {
		let r = this.getTransferPipeline(t.format), i = r.getBindGroupLayout(0), a = e.createView({
			baseMipLevel: 0,
			mipLevelCount: 1,
			dimension: _S.TwoD,
			baseArrayLayer: n
		}), o = [];
		for (let s = 1; s < t.mipLevelCount; s++) {
			let c = this.device.createBindGroup({
				layout: i,
				entries: [{
					binding: 0,
					resource: this.mipmapSampler
				}, {
					binding: 1,
					resource: a
				}]
			}), l = e.createView({
				baseMipLevel: s,
				mipLevelCount: 1,
				dimension: _S.TwoD,
				baseArrayLayer: n
			}), u = { colorAttachments: [{
				view: l,
				loadOp: Z.Clear,
				storeOp: rS.Store,
				clearValue: [
					0,
					0,
					0,
					0
				]
			}] }, d = this.device.createRenderBundleEncoder({ colorFormats: [t.format] });
			d.setPipeline(r), d.setBindGroup(0, c), d.draw(4, 1, 0, 0), o.push({
				renderBundles: [d.finish()],
				passDescriptor: u
			}), a = l;
		}
		return o;
	}
	_mipmapRunBundles(e, t) {
		let n = t.length;
		for (let r = 0; r < n; r++) {
			let n = t[r], i = e.beginRenderPass(n.passDescriptor);
			i.executeBundles(n.renderBundles), i.end();
		}
	}
}, ES = {
	512: "never",
	513: "less",
	514: "equal",
	515: "less-equal",
	516: "greater",
	518: "greater-equal",
	519: "always",
	517: "not-equal"
}, DS = [
	0,
	1,
	3,
	2,
	4,
	5
], OS = class {
	constructor(e) {
		this.backend = e, this._passUtils = null, this.defaultTexture = {}, this.defaultCubeTexture = {}, this.defaultVideoFrame = null, this.colorBuffer = null, this.depthTexture = new Ii(), this.depthTexture.name = "depthBuffer";
	}
	createSampler(e) {
		let t = this.backend, n = t.device, r = t.get(e), i = {
			addressModeU: this._convertAddressMode(e.wrapS),
			addressModeV: this._convertAddressMode(e.wrapT),
			addressModeW: this._convertAddressMode(e.wrapR),
			magFilter: this._convertFilterMode(e.magFilter),
			minFilter: this._convertFilterMode(e.minFilter),
			mipmapFilter: this._convertFilterMode(e.minFilter),
			maxAnisotropy: 1
		};
		i.magFilter === cS.Linear && i.minFilter === cS.Linear && i.mipmapFilter === cS.Linear && (i.maxAnisotropy = e.anisotropy), e.isDepthTexture && e.compareFunction !== null && (i.compare = ES[e.compareFunction]), r.sampler = n.createSampler(i);
	}
	createDefaultTexture(e) {
		let t, n = kS(e);
		t = e.isCubeTexture ? this._getDefaultCubeTextureGPU(n) : this._getDefaultTextureGPU(n), this.backend.get(e).texture = t;
	}
	createTexture(e, t = {}) {
		let n = this.backend, r = n.get(e);
		if (r.initialized) throw Error("WebGPUTextureUtils: Texture already initialized.");
		if (e.isExternalTexture) {
			r.texture = e.sourceTexture, r.initialized = !0;
			return;
		}
		t.needsMipmaps === void 0 && (t.needsMipmaps = !1), t.levels === void 0 && (t.levels = 1), t.depth === void 0 && (t.depth = 1);
		let { width: i, height: a, depth: o, levels: s } = t;
		e.isFramebufferTexture && (t.format = t.renderTarget ? this.backend.utils.getCurrentColorFormat(t.renderTarget) : this.backend.utils.getPreferredCanvasFormat());
		let c = this._getDimension(e), l = e.internalFormat || t.format || kS(e, n.device);
		r.format = l;
		let { samples: u, primarySamples: d, isMSAA: f } = n.utils.getTextureSampleData(e), p = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC;
		e.isStorageTexture === !0 && (p |= GPUTextureUsage.STORAGE_BINDING), e.isCompressedTexture !== !0 && e.isCompressedArrayTexture !== !0 && l !== Q.RGB9E5UFloat && (p |= GPUTextureUsage.RENDER_ATTACHMENT);
		let m = {
			label: e.name,
			size: {
				width: i,
				height: a,
				depthOrArrayLayers: o
			},
			mipLevelCount: s,
			sampleCount: d,
			dimension: c,
			format: l,
			usage: p
		};
		if (l === void 0) console.warn("WebGPURenderer: Texture format not supported."), this.createDefaultTexture(e);
		else {
			if (e.isCubeTexture && (m.textureBindingViewDimension = _S.Cube), r.texture = n.device.createTexture(m), f) {
				let e = Object.assign({}, m);
				e.label += "-msaa", e.sampleCount = u, e.mipLevelCount = 1, r.msaaTexture = n.device.createTexture(e);
			}
			r.initialized = !0, r.textureDescriptorGPU = m;
		}
	}
	destroyTexture(e) {
		let t = this.backend, n = t.get(e);
		n.texture !== void 0 && n.texture.destroy(), n.msaaTexture !== void 0 && n.msaaTexture.destroy(), t.delete(e);
	}
	destroySampler(e) {
		let t = this.backend.get(e);
		delete t.sampler;
	}
	generateMipmaps(e) {
		let t = this.backend.get(e);
		if (e.isCubeTexture) for (let e = 0; e < 6; e++) this._generateMipmaps(t.texture, t.textureDescriptorGPU, e);
		else {
			let n = e.image.depth || 1;
			for (let e = 0; e < n; e++) this._generateMipmaps(t.texture, t.textureDescriptorGPU, e);
		}
	}
	getColorBuffer() {
		this.colorBuffer && this.colorBuffer.destroy();
		let e = this.backend, { width: t, height: n } = e.getDrawingBufferSize();
		return this.colorBuffer = e.device.createTexture({
			label: "colorBuffer",
			size: {
				width: t,
				height: n,
				depthOrArrayLayers: 1
			},
			sampleCount: e.utils.getSampleCount(e.renderer.samples),
			format: e.utils.getPreferredCanvasFormat(),
			usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
		}), this.colorBuffer;
	}
	getDepthBuffer(e = !0, t = !1) {
		let n = this.backend, { width: r, height: i } = n.getDrawingBufferSize(), a = this.depthTexture, o = n.get(a).texture, s, c;
		if (t ? (s = b, c = m) : e && (s = y, c = d), o !== void 0) {
			if (a.image.width === r && a.image.height === i && a.format === s && a.type === c) return o;
			this.destroyTexture(a);
		}
		return a.name = "depthBuffer", a.format = s, a.type = c, a.image.width = r, a.image.height = i, this.createTexture(a, {
			width: r,
			height: i
		}), n.get(a).texture;
	}
	updateTexture(e, t) {
		let n = this.backend.get(e), r = e.mipmaps, { textureDescriptorGPU: i } = n;
		if (!(e.isRenderTargetTexture || i === void 0)) {
			if (e.isDataTexture) {
				if (r.length > 0) for (let t = 0, a = r.length; t < a; t++) {
					let a = r[t];
					this._copyBufferToTexture(a, n.texture, i, 0, e.flipY, 0, t);
				}
				else this._copyBufferToTexture(t.image, n.texture, i, 0, e.flipY);
			} else if (e.isArrayTexture || e.isDataArrayTexture || e.isData3DTexture) for (let r = 0; r < t.image.depth; r++) this._copyBufferToTexture(t.image, n.texture, i, r, e.flipY, r);
			else if (e.isCompressedTexture || e.isCompressedArrayTexture) this._copyCompressedBufferToTexture(e.mipmaps, n.texture, i);
			else if (e.isCubeTexture) this._copyCubeMapToTexture(e, n.texture, i);
			else if (r.length > 0) for (let t = 0, a = r.length; t < a; t++) {
				let a = r[t];
				this._copyImageToTexture(a, n.texture, i, 0, e.flipY, e.premultiplyAlpha, t);
			}
			else this._copyImageToTexture(t.image, n.texture, i, 0, e.flipY, e.premultiplyAlpha);
			n.version = e.version;
		}
	}
	async copyTextureToBuffer(e, t, n, r, i, a) {
		let o = this.backend.device, s = this.backend.get(e), c = s.texture, l = s.textureDescriptorGPU.format, u = this._getBytesPerTexel(l), d = r * u;
		d = Math.ceil(d / 256) * 256;
		let f = o.createBuffer({
			size: (i - 1) * d + r * u,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}), p = o.createCommandEncoder();
		p.copyTextureToBuffer({
			texture: c,
			origin: {
				x: t,
				y: n,
				z: a
			}
		}, {
			buffer: f,
			bytesPerRow: d
		}, {
			width: r,
			height: i
		});
		let m = this._getTypedArrayType(l);
		return o.queue.submit([p.finish()]), await f.mapAsync(GPUMapMode.READ), new m(f.getMappedRange());
	}
	_getDefaultTextureGPU(e) {
		let t = this.defaultTexture[e];
		if (t === void 0) {
			let n = new Pt();
			n.minFilter = r, n.magFilter = r, this.createTexture(n, {
				width: 1,
				height: 1,
				format: e
			}), this.defaultTexture[e] = t = n;
		}
		return this.backend.get(t).texture;
	}
	_getDefaultCubeTextureGPU(e) {
		let t = this.defaultTexture[e];
		if (t === void 0) {
			let n = new ni();
			n.minFilter = r, n.magFilter = r, this.createTexture(n, {
				width: 1,
				height: 1,
				depth: 6
			}), this.defaultCubeTexture[e] = t = n;
		}
		return this.backend.get(t).texture;
	}
	_copyCubeMapToTexture(e, t, n) {
		let r = e.images, i = e.mipmaps;
		for (let a = 0; a < 6; a++) {
			let o = r[a], s = e.flipY === !0 ? DS[a] : a;
			o.isDataTexture ? this._copyBufferToTexture(o.image, t, n, s, e.flipY) : this._copyImageToTexture(o, t, n, s, e.flipY, e.premultiplyAlpha);
			for (let r = 0; r < i.length; r++) {
				let o = i[r].images[a];
				o.isDataTexture ? this._copyBufferToTexture(o.image, t, n, s, e.flipY, 0, r + 1) : this._copyImageToTexture(o, t, n, s, e.flipY, e.premultiplyAlpha, r + 1);
			}
		}
	}
	_copyImageToTexture(e, t, n, r, i, a, o = 0) {
		let s = this.backend.device, c = o > 0 ? e.width : n.size.width, l = o > 0 ? e.height : n.size.height;
		s.queue.copyExternalImageToTexture({
			source: e,
			flipY: i
		}, {
			texture: t,
			mipLevel: o,
			origin: {
				x: 0,
				y: 0,
				z: r
			},
			premultipliedAlpha: a
		}, {
			width: c,
			height: l,
			depthOrArrayLayers: 1
		});
	}
	_getPassUtils() {
		let e = this._passUtils;
		return e === null && (this._passUtils = e = new TS(this.backend.device)), e;
	}
	_generateMipmaps(e, t, n = 0) {
		this._getPassUtils().generateMipmaps(e, t, n);
	}
	_flipY(e, t, n = 0) {
		this._getPassUtils().flipY(e, t, n);
	}
	_copyBufferToTexture(e, t, n, r, i, a = 0, o = 0) {
		let s = this.backend.device, c = e.data, l = this._getBytesPerTexel(n.format), u = e.width * l;
		s.queue.writeTexture({
			texture: t,
			mipLevel: o,
			origin: {
				x: 0,
				y: 0,
				z: r
			}
		}, c, {
			offset: e.width * e.height * l * a,
			bytesPerRow: u
		}, {
			width: e.width,
			height: e.height,
			depthOrArrayLayers: 1
		}), i === !0 && this._flipY(t, n, r);
	}
	_copyCompressedBufferToTexture(e, t, n) {
		let r = this.backend.device, i = this._getBlockData(n.format), a = n.size.depthOrArrayLayers > 1;
		for (let o = 0; o < e.length; o++) {
			let s = e[o], c = s.width, l = s.height, u = a ? n.size.depthOrArrayLayers : 1, d = Math.ceil(c / i.width) * i.byteLength, f = d * Math.ceil(l / i.height);
			for (let e = 0; e < u; e++) r.queue.writeTexture({
				texture: t,
				mipLevel: o,
				origin: {
					x: 0,
					y: 0,
					z: e
				}
			}, s.data, {
				offset: e * f,
				bytesPerRow: d,
				rowsPerImage: Math.ceil(l / i.height)
			}, {
				width: Math.ceil(c / i.width) * i.width,
				height: Math.ceil(l / i.height) * i.height,
				depthOrArrayLayers: 1
			});
		}
	}
	_getBlockData(e) {
		if (e === Q.BC1RGBAUnorm || e === Q.BC1RGBAUnormSRGB) return {
			byteLength: 8,
			width: 4,
			height: 4
		};
		if (e === Q.BC2RGBAUnorm || e === Q.BC2RGBAUnormSRGB || e === Q.BC3RGBAUnorm || e === Q.BC3RGBAUnormSRGB) return {
			byteLength: 16,
			width: 4,
			height: 4
		};
		if (e === Q.BC4RUnorm || e === Q.BC4RSnorm) return {
			byteLength: 8,
			width: 4,
			height: 4
		};
		if (e === Q.BC5RGUnorm || e === Q.BC5RGSnorm || e === Q.BC6HRGBUFloat || e === Q.BC6HRGBFloat || e === Q.BC7RGBAUnorm || e === Q.BC7RGBAUnormSRGB) return {
			byteLength: 16,
			width: 4,
			height: 4
		};
		if (e === Q.ETC2RGB8Unorm || e === Q.ETC2RGB8UnormSRGB || e === Q.ETC2RGB8A1Unorm || e === Q.ETC2RGB8A1UnormSRGB) return {
			byteLength: 8,
			width: 4,
			height: 4
		};
		if (e === Q.ETC2RGBA8Unorm || e === Q.ETC2RGBA8UnormSRGB) return {
			byteLength: 16,
			width: 4,
			height: 4
		};
		if (e === Q.EACR11Unorm || e === Q.EACR11Snorm) return {
			byteLength: 8,
			width: 4,
			height: 4
		};
		if (e === Q.EACRG11Unorm || e === Q.EACRG11Snorm || e === Q.ASTC4x4Unorm || e === Q.ASTC4x4UnormSRGB) return {
			byteLength: 16,
			width: 4,
			height: 4
		};
		if (e === Q.ASTC5x4Unorm || e === Q.ASTC5x4UnormSRGB) return {
			byteLength: 16,
			width: 5,
			height: 4
		};
		if (e === Q.ASTC5x5Unorm || e === Q.ASTC5x5UnormSRGB) return {
			byteLength: 16,
			width: 5,
			height: 5
		};
		if (e === Q.ASTC6x5Unorm || e === Q.ASTC6x5UnormSRGB) return {
			byteLength: 16,
			width: 6,
			height: 5
		};
		if (e === Q.ASTC6x6Unorm || e === Q.ASTC6x6UnormSRGB) return {
			byteLength: 16,
			width: 6,
			height: 6
		};
		if (e === Q.ASTC8x5Unorm || e === Q.ASTC8x5UnormSRGB) return {
			byteLength: 16,
			width: 8,
			height: 5
		};
		if (e === Q.ASTC8x6Unorm || e === Q.ASTC8x6UnormSRGB) return {
			byteLength: 16,
			width: 8,
			height: 6
		};
		if (e === Q.ASTC8x8Unorm || e === Q.ASTC8x8UnormSRGB) return {
			byteLength: 16,
			width: 8,
			height: 8
		};
		if (e === Q.ASTC10x5Unorm || e === Q.ASTC10x5UnormSRGB) return {
			byteLength: 16,
			width: 10,
			height: 5
		};
		if (e === Q.ASTC10x6Unorm || e === Q.ASTC10x6UnormSRGB) return {
			byteLength: 16,
			width: 10,
			height: 6
		};
		if (e === Q.ASTC10x8Unorm || e === Q.ASTC10x8UnormSRGB) return {
			byteLength: 16,
			width: 10,
			height: 8
		};
		if (e === Q.ASTC10x10Unorm || e === Q.ASTC10x10UnormSRGB) return {
			byteLength: 16,
			width: 10,
			height: 10
		};
		if (e === Q.ASTC12x10Unorm || e === Q.ASTC12x10UnormSRGB) return {
			byteLength: 16,
			width: 12,
			height: 10
		};
		if (e === Q.ASTC12x12Unorm || e === Q.ASTC12x12UnormSRGB) return {
			byteLength: 16,
			width: 12,
			height: 12
		};
	}
	_convertAddressMode(e) {
		let t = sS.ClampToEdge;
		return e === 1e3 ? t = sS.Repeat : e === 1002 && (t = sS.MirrorRepeat), t;
	}
	_convertFilterMode(e) {
		let t = cS.Linear;
		return (e === 1003 || e === 1004 || e === 1005) && (t = cS.Nearest), t;
	}
	_getBytesPerTexel(e) {
		if (e === Q.R8Unorm || e === Q.R8Snorm || e === Q.R8Uint || e === Q.R8Sint) return 1;
		if (e === Q.R16Uint || e === Q.R16Sint || e === Q.R16Float || e === Q.RG8Unorm || e === Q.RG8Snorm || e === Q.RG8Uint || e === Q.RG8Sint) return 2;
		if (e === Q.R32Uint || e === Q.R32Sint || e === Q.R32Float || e === Q.RG16Uint || e === Q.RG16Sint || e === Q.RG16Float || e === Q.RGBA8Unorm || e === Q.RGBA8UnormSRGB || e === Q.RGBA8Snorm || e === Q.RGBA8Uint || e === Q.RGBA8Sint || e === Q.BGRA8Unorm || e === Q.BGRA8UnormSRGB || e === Q.RGB9E5UFloat || e === Q.RGB10A2Unorm || e === Q.RG11B10UFloat || e === Q.Depth32Float || e === Q.Depth24Plus || e === Q.Depth24PlusStencil8 || e === Q.Depth32FloatStencil8) return 4;
		if (e === Q.RG32Uint || e === Q.RG32Sint || e === Q.RG32Float || e === Q.RGBA16Uint || e === Q.RGBA16Sint || e === Q.RGBA16Float) return 8;
		if (e === Q.RGBA32Uint || e === Q.RGBA32Sint || e === Q.RGBA32Float) return 16;
	}
	_getTypedArrayType(e) {
		if (e === Q.R8Uint) return Uint8Array;
		if (e === Q.R8Sint) return Int8Array;
		if (e === Q.R8Unorm) return Uint8Array;
		if (e === Q.R8Snorm) return Int8Array;
		if (e === Q.RG8Uint) return Uint8Array;
		if (e === Q.RG8Sint) return Int8Array;
		if (e === Q.RG8Unorm) return Uint8Array;
		if (e === Q.RG8Snorm) return Int8Array;
		if (e === Q.RGBA8Uint) return Uint8Array;
		if (e === Q.RGBA8Sint) return Int8Array;
		if (e === Q.RGBA8Unorm || e === Q.RGBA8UnormSRGB) return Uint8Array;
		if (e === Q.RGBA8Snorm) return Int8Array;
		if (e === Q.R16Uint) return Uint16Array;
		if (e === Q.R16Sint) return Int16Array;
		if (e === Q.RG16Uint) return Uint16Array;
		if (e === Q.RG16Sint) return Int16Array;
		if (e === Q.RGBA16Uint) return Uint16Array;
		if (e === Q.RGBA16Sint) return Int16Array;
		if (e === Q.R16Float || e === Q.RG16Float || e === Q.RGBA16Float) return Uint16Array;
		if (e === Q.R32Uint) return Uint32Array;
		if (e === Q.R32Sint) return Int32Array;
		if (e === Q.R32Float) return Float32Array;
		if (e === Q.RG32Uint) return Uint32Array;
		if (e === Q.RG32Sint) return Int32Array;
		if (e === Q.RG32Float) return Float32Array;
		if (e === Q.RGBA32Uint) return Uint32Array;
		if (e === Q.RGBA32Sint) return Int32Array;
		if (e === Q.RGBA32Float) return Float32Array;
		if (e === Q.BGRA8Unorm || e === Q.BGRA8UnormSRGB) return Uint8Array;
		if (e === Q.RGB10A2Unorm || e === Q.RGB9E5UFloat || e === Q.RG11B10UFloat) return Uint32Array;
		if (e === Q.Depth32Float) return Float32Array;
		if (e === Q.Depth24Plus || e === Q.Depth24PlusStencil8) return Uint32Array;
		if (e === Q.Depth32FloatStencil8) return Float32Array;
	}
	_getDimension(e) {
		let t;
		return t = e.is3DTexture || e.isData3DTexture ? gS.ThreeD : gS.TwoD, t;
	}
};
function kS(e, t = null) {
	let n = e.format, r = e.type, i = e.colorSpace, a = k.getTransfer(i), w;
	if (e.isCompressedTexture === !0 || e.isCompressedArrayTexture === !0) switch (n) {
		case ne:
		case re:
			w = a === "srgb" ? Q.BC1RGBAUnormSRGB : Q.BC1RGBAUnorm;
			break;
		case ie:
			w = a === "srgb" ? Q.BC2RGBAUnormSRGB : Q.BC2RGBAUnorm;
			break;
		case ae:
			w = a === "srgb" ? Q.BC3RGBAUnormSRGB : Q.BC3RGBAUnorm;
			break;
		case we:
			w = Q.BC4RUnorm;
			break;
		case Te:
			w = Q.BC4RSnorm;
			break;
		case Ee:
			w = Q.BC5RGUnorm;
			break;
		case De:
			w = Q.BC5RGSnorm;
			break;
		case Ce:
			w = a === "srgb" ? Q.BC7RGBAUnormSRGB : Q.BC7RGBAUnorm;
			break;
		case se:
		case oe:
			w = a === "srgb" ? Q.ETC2RGB8UnormSRGB : Q.ETC2RGB8Unorm;
			break;
		case ce:
			w = a === "srgb" ? Q.ETC2RGBA8UnormSRGB : Q.ETC2RGBA8Unorm;
			break;
		case le:
			w = a === "srgb" ? Q.ASTC4x4UnormSRGB : Q.ASTC4x4Unorm;
			break;
		case ue:
			w = a === "srgb" ? Q.ASTC5x4UnormSRGB : Q.ASTC5x4Unorm;
			break;
		case de:
			w = a === "srgb" ? Q.ASTC5x5UnormSRGB : Q.ASTC5x5Unorm;
			break;
		case fe:
			w = a === "srgb" ? Q.ASTC6x5UnormSRGB : Q.ASTC6x5Unorm;
			break;
		case pe:
			w = a === "srgb" ? Q.ASTC6x6UnormSRGB : Q.ASTC6x6Unorm;
			break;
		case me:
			w = a === "srgb" ? Q.ASTC8x5UnormSRGB : Q.ASTC8x5Unorm;
			break;
		case he:
			w = a === "srgb" ? Q.ASTC8x6UnormSRGB : Q.ASTC8x6Unorm;
			break;
		case ge:
			w = a === "srgb" ? Q.ASTC8x8UnormSRGB : Q.ASTC8x8Unorm;
			break;
		case _e:
			w = a === "srgb" ? Q.ASTC10x5UnormSRGB : Q.ASTC10x5Unorm;
			break;
		case ve:
			w = a === "srgb" ? Q.ASTC10x6UnormSRGB : Q.ASTC10x6Unorm;
			break;
		case ye:
			w = a === "srgb" ? Q.ASTC10x8UnormSRGB : Q.ASTC10x8Unorm;
			break;
		case be:
			w = a === "srgb" ? Q.ASTC10x10UnormSRGB : Q.ASTC10x10Unorm;
			break;
		case xe:
			w = a === "srgb" ? Q.ASTC12x10UnormSRGB : Q.ASTC12x10Unorm;
			break;
		case Se:
			w = a === "srgb" ? Q.ASTC12x12UnormSRGB : Q.ASTC12x12Unorm;
			break;
		case v:
			w = a === "srgb" ? Q.RGBA8UnormSRGB : Q.RGBA8Unorm;
			break;
		default: console.error("WebGPURenderer: Unsupported texture format.", n);
	}
	else switch (n) {
		case v:
			switch (r) {
				case s:
					w = Q.RGBA8Snorm;
					break;
				case c:
					w = Q.RGBA16Sint;
					break;
				case l:
					w = Q.RGBA16Uint;
					break;
				case d:
					w = Q.RGBA32Uint;
					break;
				case u:
					w = Q.RGBA32Sint;
					break;
				case o:
					w = a === "srgb" ? Q.RGBA8UnormSRGB : Q.RGBA8Unorm;
					break;
				case p:
					w = Q.RGBA16Float;
					break;
				case f:
					w = Q.RGBA32Float;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RGBAFormat.", r);
			}
			break;
		case _:
			switch (r) {
				case h:
					w = Q.RGB9E5UFloat;
					break;
				case g:
					w = Q.RG11B10UFloat;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RGBFormat.", r);
			}
			break;
		case x:
			switch (r) {
				case s:
					w = Q.R8Snorm;
					break;
				case c:
					w = Q.R16Sint;
					break;
				case l:
					w = Q.R16Uint;
					break;
				case d:
					w = Q.R32Uint;
					break;
				case u:
					w = Q.R32Sint;
					break;
				case o:
					w = Q.R8Unorm;
					break;
				case p:
					w = Q.R16Float;
					break;
				case f:
					w = Q.R32Float;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RedFormat.", r);
			}
			break;
		case C:
			switch (r) {
				case s:
					w = Q.RG8Snorm;
					break;
				case c:
					w = Q.RG16Sint;
					break;
				case l:
					w = Q.RG16Uint;
					break;
				case d:
					w = Q.RG32Uint;
					break;
				case u:
					w = Q.RG32Sint;
					break;
				case o:
					w = Q.RG8Unorm;
					break;
				case p:
					w = Q.RG16Float;
					break;
				case f:
					w = Q.RG32Float;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RGFormat.", r);
			}
			break;
		case y:
			switch (r) {
				case l:
					w = Q.Depth16Unorm;
					break;
				case d:
					w = Q.Depth24Plus;
					break;
				case f:
					w = Q.Depth32Float;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with DepthFormat.", r);
			}
			break;
		case b:
			switch (r) {
				case m:
					w = Q.Depth24PlusStencil8;
					break;
				case f:
					t && t.features.has(bS.Depth32FloatStencil8) === !1 && console.error("WebGPURenderer: Depth textures with DepthStencilFormat + FloatType can only be used with the \"depth32float-stencil8\" GPU feature."), w = Q.Depth32FloatStencil8;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with DepthStencilFormat.", r);
			}
			break;
		case S:
			switch (r) {
				case u:
					w = Q.R32Sint;
					break;
				case d:
					w = Q.R32Uint;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RedIntegerFormat.", r);
			}
			break;
		case ee:
			switch (r) {
				case u:
					w = Q.RG32Sint;
					break;
				case d:
					w = Q.RG32Uint;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RGIntegerFormat.", r);
			}
			break;
		case te:
			switch (r) {
				case u:
					w = Q.RGBA32Sint;
					break;
				case d:
					w = Q.RGBA32Uint;
					break;
				default: console.error("WebGPURenderer: Unsupported texture type with RGBAIntegerFormat.", r);
			}
			break;
		default: console.error("WebGPURenderer: Unsupported texture format.", n);
	}
	return w;
}
var AS = /^[fn]*\s*([a-z_0-9]+)?\s*\(([\s\S]*?)\)\s*[\-\>]*\s*([a-z_0-9]+(?:<[\s\S]+?>)?)/i, jS = /([a-z_0-9]+)\s*:\s*([a-z_0-9]+(?:<[\s\S]+?>)?)/gi, MS = {
	f32: "float",
	i32: "int",
	u32: "uint",
	bool: "bool",
	"vec2<f32>": "vec2",
	"vec2<i32>": "ivec2",
	"vec2<u32>": "uvec2",
	"vec2<bool>": "bvec2",
	vec2f: "vec2",
	vec2i: "ivec2",
	vec2u: "uvec2",
	vec2b: "bvec2",
	"vec3<f32>": "vec3",
	"vec3<i32>": "ivec3",
	"vec3<u32>": "uvec3",
	"vec3<bool>": "bvec3",
	vec3f: "vec3",
	vec3i: "ivec3",
	vec3u: "uvec3",
	vec3b: "bvec3",
	"vec4<f32>": "vec4",
	"vec4<i32>": "ivec4",
	"vec4<u32>": "uvec4",
	"vec4<bool>": "bvec4",
	vec4f: "vec4",
	vec4i: "ivec4",
	vec4u: "uvec4",
	vec4b: "bvec4",
	"mat2x2<f32>": "mat2",
	mat2x2f: "mat2",
	"mat3x3<f32>": "mat3",
	mat3x3f: "mat3",
	"mat4x4<f32>": "mat4",
	mat4x4f: "mat4",
	sampler: "sampler",
	texture_1d: "texture",
	texture_2d: "texture",
	texture_2d_array: "texture",
	texture_multisampled_2d: "cubeTexture",
	texture_depth_2d: "depthTexture",
	texture_depth_2d_array: "depthTexture",
	texture_depth_multisampled_2d: "depthTexture",
	texture_depth_cube: "depthTexture",
	texture_depth_cube_array: "depthTexture",
	texture_3d: "texture3D",
	texture_cube: "cubeTexture",
	texture_cube_array: "cubeTexture",
	texture_storage_1d: "storageTexture",
	texture_storage_2d: "storageTexture",
	texture_storage_2d_array: "storageTexture",
	texture_storage_3d: "storageTexture"
}, NS = (e) => {
	e = e.trim();
	let t = e.match(AS);
	if (t !== null && t.length === 4) {
		let n = t[2], r = [], i = null;
		for (; (i = jS.exec(n)) !== null;) r.push({
			name: i[1],
			type: i[2]
		});
		let a = [];
		for (let e = 0; e < r.length; e++) {
			let { name: t, type: n } = r[e], i = n;
			i.startsWith("ptr") ? i = "pointer" : (i.startsWith("texture") && (i = n.split("<")[0]), i = MS[i]), a.push(new cb(i, t));
		}
		let o = e.substring(t[0].length), s = t[3] || "void", c = t[1] === void 0 ? "" : t[1];
		return {
			type: MS[s] || s,
			inputs: a,
			name: c,
			inputsCode: n,
			blockCode: o,
			outputType: s
		};
	}
	throw Error("FunctionNode: Function is not a WGSL code.");
}, PS = class extends Sb {
	constructor(e) {
		let { type: t, inputs: n, name: r, inputsCode: i, blockCode: a, outputType: o } = NS(e);
		super(t, n, r), this.inputsCode = i, this.blockCode = a, this.outputType = o;
	}
	getCode(e = this.name) {
		let t = this.outputType === "void" ? "" : "-> " + this.outputType;
		return `fn ${e} ( ${this.inputsCode.trim()} ) ${t}` + this.blockCode;
	}
}, FS = class extends xb {
	parseFunction(e) {
		return new PS(e);
	}
}, IS = typeof self < "u" ? self.GPUShaderStage : {
	VERTEX: 1,
	FRAGMENT: 2,
	COMPUTE: 4
}, LS = {
	[fo.READ_ONLY]: "read",
	[fo.WRITE_ONLY]: "write",
	[fo.READ_WRITE]: "read_write"
}, RS = {
	[e]: "repeat",
	[t]: "clamp",
	[n]: "mirror"
}, zS = {
	vertex: IS ? IS.VERTEX : 1,
	fragment: IS ? IS.FRAGMENT : 2,
	compute: IS ? IS.COMPUTE : 4
}, BS = {
	instance: !0,
	swizzleAssign: !1,
	storageBuffer: !0
}, VS = { "^^": "tsl_xor" }, HS = {
	float: "f32",
	int: "i32",
	uint: "u32",
	bool: "bool",
	color: "vec3<f32>",
	vec2: "vec2<f32>",
	ivec2: "vec2<i32>",
	uvec2: "vec2<u32>",
	bvec2: "vec2<bool>",
	vec3: "vec3<f32>",
	ivec3: "vec3<i32>",
	uvec3: "vec3<u32>",
	bvec3: "vec3<bool>",
	vec4: "vec4<f32>",
	ivec4: "vec4<i32>",
	uvec4: "vec4<u32>",
	bvec4: "vec4<bool>",
	mat2: "mat2x2<f32>",
	mat3: "mat3x3<f32>",
	mat4: "mat4x4<f32>"
}, US = {}, WS = {
	tsl_xor: new _v("fn tsl_xor( a : bool, b : bool ) -> bool { return ( a || b ) && !( a && b ); }"),
	mod_float: new _v("fn tsl_mod_float( x : f32, y : f32 ) -> f32 { return x - y * floor( x / y ); }"),
	mod_vec2: new _v("fn tsl_mod_vec2( x : vec2f, y : vec2f ) -> vec2f { return x - y * floor( x / y ); }"),
	mod_vec3: new _v("fn tsl_mod_vec3( x : vec3f, y : vec3f ) -> vec3f { return x - y * floor( x / y ); }"),
	mod_vec4: new _v("fn tsl_mod_vec4( x : vec4f, y : vec4f ) -> vec4f { return x - y * floor( x / y ); }"),
	equals_bool: new _v("fn tsl_equals_bool( a : bool, b : bool ) -> bool { return a == b; }"),
	equals_bvec2: new _v("fn tsl_equals_bvec2( a : vec2f, b : vec2f ) -> vec2<bool> { return vec2<bool>( a.x == b.x, a.y == b.y ); }"),
	equals_bvec3: new _v("fn tsl_equals_bvec3( a : vec3f, b : vec3f ) -> vec3<bool> { return vec3<bool>( a.x == b.x, a.y == b.y, a.z == b.z ); }"),
	equals_bvec4: new _v("fn tsl_equals_bvec4( a : vec4f, b : vec4f ) -> vec4<bool> { return vec4<bool>( a.x == b.x, a.y == b.y, a.z == b.z, a.w == b.w ); }"),
	repeatWrapping_float: new _v("fn tsl_repeatWrapping_float( coord: f32 ) -> f32 { return fract( coord ); }"),
	mirrorWrapping_float: new _v("fn tsl_mirrorWrapping_float( coord: f32 ) -> f32 { let mirrored = fract( coord * 0.5 ) * 2.0; return 1.0 - abs( 1.0 - mirrored ); }"),
	clampWrapping_float: new _v("fn tsl_clampWrapping_float( coord: f32 ) -> f32 { return clamp( coord, 0.0, 1.0 ); }"),
	biquadraticTexture: new _v("\nfn tsl_biquadraticTexture( map : texture_2d<f32>, coord : vec2f, iRes : vec2u, level : u32 ) -> vec4f {\n\n	let res = vec2f( iRes );\n\n	let uvScaled = coord * res;\n	let uvWrapping = ( ( uvScaled % res ) + res ) % res;\n\n	// https://www.shadertoy.com/view/WtyXRy\n\n	let uv = uvWrapping - 0.5;\n	let iuv = floor( uv );\n	let f = fract( uv );\n\n	let rg1 = textureLoad( map, vec2u( iuv + vec2( 0.5, 0.5 ) ) % iRes, level );\n	let rg2 = textureLoad( map, vec2u( iuv + vec2( 1.5, 0.5 ) ) % iRes, level );\n	let rg3 = textureLoad( map, vec2u( iuv + vec2( 0.5, 1.5 ) ) % iRes, level );\n	let rg4 = textureLoad( map, vec2u( iuv + vec2( 1.5, 1.5 ) ) % iRes, level );\n\n	return mix( mix( rg1, rg2, f.x ), mix( rg3, rg4, f.x ), f.y );\n\n}\n")
}, GS = {
	dFdx: "dpdx",
	dFdy: "- dpdy",
	mod_float: "tsl_mod_float",
	mod_vec2: "tsl_mod_vec2",
	mod_vec3: "tsl_mod_vec3",
	mod_vec4: "tsl_mod_vec4",
	equals_bool: "tsl_equals_bool",
	equals_bvec2: "tsl_equals_bvec2",
	equals_bvec3: "tsl_equals_bvec3",
	equals_bvec4: "tsl_equals_bvec4",
	inversesqrt: "inverseSqrt",
	bitcast: "bitcast<f32>"
}, KS = "";
(typeof navigator < "u" && /Firefox|Deno/g.test(navigator.userAgent)) !== !0 && (KS += "diagnostic( off, derivative_uniformity );\n");
var qS = class extends ob {
	constructor(e, t) {
		super(e, t, new FS()), this.uniformGroups = {}, this.builtins = {}, this.directives = {}, this.scopedArrays = /* @__PURE__ */ new Map();
	}
	_generateTextureSample(e, t, n, r, i, a = this.shaderStage) {
		return a === "fragment" ? r ? i ? `textureSample( ${t}, ${t}_sampler, ${n}, ${r}, ${i} )` : `textureSample( ${t}, ${t}_sampler, ${n}, ${r} )` : i ? `textureSample( ${t}, ${t}_sampler, ${n}, ${i} )` : `textureSample( ${t}, ${t}_sampler, ${n} )` : this.generateTextureSampleLevel(e, t, n, "0", r);
	}
	generateTextureSampleLevel(e, t, n, r, i, a) {
		return this.isUnfilterable(e) === !1 ? a ? `textureSampleLevel( ${t}, ${t}_sampler, ${n}, ${r}, ${a} )` : `textureSampleLevel( ${t}, ${t}_sampler, ${n}, ${r} )` : this.isFilteredTexture(e) ? this.generateFilteredTexture(e, t, n, a, r) : this.generateTextureLod(e, t, n, i, a, r);
	}
	generateWrapFunction(e) {
		let t = `tsl_coord_${RS[e.wrapS]}S_${RS[e.wrapT]}_${e.isData3DTexture ? "3d" : "2d"}T`, n = US[t];
		if (n === void 0) {
			let r = [], i = e.isData3DTexture ? "vec3f" : "vec2f", a = `fn ${t}( coord : ${i} ) -> ${i} {\n\n\treturn ${i}(\n`, o = (e, t) => {
				e === 1e3 ? (r.push(WS.repeatWrapping_float), a += `\t\ttsl_repeatWrapping_float( coord.${t} )`) : e === 1001 ? (r.push(WS.clampWrapping_float), a += `\t\ttsl_clampWrapping_float( coord.${t} )`) : e === 1002 ? (r.push(WS.mirrorWrapping_float), a += `\t\ttsl_mirrorWrapping_float( coord.${t} )`) : (a += `\t\tcoord.${t}`, console.warn(`WebGPURenderer: Unsupported texture wrap type "${e}" for vertex shader.`));
			};
			o(e.wrapS, "x"), a += ",\n", o(e.wrapT, "y"), e.isData3DTexture && (a += ",\n", o(e.wrapR, "z")), a += "\n	);\n\n}\n", US[t] = n = new _v(a, r);
		}
		return n.build(this), t;
	}
	generateArrayDeclaration(e, t) {
		return `array< ${this.getType(e)}, ${t} >`;
	}
	generateTextureDimension(e, t, n) {
		let r = this.getDataFromNode(e, this.shaderStage, this.globalCache);
		r.dimensionsSnippet === void 0 && (r.dimensionsSnippet = {});
		let i = r.dimensionsSnippet[n];
		if (r.dimensionsSnippet[n] === void 0) {
			let a, o, { primarySamples: s } = this.renderer.backend.utils.getTextureSampleData(e), c = s > 1;
			o = e.isData3DTexture ? "vec3<u32>" : "vec2<u32>", a = c || e.isStorageTexture ? t : `${t}${n ? `, u32( ${n} )` : ""}`, i = new ru(new Fu(`textureDimensions( ${a} )`, o)), r.dimensionsSnippet[n] = i, (e.isArrayTexture || e.isDataArrayTexture || e.isData3DTexture) && (r.arrayLayerCount = new ru(new Fu(`textureNumLayers(${t})`, "u32"))), e.isTextureCube && (r.cubeFaceCount = new ru(new Fu("6u", "u32")));
		}
		return i.build(this);
	}
	generateFilteredTexture(e, t, n, r, i = "0u") {
		this._include("biquadraticTexture");
		let a = this.generateWrapFunction(e), o = this.generateTextureDimension(e, t, i);
		return r && (n = `${n} + vec2<f32>(${r}) / ${o}`), `tsl_biquadraticTexture( ${t}, ${a}( ${n} ), ${o}, u32( ${i} ) )`;
	}
	generateTextureLod(e, t, n, r, i, a = "0u") {
		let o = this.generateWrapFunction(e), s = this.generateTextureDimension(e, t, a), c = e.isData3DTexture ? "vec3" : "vec2";
		i && (n = `${n} + ${c}<f32>(${i}) / ${c}<f32>( ${s} )`);
		let l = `${c}<u32>( ${o}( ${n} ) * ${c}<f32>( ${s} ) )`;
		return this.generateTextureLoad(e, t, l, r, null, a);
	}
	generateTextureLoad(e, t, n, r, i, a = "0u") {
		let o;
		return i && (n = `${n} + ${i}`), r ? o = `textureLoad( ${t}, ${n}, ${r}, u32( ${a} ) )` : (o = `textureLoad( ${t}, ${n}, u32( ${a} ) )`, this.renderer.backend.compatibilityMode && e.isDepthTexture && (o += ".x")), o;
	}
	generateTextureStore(e, t, n, r, i) {
		let a;
		return a = r ? `textureStore( ${t}, ${n}, ${r}, ${i} )` : `textureStore( ${t}, ${n}, ${i} )`, a;
	}
	isSampleCompare(e) {
		return e.isDepthTexture === !0 && e.compareFunction !== null;
	}
	isUnfilterable(e) {
		return this.getComponentTypeFromTexture(e) !== "float" || !this.isAvailable("float32Filterable") && e.isDataTexture === !0 && e.type === 1015 || this.isSampleCompare(e) === !1 && e.minFilter === 1003 && e.magFilter === 1003 || this.renderer.backend.utils.getTextureSampleData(e).primarySamples > 1;
	}
	generateTexture(e, t, n, r, i, a = this.shaderStage) {
		let o = null;
		return o = this.isUnfilterable(e) ? this.generateTextureLod(e, t, n, r, i, "0", a) : this._generateTextureSample(e, t, n, r, i, a), o;
	}
	generateTextureGrad(e, t, n, r, i, a, o = this.shaderStage) {
		if (o === "fragment") return a ? `textureSampleGrad( ${t}, ${t}_sampler, ${n},  ${r[0]}, ${r[1]}, ${a} )` : `textureSampleGrad( ${t}, ${t}_sampler, ${n},  ${r[0]}, ${r[1]} )`;
		console.error(`WebGPURenderer: THREE.TextureNode.gradient() does not support ${o} shader.`);
	}
	generateTextureCompare(e, t, n, r, i, a, o = this.shaderStage) {
		if (o === "fragment") return e.isDepthTexture === !0 && e.isArrayTexture === !0 ? a ? `textureSampleCompare( ${t}, ${t}_sampler, ${n}, ${i}, ${r}, ${a} )` : `textureSampleCompare( ${t}, ${t}_sampler, ${n}, ${i}, ${r} )` : a ? `textureSampleCompare( ${t}, ${t}_sampler, ${n}, ${r}, ${a} )` : `textureSampleCompare( ${t}, ${t}_sampler, ${n}, ${r} )`;
		console.error(`WebGPURenderer: THREE.DepthTexture.compareFunction() does not support ${o} shader.`);
	}
	generateTextureLevel(e, t, n, r, i, a) {
		return this.isUnfilterable(e) === !1 ? a ? `textureSampleLevel( ${t}, ${t}_sampler, ${n}, ${r}, ${a} )` : `textureSampleLevel( ${t}, ${t}_sampler, ${n}, ${r} )` : this.isFilteredTexture(e) ? this.generateFilteredTexture(e, t, n, a, r) : this.generateTextureLod(e, t, n, i, a, r);
	}
	generateTextureBias(e, t, n, r, i, a, o = this.shaderStage) {
		if (o === "fragment") return a ? `textureSampleBias( ${t}, ${t}_sampler, ${n}, ${r}, ${a} )` : `textureSampleBias( ${t}, ${t}_sampler, ${n}, ${r} )`;
		console.error(`WebGPURenderer: THREE.TextureNode.biasNode does not support ${o} shader.`);
	}
	getPropertyName(e, t = this.shaderStage) {
		if (e.isNodeVarying === !0 && e.needsInterpolation === !0) {
			if (t === "vertex") return `varyings.${e.name}`;
		} else if (e.isNodeUniform === !0) {
			let t = e.name, n = e.type;
			return n === "texture" || n === "cubeTexture" || n === "storageTexture" || n === "texture3D" ? t : n === "buffer" || n === "storageBuffer" || n === "indirectStorageBuffer" ? this.isCustomStruct(e) ? t : t + ".value" : e.groupNode.name + "." + t;
		}
		return super.getPropertyName(e);
	}
	getOutputStructName() {
		return "output";
	}
	getFunctionOperator(e) {
		let t = VS[e];
		return t === void 0 ? null : (this._include(t), t);
	}
	getNodeAccess(e, t) {
		return t === "compute" ? e.access : e.isAtomic === !0 ? (console.warn("WebGPURenderer: Atomic operations are only supported in compute shaders."), fo.READ_WRITE) : fo.READ_ONLY;
	}
	getStorageAccess(e, t) {
		return LS[this.getNodeAccess(e, t)];
	}
	getUniformFromNode(e, t, n, r = null) {
		let i = super.getUniformFromNode(e, t, n, r), a = this.getDataFromNode(e, n, this.globalCache);
		if (a.uniformGPU === void 0) {
			let o, s = e.groupNode, c = s.name, l = this.getBindGroupArray(c, n);
			if (t === "texture" || t === "cubeTexture" || t === "storageTexture" || t === "texture3D") {
				let r = null, a = this.getNodeAccess(e, n);
				if (t === "texture" || t === "storageTexture" ? r = e.value.is3DTexture === !0 ? new wx(i.name, i.node, s, a) : new Sx(i.name, i.node, s, a) : t === "cubeTexture" ? r = new Cx(i.name, i.node, s, a) : t === "texture3D" && (r = new wx(i.name, i.node, s, a)), r.store = e.isStorageTextureNode === !0, r.setVisibility(zS[n]), this.isUnfilterable(e.value) === !1 && r.store === !1) {
					let e = new xS(`${i.name}_sampler`, i.node, s);
					e.setVisibility(zS[n]), l.push(e, r), o = [e, r];
				} else l.push(r), o = [r];
			} else if (t === "buffer" || t === "storageBuffer" || t === "indirectStorageBuffer") {
				let a = new (t === "buffer" ? px : wS)(e, s);
				a.setVisibility(zS[n]), l.push(a), o = a, i.name = r || "NodeBuffer_" + i.id;
			} else {
				let e = this.uniformGroups[n] || (this.uniformGroups[n] = {}), r = e[c];
				r === void 0 && (r = new vx(c, s), r.setVisibility(zS[n]), e[c] = r, l.push(r)), o = this.getNodeUniform(i, t), r.addUniform(o);
			}
			a.uniformGPU = o;
		}
		return i;
	}
	getBuiltin(e, t, n, r = this.shaderStage) {
		let i = this.builtins[r] || (this.builtins[r] = /* @__PURE__ */ new Map());
		return i.has(e) === !1 && i.set(e, {
			name: e,
			property: t,
			type: n
		}), t;
	}
	hasBuiltin(e, t = this.shaderStage) {
		return this.builtins[t] !== void 0 && this.builtins[t].has(e);
	}
	getVertexIndex() {
		return this.shaderStage === "vertex" ? this.getBuiltin("vertex_index", "vertexIndex", "u32", "attribute") : "vertexIndex";
	}
	buildFunctionCode(e) {
		let t = e.layout, n = this.flowShaderNode(e), r = [];
		for (let e of t.inputs) r.push(e.name + " : " + this.getType(e.type));
		let i = `fn ${t.name}( ${r.join(", ")} ) -> ${this.getType(t.type)} {
${n.vars}
${n.code}
`;
		return n.result && (i += `\treturn ${n.result};\n`), i += "\n}\n", i;
	}
	getInstanceIndex() {
		return this.shaderStage === "vertex" ? this.getBuiltin("instance_index", "instanceIndex", "u32", "attribute") : "instanceIndex";
	}
	getInvocationLocalIndex() {
		return this.getBuiltin("local_invocation_index", "invocationLocalIndex", "u32", "attribute");
	}
	getSubgroupSize() {
		return this.enableSubGroups(), this.getBuiltin("subgroup_size", "subgroupSize", "u32", "attribute");
	}
	getInvocationSubgroupIndex() {
		return this.enableSubGroups(), this.getBuiltin("subgroup_invocation_id", "invocationSubgroupIndex", "u32", "attribute");
	}
	getSubgroupIndex() {
		return this.enableSubGroups(), this.getBuiltin("subgroup_id", "subgroupIndex", "u32", "attribute");
	}
	getDrawIndex() {
		return null;
	}
	getFrontFacing() {
		return this.getBuiltin("front_facing", "isFront", "bool");
	}
	getFragCoord() {
		return this.getBuiltin("position", "fragCoord", "vec4<f32>") + ".xy";
	}
	getFragDepth() {
		return "output." + this.getBuiltin("frag_depth", "depth", "f32", "output");
	}
	getClipDistance() {
		return "varyings.hw_clip_distances";
	}
	isFlipY() {
		return !1;
	}
	enableDirective(e, t = this.shaderStage) {
		(this.directives[t] || (this.directives[t] = /* @__PURE__ */ new Set())).add(e);
	}
	getDirectives(e) {
		let t = [], n = this.directives[e];
		if (n !== void 0) for (let e of n) t.push(`enable ${e};`);
		return t.join("\n");
	}
	enableSubGroups() {
		this.enableDirective("subgroups");
	}
	enableSubgroupsF16() {
		this.enableDirective("subgroups-f16");
	}
	enableClipDistances() {
		this.enableDirective("clip_distances");
	}
	enableShaderF16() {
		this.enableDirective("f16");
	}
	enableDualSourceBlending() {
		this.enableDirective("dual_source_blending");
	}
	enableHardwareClipping(e) {
		this.enableClipDistances(), this.getBuiltin("clip_distances", "hw_clip_distances", `array<f32, ${e} >`, "vertex");
	}
	getBuiltins(e) {
		let t = [], n = this.builtins[e];
		if (n !== void 0) for (let { name: e, property: r, type: i } of n.values()) t.push(`@builtin( ${e} ) ${r} : ${i}`);
		return t.join(",\n	");
	}
	getScopedArray(e, t, n, r) {
		return this.scopedArrays.has(e) === !1 && this.scopedArrays.set(e, {
			name: e,
			scope: t,
			bufferType: n,
			bufferCount: r
		}), e;
	}
	getScopedArrays(e) {
		if (e !== "compute") return;
		let t = [];
		for (let { name: e, scope: n, bufferType: r, bufferCount: i } of this.scopedArrays.values()) {
			let a = this.getType(r);
			t.push(`var<${n}> ${e}: array< ${a}, ${i} >;`);
		}
		return t.join("\n");
	}
	getAttributes(e) {
		let t = [];
		if (e === "compute" && (this.getBuiltin("global_invocation_id", "globalId", "vec3<u32>", "attribute"), this.getBuiltin("workgroup_id", "workgroupId", "vec3<u32>", "attribute"), this.getBuiltin("local_invocation_id", "localId", "vec3<u32>", "attribute"), this.getBuiltin("num_workgroups", "numWorkgroups", "vec3<u32>", "attribute"), this.renderer.hasFeature("subgroups") && (this.enableDirective("subgroups", e), this.getBuiltin("subgroup_size", "subgroupSize", "u32", "attribute"))), e === "vertex" || e === "compute") {
			let e = this.getBuiltins("attribute");
			e && t.push(e);
			let n = this.getAttributesArray();
			for (let e = 0, r = n.length; e < r; e++) {
				let r = n[e], i = r.name, a = this.getType(r.type);
				t.push(`@location( ${e} ) ${i} : ${a}`);
			}
		}
		return t.join(",\n	");
	}
	getStructMembers(e) {
		let t = [];
		for (let n of e.members) {
			let r = e.output ? "@location( " + n.index + " ) " : "", i = this.getType(n.type);
			n.atomic && (i = "atomic< " + i + " >"), t.push(`\t${r + n.name} : ${i}`);
		}
		return e.output && t.push(`\t${this.getBuiltins("output")}`), t.join(",\n");
	}
	getStructs(e) {
		let t = "", n = this.structs[e];
		if (n.length > 0) {
			let e = [];
			for (let t of n) {
				let n = `struct ${t.name} {\n`;
				n += this.getStructMembers(t), n += "\n};", e.push(n);
			}
			t = "\n" + e.join("\n\n") + "\n";
		}
		return t;
	}
	getVar(e, t, n = null) {
		let r = `var ${t} : `;
		return r += n === null ? this.getType(e) : this.generateArrayDeclaration(e, n), r;
	}
	getVars(e) {
		let t = [], n = this.vars[e];
		if (n !== void 0) for (let e of n) t.push(`\t${this.getVar(e.type, e.name, e.count)};`);
		return `\n${t.join("\n")}\n`;
	}
	getVaryings(e) {
		let t = [];
		if (e === "vertex" && this.getBuiltin("position", "Vertex", "vec4<f32>", "vertex"), e === "vertex" || e === "fragment") {
			let n = this.varyings, r = this.vars[e];
			for (let i = 0; i < n.length; i++) {
				let a = n[i];
				if (a.needsInterpolation) {
					let e = `@location( ${i} )`;
					if (a.interpolationType) {
						let t = a.interpolationSampling === null ? " )" : `, ${a.interpolationSampling} )`;
						e += ` @interpolate( ${a.interpolationType}${t}`;
					} else /^(int|uint|ivec|uvec)/.test(a.type) && (e += ` @interpolate( ${this.renderer.backend.compatibilityMode ? "flat, either" : "flat"} )`);
					t.push(`${e} ${a.name} : ${this.getType(a.type)}`);
				} else e === "vertex" && r.includes(a) === !1 && r.push(a);
			}
		}
		let n = this.getBuiltins(e);
		n && t.push(n);
		let r = t.join(",\n	");
		return e === "vertex" ? this._getWGSLStruct("VaryingsStruct", "	" + r) : r;
	}
	isCustomStruct(e) {
		let t = e.value, n = e.node, r = (t.isBufferAttribute || t.isInstancedBufferAttribute) && n.structTypeNode !== null, i = n.value && n.value.array && typeof n.value.itemSize == "number" && n.value.array.length > n.value.itemSize;
		return r && !i;
	}
	getUniforms(e) {
		let t = this.uniforms[e], n = [], r = [], i = [], a = {};
		for (let i of t) {
			let t = i.groupNode.name, o = this.bindingsIndexes[t];
			if (i.type === "texture" || i.type === "cubeTexture" || i.type === "storageTexture" || i.type === "texture3D") {
				let t = i.node.value;
				this.isUnfilterable(t) === !1 && i.node.isStorageTextureNode !== !0 && (this.isSampleCompare(t) ? n.push(`@binding( ${o.binding++} ) @group( ${o.group} ) var ${i.name}_sampler : sampler_comparison;`) : n.push(`@binding( ${o.binding++} ) @group( ${o.group} ) var ${i.name}_sampler : sampler;`));
				let r, a = "", { primarySamples: s } = this.renderer.backend.utils.getTextureSampleData(t);
				if (s > 1 && (a = "_multisampled"), t.isCubeTexture === !0) r = "texture_cube<f32>";
				else if (t.isDepthTexture === !0) r = this.renderer.backend.compatibilityMode && t.compareFunction === null ? `texture${a}_2d<f32>` : `texture_depth${a}_2d${t.isArrayTexture === !0 ? "_array" : ""}`;
				else if (i.node.isStorageTextureNode === !0) {
					let n = kS(t), a = this.getStorageAccess(i.node, e), o = i.node.value.is3DTexture, s = i.node.value.isArrayTexture;
					r = `texture_storage_${o ? "3d" : `2d${s ? "_array" : ""}`}<${n}, ${a}>`;
				} else if (t.isArrayTexture === !0 || t.isDataArrayTexture === !0 || t.isCompressedArrayTexture === !0) r = "texture_2d_array<f32>";
				else if (t.is3DTexture === !0 || t.isData3DTexture === !0) r = "texture_3d<f32>";
				else {
					let e = this.getComponentTypeFromTexture(t).charAt(0);
					r = `texture${a}_2d<${e}32>`;
				}
				n.push(`@binding( ${o.binding++} ) @group( ${o.group} ) var ${i.name} : ${r};`);
			} else if (i.type === "buffer" || i.type === "storageBuffer" || i.type === "indirectStorageBuffer") {
				let t = i.node, n = this.getType(t.getNodeType(this)), a = t.bufferCount, s = a > 0 && i.type === "buffer" ? ", " + a : "", c = t.isStorageBufferNode ? `storage, ${this.getStorageAccess(t, e)}` : "uniform";
				if (this.isCustomStruct(i)) r.push(`@binding( ${o.binding++} ) @group( ${o.group} ) var<${c}> ${i.name} : ${n};`);
				else {
					let e = `\tvalue : array< ${t.isAtomic ? `atomic<${n}>` : `${n}`}${s} >`;
					r.push(this._getWGSLStructBinding(i.name, e, c, o.binding++, o.group));
				}
			} else {
				let e = this.getType(this.getVectorType(i.type)), t = i.groupNode.name;
				(a[t] || (a[t] = {
					index: o.binding++,
					id: o.group,
					snippets: []
				})).snippets.push(`\t${i.name} : ${e}`);
			}
		}
		for (let e in a) {
			let t = a[e];
			i.push(this._getWGSLStructBinding(e, t.snippets.join(",\n"), "uniform", t.index, t.id));
		}
		let o = n.join("\n");
		return o += r.join("\n"), o += i.join("\n"), o;
	}
	buildCode() {
		let e = this.material === null ? { compute: {} } : {
			fragment: {},
			vertex: {}
		};
		this.sortBindingGroups();
		for (let t in e) {
			this.shaderStage = t;
			let n = e[t];
			n.uniforms = this.getUniforms(t), n.attributes = this.getAttributes(t), n.varyings = this.getVaryings(t), n.structs = this.getStructs(t), n.vars = this.getVars(t), n.codes = this.getCodes(t), n.directives = this.getDirectives(t), n.scopedArrays = this.getScopedArrays(t);
			let r = "// code\n\n";
			r += this.flowCode[t];
			let i = this.flowNodes[t], a = i[i.length - 1], o = a.outputNode, s = o !== void 0 && o.isOutputStructNode === !0;
			for (let e of i) {
				let i = this.getFlowData(e), c = e.name;
				if (c && (r.length > 0 && (r += "\n"), r += `\t// flow -> ${c}\n`), r += `${i.code}\n\t`, e === a && t !== "compute") {
					if (r += "// result\n\n	", t === "vertex") r += `varyings.Vertex = ${i.result};`;
					else if (t === "fragment") {
						if (s) n.returnType = o.getNodeType(this), n.structs += "var<private> output : " + n.returnType + ";", r += `return ${i.result};`;
						else {
							let e = "	@location(0) color: vec4<f32>", t = this.getBuiltins("output");
							t && (e += ",\n	" + t), n.returnType = "OutputStruct", n.structs += this._getWGSLStruct("OutputStruct", e), n.structs += "\nvar<private> output : OutputStruct;", r += `output.color = ${i.result};\n\n\treturn output;`;
						}
					}
				}
			}
			n.flow = r;
		}
		if (this.shaderStage = null, this.material !== null) this.vertexShader = this._getWGSLVertexCode(e.vertex), this.fragmentShader = this._getWGSLFragmentCode(e.fragment);
		else {
			let t = this.object.workgroupSize;
			this.computeShader = this._getWGSLComputeCode(e.compute, t);
		}
	}
	getMethod(e, t = null) {
		let n;
		return t !== null && (n = this._getWGSLMethod(e + "_" + t)), n === void 0 && (n = this._getWGSLMethod(e)), n || e;
	}
	getBitcastMethod(e) {
		return `bitcast<${this.getType(e)}>`;
	}
	getTernary(e, t, n) {
		return `select( ${n}, ${t}, ${e} )`;
	}
	getType(e) {
		return HS[e] || e;
	}
	isAvailable(e) {
		let t = BS[e];
		return t === void 0 && (e === "float32Filterable" ? t = this.renderer.hasFeature("float32-filterable") : e === "clipDistance" && (t = this.renderer.hasFeature("clip-distances")), BS[e] = t), t;
	}
	_getWGSLMethod(e) {
		return WS[e] !== void 0 && this._include(e), GS[e];
	}
	_include(e) {
		let t = WS[e];
		return t.build(this), this.currentFunctionNode !== null && this.currentFunctionNode.includes.push(t), t;
	}
	_getWGSLVertexCode(e) {
		return `${this.getSignature()}
// directives
${e.directives}

// structs
${e.structs}

// uniforms
${e.uniforms}

// varyings
${e.varyings}
var<private> varyings : VaryingsStruct;

// codes
${e.codes}

@vertex
fn main( ${e.attributes} ) -> VaryingsStruct {

	// vars
	${e.vars}

	// flow
	${e.flow}

	return varyings;

}
`;
	}
	_getWGSLFragmentCode(e) {
		return `${this.getSignature()}
// global
${KS}

// structs
${e.structs}

// uniforms
${e.uniforms}

// codes
${e.codes}

@fragment
fn main( ${e.varyings} ) -> ${e.returnType} {

	// vars
	${e.vars}

	// flow
	${e.flow}

}
`;
	}
	_getWGSLComputeCode(e, t) {
		let [n, r, i] = t;
		return `${this.getSignature()}
// directives
${e.directives}

// system
var<private> instanceIndex : u32;

// locals
${e.scopedArrays}

// structs
${e.structs}

// uniforms
${e.uniforms}

// codes
${e.codes}

@compute @workgroup_size( ${n}, ${r}, ${i} )
fn main( ${e.attributes} ) {

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( ${n} * numWorkgroups.x )
		+ globalId.z * ( ${n} * numWorkgroups.x ) * ( ${r} * numWorkgroups.y );

	// vars
	${e.vars}

	// flow
	${e.flow}

}
`;
	}
	_getWGSLStruct(e, t) {
		return `
struct ${e} {
${t}
};`;
	}
	_getWGSLStructBinding(e, t, n, r = 0, i = 0) {
		let a = e + "Struct";
		return `${this._getWGSLStruct(a, t)}
@binding( ${r} ) @group( ${i} )
var<${n}> ${e} : ${a};`;
	}
}, JS = class {
	constructor(e) {
		this.backend = e;
	}
	getCurrentDepthStencilFormat(e) {
		let t;
		return e.depthTexture === null ? e.depth && e.stencil ? t = Q.Depth24PlusStencil8 : e.depth && (t = Q.Depth24Plus) : t = this.getTextureFormatGPU(e.depthTexture), t;
	}
	getTextureFormatGPU(e) {
		return this.backend.get(e).format;
	}
	getTextureSampleData(e) {
		let t;
		if (e.isFramebufferTexture) t = 1;
		else if (e.isDepthTexture && !e.renderTarget) {
			let e = this.backend.renderer, n = e.getRenderTarget();
			t = n ? n.samples : e.samples;
		} else e.renderTarget && (t = e.renderTarget.samples);
		t ||= 1;
		let n = t > 1 && e.renderTarget !== null && e.isDepthTexture !== !0 && e.isFramebufferTexture !== !0;
		return {
			samples: t,
			primarySamples: n ? 1 : t,
			isMSAA: n
		};
	}
	getCurrentColorFormat(e) {
		let t;
		return t = e.textures === null ? this.getPreferredCanvasFormat() : this.getTextureFormatGPU(e.textures[0]), t;
	}
	getCurrentColorSpace(e) {
		return e.textures === null ? this.backend.renderer.outputColorSpace : e.textures[0].colorSpace;
	}
	getPrimitiveTopology(e, t) {
		if (e.isPoints) return tS.PointList;
		if (e.isLineSegments || e.isMesh && t.wireframe === !0) return tS.LineList;
		if (e.isLine) return tS.LineStrip;
		if (e.isMesh) return tS.TriangleList;
	}
	getSampleCount(e) {
		return e >= 4 ? 4 : 1;
	}
	getSampleCountRenderContext(e) {
		return e.textures === null ? this.getSampleCount(this.backend.renderer.samples) : this.getSampleCount(e.sampleCount);
	}
	getPreferredCanvasFormat() {
		let e = this.backend.parameters.outputType;
		if (e === void 0) return navigator.gpu.getPreferredCanvasFormat();
		if (e === 1009) return Q.BGRA8Unorm;
		if (e === 1016) return Q.RGBA16Float;
		throw Error("Unsupported outputType");
	}
}, YS = /* @__PURE__ */ new Map([
	[Int8Array, ["sint8", "snorm8"]],
	[Uint8Array, ["uint8", "unorm8"]],
	[Int16Array, ["sint16", "snorm16"]],
	[Uint16Array, ["uint16", "unorm16"]],
	[Int32Array, ["sint32", "snorm32"]],
	[Uint32Array, ["uint32", "unorm32"]],
	[Float32Array, ["float32"]]
]);
typeof Float16Array < "u" && YS.set(Float16Array, ["float16"]);
var XS = /* @__PURE__ */ new Map([[vr, ["float16"]]]), ZS = /* @__PURE__ */ new Map([
	[Int32Array, "sint32"],
	[Int16Array, "sint32"],
	[Uint32Array, "uint32"],
	[Uint16Array, "uint32"],
	[Float32Array, "float32"]
]), QS = class {
	constructor(e) {
		this.backend = e;
	}
	createAttribute(e, t) {
		let n = this._getBufferAttribute(e), r = this.backend, i = r.get(n), a = i.buffer;
		if (a === void 0) {
			let o = r.device, s = n.array;
			if (e.normalized === !1) {
				if (s.constructor === Int16Array || s.constructor === Int8Array) s = new Int32Array(s);
				else if ((s.constructor === Uint16Array || s.constructor === Uint8Array) && (s = new Uint32Array(s), t & GPUBufferUsage.INDEX)) for (let e = 0; e < s.length; e++) s[e] === 65535 && (s[e] = 4294967295);
			}
			if (n.array = s, (n.isStorageBufferAttribute || n.isStorageInstancedBufferAttribute) && n.itemSize === 3) {
				s = new s.constructor(n.count * 4);
				for (let e = 0; e < n.count; e++) s.set(n.array.subarray(e * 3, e * 3 + 3), e * 4);
				n.itemSize = 4, n.array = s, i._force3to4BytesAlignment = !0;
			}
			let c = s.byteLength, l = c + (4 - c % 4) % 4;
			a = o.createBuffer({
				label: n.name,
				size: l,
				usage: t,
				mappedAtCreation: !0
			}), new s.constructor(a.getMappedRange()).set(s), a.unmap(), i.buffer = a;
		}
	}
	updateAttribute(e) {
		let t = this._getBufferAttribute(e), n = this.backend, r = n.device, i = n.get(t), a = n.get(t).buffer, o = t.array;
		if (i._force3to4BytesAlignment === !0) {
			o = new o.constructor(t.count * 4);
			for (let e = 0; e < t.count; e++) o.set(t.array.subarray(e * 3, e * 3 + 3), e * 4);
			t.array = o;
		}
		let s = this._isTypedArray(o), c = t.updateRanges;
		if (c.length === 0) r.queue.writeBuffer(a, 0, o, 0);
		else {
			let e = s ? 1 : o.BYTES_PER_ELEMENT;
			for (let t = 0, n = c.length; t < n; t++) {
				let n = c[t], l, u;
				if (i._force3to4BytesAlignment === !0) {
					let t = Math.floor(n.start / 3), r = Math.ceil(n.count / 3);
					l = t * 4 * e, u = r * 4 * e;
				} else l = n.start * e, u = n.count * e;
				let d = l * (s ? o.BYTES_PER_ELEMENT : 1);
				r.queue.writeBuffer(a, d, o, l, u);
			}
			t.clearUpdateRanges();
		}
	}
	createShaderVertexBuffers(e) {
		let t = e.getAttributes(), n = /* @__PURE__ */ new Map();
		for (let e = 0; e < t.length; e++) {
			let r = t[e], i = r.array.BYTES_PER_ELEMENT, a = this._getBufferAttribute(r), o = n.get(a);
			if (o === void 0) {
				let e, t;
				r.isInterleavedBufferAttribute === !0 ? (e = r.data.stride * i, t = r.data.isInstancedInterleavedBuffer ? yS.Instance : yS.Vertex) : (e = r.itemSize * i, t = r.isInstancedBufferAttribute ? yS.Instance : yS.Vertex), r.normalized === !1 && (r.array.constructor === Int16Array || r.array.constructor === Uint16Array) && (e = 4), o = {
					arrayStride: e,
					attributes: [],
					stepMode: t
				}, n.set(a, o);
			}
			let s = this._getVertexFormat(r), c = r.isInterleavedBufferAttribute === !0 ? r.offset * i : 0;
			o.attributes.push({
				shaderLocation: e,
				offset: c,
				format: s
			});
		}
		return Array.from(n.values());
	}
	destroyAttribute(e) {
		let t = this.backend;
		t.get(this._getBufferAttribute(e)).buffer.destroy(), t.delete(e);
	}
	async getArrayBufferAsync(e) {
		let t = this.backend, n = t.device, r = t.get(this._getBufferAttribute(e)).buffer, i = r.size, a = n.createBuffer({
			label: `${e.name}_readback`,
			size: i,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		}), o = n.createCommandEncoder({ label: `readback_encoder_${e.name}` });
		o.copyBufferToBuffer(r, 0, a, 0, i);
		let s = o.finish();
		n.queue.submit([s]), await a.mapAsync(GPUMapMode.READ);
		let c = a.getMappedRange(), l = new e.array.constructor(c.slice(0));
		return a.unmap(), l.buffer;
	}
	_getVertexFormat(e) {
		let { itemSize: t, normalized: n } = e, r = e.array.constructor, i = e.constructor, a;
		if (t === 1) a = ZS.get(r);
		else {
			let e = (XS.get(i) || YS.get(r))[+!!n];
			if (e) {
				let n = r.BYTES_PER_ELEMENT * t, i = Math.floor((n + 3) / 4) * 4 / r.BYTES_PER_ELEMENT;
				if (i % 1) throw Error("THREE.WebGPUAttributeUtils: Bad vertex format item size.");
				a = `${e}x${i}`;
			}
		}
		return a || console.error("THREE.WebGPUAttributeUtils: Vertex format not supported yet."), a;
	}
	_isTypedArray(e) {
		return ArrayBuffer.isView(e) && !(e instanceof DataView);
	}
	_getBufferAttribute(e) {
		return e.isInterleavedBufferAttribute && (e = e.data), e;
	}
}, $S = class {
	constructor(e) {
		this.backend = e, this.bindGroupLayoutCache = /* @__PURE__ */ new WeakMap();
	}
	createBindingsLayout(e) {
		let t = this.backend, n = t.device, r = [], i = 0;
		for (let n of e.bindings) {
			let e = {
				binding: i++,
				visibility: n.visibility
			};
			if (n.isUniformBuffer || n.isStorageBuffer) {
				let t = {};
				n.isStorageBuffer && (t.type = n.visibility & 4 && (n.access === fo.READ_WRITE || n.access === fo.WRITE_ONLY) ? fS.Storage : fS.ReadOnlyStorage), e.buffer = t;
			} else if (n.isSampledTexture && n.store) {
				let t = {};
				t.format = this.backend.get(n.texture).texture.format;
				let r = n.access;
				t.access = r === fo.READ_WRITE ? pS.ReadWrite : r === fo.WRITE_ONLY ? pS.WriteOnly : pS.ReadOnly, n.texture.isArrayTexture ? t.viewDimension = _S.TwoDArray : n.texture.is3DTexture && (t.viewDimension = _S.ThreeD), e.storageTexture = t;
			} else if (n.isSampledTexture) {
				let r = {}, { primarySamples: i } = t.utils.getTextureSampleData(n.texture);
				if (i > 1 && (r.multisampled = !0, n.texture.isDepthTexture || (r.sampleType = hS.UnfilterableFloat)), n.texture.isDepthTexture) r.sampleType = t.compatibilityMode && n.texture.compareFunction === null ? hS.UnfilterableFloat : hS.Depth;
				else if (n.texture.isDataTexture || n.texture.isDataArrayTexture || n.texture.isData3DTexture) {
					let e = n.texture.type;
					e === 1013 ? r.sampleType = hS.SInt : e === 1014 ? r.sampleType = hS.UInt : e === 1015 && (r.sampleType = this.backend.hasFeature("float32-filterable") ? hS.Float : hS.UnfilterableFloat);
				}
				n.isSampledCubeTexture ? r.viewDimension = _S.Cube : n.texture.isArrayTexture || n.texture.isDataArrayTexture || n.texture.isCompressedArrayTexture ? r.viewDimension = _S.TwoDArray : n.isSampledTexture3D && (r.viewDimension = _S.ThreeD), e.texture = r;
			} else if (n.isSampler) {
				let r = {};
				n.texture.isDepthTexture && (n.texture.compareFunction === null ? t.compatibilityMode && (r.type = mS.NonFiltering) : r.type = mS.Comparison), e.sampler = r;
			} else console.error(`WebGPUBindingUtils: Unsupported binding "${n}".`);
			r.push(e);
		}
		return n.createBindGroupLayout({ entries: r });
	}
	createBindings(e, t, n, r = 0) {
		let { backend: i, bindGroupLayoutCache: a } = this, o = i.get(e), s = a.get(e.bindingsReference);
		s === void 0 && (s = this.createBindingsLayout(e), a.set(e.bindingsReference, s));
		let c;
		n > 0 && (o.groups === void 0 && (o.groups = [], o.versions = []), o.versions[n] === r && (c = o.groups[n])), c === void 0 && (c = this.createBindGroup(e, s), n > 0 && (o.groups[n] = c, o.versions[n] = r)), o.group = c, o.layout = s;
	}
	updateBinding(e) {
		let t = this.backend, n = t.device, r = e.buffer, i = t.get(e).buffer;
		n.queue.writeBuffer(i, 0, r, 0);
	}
	createBindGroupIndex(e, t) {
		let n = this.backend.device, r = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST, i = e[0], a = n.createBuffer({
			label: "bindingCameraIndex_" + i,
			size: 16,
			usage: r
		});
		n.queue.writeBuffer(a, 0, e, 0);
		let o = [{
			binding: 0,
			resource: { buffer: a }
		}];
		return n.createBindGroup({
			label: "bindGroupCameraIndex_" + i,
			layout: t,
			entries: o
		});
	}
	createBindGroup(e, t) {
		let n = this.backend, r = n.device, i = 0, a = [];
		for (let t of e.bindings) {
			if (t.isUniformBuffer) {
				let e = n.get(t);
				if (e.buffer === void 0) {
					let n = t.byteLength, i = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
					e.buffer = r.createBuffer({
						label: "bindingBuffer_" + t.name,
						size: n,
						usage: i
					});
				}
				a.push({
					binding: i,
					resource: { buffer: e.buffer }
				});
			} else if (t.isStorageBuffer) {
				let e = n.get(t);
				if (e.buffer === void 0) {
					let r = t.attribute;
					e.buffer = n.get(r).buffer;
				}
				a.push({
					binding: i,
					resource: { buffer: e.buffer }
				});
			} else if (t.isSampledTexture) {
				let e = n.get(t.texture), o;
				if (e.externalTexture !== void 0) o = r.importExternalTexture({ source: e.externalTexture });
				else {
					let n = t.store ? 1 : e.texture.mipLevelCount, r = `view-${e.texture.width}-${e.texture.height}`;
					if (e.texture.depthOrArrayLayers > 1 && (r += `-${e.texture.depthOrArrayLayers}`), r += `-${n}`, o = e[r], o === void 0) {
						let i = vS.All, a;
						a = t.isSampledCubeTexture ? _S.Cube : t.isSampledTexture3D ? _S.ThreeD : t.texture.isArrayTexture || t.texture.isDataArrayTexture || t.texture.isCompressedArrayTexture ? _S.TwoDArray : _S.TwoD, o = e[r] = e.texture.createView({
							aspect: i,
							dimension: a,
							mipLevelCount: n
						});
					}
				}
				a.push({
					binding: i,
					resource: o
				});
			} else if (t.isSampler) {
				let e = n.get(t.texture);
				a.push({
					binding: i,
					resource: e.sampler
				});
			}
			i++;
		}
		return r.createBindGroup({
			label: "bindGroup_" + e.name,
			layout: t,
			entries: a
		});
	}
}, eC = class {
	constructor(e) {
		this.backend = e, this._activePipelines = /* @__PURE__ */ new WeakMap();
	}
	setPipeline(e, t) {
		this._activePipelines.get(e) !== t && (e.setPipeline(t), this._activePipelines.set(e, t));
	}
	_getSampleCount(e) {
		return this.backend.utils.getSampleCountRenderContext(e);
	}
	createRenderPipeline(e, t) {
		let { object: n, material: r, geometry: i, pipeline: a } = e, { vertexProgram: o, fragmentProgram: s } = a, c = this.backend, l = c.device, u = c.utils, d = c.get(a), f = [];
		for (let t of e.getBindings()) {
			let e = c.get(t);
			f.push(e.layout);
		}
		let p = c.attributeUtils.createShaderVertexBuffers(e), m;
		r.blending !== 0 && (r.blending !== 1 || r.transparent !== !1) && (m = this._getBlending(r));
		let h = {};
		r.stencilWrite === !0 && (h = {
			compare: this._getStencilCompare(r),
			failOp: this._getStencilOperation(r.stencilFail),
			depthFailOp: this._getStencilOperation(r.stencilZFail),
			passOp: this._getStencilOperation(r.stencilZPass)
		});
		let g = this._getColorWriteMask(r), _ = [];
		if (e.context.textures !== null) {
			let t = e.context.textures;
			for (let e = 0; e < t.length; e++) {
				let n = u.getTextureFormatGPU(t[e]);
				_.push({
					format: n,
					blend: m,
					writeMask: g
				});
			}
		} else {
			let t = u.getCurrentColorFormat(e.context);
			_.push({
				format: t,
				blend: m,
				writeMask: g
			});
		}
		let v = c.get(o).module, y = c.get(s).module, b = this._getPrimitiveState(n, i, r), x = this._getDepthCompare(r), S = u.getCurrentDepthStencilFormat(e.context), C = this._getSampleCount(e.context), ee = {
			label: `renderPipeline_${r.name || r.type}_${r.id}`,
			vertex: Object.assign({}, v, { buffers: p }),
			fragment: Object.assign({}, y, { targets: _ }),
			primitive: b,
			multisample: {
				count: C,
				alphaToCoverageEnabled: r.alphaToCoverage && C > 1
			},
			layout: l.createPipelineLayout({ bindGroupLayouts: f })
		}, te = {}, ne = e.context.depth, re = e.context.stencil;
		if ((ne === !0 || re === !0) && (ne === !0 && (te.format = S, te.depthWriteEnabled = r.depthWrite, te.depthCompare = x), re === !0 && (te.stencilFront = h, te.stencilBack = {}, te.stencilReadMask = r.stencilFuncMask, te.stencilWriteMask = r.stencilWriteMask), r.polygonOffset === !0 && (te.depthBias = r.polygonOffsetUnits, te.depthBiasSlopeScale = r.polygonOffsetFactor, te.depthBiasClamp = 0), ee.depthStencil = te), t === null) d.pipeline = l.createRenderPipeline(ee);
		else {
			let e = new Promise((e) => {
				l.createRenderPipelineAsync(ee).then((t) => {
					d.pipeline = t, e();
				});
			});
			t.push(e);
		}
	}
	createBundleEncoder(e, t = "renderBundleEncoder") {
		let { utils: n, device: r } = this.backend, i = n.getCurrentDepthStencilFormat(e), a = n.getCurrentColorFormat(e), o = this._getSampleCount(e), s = {
			label: t,
			colorFormats: [a],
			depthStencilFormat: i,
			sampleCount: o
		};
		return r.createRenderBundleEncoder(s);
	}
	createComputePipeline(e, t) {
		let n = this.backend, r = n.device, i = n.get(e.computeProgram).module, a = n.get(e), o = [];
		for (let e of t) {
			let t = n.get(e);
			o.push(t.layout);
		}
		a.pipeline = r.createComputePipeline({
			compute: i,
			layout: r.createPipelineLayout({ bindGroupLayouts: o })
		});
	}
	_getBlending(e) {
		let t, n, r = e.blending, i = e.blendSrc, a = e.blendDst, o = e.blendEquation;
		if (r === 5) {
			let r = e.blendSrcAlpha === null ? i : e.blendSrcAlpha, s = e.blendDstAlpha === null ? a : e.blendDstAlpha, c = e.blendEquationAlpha === null ? o : e.blendEquationAlpha;
			t = {
				srcFactor: this._getBlendFactor(i),
				dstFactor: this._getBlendFactor(a),
				operation: this._getBlendOperation(o)
			}, n = {
				srcFactor: this._getBlendFactor(r),
				dstFactor: this._getBlendFactor(s),
				operation: this._getBlendOperation(c)
			};
		} else {
			let i = e.premultipliedAlpha, a = (e, r, i, a) => {
				t = {
					srcFactor: e,
					dstFactor: r,
					operation: lS.Add
				}, n = {
					srcFactor: i,
					dstFactor: a,
					operation: lS.Add
				};
			};
			if (i) switch (r) {
				case 1:
					a($.One, $.OneMinusSrcAlpha, $.One, $.OneMinusSrcAlpha);
					break;
				case 2:
					a($.One, $.One, $.One, $.One);
					break;
				case 3:
					a($.Zero, $.OneMinusSrc, $.Zero, $.One);
					break;
				case 4: a($.Dst, $.OneMinusSrcAlpha, $.Zero, $.One);
			}
			else switch (r) {
				case 1:
					a($.SrcAlpha, $.OneMinusSrcAlpha, $.One, $.OneMinusSrcAlpha);
					break;
				case 2:
					a($.SrcAlpha, $.One, $.One, $.One);
					break;
				case 3:
					console.error("THREE.WebGPURenderer: SubtractiveBlending requires material.premultipliedAlpha = true");
					break;
				case 4: console.error("THREE.WebGPURenderer: MultiplyBlending requires material.premultipliedAlpha = true");
			}
		}
		if (t !== void 0 && n !== void 0) return {
			color: t,
			alpha: n
		};
		console.error("THREE.WebGPURenderer: Invalid blending: ", r);
	}
	_getBlendFactor(e) {
		let t;
		switch (e) {
			case 200:
				t = $.Zero;
				break;
			case 201:
				t = $.One;
				break;
			case 202:
				t = $.Src;
				break;
			case 203:
				t = $.OneMinusSrc;
				break;
			case 204:
				t = $.SrcAlpha;
				break;
			case 205:
				t = $.OneMinusSrcAlpha;
				break;
			case 208:
				t = $.Dst;
				break;
			case 209:
				t = $.OneMinusDst;
				break;
			case 206:
				t = $.DstAlpha;
				break;
			case 207:
				t = $.OneMinusDstAlpha;
				break;
			case 210:
				t = $.SrcAlphaSaturated;
				break;
			case f_:
				t = $.Constant;
				break;
			case p_:
				t = $.OneMinusConstant;
				break;
			default: console.error("THREE.WebGPURenderer: Blend factor not supported.", e);
		}
		return t;
	}
	_getStencilCompare(e) {
		let t, n = e.stencilFunc;
		switch (n) {
			case 512:
				t = nS.Never;
				break;
			case 519:
				t = nS.Always;
				break;
			case 513:
				t = nS.Less;
				break;
			case 515:
				t = nS.LessEqual;
				break;
			case 514:
				t = nS.Equal;
				break;
			case 518:
				t = nS.GreaterEqual;
				break;
			case 516:
				t = nS.Greater;
				break;
			case 517:
				t = nS.NotEqual;
				break;
			default: console.error("THREE.WebGPURenderer: Invalid stencil function.", n);
		}
		return t;
	}
	_getStencilOperation(e) {
		let t;
		switch (e) {
			case Ie:
				t = dS.Keep;
				break;
			case 0:
				t = dS.Zero;
				break;
			case 7681:
				t = dS.Replace;
				break;
			case 5386:
				t = dS.Invert;
				break;
			case 7682:
				t = dS.IncrementClamp;
				break;
			case 7683:
				t = dS.DecrementClamp;
				break;
			case 34055:
				t = dS.IncrementWrap;
				break;
			case 34056:
				t = dS.DecrementWrap;
				break;
			default: console.error("THREE.WebGPURenderer: Invalid stencil operation.", t);
		}
		return t;
	}
	_getBlendOperation(e) {
		let t;
		switch (e) {
			case 100:
				t = lS.Add;
				break;
			case 101:
				t = lS.Subtract;
				break;
			case 102:
				t = lS.ReverseSubtract;
				break;
			case 103:
				t = lS.Min;
				break;
			case 104:
				t = lS.Max;
				break;
			default: console.error("THREE.WebGPUPipelineUtils: Blend equation not supported.", e);
		}
		return t;
	}
	_getPrimitiveState(e, t, n) {
		let r = {};
		r.topology = this.backend.utils.getPrimitiveTopology(e, n), t.index !== null && e.isLine === !0 && e.isLineSegments !== !0 && (r.stripIndexFormat = t.index.array instanceof Uint16Array ? oS.Uint16 : oS.Uint32);
		let i = n.side === 1;
		return e.isMesh && e.matrixWorld.determinant() < 0 && (i = !i), r.frontFace = i === !0 ? iS.CW : iS.CCW, r.cullMode = n.side === 2 ? aS.None : aS.Back, r;
	}
	_getColorWriteMask(e) {
		return e.colorWrite === !0 ? uS.All : uS.None;
	}
	_getDepthCompare(e) {
		let t;
		if (e.depthTest === !1) t = nS.Always;
		else {
			let n = e.depthFunc;
			switch (n) {
				case 0:
					t = nS.Never;
					break;
				case 1:
					t = nS.Always;
					break;
				case 2:
					t = nS.Less;
					break;
				case 3:
					t = nS.LessEqual;
					break;
				case 4:
					t = nS.Equal;
					break;
				case 5:
					t = nS.GreaterEqual;
					break;
				case 6:
					t = nS.Greater;
					break;
				case 7:
					t = nS.NotEqual;
					break;
				default: console.error("THREE.WebGPUPipelineUtils: Invalid depth function.", n);
			}
		}
		return t;
	}
}, tC = class extends Qx {
	constructor(e, t, n = 2048) {
		super(n), this.device = e, this.type = t, this.querySet = this.device.createQuerySet({
			type: "timestamp",
			count: this.maxQueries,
			label: `queryset_global_timestamp_${t}`
		});
		let r = this.maxQueries * 8;
		this.resolveBuffer = this.device.createBuffer({
			label: `buffer_timestamp_resolve_${t}`,
			size: r,
			usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
		}), this.resultBuffer = this.device.createBuffer({
			label: `buffer_timestamp_result_${t}`,
			size: r,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		});
	}
	allocateQueriesForContext(e) {
		if (!this.trackTimestamp || this.isDisposed) return null;
		if (this.currentQueryIndex + 2 > this.maxQueries) return xt(`WebGPUTimestampQueryPool [${this.type}]: Maximum number of queries exceeded, when using trackTimestamp it is necessary to resolves the queries via renderer.resolveTimestampsAsync( THREE.TimestampQuery.${this.type.toUpperCase()} ).`), null;
		let t = this.currentQueryIndex;
		return this.currentQueryIndex += 2, this.queryOffsets.set(e, t), t;
	}
	async resolveQueriesAsync() {
		if (!this.trackTimestamp || this.currentQueryIndex === 0 || this.isDisposed) return this.lastValue;
		if (this.pendingResolve) return this.pendingResolve;
		this.pendingResolve = this._resolveQueries();
		try {
			return await this.pendingResolve;
		} finally {
			this.pendingResolve = null;
		}
	}
	async _resolveQueries() {
		if (this.isDisposed) return this.lastValue;
		try {
			if (this.resultBuffer.mapState !== "unmapped") return this.lastValue;
			let e = new Map(this.queryOffsets), t = this.currentQueryIndex, n = t * 8;
			this.currentQueryIndex = 0, this.queryOffsets.clear();
			let r = this.device.createCommandEncoder();
			r.resolveQuerySet(this.querySet, 0, t, this.resolveBuffer, 0), r.copyBufferToBuffer(this.resolveBuffer, 0, this.resultBuffer, 0, n);
			let i = r.finish();
			if (this.device.queue.submit([i]), this.resultBuffer.mapState !== "unmapped") return this.lastValue;
			if (await this.resultBuffer.mapAsync(GPUMapMode.READ, 0, n), this.isDisposed) return this.resultBuffer.mapState === "mapped" && this.resultBuffer.unmap(), this.lastValue;
			let a = new BigUint64Array(this.resultBuffer.getMappedRange(0, n)), o = 0;
			for (let [, t] of e) {
				let e = a[t], n = a[t + 1], r = Number(n - e) / 1e6;
				o += r;
			}
			return this.resultBuffer.unmap(), this.lastValue = o, o;
		} catch (e) {
			return console.error("Error resolving queries:", e), this.resultBuffer.mapState === "mapped" && this.resultBuffer.unmap(), this.lastValue;
		}
	}
	async dispose() {
		if (!this.isDisposed) {
			if (this.isDisposed = !0, this.pendingResolve) try {
				await this.pendingResolve;
			} catch (e) {
				console.error("Error waiting for pending resolve:", e);
			}
			if (this.resultBuffer && this.resultBuffer.mapState === "mapped") try {
				this.resultBuffer.unmap();
			} catch (e) {
				console.error("Error unmapping buffer:", e);
			}
			this.querySet &&= (this.querySet.destroy(), null), this.resolveBuffer &&= (this.resolveBuffer.destroy(), null), this.resultBuffer &&= (this.resultBuffer.destroy(), null), this.queryOffsets.clear(), this.pendingResolve = null;
		}
	}
}, nC = class extends Px {
	constructor(e = {}) {
		super(e), this.isWebGPUBackend = !0, this.parameters.alpha = e.alpha === void 0 || e.alpha, this.parameters.compatibilityMode = e.compatibilityMode !== void 0 && e.compatibilityMode, this.parameters.requiredLimits = e.requiredLimits === void 0 ? {} : e.requiredLimits, this.compatibilityMode = this.parameters.compatibilityMode, this.device = null, this.context = null, this.colorBuffer = null, this.defaultRenderPassdescriptor = null, this.utils = new JS(this), this.attributeUtils = new QS(this), this.bindingUtils = new $S(this), this.pipelineUtils = new eC(this), this.textureUtils = new OS(this), this.occludedResolveCache = /* @__PURE__ */ new Map();
	}
	async init(e) {
		await super.init(e);
		let t = this.parameters, n;
		if (t.device === void 0) {
			let e = {
				powerPreference: t.powerPreference,
				featureLevel: t.compatibilityMode ? "compatibility" : void 0
			}, r = typeof navigator < "u" ? await navigator.gpu.requestAdapter(e) : null;
			if (r === null) throw Error("WebGPUBackend: Unable to create WebGPU adapter.");
			let i = Object.values(bS), a = [];
			for (let e of i) r.features.has(e) && a.push(e);
			let o = {
				requiredFeatures: a,
				requiredLimits: t.requiredLimits
			};
			n = await r.requestDevice(o);
		} else n = t.device;
		n.lost.then((t) => {
			let n = {
				api: "WebGPU",
				message: t.message || "Unknown reason",
				reason: t.reason || null,
				originalEvent: t
			};
			e.onDeviceLost(n);
		});
		let r = t.context === void 0 ? e.domElement.getContext("webgpu") : t.context;
		this.device = n, this.context = r;
		let i = t.alpha ? "premultiplied" : "opaque", a = k.getToneMappingMode(this.renderer.outputColorSpace);
		this.context.configure({
			device: this.device,
			format: this.utils.getPreferredCanvasFormat(),
			usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
			alphaMode: i,
			toneMapping: { mode: a }
		}), this.trackTimestamp = this.trackTimestamp && this.hasFeature(bS.TimestampQuery), this.updateSize();
	}
	get coordinateSystem() {
		return 2001;
	}
	async getArrayBufferAsync(e) {
		return await this.attributeUtils.getArrayBufferAsync(e);
	}
	getContext() {
		return this.context;
	}
	_getDefaultRenderPassDescriptor() {
		let e = this.defaultRenderPassdescriptor;
		if (e === null) {
			let t = this.renderer;
			e = { colorAttachments: [{ view: null }] }, (this.renderer.depth === !0 || this.renderer.stencil === !0) && (e.depthStencilAttachment = { view: this.textureUtils.getDepthBuffer(t.depth, t.stencil).createView() });
			let n = e.colorAttachments[0];
			this.renderer.samples > 0 ? n.view = this.colorBuffer.createView() : n.resolveTarget = void 0, this.defaultRenderPassdescriptor = e;
		}
		let t = e.colorAttachments[0];
		return this.renderer.samples > 0 ? t.resolveTarget = this.context.getCurrentTexture().createView() : t.view = this.context.getCurrentTexture().createView(), e;
	}
	_isRenderCameraDepthArray(e) {
		return e.depthTexture && e.depthTexture.image.depth > 1 && e.camera.isArrayCamera;
	}
	_getRenderPassDescriptor(e, t = {}) {
		let n = e.renderTarget, r = this.get(n), i = r.descriptors;
		(i === void 0 || r.width !== n.width || r.height !== n.height || r.samples !== n.samples) && (i = {}, r.descriptors = i);
		let a = e.getCacheKey(), o = i[a];
		if (o === void 0) {
			let t = e.textures, s = [], c, l = this._isRenderCameraDepthArray(e);
			for (let r = 0; r < t.length; r++) {
				let i = this.get(t[r]), a = {
					label: `colorAttachment_${r}`,
					baseMipLevel: e.activeMipmapLevel,
					mipLevelCount: 1,
					baseArrayLayer: e.activeCubeFace,
					arrayLayerCount: 1,
					dimension: _S.TwoD
				};
				if (n.isRenderTarget3D) c = e.activeCubeFace, a.baseArrayLayer = 0, a.dimension = _S.ThreeD, a.depthOrArrayLayers = t[r].image.depth;
				else if (n.isRenderTarget && t[r].image.depth > 1) {
					if (l === !0) {
						let t = e.camera.cameras;
						for (let e = 0; e < t.length; e++) {
							let t = {
								...a,
								baseArrayLayer: e,
								arrayLayerCount: 1,
								dimension: _S.TwoD
							}, n = i.texture.createView(t);
							s.push({
								view: n,
								resolveTarget: void 0,
								depthSlice: void 0
							});
						}
					} else a.dimension = _S.TwoDArray, a.depthOrArrayLayers = t[r].image.depth;
				}
				if (l !== !0) {
					let e = i.texture.createView(a), t, n;
					i.msaaTexture === void 0 ? (t = e, n = void 0) : (t = i.msaaTexture.createView(), n = e), s.push({
						view: t,
						resolveTarget: n,
						depthSlice: c
					});
				}
			}
			if (o = { textureViews: s }, e.depth) {
				let t = this.get(e.depthTexture), n = {};
				e.depthTexture.isArrayTexture && (n.dimension = _S.TwoD, n.arrayLayerCount = 1, n.baseArrayLayer = e.activeCubeFace), o.depthStencilView = t.texture.createView(n);
			}
			i[a] = o, r.width = n.width, r.height = n.height, r.samples = n.samples, r.activeMipmapLevel = e.activeMipmapLevel, r.activeCubeFace = e.activeCubeFace;
		}
		let s = { colorAttachments: [] };
		for (let e = 0; e < o.textureViews.length; e++) {
			let n = o.textureViews[e], r = {
				r: 0,
				g: 0,
				b: 0,
				a: 1
			};
			e === 0 && t.clearValue && (r = t.clearValue), s.colorAttachments.push({
				view: n.view,
				depthSlice: n.depthSlice,
				resolveTarget: n.resolveTarget,
				loadOp: t.loadOp || Z.Load,
				storeOp: t.storeOp || rS.Store,
				clearValue: r
			});
		}
		return o.depthStencilView && (s.depthStencilAttachment = { view: o.depthStencilView }), s;
	}
	beginRender(e) {
		let t = this.get(e);
		t.frameCalls = this.renderer.info.render.frameCalls;
		let n = this.device, r = e.occlusionQueryCount, i;
		r > 0 && (t.currentOcclusionQuerySet && t.currentOcclusionQuerySet.destroy(), t.currentOcclusionQueryBuffer && t.currentOcclusionQueryBuffer.destroy(), t.currentOcclusionQuerySet = t.occlusionQuerySet, t.currentOcclusionQueryBuffer = t.occlusionQueryBuffer, t.currentOcclusionQueryObjects = t.occlusionQueryObjects, i = n.createQuerySet({
			type: "occlusion",
			count: r,
			label: `occlusionQuerySet_${e.id}`
		}), t.occlusionQuerySet = i, t.occlusionQueryIndex = 0, t.occlusionQueryObjects = Array(r), t.lastOcclusionObject = null);
		let a;
		a = e.textures === null ? this._getDefaultRenderPassDescriptor() : this._getRenderPassDescriptor(e, { loadOp: Z.Load }), this.initTimestampQuery(ze.RENDER, this.getTimestampUID(e), a), a.occlusionQuerySet = i;
		let o = a.depthStencilAttachment;
		if (e.textures !== null) {
			let t = a.colorAttachments;
			for (let n = 0; n < t.length; n++) {
				let r = t[n];
				e.clearColor ? (r.clearValue = n === 0 ? e.clearColorValue : {
					r: 0,
					g: 0,
					b: 0,
					a: 1
				}, r.loadOp = Z.Clear) : r.loadOp = Z.Load, r.storeOp = rS.Store;
			}
		} else {
			let t = a.colorAttachments[0];
			e.clearColor ? (t.clearValue = e.clearColorValue, t.loadOp = Z.Clear) : t.loadOp = Z.Load, t.storeOp = rS.Store;
		}
		e.depth && (e.clearDepth ? (o.depthClearValue = e.clearDepthValue, o.depthLoadOp = Z.Clear) : o.depthLoadOp = Z.Load, o.depthStoreOp = rS.Store), e.stencil && (e.clearStencil ? (o.stencilClearValue = e.clearStencilValue, o.stencilLoadOp = Z.Clear) : o.stencilLoadOp = Z.Load, o.stencilStoreOp = rS.Store);
		let s = n.createCommandEncoder({ label: "renderContext_" + e.id });
		if (this._isRenderCameraDepthArray(e) === !0) {
			let n = e.camera.cameras;
			!t.layerDescriptors || t.layerDescriptors.length !== n.length ? this._createDepthLayerDescriptors(e, t, a, n) : this._updateDepthLayerDescriptors(e, t, n), t.bundleEncoders = [], t.bundleSets = [];
			for (let r = 0; r < n.length; r++) {
				let n = this.pipelineUtils.createBundleEncoder(e, "renderBundleArrayCamera_" + r);
				t.bundleEncoders.push(n), t.bundleSets.push({
					attributes: {},
					bindingGroups: [],
					pipeline: null,
					index: null
				});
			}
			t.currentPass = null;
		} else {
			let n = s.beginRenderPass(a);
			if (t.currentPass = n, e.viewport && this.updateViewport(e), e.scissor) {
				let { x: t, y: r, width: i, height: a } = e.scissorValue;
				n.setScissorRect(t, r, i, a);
			}
		}
		t.descriptor = a, t.encoder = s, t.currentSets = {
			attributes: {},
			bindingGroups: [],
			pipeline: null,
			index: null
		}, t.renderBundles = [];
	}
	_createDepthLayerDescriptors(e, t, n, r) {
		let i = n.depthStencilAttachment;
		t.layerDescriptors = [];
		let a = this.get(e.depthTexture);
		a.viewCache ||= [];
		for (let o = 0; o < r.length; o++) {
			let r = {
				...n,
				colorAttachments: [{
					...n.colorAttachments[0],
					view: n.colorAttachments[o].view
				}]
			};
			if (n.depthStencilAttachment) {
				let t = o;
				a.viewCache[t] || (a.viewCache[t] = a.texture.createView({
					dimension: _S.TwoD,
					baseArrayLayer: o,
					arrayLayerCount: 1
				})), r.depthStencilAttachment = {
					view: a.viewCache[t],
					depthLoadOp: i.depthLoadOp || Z.Clear,
					depthStoreOp: i.depthStoreOp || rS.Store,
					depthClearValue: i.depthClearValue || 1
				}, e.stencil && (r.depthStencilAttachment.stencilLoadOp = i.stencilLoadOp, r.depthStencilAttachment.stencilStoreOp = i.stencilStoreOp, r.depthStencilAttachment.stencilClearValue = i.stencilClearValue);
			} else r.depthStencilAttachment = { ...i };
			t.layerDescriptors.push(r);
		}
	}
	_updateDepthLayerDescriptors(e, t, n) {
		for (let r = 0; r < n.length; r++) {
			let n = t.layerDescriptors[r];
			if (n.depthStencilAttachment) {
				let t = n.depthStencilAttachment;
				e.depth && (e.clearDepth ? (t.depthClearValue = e.clearDepthValue, t.depthLoadOp = Z.Clear) : t.depthLoadOp = Z.Load), e.stencil && (e.clearStencil ? (t.stencilClearValue = e.clearStencilValue, t.stencilLoadOp = Z.Clear) : t.stencilLoadOp = Z.Load);
			}
		}
	}
	finishRender(e) {
		let t = this.get(e), n = e.occlusionQueryCount;
		t.renderBundles.length > 0 && t.currentPass.executeBundles(t.renderBundles), n > t.occlusionQueryIndex && t.currentPass.endOcclusionQuery();
		let r = t.encoder;
		if (this._isRenderCameraDepthArray(e) === !0) {
			let n = [];
			for (let e = 0; e < t.bundleEncoders.length; e++) {
				let r = t.bundleEncoders[e];
				n.push(r.finish());
			}
			for (let i = 0; i < t.layerDescriptors.length; i++) if (i < n.length) {
				let a = t.layerDescriptors[i], o = r.beginRenderPass(a);
				if (e.viewport) {
					let { x: t, y: n, width: r, height: i, minDepth: a, maxDepth: s } = e.viewportValue;
					o.setViewport(t, n, r, i, a, s);
				}
				if (e.scissor) {
					let { x: t, y: n, width: r, height: i } = e.scissorValue;
					o.setScissorRect(t, n, r, i);
				}
				o.executeBundles([n[i]]), o.end();
			}
		} else t.currentPass && t.currentPass.end();
		if (n > 0) {
			let r = n * 8, i = this.occludedResolveCache.get(r);
			i === void 0 && (i = this.device.createBuffer({
				size: r,
				usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
			}), this.occludedResolveCache.set(r, i));
			let a = this.device.createBuffer({
				size: r,
				usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
			});
			t.encoder.resolveQuerySet(t.occlusionQuerySet, 0, n, i, 0), t.encoder.copyBufferToBuffer(i, 0, a, 0, r), t.occlusionQueryBuffer = a, this.resolveOccludedAsync(e);
		}
		if (this.device.queue.submit([t.encoder.finish()]), e.textures !== null) {
			let t = e.textures;
			for (let e = 0; e < t.length; e++) {
				let n = t[e];
				n.generateMipmaps === !0 && this.textureUtils.generateMipmaps(n);
			}
		}
	}
	isOccluded(e, t) {
		let n = this.get(e);
		return n.occluded && n.occluded.has(t);
	}
	async resolveOccludedAsync(e) {
		let t = this.get(e), { currentOcclusionQueryBuffer: n, currentOcclusionQueryObjects: r } = t;
		if (n && r) {
			let e = /* @__PURE__ */ new WeakSet();
			t.currentOcclusionQueryObjects = null, t.currentOcclusionQueryBuffer = null, await n.mapAsync(GPUMapMode.READ);
			let i = n.getMappedRange(), a = new BigUint64Array(i);
			for (let t = 0; t < r.length; t++) a[t] === BigInt(0) && e.add(r[t]);
			n.destroy(), t.occluded = e;
		}
	}
	updateViewport(e) {
		let { currentPass: t } = this.get(e), { x: n, y: r, width: i, height: a, minDepth: o, maxDepth: s } = e.viewportValue;
		t.setViewport(n, r, i, a, o, s);
	}
	getClearColor() {
		let e = super.getClearColor();
		return this.renderer.alpha === !0 && (e.r *= e.a, e.g *= e.a, e.b *= e.a), e;
	}
	clear(e, t, n, r = null) {
		let i = this.device, a = this.renderer, o = [], s, c, l, u;
		if (e) {
			let e = this.getClearColor();
			c = {
				r: e.r,
				g: e.g,
				b: e.b,
				a: e.a
			};
		}
		if (r === null) {
			l = a.depth, u = a.stencil;
			let t = this._getDefaultRenderPassDescriptor();
			if (e) {
				o = t.colorAttachments;
				let e = o[0];
				e.clearValue = c, e.loadOp = Z.Clear, e.storeOp = rS.Store;
			}
			(l || u) && (s = t.depthStencilAttachment);
		} else {
			l = r.depth, u = r.stencil;
			let i = {
				loadOp: e ? Z.Clear : Z.Load,
				clearValue: e ? c : void 0
			};
			l && (i.depthLoadOp = t ? Z.Clear : Z.Load, i.depthClearValue = t ? a.getClearDepth() : void 0, i.depthStoreOp = rS.Store), u && (i.stencilLoadOp = n ? Z.Clear : Z.Load, i.stencilClearValue = n ? a.getClearStencil() : void 0, i.stencilStoreOp = rS.Store);
			let d = this._getRenderPassDescriptor(r, i);
			o = d.colorAttachments, s = d.depthStencilAttachment;
		}
		l && s && (t ? (s.depthLoadOp = Z.Clear, s.depthClearValue = a.getClearDepth(), s.depthStoreOp = rS.Store) : (s.depthLoadOp = Z.Load, s.depthStoreOp = rS.Store)), u && s && (n ? (s.stencilLoadOp = Z.Clear, s.stencilClearValue = a.getClearStencil(), s.stencilStoreOp = rS.Store) : (s.stencilLoadOp = Z.Load, s.stencilStoreOp = rS.Store));
		let d = i.createCommandEncoder({ label: "clear" });
		d.beginRenderPass({
			colorAttachments: o,
			depthStencilAttachment: s
		}).end(), i.queue.submit([d.finish()]);
	}
	beginCompute(e) {
		let t = this.get(e);
		t.frameCalls = this.renderer.info.compute.frameCalls;
		let n = { label: "computeGroup_" + e.id };
		this.initTimestampQuery(ze.COMPUTE, this.getTimestampUID(e), n), t.cmdEncoderGPU = this.device.createCommandEncoder({ label: "computeGroup_" + e.id }), t.passEncoderGPU = t.cmdEncoderGPU.beginComputePass(n);
	}
	compute(e, t, n, r, i = null) {
		let a = this.get(t), { passEncoderGPU: o } = this.get(e), s = this.get(r).pipeline;
		this.pipelineUtils.setPipeline(o, s);
		for (let e = 0, t = n.length; e < t; e++) {
			let t = n[e], r = this.get(t);
			o.setBindGroup(e, r.group);
		}
		let c;
		if (i === null && (i = t.count), typeof i == "number") {
			let e = i;
			if (a.dispatchSize === void 0 || a.count !== e) {
				a.dispatchSize = [
					0,
					1,
					1
				], a.count = e;
				let n = t.workgroupSize, r = n[0];
				for (let e = 1; e < n.length; e++) r *= n[e];
				let i = Math.ceil(e / r), o = this.device.limits.maxComputeWorkgroupsPerDimension;
				c = [
					i,
					1,
					1
				], i > o && (c[0] = Math.min(i, o), c[1] = Math.ceil(i / o)), a.dispatchSize = c;
			}
			c = a.dispatchSize;
		} else c = i;
		o.dispatchWorkgroups(c[0], c[1] || 1, c[2] || 1);
	}
	finishCompute(e) {
		let t = this.get(e);
		t.passEncoderGPU.end(), this.device.queue.submit([t.cmdEncoderGPU.finish()]);
	}
	async waitForGPU() {
		await this.device.queue.onSubmittedWorkDone();
	}
	draw(e, t) {
		let { object: n, material: r, context: i, pipeline: a } = e, o = e.getBindings(), s = this.get(i), c = this.get(a).pipeline, l = e.getIndex(), u = l !== null, d = e.getDrawParameters();
		if (d === null) return;
		let f = (t, n) => {
			this.pipelineUtils.setPipeline(t, c), n.pipeline = c;
			let a = n.bindingGroups;
			for (let e = 0, n = o.length; e < n; e++) {
				let n = o[e], r = this.get(n);
				a[n.index] !== n.id && (t.setBindGroup(n.index, r.group), a[n.index] = n.id);
			}
			if (u === !0 && n.index !== l) {
				let e = this.get(l).buffer, r = l.array instanceof Uint16Array ? oS.Uint16 : oS.Uint32;
				t.setIndexBuffer(e, r), n.index = l;
			}
			let d = e.getVertexBuffers();
			for (let e = 0, r = d.length; e < r; e++) {
				let r = d[e];
				if (n.attributes[e] !== r) {
					let i = this.get(r).buffer;
					t.setVertexBuffer(e, i), n.attributes[e] = r;
				}
			}
			i.stencil === !0 && r.stencilWrite === !0 && s.currentStencilRef !== r.stencilRef && (t.setStencilReference(r.stencilRef), s.currentStencilRef = r.stencilRef);
		}, p = (r, i) => {
			if (f(r, i), n.isBatchedMesh === !0) {
				let e = n._multiDrawStarts, i = n._multiDrawCounts, a = n._multiDrawCount, o = n._multiDrawInstances;
				o !== null && xt("THREE.WebGPUBackend: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection.");
				for (let s = 0; s < a; s++) {
					let a = o ? o[s] : 1, c = a > 1 ? 0 : s;
					u === !0 ? r.drawIndexed(i[s], a, e[s] / l.array.BYTES_PER_ELEMENT, 0, c) : r.draw(i[s], a, e[s], c), t.update(n, i[s], a);
				}
			} else if (u === !0) {
				let { vertexCount: i, instanceCount: a, firstVertex: o } = d, s = e.getIndirect();
				if (s !== null) {
					let e = this.get(s).buffer;
					r.drawIndexedIndirect(e, 0);
				} else r.drawIndexed(i, a, o, 0, 0);
				t.update(n, i, a);
			} else {
				let { vertexCount: i, instanceCount: a, firstVertex: o } = d, s = e.getIndirect();
				if (s !== null) {
					let e = this.get(s).buffer;
					r.drawIndirect(e, 0);
				} else r.draw(i, a, o, 0);
				t.update(n, i, a);
			}
		};
		if (e.camera.isArrayCamera && e.camera.cameras.length > 0) {
			let t = this.get(e.camera), r = e.camera.cameras, a = e.getBindingGroup("cameraIndex");
			if (t.indexesGPU === void 0 || t.indexesGPU.length !== r.length) {
				let e = this.get(a), n = [], i = new Uint32Array([
					0,
					0,
					0,
					0
				]);
				for (let t = 0, a = r.length; t < a; t++) {
					i[0] = t;
					let r = this.bindingUtils.createBindGroupIndex(i, e.layout);
					n.push(r);
				}
				t.indexesGPU = n;
			}
			let o = this.renderer.getPixelRatio();
			for (let e = 0, c = r.length; e < c; e++) {
				let c = r[e];
				if (n.layers.test(c.layers)) {
					let n = c.viewport, r = s.currentPass, l = s.currentSets;
					if (s.bundleEncoders) {
						let t = s.bundleEncoders[e], n = s.bundleSets[e];
						r = t, l = n;
					}
					n && r.setViewport(Math.floor(n.x * o), Math.floor(n.y * o), Math.floor(n.width * o), Math.floor(n.height * o), i.viewportValue.minDepth, i.viewportValue.maxDepth), a && t.indexesGPU && (r.setBindGroup(a.index, t.indexesGPU[e]), l.bindingGroups[a.index] = a.id), p(r, l);
				}
			}
		} else if (s.currentPass) {
			if (s.occlusionQuerySet !== void 0) {
				let e = s.lastOcclusionObject;
				e !== n && (e !== null && e.occlusionTest === !0 && (s.currentPass.endOcclusionQuery(), s.occlusionQueryIndex++), n.occlusionTest === !0 && (s.currentPass.beginOcclusionQuery(s.occlusionQueryIndex), s.occlusionQueryObjects[s.occlusionQueryIndex] = n), s.lastOcclusionObject = n);
			}
			p(s.currentPass, s.currentSets);
		}
	}
	needsRenderUpdate(e) {
		let t = this.get(e), { object: n, material: r } = e, i = this.utils, a = i.getSampleCountRenderContext(e.context), o = i.getCurrentColorSpace(e.context), s = i.getCurrentColorFormat(e.context), c = i.getCurrentDepthStencilFormat(e.context), l = i.getPrimitiveTopology(n, r), u = !1;
		return (t.material !== r || t.materialVersion !== r.version || t.transparent !== r.transparent || t.blending !== r.blending || t.premultipliedAlpha !== r.premultipliedAlpha || t.blendSrc !== r.blendSrc || t.blendDst !== r.blendDst || t.blendEquation !== r.blendEquation || t.blendSrcAlpha !== r.blendSrcAlpha || t.blendDstAlpha !== r.blendDstAlpha || t.blendEquationAlpha !== r.blendEquationAlpha || t.colorWrite !== r.colorWrite || t.depthWrite !== r.depthWrite || t.depthTest !== r.depthTest || t.depthFunc !== r.depthFunc || t.stencilWrite !== r.stencilWrite || t.stencilFunc !== r.stencilFunc || t.stencilFail !== r.stencilFail || t.stencilZFail !== r.stencilZFail || t.stencilZPass !== r.stencilZPass || t.stencilFuncMask !== r.stencilFuncMask || t.stencilWriteMask !== r.stencilWriteMask || t.side !== r.side || t.alphaToCoverage !== r.alphaToCoverage || t.sampleCount !== a || t.colorSpace !== o || t.colorFormat !== s || t.depthStencilFormat !== c || t.primitiveTopology !== l || t.clippingContextCacheKey !== e.clippingContextCacheKey) && (t.material = r, t.materialVersion = r.version, t.transparent = r.transparent, t.blending = r.blending, t.premultipliedAlpha = r.premultipliedAlpha, t.blendSrc = r.blendSrc, t.blendDst = r.blendDst, t.blendEquation = r.blendEquation, t.blendSrcAlpha = r.blendSrcAlpha, t.blendDstAlpha = r.blendDstAlpha, t.blendEquationAlpha = r.blendEquationAlpha, t.colorWrite = r.colorWrite, t.depthWrite = r.depthWrite, t.depthTest = r.depthTest, t.depthFunc = r.depthFunc, t.stencilWrite = r.stencilWrite, t.stencilFunc = r.stencilFunc, t.stencilFail = r.stencilFail, t.stencilZFail = r.stencilZFail, t.stencilZPass = r.stencilZPass, t.stencilFuncMask = r.stencilFuncMask, t.stencilWriteMask = r.stencilWriteMask, t.side = r.side, t.alphaToCoverage = r.alphaToCoverage, t.sampleCount = a, t.colorSpace = o, t.colorFormat = s, t.depthStencilFormat = c, t.primitiveTopology = l, t.clippingContextCacheKey = e.clippingContextCacheKey, u = !0), u;
	}
	getRenderCacheKey(e) {
		let { object: t, material: n } = e, r = this.utils, i = e.context, a = t.isMesh && t.matrixWorld.determinant() < 0;
		return [
			n.transparent,
			n.blending,
			n.premultipliedAlpha,
			n.blendSrc,
			n.blendDst,
			n.blendEquation,
			n.blendSrcAlpha,
			n.blendDstAlpha,
			n.blendEquationAlpha,
			n.colorWrite,
			n.depthWrite,
			n.depthTest,
			n.depthFunc,
			n.stencilWrite,
			n.stencilFunc,
			n.stencilFail,
			n.stencilZFail,
			n.stencilZPass,
			n.stencilFuncMask,
			n.stencilWriteMask,
			n.side,
			a,
			r.getSampleCountRenderContext(i),
			r.getCurrentColorSpace(i),
			r.getCurrentColorFormat(i),
			r.getCurrentDepthStencilFormat(i),
			r.getPrimitiveTopology(t, n),
			e.getGeometryCacheKey(),
			e.clippingContextCacheKey
		].join();
	}
	createSampler(e) {
		this.textureUtils.createSampler(e);
	}
	destroySampler(e) {
		this.textureUtils.destroySampler(e);
	}
	createDefaultTexture(e) {
		this.textureUtils.createDefaultTexture(e);
	}
	createTexture(e, t) {
		this.textureUtils.createTexture(e, t);
	}
	updateTexture(e, t) {
		this.textureUtils.updateTexture(e, t);
	}
	generateMipmaps(e) {
		this.textureUtils.generateMipmaps(e);
	}
	destroyTexture(e) {
		this.textureUtils.destroyTexture(e);
	}
	async copyTextureToBuffer(e, t, n, r, i, a) {
		return this.textureUtils.copyTextureToBuffer(e, t, n, r, i, a);
	}
	initTimestampQuery(e, t, n) {
		if (!this.trackTimestamp) return;
		this.timestampQueryPool[e] || (this.timestampQueryPool[e] = new tC(this.device, e, 2048));
		let r = this.timestampQueryPool[e], i = r.allocateQueriesForContext(t);
		n.timestampWrites = {
			querySet: r.querySet,
			beginningOfPassWriteIndex: i,
			endOfPassWriteIndex: i + 1
		};
	}
	createNodeBuilder(e, t) {
		return new qS(e, t);
	}
	createProgram(e) {
		let t = this.get(e);
		t.module = {
			module: this.device.createShaderModule({
				code: e.code,
				label: e.stage + (e.name === "" ? "" : `_${e.name}`)
			}),
			entryPoint: "main"
		};
	}
	destroyProgram(e) {
		this.delete(e);
	}
	createRenderPipeline(e, t) {
		this.pipelineUtils.createRenderPipeline(e, t);
	}
	createComputePipeline(e, t) {
		this.pipelineUtils.createComputePipeline(e, t);
	}
	beginBundle(e) {
		let t = this.get(e);
		t._currentPass = t.currentPass, t._currentSets = t.currentSets, t.currentSets = {
			attributes: {},
			bindingGroups: [],
			pipeline: null,
			index: null
		}, t.currentPass = this.pipelineUtils.createBundleEncoder(e);
	}
	finishBundle(e, t) {
		let n = this.get(e), r = n.currentPass.finish();
		this.get(t).bundleGPU = r, n.currentSets = n._currentSets, n.currentPass = n._currentPass;
	}
	addBundle(e, t) {
		this.get(e).renderBundles.push(this.get(t).bundleGPU);
	}
	createBindings(e, t, n, r) {
		this.bindingUtils.createBindings(e, t, n, r);
	}
	updateBindings(e, t, n, r) {
		this.bindingUtils.createBindings(e, t, n, r);
	}
	updateBinding(e) {
		this.bindingUtils.updateBinding(e);
	}
	createIndexAttribute(e) {
		let t = GPUBufferUsage.INDEX | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
		(e.isStorageBufferAttribute || e.isStorageInstancedBufferAttribute) && (t |= GPUBufferUsage.STORAGE), this.attributeUtils.createAttribute(e, t);
	}
	createAttribute(e) {
		this.attributeUtils.createAttribute(e, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST);
	}
	createStorageAttribute(e) {
		this.attributeUtils.createAttribute(e, GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST);
	}
	createIndirectStorageAttribute(e) {
		this.attributeUtils.createAttribute(e, GPUBufferUsage.STORAGE | GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST);
	}
	updateAttribute(e) {
		this.attributeUtils.updateAttribute(e);
	}
	destroyAttribute(e) {
		this.attributeUtils.destroyAttribute(e);
	}
	updateSize() {
		this.colorBuffer = this.textureUtils.getColorBuffer(), this.defaultRenderPassdescriptor = null;
	}
	getMaxAnisotropy() {
		return 16;
	}
	hasFeature(e) {
		return this.device.features.has(e);
	}
	copyTextureToTexture(e, t, n = null, r = null, i = 0, a = 0) {
		let o = 0, s = 0, c = 0, l = 0, u = 0, d = 0, f = e.image.width, p = e.image.height, m = 1;
		n !== null && (n.isBox3 === !0 ? (l = n.min.x, u = n.min.y, d = n.min.z, f = n.max.x - n.min.x, p = n.max.y - n.min.y, m = n.max.z - n.min.z) : (l = n.min.x, u = n.min.y, f = n.max.x - n.min.x, p = n.max.y - n.min.y, m = 1)), r !== null && (o = r.x, s = r.y, c = r.z || 0);
		let h = this.device.createCommandEncoder({ label: "copyTextureToTexture_" + e.id + "_" + t.id }), g = this.get(e).texture, _ = this.get(t).texture;
		h.copyTextureToTexture({
			texture: g,
			mipLevel: i,
			origin: {
				x: l,
				y: u,
				z: d
			}
		}, {
			texture: _,
			mipLevel: a,
			origin: {
				x: o,
				y: s,
				z: c
			}
		}, [
			f,
			p,
			m
		]), this.device.queue.submit([h.finish()]), a === 0 && t.generateMipmaps && this.textureUtils.generateMipmaps(t);
	}
	copyFramebufferToTexture(e, t, n) {
		let r = this.get(t), i = null;
		i = t.renderTarget ? e.isDepthTexture ? this.get(t.depthTexture).texture : this.get(t.textures[0]).texture : e.isDepthTexture ? this.textureUtils.getDepthBuffer(t.depth, t.stencil) : this.context.getCurrentTexture();
		let a = this.get(e).texture;
		if (i.format !== a.format) {
			console.error("WebGPUBackend: copyFramebufferToTexture: Source and destination formats do not match.", i.format, a.format);
			return;
		}
		let o;
		if (r.currentPass ? (r.currentPass.end(), o = r.encoder) : o = this.device.createCommandEncoder({ label: "copyFramebufferToTexture_" + e.id }), o.copyTextureToTexture({
			texture: i,
			origin: [
				n.x,
				n.y,
				0
			]
		}, { texture: a }, [n.z, n.w]), r.currentPass) {
			let { descriptor: e } = r;
			for (let t = 0; t < e.colorAttachments.length; t++) e.colorAttachments[t].loadOp = Z.Load;
			if (t.depth && (e.depthStencilAttachment.depthLoadOp = Z.Load), t.stencil && (e.depthStencilAttachment.stencilLoadOp = Z.Load), r.currentPass = o.beginRenderPass(e), r.currentSets = {
				attributes: {},
				bindingGroups: [],
				pipeline: null,
				index: null
			}, t.viewport && this.updateViewport(t), t.scissor) {
				let { x: e, y: n, width: i, height: a } = t.scissorValue;
				r.currentPass.setScissorRect(e, n, i, a);
			}
		} else this.device.queue.submit([o.finish()]);
		e.generateMipmaps && this.textureUtils.generateMipmaps(e);
	}
}, rC = class extends _a {
	constructor(e, t, n, r, i, a) {
		super(e, t, n, r, i, a), this.iesMap = null;
	}
	copy(e, t) {
		return super.copy(e, t), this.iesMap = e.iesMap, this;
	}
}, iC = class extends _a {
	constructor(e, t, n, r, i, a) {
		super(e, t, n, r, i, a), this.aspect = null;
	}
	copy(e, t) {
		return super.copy(e, t), this.aspect = e.aspect, this;
	}
}, aC = class extends Rb {
	constructor() {
		super(), this.addMaterial(Bm, "MeshPhongMaterial"), this.addMaterial(Ig, "MeshStandardMaterial"), this.addMaterial(Rg, "MeshPhysicalMaterial"), this.addMaterial(Hg, "MeshToonMaterial"), this.addMaterial(Am, "MeshBasicMaterial"), this.addMaterial(Rm, "MeshLambertMaterial"), this.addMaterial(gm, "MeshNormalMaterial"), this.addMaterial(Gg, "MeshMatcapMaterial"), this.addMaterial(dm, "LineBasicMaterial"), this.addMaterial(pm, "LineDashedMaterial"), this.addMaterial(Zg, "PointsMaterial"), this.addMaterial(Jg, "SpriteMaterial"), this.addMaterial(t_, "ShadowMaterial"), this.addLight(Ty, Sa), this.addLight(lb, Ta), this.addLight(pb, Da), this.addLight(mb, _a), this.addLight(vb, Ea), this.addLight(yb, da), this.addLight(bb, ka), this.addLight(hb, rC), this.addLight(_b, iC), this.addToneMapping(sv, 1), this.addToneMapping(cv, 2), this.addToneMapping(lv, 3), this.addToneMapping(dv, 4), this.addToneMapping(hv, 6), this.addToneMapping(gv, 7);
	}
}, oC = class extends sx {
	constructor(e = {}) {
		let t;
		e.forceWebGL ? t = eS : (t = nC, e.getFallback = () => (console.warn("THREE.WebGPURenderer: WebGPU is not available, running under WebGL2 backend."), new eS(e)));
		let n = new t(e);
		super(n, e), this.library = new aC(), this.isWebGPURenderer = !0, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
	}
}, sC = 6569005, cC = 12687449, lC = 2244670, uC = new j(), dC = new zn(), fC = (e, t, n, r, i, a, o, s, c = 0) => ({
	type: e,
	color: t,
	x: n,
	y: r,
	z: i,
	w: a,
	h: o,
	d: s,
	turn: c
});
function pC(e, t) {
	return uC.set(e).multiplyScalar(t).getHex();
}
function mC(e) {
	let t = {
		box: new Hr(),
		ball: new Bi(.5, 20, 14),
		base: new Li(.45, .5, 1, 32),
		pawn: new Ri([
			[.46, 0],
			[.48, .04],
			[.46, .1],
			[.37, .12],
			[.37, .16],
			[.31, .2],
			[.23, .32],
			[.18, .52],
			[.2, .67],
			[.28, .71],
			[.28, .75],
			[.21, .8],
			[.12, .85],
			[0, .85]
		].map(([e, t]) => new D(e, t - .5)), 32)
	}, n = new Hi({
		roughness: .56,
		metalness: .18
	}), r = new sr(), i = /* @__PURE__ */ new Map();
	return {
		set(a) {
			for (let e of i.values()) e.count = 0;
			for (let o of a) {
				let a = i.get(o.type);
				if (!a || a.count === a.instanceMatrix.count) {
					let s = a?.count ?? 0, c = new xi(t[o.type] ?? t.ball, o.type === "flame" ? r : n, Math.max(32, s * 2));
					a && (c.instanceMatrix.array.set(a.instanceMatrix.array), c.setColorAt(0, uC), c.instanceColor.array.set(a.instanceColor.array), e.remove(a), a.dispose()), c.count = s, c.frustumCulled = !1, i.set(o.type, a = c), e.add(a);
				}
				dC.position.set(o.x, o.y, o.z), dC.rotation.y = o.turn, dC.scale.set(o.w, o.h, o.d), dC.updateMatrix(), a.setMatrixAt(a.count, dC.matrix), a.setColorAt(a.count++, uC.set(o.color));
			}
			for (let e of i.values()) e.visible = !!e.count, e.instanceMatrix.needsUpdate = !0, e.instanceColor && (e.instanceColor.needsUpdate = !0);
		},
		dispose() {
			for (let e of i.values()) e.dispose();
			for (let e of Object.values(t)) e.dispose();
			n.dispose(), r.dispose();
		}
	};
}
function hC(e, t, n) {
	let r = e.x2 - e.x1, i = e.y2 - e.y1, a = Math.hypot(r, i);
	if (!a) return [];
	if (!n) return [[0, 1]];
	let o = Math.max(1, Math.min(512, Math.ceil(a / t * 12))), s = i / a * t * .012, c = -r / a * t * .012, l = [], u = null;
	for (let t = 0; t <= o; t++) {
		let a = t / o, d = e.x1 + a * r, f = e.y1 + a * i;
		n(d + s, f + c) || n(d - s, f - c) ? u === null && (u = t) : u !== null && (t - 1 > u && l.push([u / o, (t - 1) / o]), u = null);
	}
	return u !== null && u < o && l.push([u / o, 1]), l;
}
function gC(e, t, n) {
	let { state: r, player: i, snapshot: a, visible: o, bounds: s } = e, c = [], l = Object.values(r.walls), u = s ? s.height * .8 : Infinity;
	for (let e of l) {
		let r = e.x2 - e.x1, s = e.y2 - e.y1, l = Math.hypot(r, s), d = -Math.atan2(s, r), f = Math.max(0, e.elevation ?? 0), p = (e.elevation ?? 0) + (e.wallHeight ?? 2.6);
		if (p <= f || !l) continue;
		let m = e.type === "door" && (!i || !e.secret), h = !m && e.blocks === "movement" && !e.passable, g = n && (Math.min(e.y1, e.y2) > u || Math.abs(s) > Math.abs(r)), _ = g ? Math.min(.23, p - f) : p - f, v = hC(e, t, i ? o : null);
		for (let [i, o] of v) {
			let u = (o - i) * l / t, p = (i + o) / 2, v = e.x1 + p * r, y = e.y1 + p * s, b = a?.level({
				x: v - s / l * 2,
				y: y + r / l * 2
			}), x = b === "bright" ? 1 : b === "dim" ? .66 : .32, S = (e, n, i, a, o, p, m = 0) => {
				if (o <= 0 || a <= 0) return;
				let h = n + a / 2 - u / 2;
				c.push(fC("box", pC(e, x), v / t + (h * r - m * s) / l, f + i + o / 2, y / t + (h * s + m * r) / l, a, o, p, d));
			};
			if (n && e.passable && !m) {
				S(cC, 0, _ - .018, u, .018, .028);
				for (let e of [0, u - .02]) S(sC, e, 0, .02, _, .028);
				continue;
			}
			if (m && e.open) {
				i === 0 && S(sC, 0, 0, .055, _, .14), o === 1 && S(sC, u - .055, 0, .055, _, .14);
				continue;
			}
			if (_ < .08) {
				S(cC, 0, 0, u, _, .09);
				continue;
			}
			if (h && !g) {
				let e = Math.min(.62, _ * .32);
				S(lC, 0, 0, u, e, .105), S(sC, 0, e - .05, u, .05, .14);
				let t = Math.max(1, Math.round(u / .36));
				for (let n = 0; n <= t; n++) S(cC, n * u / t - .012, e, .024, _ - e, .045);
				S(sC, 0, _ - .07, u, .07, .1), S(cC, 0, _ * .78, u, .028, .05);
				continue;
			}
			let C = Math.min(_ * .76, .82);
			S(m ? sC : lC, 0, 0, u, _, .105), S(3284761, 0, 0, u, .065, .145), S(sC, 0, .064, u, C - .064, .118), S(cC, 0, C, u, .018, .132);
			let ee = Math.max(1, Math.round(u / .54));
			for (let e = 0; e <= ee; e++) S(sC, e * u / ee - .017, .06, .034, C - .06, .139);
			if (S(3548190, -.012, _ - .066, u + .024, .066, .15), S(cC, 0, _ - .015, u, .016, .09), !g && !m && _ > 1.4) {
				for (let e = 0; e < ee; e++) {
					let t = u / ee;
					S(1454125, e * t + .024, C + .06, t - .048, _ - C - .21, .112), S(3429197, e * t + .038, C + .075, t - .076, _ - C - .24, .115);
				}
				S(6569005, 0, _ - .14, u, .075, .132);
			}
			if (m && !g) {
				for (let e = 0; e < 2; e++) {
					let t = e ? .42 : .055;
					S(3743512, .115, t * _, u - .23, (e ? .5 : .32) * _, .138), S(7357233, .142, t * _ + .028, u - .284, (e ? .5 : .32) * _ - .056, .144);
				}
				S(3482141, .026, .08, .05, _ - .12, .142), S(3482141, u - .076, .08, .05, _ - .12, .142), S(cC, u - .16, Math.min(1, _ * .5), .09, .035, .12, .08);
			}
		}
	}
	return c;
}
function _C(e, t, n) {
	for (let r of Object.values(e.state.tokens)) {
		let i = e.tokenAt(r.id);
		if (!i) continue;
		let a = i.x / t, o = (i.y + i.lift) / t;
		if (!e.visible(i.x, i.y + i.lift)) continue;
		let s = Math.max(0, r.elevation ?? 0), c = r.bodyHeight ?? 1.8, l = Math.min(i.radius / t * 1.15, c * .38), u = r.color ?? 4417414;
		n.push(fC("base", cC, a, s + .024 * c, o, l, .048 * c, l), fC("pawn", u, a, s + .46 * c, o, l, .84 * c, l), fC("base", cC, a, s + .66 * c, o, l * .58, .025 * c, l * .58), fC("ball", pC(u, 1.32), a, s + .86 * c, o, l * .66, .28 * c, l * .66));
	}
	for (let r of e.snapshot?.lights ?? []) {
		if (r.darkness || r.intensity <= 0 || !e.visible(r.x, r.y)) continue;
		let i = r.x / t, a = r.y / t, o = Math.max(.04, r.elevation ?? 0), s = uC.setRGB(...r.color).multiplyScalar(r.intensity).getHex();
		!e.player && r.key.startsWith("light:") && o > .09 && n.push(fC("base", cC, i, o / 2, a, .014, o, .014)), n.push(fC("base", cC, i, o - .025, a, .092, .045, .092), fC("flame", s, i, o + .045, a, .064, .106, .064));
	}
}
async function vC(e, t, n) {
	let r = new oC({
		canvas: e,
		antialias: !0,
		alpha: !0,
		forceWebGL: !navigator.gpu
	});
	try {
		await r.init();
	} catch (e) {
		throw r.dispose(), e;
	}
	r.setClearColor(0, 0), r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)), e.dataset.backend = r.backend.isWebGPUBackend ? "webgpu" : "webgl2";
	let i = new si(), a = new Ca(-1, 1, 1, -1, .01, 1e3), o = new Ta(16772564, 2.3);
	o.position.set(-3, 6, 4), i.add(o, new da(16774106, 5662595, 1.55));
	let s = mC(i), c = !1, l = null, u = !0, d = !0, f = [];
	function p(e) {
		if (!c) try {
			let { state: t, center: n, width: o, height: c, cosine: p, zoom: m, player: h, snapshot: g, fog: _ } = e, v = t.grid.size / t.grid.metersPerCell, y = v * m, b = d || l?.snapshot !== g || l?.state.walls !== t.walls || l?.state.grid !== t.grid || l?.player !== h || l?.fog !== _ || l?.bounds !== e.bounds;
			b && (f = gC(e, v, u));
			let x = f.slice();
			_C(e, v, x);
			let S = JSON.stringify(x.slice(f.length));
			if (!b && l?.dynamic === S && l.zoom === m && l.cx === n.x && l.cy === n.y && l.width === o && l.height === c && l.cosine === p) return;
			(l?.width !== o || l.height !== c) && r.setSize(o, c, !1), (b || l?.dynamic !== S) && s.set(x);
			let C = o / y, ee = c / y, te = Math.max(50, 2 * (C + ee));
			a.left = -C / 2, a.right = C / 2, a.top = ee / 2, a.bottom = -ee / 2, a.far = te * 3, a.position.set(n.x / v, te * p, n.y / v + te * Math.sqrt(1 - p * p)), a.lookAt(n.x / v, 0, n.y / v), a.updateProjectionMatrix(), r.render(i, a), l = {
				state: t,
				player: h,
				snapshot: g,
				fog: _,
				bounds: e.bounds,
				dynamic: S,
				zoom: m,
				width: o,
				height: c,
				cosine: p,
				cx: n.x,
				cy: n.y
			}, d = !1;
		} catch (e) {
			queueMicrotask(() => {
				c || n(e);
			});
		}
	}
	return {
		show(e, n) {
			u = n, d = !0, t.projectFloor(Math.cos(e * Math.PI / 180), p);
		},
		destroy() {
			c = !0, e.isConnected && t.projectFloor(1), s.dispose(), r.dispose(), e.remove();
		}
	};
}
export { vC as mount, hC as visibleSpans };
