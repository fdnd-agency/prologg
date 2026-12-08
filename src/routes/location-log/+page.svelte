<script>
    import SwitchToggle from "$lib/components/atoms/SwitchToggle.svelte";

    let tracking = $state(false);

    function toggleTracking(event) {
        tracking = event.target.checked;
    }
</script>

<h1>Location log</h1>

<SwitchToggle label="Enable location" checked={tracking} onchange={toggleTracking} />

{#if tracking}
    <p>Location tracking is on</p>
{:else}
    <p>Location tracking is off</p>
{/if}