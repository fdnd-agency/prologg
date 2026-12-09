<script>
	import { onMount } from "svelte";
	import fullLogo from "$lib/assets/full-logo.svg";
	import Button from "$lib/atoms/Button.svelte";
	import fullLogoWhite from "$lib/assets/full-logo-white.svg";
	import ruinsAvif from "$lib/assets/wasteland-ruins.avif";
	import ruinsPng from "$lib/assets/wasteland-ruins.png";
	import { lang } from "$lib/lang.svelte.js";

	let {
		button,
		links = [],
		title,
		descriptionFirst,
		descriptionSecond,
	} = $props();

	// Progressive enhancement: the sound button only shows when JS runs
	let footer;
	let sound;
	let hollow;
	let hasJs = $state(false);
	let soundOn = $state(false);
	let wasteland = $state(false);

	// One audio file, two parts. We seek (currentTime) to the part we need.
	const ambientEnd = 8; // 0 - 8s: air raid siren, wind, rumble, explosions
	const repairStart = 9; // 9 - 10.2s: neon tube flickers back on (link repaired)
	const repairEnd = 10.2;

	const soundLabel = $derived(lang.current === "nl" ? "Geluid" : "Sound");
	const wastelandLabel = $derived(
		lang.current === "nl"
			? wasteland ? "Herstel de wereld" : "Start de apocalyps"
			: wasteland ? "Restore the world" : "Start the apocalypse",
	);
	const soundState = $derived(
		lang.current === "nl" ? (soundOn ? "aan" : "uit") : soundOn ? "on" : "off",
	);

	onMount(() => {
		hasJs = true;
		footer.addEventListener("pointerover", playRepair);
		footer.addEventListener("focusin", playRepair);

		return () => {
			sound?.pause();
			hollow?.close();
		};
	});

	// The footer starts intact; this button lets the world end (and restores it)
	function toggleWasteland() {
		wasteland = !wasteland;
		if (!wasteland && soundOn) toggleSound();
	}

	function toggleSound() {
		soundOn = !soundOn;

		if (!sound) {
			sound = new Audio("/sounds/wasteland.wav");
			sound.loop = true;
			sound.addEventListener("timeupdate", loopAmbient);
		}

		hollow ??= createHollow();

		if (soundOn) {
			sound.play();
			hollow.resume();
		} else {
			sound.pause();
			hollow.suspend();
		}
	}

	// Hollow wind: noise through a narrow, sweeping filter, over a low beating drone
	function createHollow() {
		const context = new AudioContext();
		const volume = new GainNode(context, { gain: 0 });
		volume.gain.linearRampToValueAtTime(0.6, context.currentTime + 3);
		volume.connect(context.destination);

		const buffer = new AudioBuffer({ length: context.sampleRate * 2, sampleRate: context.sampleRate });
		const samples = buffer.getChannelData(0);
		for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
		const noise = new AudioBufferSourceNode(context, { buffer, loop: true });

		const howl = new BiquadFilterNode(context, { type: "bandpass", frequency: 450, Q: 14 });
		const sweep = new OscillatorNode(context, { frequency: 0.07 });
		const sweepDepth = new GainNode(context, { gain: 300 });
		const windVolume = new GainNode(context, { gain: 3 });
		sweep.connect(sweepDepth).connect(howl.frequency);
		noise.connect(howl).connect(windVolume).connect(volume);

		const muffle = new BiquadFilterNode(context, { type: "lowpass", frequency: 180 });
		const droneVolume = new GainNode(context, { gain: 0.25 });
		muffle.connect(droneVolume).connect(volume);

		const drones = [55, 55.7, 82.4].map(
			(frequency) => new OscillatorNode(context, { type: "triangle", frequency }),
		);
		drones.forEach((drone) => drone.connect(muffle));

		[noise, sweep, ...drones].forEach((source) => source.start());
		return context;
	}

	// After the ambient part or the repair part: seek back to the start
	function loopAmbient() {
		const time = sound.currentTime;
		const inSilence = time >= ambientEnd && time < repairStart;

		if (inSilence || time >= repairEnd) sound.currentTime = 0;
	}

	// Hover or focus on a link: seek to the repair sound
	function playRepair(event) {
		const link = event.target.closest("a");
		if (!soundOn || !link || link.contains(event.relatedTarget)) return;

		sound.currentTime = repairStart;
	}
