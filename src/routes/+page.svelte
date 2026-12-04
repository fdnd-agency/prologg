<script>
    import Hero from "$lib/organisms/Hero.svelte";
    import Preview from "$lib/organisms/Preview.svelte";
    import DemoSection from "$lib/organisms/DemoSection.svelte";
    import WhyPrologg from "$lib/organisms/WhyPrologg.svelte";
    import PartnerSection from "$lib/organisms/PartnerSection.svelte";
    import Value from "$lib/organisms/Value.svelte";
    import GetInvolved from "$lib/organisms/GetInvolved.svelte";

    import { lang } from "$lib/lang.svelte.js";
    import { markdown } from "$lib/content.js";

    const content = $derived(markdown[lang.current]);
</script>

<svg>
    <filter id="liquid" x="0" y="0" width="0" height="0">
        <feTurbulence type="fractalNoise" id="sea-filter" numOctaves="1" seed="2" baseFrequency="0.005 0.01"></feTurbulence>
        <feDisplacementMap scale="10" in="SourceGraphic"></feDisplacementMap>
        <animate xlink:href="#sea-filter" attributeName="baseFrequency" dur="60s" keyTimes="0;0.5;1" values="0.02 0.06;0.04 0.08;0.02 0.06" repeatCount="indefinite"/>
    </filter>
</svg>

<main>
    <Hero {...content.hero} />
    <WhyPrologg {...content.why} />
    <Preview />
    <Value {...content.value} />
    <GetInvolved {...content.getInvolved} />
    <PartnerSection {...content.partners} />
    <DemoSection {...content.demo} />
</main>
