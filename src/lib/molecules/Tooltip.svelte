<script>
	let { term, text } = $props();
</script>

<button popovertarget="tooltip" interestfor="tooltip">{term}</button>
<span id="tooltip" popover>{text}</span>

<style>
	button {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: alias;
		text-decoration: underline dotted;
		text-underline-offset: 0.2em;
	}

	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	span {
		position-area: bottom;
		margin: 1.25rem;
		max-width: 20rem;
		padding: 1rem;
		border: 0;
		border-radius: 1rem;
		overflow: visible; /* anders wordt het staartje weggeknipt */
		background:
			linear-gradient(217deg, var(--color-coral), transparent 70.71%),
			linear-gradient(336deg, var(--color-navy-dark), transparent 70.71%),
			linear-gradient(127deg, var(--color-green), transparent 70.71%),
			var(--color-navy-dark);
		color: white;
	}

	span:popover-open {
		animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes pop {
		from {
			opacity: 0;
			scale: 0.5;
		}
	}

	@supports (color: contrast-color(red)) {
		span {
			color: contrast-color(var(--color-navy-dark));
		}
	}

	span::before {
		content: '';
		position: absolute;
		bottom: 100%;
		inset-inline: 0;
		margin-inline: auto;
		width: 1.5rem;
		height: 0.75rem;
		background: inherit;
		clip-path: shape(from 50% 0, line to 100% 100%, line to 0 100%, close);
	}
</style>