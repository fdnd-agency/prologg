<script>
	/*
	 * =====================================================================
	 * Creative spike #361 — Vloeibare holografische scroll-animatie
	 * =====================================================================
	 *
	 * WAT ZIE JE?
	 * Als je naar beneden scrolt, zie je een 3D-vorm van glimmend, holografisch
	 * chroom die verandert:
	 *   1. vloeibare blob  →  2. dubbele helix (DNA)  →  3. halo met lichtstraal
	 *   →  4. sponsachtige bol (gyroïde) waar je met de camera in vliegt
	 * Daaroverheen staan teksten, grote lopende woorden en een voortgangsbalk.
	 *
	 * HOE WERKT HET?
	 * - WebGL: een <canvas> waarop de videokaart een shader tekent
	 *   (de shader zelf staat in $lib/holo-shaders.js).
	 * - GSAP: een animatie-library. Wij gebruiken hem om de SCROLL om te zetten
	 *   in getallen voor de shader en de teksten.
	 * - ScrollTrigger: een plugin van GSAP die een animatie koppelt aan scrollen.
	 *
	 * WAAROM GSAP?
	 * Eerst deed ik alles met de hand (scrollY uitlezen, eigen animatieloop).
	 * Met GSAP is de code korter, loopt alles op één tijdlijn gelijk,
	 * beweegt het soepeler (scrub) en wordt alles netjes opgeruimd.
	 * =====================================================================
	 */

	// gsap = de animatie-library, ScrollTrigger = de scroll-plugin van GSAP
	import { gsap } from "gsap";
	import { ScrollTrigger } from "gsap/ScrollTrigger";
	// De shader-code (het tekenprogramma voor de videokaart)
	import { vertexShader, fragmentShader } from "$lib/holo-shaders.js";

	// Verwijzingen naar HTML-elementen (worden gevuld met bind:this in de HTML onderaan)
	let section; // de hele lange scroll-sectie (700vh hoog)
	let stage; // het scherm dat blijft "plakken" terwijl je scrolt (sticky)
	let canvas; // waar de shader op tekent
	let statements = []; // de 4 tekstblokken
	let marquees = []; // de 2 grote lopende woorden
	let chapter = $state(0); // welk hoofdstuk nu actief is ($state = Svelte werkt de HTML bij als dit verandert)

	// Hoofdstuknamen onderin beeld, en vanaf welk scrollpunt (0 t/m 1) ze beginnen
	const chapters = ["01 / vloeibaar", "02 / fragmenten", "03 / één bewijs", "04 / ∞"];
	const chapterStarts = [0, 0.25, 0.55, 0.84];

	// Wanneer elke tekst zichtbaar is: [begin, einde] in scrollpositie.
	// 0 = bovenaan, 1 = helemaal onderaan. Onder 0 of boven 1 betekent:
	// de tekst is al zichtbaar bij het begin, of blijft staan tot het einde.
	const ranges = [
		[-0.2, 0.2],
		[0.28, 0.5],
		[0.6, 0.8],
		[0.86, 1.2]
	];

	// Voegt de animatie van één tekstblok toe aan de GSAP-tijdlijn (tl):
	// - de tekst schuift langzaam omhoog terwijl je scrolt (parallax)
	// - aan het begin fadet hij in en groeit hij een beetje
	// - aan het einde fadet hij weer uit en krimpt hij
	// [a, b] = begin en einde (zie ranges hierboven)
	function addStatement(tl, el, [a, b]) {
		const len = b - a; // hoe lang de tekst in beeld is
		const fade = len * 0.25; // in- en uitfaden duurt elk een kwart daarvan
		const from = Math.max(0, a); // niet vóór 0 beginnen
		const to = Math.min(1, b); // niet na 1 eindigen
		// Rekent uit hoe hoog (in vh) de tekst staat op scrollpunt p
		const yAt = (p) => `${((0.5 - (p - a) / len) * 30).toFixed(2)}vh`;

		// Parallax: van de begin- naar de eindhoogte schuiven
		tl.fromTo(el, { y: yAt(from) }, { y: yAt(to), duration: to - from }, from);
		// Infaden (autoAlpha = opacity + visibility tegelijk)
		if (a >= 0) tl.fromTo(el, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: fade }, a);
		else gsap.set(el, { autoAlpha: 1 }); // eerste tekst is meteen zichtbaar
		// Uitfaden (de laatste tekst blijft staan)
		if (b <= 1) tl.to(el, { autoAlpha: 0, scale: 0.9, duration: fade }, b - fade);
	}

	// $effect draait als het component op de pagina staat (alleen in de browser).
	// De functie die we aan het einde teruggeven, ruimt alles op als je weggaat.
	$effect(() => {
		// ScrollTrigger aanmelden bij GSAP, anders werkt de plugin niet
		gsap.registerPlugin(ScrollTrigger);

		// ---------- WebGL opzetten ----------
		// WebGL = tekenen met de videokaart. Lukt dat niet, dan stoppen we.
		const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "high-performance" });
		if (!gl) return;

		// Zet shader-tekst om naar iets wat de videokaart snapt (compileren).
		// Gaat er iets mis, dan zie je de fout in de console.
		const compile = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
			return s;
		};
		// Beide shaders samenvoegen tot één programma en dat gaan gebruiken
		const prog = gl.createProgram();
		gl.attachShader(prog, compile(gl.VERTEX_SHADER, vertexShader));
		gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragmentShader));
		gl.linkProgram(prog);
		gl.useProgram(prog);

		// Eén grote driehoek die het hele scherm bedekt (bekende truc).
		// De shader tekent dan op elke pixel van het scherm.
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(prog, "a");
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

		// De "uniforms" opzoeken: dit zijn de waarden die we elk frame naar de shader sturen
		// (schermgrootte, tijd, scrollpositie, scrollsnelheid en muis)
		const u = Object.fromEntries(
			["uRes", "uTime", "uP", "uVel", "uMouse"].map((n) => [n, gl.getUniformLocation(prog, n)])
		);

		// ---------- Canvasgrootte ----------
		// We tekenen op 60% van de echte resolutie: dat ziet er bijna hetzelfde uit
		// maar is veel lichter voor de videokaart. Later past dit zich vanzelf aan.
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
		addEventListener("resize", resize); // opnieuw meten als het venster groter/kleiner wordt

		// ---------- Muis (GSAP quickTo) ----------
		// De muispositie gaat van -1 (links/boven) tot 1 (rechts/onder).
		// gsap.quickTo laat de waarde in 1,2 seconde soepel naar de nieuwe positie
		// glijden, zodat de camera rustig meedraait in plaats van te schokken.
		const mouse = { x: 0, y: 0 };
		const mouseX = gsap.quickTo(mouse, "x", { duration: 1.2, ease: "power3" });
		const mouseY = gsap.quickTo(mouse, "y", { duration: 1.2, ease: "power3" });
		const onMove = (e) => {
			mouseX((e.clientX / innerWidth) * 2 - 1);
			mouseY((e.clientY / innerHeight) * 2 - 1);
		};
		addEventListener("pointermove", onMove, { passive: true });

		// p = hoe ver je gescrold hebt (0 t/m 1), vel = hoe snel je scrollt
		const state = { p: 0, vel: 0 };
		let visible = false; // staat de sectie in beeld? Zo niet, dan tekenen we niets

		// gsap.context verzamelt alle GSAP-animaties hierbinnen,
		// zodat we ze aan het einde in één keer kunnen opruimen (ctx.revert()).
		const ctx = gsap.context(() => {
			// ---------- De GSAP-tijdlijn, gekoppeld aan scrollen ----------
			// Normaal speelt een tijdlijn af in seconden. Met scrollTrigger + scrub
			// speelt hij af terwijl je scrolt:
			// - start "top top": begint als de bovenkant van de sectie bovenaan het scherm is
			// - end "bottom bottom": eindigt als de onderkant van de sectie onderaan het scherm is
			// - scrub: 1 → de animatie loopt 1 seconde soepel achter je scroll aan
			// - ease "none" → gelijkmatig, zodat de scroll 1-op-1 klopt
			// De tijdlijn duurt "1", dus tijd 0 = begin en 1 = einde van het scrollen.
			const tl = gsap.timeline({
				defaults: { ease: "none" },
				scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 1 }
			});

			// state.p gaat van 0 naar 1 terwijl je scrolt. Deze waarde gaat naar de
			// shader (uP) en bepaalt welke 3D-vorm je ziet.
			tl.to(
				state,
				{
					p: 1,
					duration: 1,
					// Elke keer dat p verandert:
					onUpdate: () => {
						// zet p ook als CSS-variabele --p (voor de voortgangsbalk en het logo)
						stage.style.setProperty("--p", state.p.toFixed(4));
						// zoek het laatste hoofdstuk waarvan het begin al gepasseerd is
						chapter = chapterStarts.findLastIndex((s) => state.p >= s);
					}
				},
				0 // de "0" = begin op tijd 0 van de tijdlijn
			)
				// Bovenste groot woord schuift naar links
				.fromTo(marquees[0], { x: 0 }, { x: "-320vw", duration: 1 }, 0)
				// Onderste groot woord schuift naar rechts
				.fromTo(marquees[1], { x: "-300vw" }, { x: 0, duration: 1 }, 0);
			// Voeg de animatie van elk tekstblok toe aan dezelfde tijdlijn
			statements.forEach((el, i) => addStatement(tl, el, ranges[i]));

			// Een tweede ScrollTrigger die alleen bijhoudt of de sectie in beeld is.
			// Zo tekent de shader niets als je ergens anders op de pagina bent (scheelt stroom).
			ScrollTrigger.create({
				trigger: section,
				start: "top bottom",
				end: "bottom top",
				onToggle: (self) => (visible = self.isActive)
			});

			// gsap.quickSetter = een snelle manier om elke frame één waarde te zetten.
			// Hiermee trekken we de teksten schuin (skew) als je snel scrollt.
			const skewStatements = gsap.quickSetter(statements, "skewX", "deg");
			const skewM1 = gsap.quickSetter(marquees[0], "skewX", "deg");
			const skewM2 = gsap.quickSetter(marquees[1], "skewX", "deg");

			// ---------- Tekenen, elk frame ----------
			let frames = 0; // aantal frames geteld
			let acc = 0; // opgetelde tijd van die frames
			// time = tijd sinds start (seconden), dt = tijd sinds vorig frame (ms)
			const render = (time, dt) => {
				if (!visible) return; // niet in beeld → niets tekenen

				// Automatische kwaliteit: elke 30 frames kijken we hoe snel het gaat.
				// Te traag (onder ~48 fps)? Dan lagere resolutie.
				// Ruim snel genoeg (boven ~66 fps)? Dan iets scherper.
				acc += dt;
				if (++frames === 30) {
					const avg = acc / frames;
					if (avg > 21 && scale > 0.3) scale *= 0.85;
					else if (avg < 15 && scale < 0.8) scale *= 1.08;
					frames = 0;
					acc = 0;
					resize();
				}

				// Scrollsnelheid van ScrollTrigger (pixels per seconde), omgezet naar 0 t/m 1,6.
				// We laten vel langzaam naar die waarde toe bewegen (8% per frame),
				// zodat het "smelten" soepel opkomt en weer wegzakt.
				const target = Math.min(Math.abs(tl.scrollTrigger.getVelocity()) / 3000, 1.6);
				state.vel += (target - state.vel) * 0.08;
				// Hoe sneller je scrollt, hoe schever de teksten (lopende woorden in tegengestelde richting)
				skewStatements(state.vel * -12);
				skewM1(state.vel * -20);
				skewM2(state.vel * 20);

				// Alle waarden naar de shader sturen...
				gl.uniform2f(u.uRes, canvas.width, canvas.height); // canvasgrootte
				gl.uniform1f(u.uTime, time); // tijd
				gl.uniform1f(u.uP, state.p); // scrollpositie (van GSAP)
				gl.uniform1f(u.uVel, state.vel); // scrollsnelheid
				gl.uniform2f(u.uMouse, mouse.x, -mouse.y); // muis
				// ...en tekenen (de 3 punten van onze schermvullende driehoek)
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			};
			// gsap.ticker roept render() elk frame aan (net als requestAnimationFrame),
			// in hetzelfde ritme als alle andere GSAP-animaties.
			gsap.ticker.add(render);
			return () => gsap.ticker.remove(render); // stoppen bij opruimen
		}, section);

		// ---------- Opruimen ----------
		// Dit draait als je de pagina verlaat: alle animaties, ScrollTriggers,
		// event listeners en de WebGL-verbinding worden weggehaald.
		return () => {
			ctx.revert();
			removeEventListener("resize", resize);
			removeEventListener("pointermove", onMove);
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		};
	});
