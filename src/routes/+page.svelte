<script>
    import { enhance } from "$app/forms";

    let { data } = $props();

    // Fixed time zone so server and browser render the same time
    const timeFormat = new Intl.DateTimeFormat("nl-NL", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Amsterdam",
    });

    const formatTime = (isoDate) => timeFormat.format(new Date(isoDate));
</script>

<svelte:head>
    <title>Clock in | Prologg</title>
</svelte:head>

<section class="clock">
    <h1>Welcome</h1>
    <p>Logged in with: {data.number}</p>

    {#if data.clockedInAt}
        <p>
            Clocked in since
            <time datetime={data.clockedInAt}>{formatTime(data.clockedInAt)}</time>
        </p>

    {:else}
        <p>You are not clocked in.</p>

        <form method="POST" action="?/clockIn" use:enhance>
            <button type="submit">Clock in</button>
        </form>
    {/if}

    <footer>
        <form method="POST" action="?/logout" use:enhance>
            <button type="submit">Log out</button>
        </form>
    </footer>
</section>

<style>
    .clock {
        min-height: 100dvh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--space-md);
        padding: var(--space-md);
        text-align: center;

        button {
            min-height: 3rem;
            padding: var(--space-md) var(--space-xl);
            border: none;
            border-radius: 12px;
            font-size: 1.1rem;
            color: var(--text-color-secondary);
            background-color: var(--color-background-button);
            cursor: pointer;

            &:hover {
                background-color: var(--color-background-accent);
            }

            &:focus-visible {
                outline: 3px solid var(--color-background-accent);
                outline-offset: 3px;
            }
        }

        footer button {
            color: inherit;
            background-color: transparent;
            text-decoration: underline;

            &:hover {
                background-color: var(--color-background-card);
            }
        }
    }
</style>
