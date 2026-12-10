<script>
    import TimeClock from "$lib/components/molecules/TimeClock.svelte";

    // een pagina krijgt data (uit load) en form (uit de action), die geven we door aan de klok
    let { data, form } = $props();
</script>

<svelte:head>
    <title>Clock in and out | Prologg</title>
</svelte:head>

<section>
    <TimeClock clockedInAt={data.clockedInAt} result={form} />
</section>

<style>
    /* mobile first: klok in het midden, op mobiel de hele breedte en op grotere schermen niet breder dan 21rem */
    section {
        display: grid;
        grid-template-columns: min(100%, 21rem);
        place-content: center;
        min-block-size: 100dvh;
        padding: var(--space-md);
    }
</style>
