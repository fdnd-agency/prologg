<script>
    import { enhance } from "$app/forms";
    import TimeClock from "$lib/components/molecules/TimeClock.svelte";

    let { data, form } = $props();

    // Same grouping as the login input: 1234 5678 1234 5678
    let groupedNumber = $derived(data.number?.match(/.{1,4}/g)?.join(" "));
</script>

<svelte:head>
    <title>Clock in and out | Prologg</title>
</svelte:head>

<section class="clock">
    <header>
        <h1>Welcome</h1>
        <p>Logged in with {groupedNumber}</p>
    </header>

    <TimeClock clockedInAt={data.clockedInAt} result={form} />

    <footer>
        <form method="POST" action="?/logout" use:enhance>
            <button type="submit">Log out</button>
        </form>
    </footer>
</section>

<style>
    .clock {
        --color-muted: color-mix(in srgb, currentColor 72%, transparent);

        min-height: 100dvh;
        display: grid;
        place-content: center;
        justify-items: center;
        gap: var(--space-xl);
        padding: var(--space-md);
        text-align: center;

        header {
            display: grid;
            gap: var(--space-xs);

            p {
                color: var(--color-muted);
                font-variant-numeric: tabular-nums;
            }
        }

        footer button {
            min-block-size: 2.5rem;
            padding: var(--space-sm) var(--space-md);
            border: none;
            font: inherit;
            font-size: 1rem;
            color: var(--color-muted);
            background-color: transparent;
            text-decoration: underline;
            text-underline-offset: 0.2em;
            cursor: pointer;

            &:hover,
            &:focus-visible {
                color: inherit;
            }

            &:focus-visible {
                outline: 3px solid var(--color-background-accent);
                outline-offset: 3px;
            }
        }
    }
</style>
