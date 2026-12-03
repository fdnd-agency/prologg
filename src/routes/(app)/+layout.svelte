<script>
	import { onNavigate } from "$app/navigation";
	import BottomNav from "$lib/components/atoms/BottomNav.svelte";

	let { children } = $props();

	// SvelteKit navigates client-side, so CSS `@view-transition` never fires.
	// Wrap each navigation in a view transition manually.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head></svelte:head>

<main>
	{@render children()}
</main>
<footer>
	<BottomNav />
</footer>
