<script>
	import favicon from "$lib/assets/favicon.svg";
	import Navigation from "$lib/organisms/Navigation.svelte";
	import Footer from "$lib/organisms/Footer.svelte";
	import { onNavigate } from "$app/navigation";

	import { lang } from "$lib/lang.svelte.js";
	import { markdown } from "$lib/content.js";

	let { children } = $props();

	const content = $derived(markdown[lang.current]);

	let timer;

	function focusSection() {
		document.body.classList.add("focus");
		clearTimeout(timer);
		timer = setTimeout(() => document.body.classList.remove("focus"), 3000);
	}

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

<svelte:window onhashchange={focusSection} />

<svg width="0" height="0" style="position: absolute">
    <filter id="liquid" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" id="sea-filter" numOctaves="1" seed="2" baseFrequency="0.005 0.01"></feTurbulence>
        <feDisplacementMap scale="10" in="SourceGraphic"></feDisplacementMap>
        <animate xlink:href="#sea-filter" attributeName="baseFrequency" dur="60s" keyTimes="0;0.5;1" values="0.02 0.06;0.04 0.08;0.02 0.06" repeatCount="indefinite"/>
    </filter>
</svg>

<svelte:head></svelte:head>

<Navigation {...content.navigation} />
{@render children()}
<Footer
	links={content.navigation.links}
	button={content.navigation.button}
	{...content.footer}
/>
