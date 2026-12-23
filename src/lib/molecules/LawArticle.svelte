<script>
	import lawIcon from "$lib/assets/law-icon.svg";

	let { label, summary, href, more, close } = $props();

	const id = $props.id();
	const popoverId = `law-article-${id}`;
	const titleId = `${popoverId}-title`;
	const anchor = `--${popoverId}`;

	// Without JS or popover support the reference stays a plain link
	let enhanced = $state(false);

	$effect(() => {
		enhanced = HTMLElement.prototype.hasOwnProperty("popover");
	});

	let reference = $state();
	let popover = $state();
	let hideTimer;

	// Opened by mouse hover: no focus move, closes again when the mouse leaves
	let hovered = false;

	function hoverOpen(event) {
		if (event.pointerType !== "mouse") return;
		clearTimeout(hideTimer);
		if (popover.matches(":popover-open")) return;
		hovered = true;
		popover.showPopover({ source: reference });
	}

	// Short delay so the mouse can move from the reference into the popover
	function hoverClose(event) {
		if (event.pointerType !== "mouse" || !hovered) return;
		hideTimer = setTimeout(() => popover.hidePopover(), 200);
	}

	// A click on a hovered popover keeps it open instead of toggling it shut
	function pin(event) {
		if (!hovered) return;
		event.preventDefault();
		hovered = false;
		popover.querySelector("button").focus();
	}

	function onToggle(event) {
		if (event.newState === "closed") hovered = false;
		else if (!hovered) popover.querySelector("button").focus();
	}
</script>

{#if enhanced}
	<button
		type="button"
		class="reference"
		popovertarget={popoverId}
		style:anchor-name={anchor}
		bind:this={reference}
		onpointerenter={hoverOpen}
		onpointerleave={hoverClose}
		onclick={pin}
	>
		<img src={lawIcon} alt="" width="15" height="16" />
		{label}
	</button>

	<div
		popover
		id={popoverId}
		role="dialog"
		aria-labelledby={titleId}
		tabindex="-1"
		style:position-anchor={anchor}
		bind:this={popover}
		ontoggle={onToggle}
		onpointerenter={hoverOpen}
		onpointerleave={hoverClose}
	>
		<header>
			<strong id={titleId}>{label}</strong>
			<button type="button" popovertarget={popoverId} popovertargetaction="hide" aria-label={close}>✕</button>
		</header>
		<p>{summary}</p>
		<a {href} target="_blank" rel="noopener noreferrer">{more} <span aria-hidden="true">&gt;</span></a>
	</div>
{:else}
	<a class="reference" {href} target="_blank" rel="noopener noreferrer">
		<img src={lawIcon} alt="" width="15" height="16" />
		{label}
	</a>
{/if}

<style>
	.reference {
		display: inline-flex;
		align-items: center;
		gap: var(--space-sm);
		margin-block-start: var(--space-md);
		padding: 0;
		border: 0;
		background: none;
		color: var(--alert-color);
		font: 700 0.875rem var(--font-mono);
		text-decoration: underline dotted;
		text-underline-offset: 0.25em;
		cursor: pointer;

		&:hover {
			text-decoration-style: solid;
		}

		&:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: 4px;
		}
	}

	[popover] {
		inline-size: min(22rem, 100vw - 2rem);
		padding: var(--space-md) var(--space-lg) var(--space-lg);
		border: 0;
		border-radius: 1rem;
		background: var(--color-background-accent);
		color: var(--text-color-secondary);
		box-shadow: 0 0.75rem 2rem hsl(212 76% 5% / 0.35);
		line-height: 1.5;
		transition: opacity 0.2s, translate 0.2s, display 0.2s allow-discrete, overlay 0.2s allow-discrete;

		&:popover-open {
			@starting-style {
				opacity: 0;
				translate: 0 0.5rem;
			}
		}

		&:not(:popover-open) {
			opacity: 0;
		}

		&::backdrop {
			background: hsl(212 76% 5% / 0.4);
		}

		@media (width >= 40rem) {
			inset: auto;
			margin: var(--space-sm) 0 0;
			position-area: bottom span-right;
			position-try-fallbacks: flip-block, flip-inline;

			&::backdrop {
				background: none;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			transition: none;
		}

		header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: var(--space-md);
			font-family: var(--font-mono);
		}

		header button {
			display: grid;
			place-items: center;
			inline-size: 2.75rem;
			block-size: 2.75rem;
			margin-inline-end: calc(var(--space-sm) * -1);
			border: 0;
			border-radius: 50%;
			background: none;
			color: inherit;
			font-size: 1.125rem;
			cursor: pointer;

			&:hover {
				background: color-mix(in srgb, currentColor 15%, transparent);
			}
		}

		p {
			margin-block: var(--space-sm) var(--space-md);
		}

		a {
			color: inherit;
			font-weight: 700;
			text-underline-offset: 0.25em;
		}

		:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: 2px;
		}
	}
</style>
