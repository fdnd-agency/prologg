<script>
	let { term, text } = $props();
</script>

<button popovertarget="tooltip" interestfor="tooltip">{term}</button>
<span id="tooltip" popover>{text}</span>

<style>
	button {
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: alias;
		text-decoration: underline dotted;
	}

	span {
		position-area: bottom;
		margin: 0.5rem;
		max-width: 20rem;
		padding: 1rem;
		border: 0;
		border-radius: 1rem;
		background: 
		  	linear-gradient(217deg, var(--color-coral), transparent 70.71%),
  			linear-gradient(336deg, var(--color-navy-dark), transparent 70.71%),
    		linear-gradient(127deg, var(--color-green), transparent 70.71%)
			;
		color: contrast-color(var(--color-coral), var(--color-navy-dark));
	}
</style>