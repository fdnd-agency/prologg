<script>
	/*
	 * Creative spike #361 — Liquid holographic surreal scroll-driven animation
	 *
	 * Eén fullscreen WebGL fragment shader (raymarching) tekent vloeibaar holografisch chroom.
	 * Scrollpositie (uP) stuurt de scènes:
	 *   blob → dubbele helix → halo met lichtstraal → gyroïde-tunnel waar je doorheen vliegt
	 * Scrollsnelheid (uVel) laat alles smelten / golven. Muis draait de camera.
	 * Resolutie past zich automatisch aan de framerate aan.
	 */

	let section;
	let stage;
	let canvas;
	let statements = [];
	let marquees = [];
	let chapter = $state(0);

	const chapters = ["01 / vloeibaar", "02 / fragmenten", "03 / één bewijs", "04 / ∞"];

	// [start, eind] van elke tekst in scrollprogressie
	const ranges = [
		[-0.2, 0.2],
		[0.28, 0.5],
		[0.6, 0.8],
		[0.86, 1.2]
	];

	const vert = `
		attribute vec2 a;
		void main(){ gl_Position = vec4(a, 0., 1.); }
	`;

	const frag = `
		precision highp float;
		uniform vec2 uRes;
		uniform float uTime, uP, uVel;
		uniform vec2 uMouse;

		#define PI 3.14159265
		#define TAU 6.2831853

		mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
		float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
		float seg(float a, float b){ return smoothstep(a, b, uP); }
		vec3 pal(float t){ return .55 + .45 * cos(TAU * (t + vec3(0., .33, .67))); }

		// --- scène 1: vloeibare metaball-blob
		float sdBlob(vec3 p){
			float d = length(p) - 1.;
			for(int i = 0; i < 5; i++){
				float fi = float(i);
				vec3 o = vec3(sin(uTime * .6 + fi * 1.7), cos(uTime * .45 + fi * 2.3), sin(uTime * .5 + fi * 1.1) * .6) * 1.35;
				d = smin(d, length(p - o) - .42, .7);
			}
			return d;
		}

		// --- scène 2: dubbele helix van parels
		float sdHelix(vec3 p){
			float bound = abs(p.y) - 2.8;
			p.xz *= rot(p.y * 1.3 + uP * 16. + uTime * .3);
			float sp = .3;
			float cy = sp * floor(p.y / sp + .5);
			vec3 q = vec3(p.x, p.y - cy, p.z);
			float beads = min(length(q - vec3(1.05, 0., 0.)), length(q + vec3(1.05, 0., 0.))) - .17;
			float strand = min(length(p.xz - vec2(1.05, 0.)), length(p.xz + vec2(1.05, 0.))) - .035;
			float rung = max(length(vec2(q.y, q.z)) - .025, abs(p.x) - 1.05);
			float d = smin(beads, strand, .12);
			d = min(d, rung);
			return max(d, bound);
		}

		// --- scène 3: halo, ring van parels die naar je toe kantelt
		float sdHalo(vec3 p){
			p.yz *= rot(seg(.55, .68) * PI * .5);
			p.xz *= rot(uP * 9. + uTime * .2);
			float r = length(p.xz);
			float a = atan(p.z, p.x);
			float s = TAU / 44.;
			float a1 = mod(a + s * .5, s) - s * .5;
			float beads = length(vec3(r * cos(a1) - 1.7, p.y, r * sin(a1))) - .17;
			float ring = length(vec2(r - 1.7, p.y)) - .05;
			float d = smin(beads, ring, .1);
			float s2 = TAU / 96.;
			float a2 = mod(a + s2 * .5, s2) - s2 * .5;
			d = min(d, length(vec3(r * cos(a2) - 2.65, p.y, r * sin(a2))) - .045);
			return d;
		}

		// --- scène 4: holografische gyroïde-bol, je vliegt erin
		float sdGyro(vec3 p){
			p.xy *= rot(uTime * .15);
			p.yz *= rot(uP * 5.);
			float sc = 3.;
			float g = abs(dot(sin(p * sc), cos(p.zxy * sc))) / sc - .035;
			return max(g * .75, length(p) - 2.3);
		}

		float map(vec3 p){
			float w = .05 + uVel * .3;
			p += sin(p.yzx * 2.4 + uTime * 1.6) * w;
			if(uP < .22) return sdBlob(p);
			if(uP < .32) return mix(sdBlob(p), sdHelix(p), seg(.22, .32));
			if(uP < .5)  return sdHelix(p);
			if(uP < .6)  return mix(sdHelix(p), sdHalo(p), seg(.5, .6));
			if(uP < .78) return sdHalo(p);
			if(uP < .86) return mix(sdHalo(p), sdGyro(p), seg(.78, .86));
			return sdGyro(p);
		}

		vec3 normal(vec3 p){
			vec2 e = vec2(.002, -.002);
			return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
		}

		vec3 bg(vec3 rd){
			vec3 c = mix(vec3(.015, .008, .04), vec3(.05, .02, .1), rd.y * .5 + .5);
			float bands = sin(rd.x * 3. + rd.y * 5. + uTime * .2 + uP * 6.) * .5 + .5;
			c += pal(rd.x * .5 + rd.y * .4 + uP * 1.5 + uTime * .03) * .1 * bands;
			return c;
		}

		float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

		void main(){
			vec2 fc = gl_FragCoord.xy;
			vec2 uv = (fc - .5 * uRes) / uRes.y;

			// vloeibare scherm-warp op scrollsnelheid
			uv.x += sin(uv.y * 10. + uTime * 4.) * uVel * .05;
			uv.y += sin(uv.x * 8. - uTime * 3.) * uVel * .025;

			float fly = seg(.86, 1.);
			vec3 ro = vec3(0., 0., 6.5 - fly * 3.);
			vec3 rd = normalize(vec3(uv, -1.5));
			float yaw = uMouse.x * .5 + sin(uTime * .2) * .1;
			float pitch = uMouse.y * .3;
			ro.yz *= rot(pitch); rd.yz *= rot(pitch);
			ro.xz *= rot(yaw); rd.xz *= rot(yaw);
			rd.xy *= rot(fly * uP * 3.);

			float t = 0., glow = 0., d = 1.;
			vec3 p;
			for(int i = 0; i < 72; i++){
				p = ro + rd * t;
				d = map(p);
				glow += exp(-d * 7.) * .018;
				if(d < .002 || t > 18.) break;
				t += d * .7;
			}

			vec3 col = bg(rd);
			if(d < .01){
				vec3 n = normal(p);
				float ndv = max(dot(n, -rd), 0.);
				vec3 r = reflect(rd, n);
				vec3 film = pal(ndv * 1.4 + r.y * .35 + uP * 2. + uTime * .05);
				film = mix(film, vec3(1., .6, .95), .15);
				float fres = pow(1. - ndv, 3.);
				float spec = pow(max(dot(r, normalize(vec3(.4, .8, .5))), 0.), 48.);
				col = film * (.3 + .7 * ndv) + pal(r.x * .7 + uTime * .1 + .3) * fres * 1.4 + spec * 1.6;
				col = mix(col, bg(r) * 3., .18);
				col = mix(col, bg(rd), 1. - exp(-.004 * t * t));
			}

			col += pal(uP * 3. + .6 + uv.y * .3) * vec3(1., .75, 1.) * min(glow, 1.2) * .55;

			// lichtstraal boven de halo
			float hw = seg(.58, .66) * (1. - seg(.8, .87));
			float beam = exp(-abs(uv.x) * 45.) * smoothstep(-.05, .6, uv.y);
			col += (vec3(.75, .9, 1.) * beam * 1.6 + vec3(.4, .5, 1.) * exp(-abs(uv.x) * 5.) * .18) * hw;

			// afwerking: tonemap, vignet, scanlines, korrel
			col = 1. - exp(-col * 1.5);
			col *= 1. - dot(uv, uv) * .35;
			col *= .93 + .07 * sin(gl_FragCoord.y * 2.2 + uTime * 8.);
			col += (hash(fc + fract(uTime)) - .5) * .05;
			gl_FragColor = vec4(col, 1.);
		}
	`;

	$effect(() => {
		const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "high-performance" });
		if (!gl) return;

		const compile = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
			return s;
		};
		const prog = gl.createProgram();
		gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
		gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
		gl.linkProgram(prog);
		gl.useProgram(prog);

		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(prog, "a");
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

		const u = Object.fromEntries(
			["uRes", "uTime", "uP", "uVel", "uMouse"].map((n) => [n, gl.getUniformLocation(prog, n)])
		);

		let scale = 0.6;
		const resize = () => {
			const w = Math.max(1, Math.round(stage.clientWidth * scale));
			const h = Math.max(1, Math.round(stage.clientHeight * scale));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
				gl.viewport(0, 0, w, h);
			}
		};
		resize();
		addEventListener("resize", resize);

		const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
		const onMove = (e) => {
			mouse.tx = (e.clientX / innerWidth) * 2 - 1;
			mouse.ty = (e.clientY / innerHeight) * 2 - 1;
		};
		addEventListener("pointermove", onMove, { passive: true });

		let visible = true;
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(section);

		let p = 0;
		let vel = 0;
		let lastY = scrollY;
		let last = performance.now();
		let frames = 0;
		let acc = 0;
		let raf;

		const smooth = (a, b, x) => {
			const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
			return t * t * (3 - 2 * t);
		};

		const loop = (now) => {
			raf = requestAnimationFrame(loop);
			const dt = now - last;
			last = now;
			if (!visible) return;

			// adaptieve resolutie: houd ~60fps vast
			acc += dt;
			if (++frames === 30) {
				const avg = acc / frames;
				if (avg > 21 && scale > 0.3) scale *= 0.85;
				else if (avg < 15 && scale < 0.8) scale *= 1.08;
				frames = 0;
				acc = 0;
				resize();
			}

			const rect = section.getBoundingClientRect();
			const target = Math.min(1, Math.max(0, -rect.top / (rect.height - innerHeight)));
			p += (target - p) * 0.09;
			const y = scrollY;
			vel += (Math.min(Math.abs(y - lastY) / 50, 1.6) - vel) * 0.08;
			lastY = y;
			mouse.x += (mouse.tx - mouse.x) * 0.05;
			mouse.y += (mouse.ty - mouse.y) * 0.05;

			gl.uniform2f(u.uRes, canvas.width, canvas.height);
			gl.uniform1f(u.uTime, now / 1000);
			gl.uniform1f(u.uP, p);
			gl.uniform1f(u.uVel, vel);
			gl.uniform2f(u.uMouse, mouse.x, -mouse.y);
			gl.drawArrays(gl.TRIANGLES, 0, 3);

			// DOM-lagen: alleen transform/opacity (goedkoop)
			stage.style.setProperty("--p", p.toFixed(4));
			stage.style.setProperty("--vel", vel.toFixed(3));
			ranges.forEach(([a, b], i) => {
				const el = statements[i];
				if (!el) return;
				const o = smooth(a, a + (b - a) * 0.25, p) * (1 - smooth(b - (b - a) * 0.25, b, p));
				const local = (p - a) / (b - a);
				el.style.opacity = o.toFixed(3);
				el.style.transform = `translate3d(0, ${((0.5 - local) * 30).toFixed(2)}vh, 0) scale(${(0.9 + o * 0.1 + vel * 0.15).toFixed(3)}) skewX(${(vel * -12).toFixed(2)}deg)`;
				el.style.visibility = o < 0.01 ? "hidden" : "visible";
			});
			const c = p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.84 ? 2 : 3;
			if (c !== chapter) chapter = c;
		};
		raf = requestAnimationFrame(loop);

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			removeEventListener("resize", resize);
			removeEventListener("pointermove", onMove);
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		};
	});
