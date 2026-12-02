<script>
    import { enhance } from "$app/forms";

    let { data } = $props();

    // Fixed time zone so server and browser render the same time
    const timeZone = "Europe/Amsterdam";
    const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
    const clockFormat = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium", timeZone });
    const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone });
    const isoDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone });

    const pad = (number) => String(number).padStart(2, "0");

    // Same grouping as the login input: 1234 5678 1234 5678
    let groupedNumber = $derived(data.number?.match(/.{1,4}/g)?.join(" "));

    let now = $state(new Date());
    let hasJS = $state(false);
    let isSubmitting = $state(false);

    // Progressive enhancement: live clock, only runs in the browser
    $effect(() => {
        hasJS = true;
        now = new Date();
        const interval = setInterval(() => (now = new Date()), 1000);
        return () => clearInterval(interval);
    });

    let elapsedSeconds = $derived(
        data.clockedInAt ? Math.max(0, Math.floor((now - new Date(data.clockedInAt)) / 1000)) : 0
    );
    let hours = $derived(Math.floor(elapsedSeconds / 3600));
    let minutes = $derived(Math.floor(elapsedSeconds / 60) % 60);
    let seconds = $derived(elapsedSeconds % 60);

    // Progressive enhancement: show a pending state while the form is sent
    function handleClockIn() {
        isSubmitting = true;

        return async ({ update }) => {
            await update();
            isSubmitting = false;
        };
    }
</script>

<svelte:head>
    <title>Clock in | Prologg</title>
</svelte:head>

<section class="clock">
    <header>
        <h1>Welcome</h1>
        <p>Logged in with {groupedNumber}</p>
    </header>

    <article>
        {#if data.clockedInAt}
            <h2>Clocked in</h2>

            {#if hasJS}
                <p class="live-time">
                    <time datetime="PT{hours}H{minutes}M{seconds}S">{pad(hours)}:{pad(minutes)}:{pad(seconds)}</time>
                </p>
            {/if}

            <p>Since <time datetime={data.clockedInAt}>{timeFormat.format(new Date(data.clockedInAt))}</time></p>
        {:else}
            <h2>Not clocked in</h2>

            {#if hasJS}
                <p class="live-time">
                    <time datetime={now.toISOString()}>{clockFormat.format(now)}</time>
                </p>
            {/if}

            <p><time datetime={isoDateFormat.format(now)}>{dateFormat.format(now)}</time></p>

            <form method="POST" action="?/clockIn" use:enhance={handleClockIn}>
                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Clocking in…" : "Clock in"}
                </button>
            </form>
        {/if}
    </article>

    <footer>
        <form method="POST" action="?/logout" use:enhance>
            <button type="submit">Log out</button>
        </form>
    </footer>
</section>

<style>
    .clock {
        --color-status: light-dark(hsl(152 60% 30%), hsl(152 55% 62%));
        --color-muted: color-mix(in srgb, currentColor 70%, transparent);
        --dot-size: 0.5rem;
        --radius-card: 1.5rem;
        --radius-button: 0.75rem;
        --radius-pill: 999px;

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

        article {
            display: grid;
            justify-items: center;
            gap: var(--space-sm);
            inline-size: min(100%, 22rem);
            padding: var(--space-xl) var(--space-lg);
            border-radius: var(--radius-card);
            background-color: var(--color-background-card);
            filter: var(--filter-shadow-card);

            /* :has() is widely available: grey status when not clocked in */
            &:has(form) {
                --color-status: var(--color-muted);
            }

            > p:not(.live-time) {
                color: var(--color-muted);
            }
        }

        h2 {
            display: inline-flex;
            align-items: center;
            gap: var(--space-sm);
            margin: 0 0 var(--space-sm);
            padding: var(--space-xs) var(--space-md);
            border-radius: var(--radius-pill);
            font-family: inherit;
            font-size: 0.875rem;
            line-height: 1.5;
            color: var(--color-status);
            background-color: color-mix(in srgb, var(--color-status) 12%, transparent);

            &::before {
                content: "";
                inline-size: var(--dot-size);
                aspect-ratio: 1;
                border-radius: 50%;
                background-color: currentColor;
            }
        }

        .live-time {
            font-size: 3rem;
            font-weight: 600;
            line-height: 1;
            letter-spacing: -0.03em;
            font-variant-numeric: tabular-nums;
            color: light-dark(var(--text-color-big), var(--color-text-secondary));
        }

        button {
            min-block-size: 3rem;
            padding: var(--space-md) var(--space-xl);
            border: none;
            border-radius: var(--radius-button);
            font: inherit;
            font-size: 1.1rem;
            font-weight: 600;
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

            &:disabled {
                cursor: progress;
                opacity: 0.7;
            }
        }

        article form {
            inline-size: 100%;
            margin-block-start: var(--space-md);

            button {
                inline-size: 100%;
            }
        }

        footer button {
            min-block-size: 2.5rem;
            padding: var(--space-sm) var(--space-md);
            font-size: 1rem;
            font-weight: 400;
            color: var(--color-muted);
            background-color: transparent;
            text-decoration: underline;
            text-underline-offset: 0.2em;

            &:hover {
                color: inherit;
                background-color: transparent;
            }
        }

        @media (prefers-reduced-motion: no-preference) {
            article > * {
                transition: opacity 0.4s ease, translate 0.4s ease;

                /* Progressive enhancement: @starting-style is newly available.
                   Content fades in after clocking in; without support it simply appears. */
                @starting-style {
                    opacity: 0;
                    translate: 0 0.5rem;
                }
            }

            article:not(:has(form)) h2::before {
                animation: pulse 2s ease-out infinite;
            }

            button {
                transition: background-color 0.2s ease, color 0.2s ease, scale 0.2s ease;

                &:active {
                    scale: 0.97;
                }
            }
        }

        @media (min-width: 48em) {
            article {
                inline-size: 26rem;
                padding: var(--space-xxl) var(--space-xl) var(--space-xl);
            }

            .live-time {
                font-size: 4rem;
            }
        }
    }

    @keyframes pulse {
        from {
            box-shadow: 0 0 0 0 color-mix(in srgb, currentColor 50%, transparent);
        }

        to {
            box-shadow: 0 0 0 0.4rem transparent;
        }
    }
</style>
