<script>
	import HoloScroll from "$lib/organisms/HoloScroll.svelte";
</script>

<svelte:head>
	<title>Creative spike — Liquid holographic | Prologg</title>
</svelte:head>

<main class="spike">
	<HoloScroll />
</main>

<style>
	/* globale main heeft overflow-x: hidden → dat breekt position: sticky */
	.spike {
		display: block;
		overflow: visible;
	}
</style>