</script>

<section class="holo" bind:this={section}>
	<div class="stage" bind:this={stage}>
		<canvas bind:this={canvas}></canvas>

		<div class="marquee m1" bind:this={marquees[0]} aria-hidden="true">
			<span>VLOEIBAAR ✦ HOLOGRAFISCH ✦ BEWIJS ✦ VLOEIBAAR ✦ HOLOGRAFISCH ✦ BEWIJS ✦</span>
		</div>
		<div class="marquee m2" bind:this={marquees[1]} aria-hidden="true">
			<span>FOTO ✦ STEM ✦ TIJDSTIP ✦ LOCATIE ✦ LOONSTROOK ✦ GETUIGE ✦ FOTO ✦ STEM ✦ TIJDSTIP ✦</span>
		</div>

		<div class="statement s-intro" bind:this={statements[0]}>
			<p class="kicker">Creative spike — #361</p>
			<h1>Bewijs is<br />vloeibaar.</h1>
		</div>

		<div class="statement s-frag" bind:this={statements[1]}>
			<p>Een foto.</p>
			<p>Een stem.</p>
			<p>Een tijdstip.</p>
		</div>

		<div class="statement s-one" bind:this={statements[2]}>
			<h2>Eén<br />onbreekbaar<br />bewijs.</h2>
			<p class="caption">
				Prologg bundelt losse fragmenten tot één verzegeld, controleerbaar dossier — veilig en anoniem
				verzameld met een telefoon.
			</p>
		</div>

		<div class="statement s-end" bind:this={statements[3]}>
			<p class="brand">Prologg</p>
		</div>

		<p class="chapter">{chapters[chapter]}</p>
		<div class="progress"></div>
	</div>