</script>

<!-- De lange sectie (700vh) waar je doorheen scrolt -->
<section class="holo" bind:this={section}>
	<!-- Het "podium": blijft vastgeplakt in beeld terwijl je door de sectie scrolt -->
	<div class="stage" bind:this={stage}>
		<!-- Hier tekent de shader het 3D-chroom op -->
		<canvas bind:this={canvas}></canvas>

		<!-- Twee grote lopende woorden (aria-hidden: puur decoratie, schermlezers slaan het over) -->
		<div class="marquee m1" bind:this={marquees[0]} aria-hidden="true">
			<span>VLOEIBAAR ✦ HOLOGRAFISCH ✦ BEWIJS ✦ VLOEIBAAR ✦ HOLOGRAFISCH ✦ BEWIJS ✦</span>
		</div>
		<div class="marquee m2" bind:this={marquees[1]} aria-hidden="true">
			<span>FOTO ✦ STEM ✦ TIJDSTIP ✦ LOCATIE ✦ LOONSTROOK ✦ GETUIGE ✦ FOTO ✦ STEM ✦ TIJDSTIP ✦</span>
		</div>

		<!-- Tekst 1: intro, zichtbaar bij de blob -->
		<div class="statement s-intro" bind:this={statements[0]}>
			<p class="kicker">Creative spike — #361</p>
			<h1>Bewijs is<br />vloeibaar.</h1>
		</div>

		<!-- Tekst 2: losse fragmenten, zichtbaar bij de helix -->
		<div class="statement s-frag" bind:this={statements[1]}>
			<p>Een foto.</p>
			<p>Een stem.</p>
			<p>Een tijdstip.</p>
		</div>

		<!-- Tekst 3: één bewijs, zichtbaar bij de halo met lichtstraal -->
		<div class="statement s-one" bind:this={statements[2]}>
			<h2>Eén<br />onbreekbaar<br />bewijs.</h2>
			<p class="caption">
				Prologg bundelt losse fragmenten tot één verzegeld, controleerbaar dossier — veilig en anoniem
				verzameld met een telefoon.
			</p>
		</div>

		<!-- Tekst 4: het logo aan het einde, in de gyroïde -->
		<div class="statement s-end" bind:this={statements[3]}>
			<p class="brand">Prologg</p>
		</div>

		<!-- Hoofdstuknaam onderin, verandert mee tijdens het scrollen -->
		<p class="chapter">{chapters[chapter]}</p>
		<!-- Voortgangsbalk onderaan, groeit mee met de CSS-variabele --p -->
		<div class="progress"></div>
	</div>
