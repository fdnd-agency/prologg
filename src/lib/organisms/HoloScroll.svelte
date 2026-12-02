<script>
	/*
	 * Creative spike #361 — Liquid holographic surreal scroll-driven animation (GSAP)
	 *
	 * Eén fullscreen WebGL fragment shader (raymarching, zie $lib/holo-shaders.js) tekent vloeibaar
	 * holografisch chroom. Eén GSAP ScrollTrigger-timeline (scrub) stuurt alles aan:
	 *   blob → dubbele helix → halo met lichtstraal → gyroïde-tunnel waar je doorheen vliegt
	 * plus de statements, marquees en voortgangsbalk.
	 * ScrollTrigger.getVelocity() laat alles smelten / golven. Muis draait de camera (gsap.quickTo).
	 * gsap.ticker tekent de frames; resolutie past zich automatisch aan de framerate aan.
	 */
	import { gsap } from "gsap";
	import { ScrollTrigger } from "gsap/ScrollTrigger";
	import { vertexShader, fragmentShader } from "$lib/holo-shaders.js";

	let section;
	let stage;
	let canvas;
	let statements = [];
	let marquees = [];
	let chapter = $state(0);

	const chapters = ["01 / vloeibaar", "02 / fragmenten", "03 / één bewijs", "04 / ∞"];
	const chapterStarts = [0, 0.25, 0.55, 0.84];

	// [start, eind] van elke tekst in scrollprogressie
	const ranges = [
		[-0.2, 0.2],
		[0.28, 0.5],
		[0.6, 0.8],
		[0.86, 1.2]
	];

	// Statement: fade + schaal in/uit aan de randen van zijn bereik, parallax over het hele bereik
	function addStatement(tl, el, [a, b]) {
		const len = b - a;
		const fade = len * 0.25;
		const from = Math.max(0, a);
		const to = Math.min(1, b);
		const yAt = (p) => `${((0.5 - (p - a) / len) * 30).toFixed(2)}vh`;

		tl.fromTo(el, { y: yAt(from) }, { y: yAt(to), duration: to - from }, from);
		if (a >= 0) tl.fromTo(el, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: fade }, a);
		else gsap.set(el, { autoAlpha: 1 });
		if (b <= 1) tl.to(el, { autoAlpha: 0, scale: 0.9, duration: fade }, b - fade);
	}

	$effect(() => {
		gsap.registerPlugin(ScrollTrigger);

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
		gl.attachShader(prog, compile(gl.VERTEX_SHADER, vertexShader));
		gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragmentShader));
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

		const mouse = { x: 0, y: 0 };
		const mouseX = gsap.quickTo(mouse, "x", { duration: 1.2, ease: "power3" });
		const mouseY = gsap.quickTo(mouse, "y", { duration: 1.2, ease: "power3" });
		const onMove = (e) => {
			mouseX((e.clientX / innerWidth) * 2 - 1);
			mouseY((e.clientY / innerHeight) * 2 - 1);
		};
		addEventListener("pointermove", onMove, { passive: true });

		const state = { p: 0, vel: 0 };
		let visible = false;

		const ctx = gsap.context(() => {
			const tl = gsap.timeline({
				defaults: { ease: "none" },
				scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 1 }
			});

			tl.to(
				state,
				{
					p: 1,
					duration: 1,
					onUpdate: () => {
						stage.style.setProperty("--p", state.p.toFixed(4));
						chapter = chapterStarts.findLastIndex((s) => state.p >= s);
					}
				},
				0
			)
				.fromTo(marquees[0], { x: 0 }, { x: "-320vw", duration: 1 }, 0)
				.fromTo(marquees[1], { x: "-300vw" }, { x: 0, duration: 1 }, 0);
			statements.forEach((el, i) => addStatement(tl, el, ranges[i]));

			// Alleen tekenen als de section in beeld is
			ScrollTrigger.create({
				trigger: section,
				start: "top bottom",
				end: "bottom top",
				onToggle: (self) => (visible = self.isActive)
			});

			const skewStatements = gsap.quickSetter(statements, "skewX", "deg");
			const skewM1 = gsap.quickSetter(marquees[0], "skewX", "deg");
			const skewM2 = gsap.quickSetter(marquees[1], "skewX", "deg");

			let frames = 0;
			let acc = 0;
			const render = (time, dt) => {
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

				const target = Math.min(Math.abs(tl.scrollTrigger.getVelocity()) / 3000, 1.6);
				state.vel += (target - state.vel) * 0.08;
				skewStatements(state.vel * -12);
				skewM1(state.vel * -20);
				skewM2(state.vel * 20);

				gl.uniform2f(u.uRes, canvas.width, canvas.height);
				gl.uniform1f(u.uTime, time);
				gl.uniform1f(u.uP, state.p);
				gl.uniform1f(u.uVel, state.vel);
				gl.uniform2f(u.uMouse, mouse.x, -mouse.y);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			};
			gsap.ticker.add(render);
			return () => gsap.ticker.remove(render);
		}, section);

		return () => {
			ctx.revert();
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
	}
	.m2 {
		bottom: -3vw;
		font-size: 12vw;
		color: transparent;
		-webkit-text-stroke: 2px #fff;
	}

	/* ---------- Statements (opacity/transform via GSAP) ---------- */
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