</section>

<style>
	.holo {
		--holo-gradient: linear-gradient(100deg, #ff9de6, #b69cff, #7ef0ff, #e7ff9a, #ffc6f2, #9ad8ff, #ff9de6);
		position: relative;
		height: 700vh;
		background: #05030a;
		color: #fff;
	}

	.stage {
		--p: 0;
		--vel: 0;
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100dvh;
		overflow: hidden;
		contain: strict;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}

	/* ---------- Gigantische lopende woorden, inverteren het beeld eronder ---------- */
	.marquee {
		position: absolute;
		left: 0;
		white-space: nowrap;
		font-family: var(--font-heading, sans-serif);
		font-weight: 700;
		font-size: 17vw;
		line-height: 0.8;
		letter-spacing: -0.04em;
		color: #fff;
		mix-blend-mode: difference;
		pointer-events: none;
		will-change: transform;
	}
	.m1 {
		top: -2vw;
		transform: translate3d(calc(var(--p) * -320vw), 0, 0) skewX(calc(var(--vel) * -20deg));
	}
	.m2 {
		bottom: -3vw;
		font-size: 12vw;
		color: transparent;
		-webkit-text-stroke: 2px #fff;
		transform: translate3d(calc(-300vw + var(--p) * 300vw), 0, 0) skewX(calc(var(--vel) * 20deg));
	}

	/* ---------- Statements (opacity/transform via JS) ---------- */
	.statement {
		position: absolute;
		z-index: 2;
		opacity: 0;
		will-change: transform, opacity;
		pointer-events: none;
	}

	.s-intro {
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 1rem;
		text-align: center;
		mix-blend-mode: difference;
	}

	.kicker,
	.chapter {
		font-family: var(--font-mono, monospace);
		font-size: 0.8rem;
		letter-spacing: 0.25em;
		text-transform: uppercase;
	}

	.s-intro h1 {
		font-family: var(--font-heading, sans-serif);
		font-size: clamp(3.5rem, 15vmin, 11rem);
		font-weight: 700;
		line-height: 0.85;
		letter-spacing: -0.05em;
	}

	.s-frag {
		left: max(1rem, 6vw);
		top: 22%;
		mix-blend-mode: difference;
	}

	.s-frag p {
		font-family: var(--font-heading, sans-serif);
		font-size: clamp(2.5rem, 11vmin, 8rem);
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.04em;
	}
	.s-frag p:nth-child(2) {
		padding-left: 10vw;
	}
	.s-frag p:nth-child(3) {
		padding-left: 20vw;
	}

	.s-one {
		inset: 0;
	}

	.s-one h2 {
		position: absolute;
		left: max(1rem, 5vw);
		top: 50%;
		translate: 0 -50%;
		font-family: var(--font-mono, monospace);
		font-size: clamp(2rem, 7.5vmin, 5.5rem);
		font-weight: 700;
		line-height: 0.95;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		text-shadow:
			0 0 1.5rem rgb(126 200 255 / 0.7),
			0 0 4rem rgb(150 120 255 / 0.5);
	}

	.caption {
		position: absolute;
		right: max(1rem, 5vw);
		bottom: 14vh;
		max-width: 28ch;
		font-size: 0.85rem;
		line-height: 1.45;
	}

	.s-end {
		inset: 0;
		display: grid;
		place-content: center;
	}

	.brand {
		font-family: var(--font-heading, sans-serif);
		font-size: clamp(4rem, 22vmin, 15rem);
		font-weight: 700;
		letter-spacing: -0.05em;
		line-height: 1;
		background: var(--holo-gradient);
		background-size: 300% 100%;
		background-position: calc(var(--p) * 600%) 0;
		background-clip: text;
		color: transparent;
	}

	.chapter {
		position: absolute;
		z-index: 3;
		left: 50%;
		bottom: 1.5rem;
		translate: -50% 0;
		mix-blend-mode: difference;
	}

	.progress {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		height: 3px;
		background: var(--holo-gradient);
		transform-origin: left;
		transform: scaleX(var(--p));
	}

	@media (max-width: 40rem) {
		.s-one h2 {
			top: 30%;
		}
	}
</style>