</section>

<style>
	/* De hele sectie: 7 schermen hoog, zodat je lang kunt scrollen */
	.holo {
		/* Regenboogverloop voor het holografische effect (logo + voortgangsbalk) */
		--holo-gradient: linear-gradient(100deg, #ff9de6, #b69cff, #7ef0ff, #e7ff9a, #ffc6f2, #9ad8ff, #ff9de6);
		position: relative;
		height: 700vh;
		background: #05030a; /* bijna zwart, paarse ondertoon */
		color: #fff;
	}

	/* Het podium: sticky = blijft bovenaan "plakken" terwijl de sectie eronder doorscrolt */
	.stage {
		--p: 0; /* scrollpositie 0 t/m 1, wordt door GSAP bijgewerkt */
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100dvh; /* dvh = klopt ook op mobiel met de adresbalk */
		overflow: hidden;
		contain: strict; /* vertelt de browser dat hier niks buiten valt: sneller tekenen */
	}

	/* Canvas vult het hele podium */
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}

	/* ---------- Gigantische lopende woorden ----------
	   mix-blend-mode: difference = de tekst keert de kleuren eronder om
	   (wit op donker wordt licht, wit op licht wordt donker).
	   De beweging (x en skew) komt van GSAP. */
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
	/* Onderste woord: alleen een witte rand (outline), geen vulling */
	.m2 {
		bottom: -3vw;
		font-size: 12vw;
		color: transparent;
		-webkit-text-stroke: 2px #fff;
	}

	/* ---------- Tekstblokken ----------
	   Beginnen onzichtbaar (opacity: 0). GSAP fadet ze in en uit
	   en schuift ze omhoog tijdens het scrollen. */
	.statement {
		position: absolute;
		z-index: 2;
		opacity: 0;
		will-change: transform, opacity; /* hint voor de browser: dit gaat bewegen */
		pointer-events: none; /* klikken gaat er dwars doorheen */
	}

	/* Tekst 1: in het midden van het scherm */
	.s-intro {
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 1rem;
		text-align: center;
		mix-blend-mode: difference;
	}

	/* Kleine labels in monospace-letter (bovenkopje + hoofdstuknaam) */
	.kicker,
	.chapter {
		font-family: var(--font-mono, monospace);
		font-size: 0.8rem;
		letter-spacing: 0.25em;
		text-transform: uppercase;
	}

	/* clamp(min, voorkeur, max): lettergrootte schaalt mee met het scherm, binnen grenzen */
	.s-intro h1 {
		font-family: var(--font-heading, sans-serif);
		font-size: clamp(3.5rem, 15vmin, 11rem);
		font-weight: 700;
		line-height: 0.85;
		letter-spacing: -0.05em;
	}

	/* Tekst 2: linksboven, de 3 regels springen trapsgewijs in */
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

	/* Tekst 3: titel links met blauw/paarse gloed, klein tekstje rechtsonder */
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

	/* Tekst 4: logo in het midden */
	.s-end {
		inset: 0;
		display: grid;
		place-content: center;
	}

	/* Holografisch logo: het regenboogverloop zit IN de letters (background-clip: text)
	   en schuift mee met de scroll via --p */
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

	/* Hoofdstuknaam: onderin gecentreerd */
	.chapter {
		position: absolute;
		z-index: 3;
		left: 50%;
		bottom: 1.5rem;
		translate: -50% 0;
		mix-blend-mode: difference;
	}

	/* Voortgangsbalk: scaleX(0) = leeg, scaleX(1) = vol. Groeit vanaf links mee met --p */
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

	/* Op kleine schermen (mobiel) de titel van tekst 3 hoger zetten, zodat hij niet over het tekstje valt */
	@media (max-width: 40rem) {
		.s-one h2 {
			top: 30%;
		}
	}
</style>
