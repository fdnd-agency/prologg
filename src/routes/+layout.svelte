<script>
	let { children } = $props();
</script>

<svelte:head></svelte:head>

<main>
	{@render children()}
</main>