</script>

<footer class="site-footer" data-wasteland={wasteland} bind:this={footer}>
	<picture class="ruins">
		<source srcset={ruinsAvif} type="image/avif" />
		<img src={ruinsPng} alt="" width="571" height="228" loading="lazy" />
	</picture>

	<div class="footer-inner">
		<div class="footer-brand">
			<a href="/" class="footer-logo">
				<picture>
					<source
						srcset={fullLogoWhite}
						media="(prefers-color-scheme: dark)"
					/>

					<img
						src={fullLogo}
						alt="Prologg logo"
						class="footer-logo"
						width="100"
						height="70"
						fetchpriority="low"
						loading="lazy"
					/>
				</picture>
			</a>

			<h2 class="brand-title">{title}</h2>

			<p class="brand-description">
				<span>{descriptionFirst}</span>
				<span>{descriptionSecond}</span>
			</p>
		</div>

		<nav class="footer-navigation">
			<h2 class="footer-heading">Navigatie</h2>

			<ul>
				{#each links as { content, href } (href)}
					<li>
						<a {href} class="footer-link">{content}</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="footer-contact">
			<h2 class="footer-heading">Contact</h2>

			<address>
				<a href="mailto:frank.kloos@fonetic.studio" class="footer-link">
					frank.kloos@fonetic.studio
				</a>
			</address>

			<div class="footer-demo">
				<Button
					href="mailto:frank.kloos@fonetic.studio"
					classes="nav"
					content={button}
				/>
			</div>
		</div>
	</div>

	<div class="footer-bottom">
		<p>&copy; Prologg for Legal</p>

		<div class="footer-controls">
			<button
				type="button"
				class="wasteland-toggle"
				hidden={!hasJs}
				aria-pressed={wasteland}
				onclick={toggleWasteland}
			>
				<span aria-hidden="true">☢</span>
				{wastelandLabel}
			</button>

			<button
				type="button"
				hidden={!hasJs || !wasteland}
				aria-pressed={soundOn}
				onclick={toggleSound}
			>
				{soundLabel}: {soundState}
			</button>
		</div>
	</div>
</footer>

<style>
	.site-footer {
		/* The footer is always dark, so text keeps contrast in both states */
		--color-text-primary: var(--white);
		--text-color-accent: var(--color-blue-lightest);
		--text-color-secondary: var(--color-navy-darkest);
		--color-background-button: var(--color-green-light);
		--color-rust: hsl(18 80% 45%);
		--color-ember: hsl(28 100% 60%);
		--color-neon: var(--color-coral);
		--color-toxic: hsl(80 90% 55%);
		--color-on-accent: var(--color-navy-darkest);
		--ash: hsl(0 0% 6%);
		--ash-flake: hsl(0 0% 85% / 0.45);
		--fog-color: hsl(0 0% 75% / 0.2);
		--ruins-filter: invert(1);
		--ruins-opacity: 0.55;

		/* Same number of points, so the edge can animate from intact to torn */
		--intact-edge: polygon(
			0 0, 6% 0, 11% 0, 18% 0, 24% 0, 31% 0, 38% 0, 45% 0, 52% 0,
			60% 0, 67% 0, 74% 0, 81% 0, 88% 0, 94% 0, 100% 0, 100% 100%, 0 100%
		);
		--torn-edge: polygon(
			0 2.8rem, 6% 0.6rem, 11% 2.4rem, 18% 0.2rem, 24% 3rem, 31% 1rem,
			38% 2.6rem, 45% 0.3rem, 52% 2rem, 60% 0.1rem, 67% 3rem, 74% 0.8rem,
			81% 2.4rem, 88% 0.2rem, 94% 2.2rem, 100% 0.6rem, 100% 100%, 0 100%
		);

		position: relative;
		isolation: isolate;
		container-type: inline-size;
		/* Overlap the section above, so the torn edge shows that section and not the page */
		margin-top: -3rem;
		padding-top: 4.5rem;
		overflow: hidden;
		clip-path: var(--intact-edge);
		background: linear-gradient(var(--color-navy-darkest), var(--color-navy-dark));
		color: var(--color-text-primary);

		/* Wasteland layer: a burning edge over ash. Hidden until the end of the world */
		&::before {
			position: absolute;
			inset: 0;
			z-index: -1;
			background:
				linear-gradient(hsl(40 100% 65%), var(--color-ember) 0.6rem, hsl(10 90% 40% / 0.5) 2.5rem, transparent 6rem),
				var(--ash);
			content: "";
			opacity: 0;
		}

		/* Rising embers and ash. The layer is 180px taller than the footer and moves
		   with translate (no repaint per frame); every tile height divides 180px,
		   so the loop is seamless */
		&::after {
			position: absolute;
			inset: 0 0 -180px;
			background:
				radial-gradient(circle, var(--color-ember) 1.5px, transparent 3px) 55px 40px / 170px 180px,
				radial-gradient(circle, var(--ash-flake) 1.5px, transparent 2.5px) 0 0 / 110px 90px,
				radial-gradient(circle, var(--ash-flake) 1px, transparent 2px) 20px 10px / 70px 60px;
			content: "";
			opacity: 0;
			pointer-events: none;
		}
	}

	.ruins {
		position: absolute;
		inset: 0;
		opacity: 0;
		pointer-events: none;
		mask-image: linear-gradient(transparent 2rem, #000 7rem);

		img {
			width: calc(100% + 6rem);
			margin-inline-start: -1rem;
			max-width: none;
			height: 100%;
			object-fit: cover;
			object-position: center 40%;
			filter: var(--ruins-filter);
			opacity: var(--ruins-opacity);
		}

		&::before,
		&::after {
			position: absolute;
			inset: 0 -1200px 0 0;
			background:
				radial-gradient(ellipse 25% 40% at 25% 70%, var(--fog-color), transparent 70%),
				radial-gradient(ellipse 18% 30% at 55% 45%, var(--fog-color), transparent 70%),
				radial-gradient(ellipse 20% 45% at 80% 75%, var(--fog-color), transparent 70%),
				linear-gradient(transparent 50%, var(--fog-color));
			background-size: 1200px 100%;
			content: "";
		}

		&::after {
			background-position: 600px 20%;
			opacity: 0.8;
		}
	}

	/* ---------- The end of the world ---------- */
	.site-footer[data-wasteland="true"] {
		clip-path: var(--torn-edge);

		&::before,
		&::after,
		.ruins {
			opacity: 1;
		}

		.brand-title {
			color: var(--color-ember);
			text-shadow: 0 0 0.6rem color-mix(in srgb, var(--color-ember) 60%, transparent);
		}

		.footer-heading::before {
			content: "⚠ ";
			color: var(--color-ember);
		}

		.footer-logo img {
			filter: sepia(0.6) drop-shadow(0 0 0.4rem var(--color-ember));
		}

		/* Decayed links: crooked and broken neon */
		.footer-navigation li:nth-child(2) a:not(:hover, :focus-visible) {
			rotate: -4deg;
		}

		.footer-navigation li:nth-child(4) a:not(:hover, :focus-visible) {
			rotate: 3deg;
		}

		.footer-navigation li:nth-child(3n) a:not(:hover, :focus-visible) {
			opacity: 0.6;
		}

		/* Columns sag a little, but stay readable */
		.footer-inner > :nth-child(1) {
			rotate: -0.5deg;
		}

		.footer-inner > :nth-child(2) {
			rotate: -1.5deg;
			translate: 0 0.4rem;
		}

		.footer-inner > :nth-child(3) {
			rotate: 1deg;
			translate: 0 0.2rem;
		}

		.footer-bottom {
			/* Scanlines */
			background: repeating-linear-gradient(transparent 0 2px, hsl(0 0% 0% / 0.3) 2px 4px);
		}

		.footer-bottom p::after {
			content: " ▌";
			color: var(--color-neon);
		}

		@media (prefers-color-scheme: light) {
			--color-text-primary: var(--color-navy-darkest);
			--text-color-accent: var(--color-navy-dark);
			--color-on-accent: var(--white);
			--color-ember: hsl(18 85% 35%);
			--color-neon: hsl(350 70% 38%);
			--ash: hsl(0 0% 88%);
			--ash-flake: hsl(0 0% 25% / 0.35);
			--fog-color: hsl(0 0% 100% / 0.6);
			--ruins-filter: none;
			--ruins-opacity: 0.6;
		}
	}

	a {
		text-decoration: none;

		&:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: 6px;
			border-radius: 5px;
		}
	}

	.footer-inner,
	.footer-bottom {
		position: relative;
		z-index: 1;
		width: 100%;
		max-width: var(--max-width);
		margin-inline: auto;
	}

	.footer-inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.75rem;
		padding: 1.75rem 1.25rem 1.25rem;

		@container (width >= 700px) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 2rem;
			padding: 2.5rem 2rem 1.5rem;
		}

		@container (width >= 1080px) {
			grid-template-columns: minmax(0, 1.4fr) repeat(2, minmax(0, 1fr));
		}
	}

	.footer-logo {
		display: inline-flex;
		align-items: center;
		margin-bottom: 1rem;

		img {
			display: block;
			width: 110px;
			max-width: 100%;
			height: auto;
		}
	}

	.brand-title {
		margin-bottom: 0.35rem;
		font-family: var(--font-heading);
		font-size: 0.95rem;
		font-weight: 700;
	}

	.brand-description {
		margin: 0;
		display: flex;
		flex-direction: column;
		color: var(--text-color-accent);
		font-size: 0.9rem;
		line-height: 1.5;
	}

	.footer-heading {
		margin-bottom: 0.9rem;
		font-family: var(--font-heading);
		font-size: 0.95rem;
		font-weight: 700;
	}

	.footer-navigation ul {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		list-style: none;
	}

	.footer-link {
		display: block;
		width: fit-content;
		max-width: 100%;
		min-height: 24px;
		color: var(--color-text-primary);
		font-size: 0.9rem;
		transform-origin: left center;

		&::after {
			display: block;
			width: 100%;
			height: 1px;
			background-color: currentColor;
			content: "";
			transform: scaleX(0);
			transform-origin: left;
		}

		/* Repaired: straight, steady and glowing */
		&:hover,
		&:focus-visible {
			rotate: 0deg;
			opacity: 1;
			color: var(--color-neon);
			text-shadow: 0 0 0.5rem var(--color-neon);
			animation: none;
		}

		&:hover::after,
		&:focus-visible::after {
			transform: scaleX(1);
		}
	}

	.footer-contact address {
		margin-bottom: 1.1rem;
		font-style: normal;
		overflow-wrap: anywhere;
	}

	.footer-demo {
		margin-bottom: 1.1rem;
	}

	.footer-bottom {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-sm);
		padding: 0.9rem 1.25rem;
		border-top: var(--border-usp);
		font-family: var(--font-mono);

		p {
			color: var(--text-color-accent);
			font-size: 0.8rem;
		}

		@container (width >= 700px) {
			padding: 1rem 2rem;
		}
	}

	.footer-controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-sm);

		button {
			min-height: 24px;
			padding: var(--space-xs) var(--space-sm);
			border: 1px solid var(--color-neon);
			border-radius: 4px;
			background: transparent;
			color: var(--color-neon);
			font: inherit;
			font-size: 0.8rem;
			cursor: pointer;

			&:hover,
			&:focus-visible,
			&[aria-pressed="true"] {
				background: var(--color-neon);
				color: var(--color-on-accent);
			}

			&:focus-visible {
				outline: 2px solid var(--color-neon);
				outline-offset: 3px;
			}
		}

		/* Hazard tape: makes it clear this button changes everything */
		.wasteland-toggle {
			border-color: var(--color-ember);
			background: repeating-linear-gradient(
				-45deg,
				transparent 0 8px,
				color-mix(in srgb, var(--color-ember) 18%, transparent) 8px 16px
			);
			color: var(--color-ember);
			font-weight: 700;

			&:hover,
			&:focus-visible {
				background: var(--color-ember);
				color: var(--color-on-accent);
			}

			&:focus-visible {
				outline-color: var(--color-ember);
			}

			&[aria-pressed="true"] {
				border-color: var(--text-color-accent);
				background: transparent;
				color: var(--text-color-accent);

				&:hover,
				&:focus-visible {
					background: var(--text-color-accent);
					color: var(--color-on-accent);
				}
			}
		}
	}

	/* ---------- All motion only when the user is fine with motion ---------- */
	@media (prefers-reduced-motion: no-preference) {
		/* Fast and hard: the edge snaps open, the glow is there at once */
		.site-footer {
			transition: clip-path 0.25s cubic-bezier(0.3, 1.6, 0.5, 1);

			&::before,
			&::after {
				transition: opacity 0.2s ease-out;
			}
		}

		.footer-inner > *,
		.footer-link {
			transition:
				rotate 0.35s cubic-bezier(0.3, 1.8, 0.5, 1),
				translate 0.35s ease-out,
				opacity 0.2s ease,
				scale 0.1s ease-in-out;
		}

		.footer-link {
			&::after {
				transition: transform 0.3s ease;
			}

			&:hover {
				scale: 1.02;
			}
		}

		.site-footer[data-wasteland="true"] {
			/* Impact: one hard shake and a white-hot flash */
			.footer-inner {
				animation: quake 0.45s cubic-bezier(0.2, 0.8, 0.3, 1);
			}

			&::before {
				animation:
					ignite 0.45s ease-out,
					fire 1.8s ease-in-out 0.45s infinite alternate;
			}

			&::after {
				animation: embers 6s linear infinite;
			}

			.ruins {
				img {
					animation: drift 30s ease-in-out infinite alternate;
				}

				&::before {
					animation: fog 70s linear infinite;
				}

				&::after {
					animation: fog 110s linear infinite reverse;
				}
			}

			.brand-title {
				animation: glitch 3.5s steps(1) infinite;
			}

			.footer-logo img {
				animation: flicker 4s steps(1) infinite;
			}

			.footer-navigation li:nth-child(3n) a:not(:hover, :focus-visible) {
				animation: flicker 3s steps(1) infinite;
			}

			.footer-bottom p::after {
				animation: flicker 1s steps(1) infinite;
			}
		}

		.wasteland-toggle:not([aria-pressed="true"]):hover {
			animation: rattle 0.2s linear infinite;
		}

		.ruins {
			transition: opacity 1.2s ease;
		}

		/* Progressive enhancement: scroll-driven animations are not widely available yet */
		@supports (animation-timeline: view()) {
			.ruins {
				animation: rise linear both;
				animation-timeline: view();
				animation-range: entry 0% cover 50%;
			}
		}
	}

	@keyframes drift {
		to {
			translate: -4rem 0;
		}
	}

	@keyframes fog {
		to {
			translate: -1200px 0;
		}
	}

	@keyframes rise {
		from {
			translate: 0 30%;
		}
	}

	@keyframes quake {
		0%, 100% { translate: 0 0; }
		10% { translate: -10px 6px; }
		25% { translate: 9px -6px; }
		40% { translate: -6px 3px; }
		60% { translate: 3px -2px; }
		80% { translate: -1px 1px; }
	}

	@keyframes ignite {
		from {
			opacity: 1;
			filter: brightness(5) saturate(2);
		}

		to {
			filter: none;
		}
	}

	/* The fire breathes */
	@keyframes fire {
		to {
			opacity: 0.8;
		}
	}

	/* Embers rise: moves the whole layer, so only compositing, no repaint */
	@keyframes embers {
		to {
			translate: 0 -180px;
		}
	}

	@keyframes flicker {
		0%, 100% { opacity: 1; }
		42% { opacity: 0.6; }
		46% { opacity: 1; }
		48% { opacity: 0.4; }
	}

	/* Broken signal: for a split second the title splits and jumps */
	@keyframes glitch {
		0%, 100% { translate: 0 0; }
		90% { translate: -3px 0; text-shadow: 2px 0 var(--color-neon), -2px 0 var(--color-toxic); }
		92% { translate: 3px 0; text-shadow: -2px 0 var(--color-neon), 2px 0 var(--color-toxic); }
		94% { translate: 0 0; }
	}

	@keyframes rattle {
		0%, 100% { rotate: 0deg; }
		25% { rotate: -1.5deg; }
		75% { rotate: 1.5deg; }
	}
</style>
