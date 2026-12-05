<!--
	Spike-pagina voor #361: de holografische scroll-animatie.
	Te bekijken op /spike/holographic (npm run dev).
	Alle logica zit in het component HoloScroll.svelte.
-->
<script>
	// Het component met de WebGL-shader en de GSAP-scrollanimatie
	import HoloScroll from "$lib/organisms/HoloScroll.svelte";
</script>

<svelte:head>
	<title>Creative spike — Liquid holographic | Prologg</title>
</svelte:head>

<main class="spike">
	<HoloScroll />
</main>

<style>
	/* De algemene <main> van de site heeft overflow-x: hidden.
	   Daardoor werkt position: sticky niet meer (het podium blijft dan niet staan).
	   Hier zetten we overflow terug op visible, zodat sticky wel werkt. */
	.spike {
		display: block;
		overflow: visible;
	}
</style>
