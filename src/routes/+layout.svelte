<script>
	let { children } = $props();
	import BottomNav from "../lib/components/atoms/BottomNav.svelte";
</script>

<svelte:head></svelte:head>

<main>
	{@render children()}
</main>
<footer>
	<BottomNav />
</footer>
