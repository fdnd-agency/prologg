<script>
    import { enhance } from "$app/forms";

    // clockedInAt: ISO time of the running clock-in (from load)
    // result: { clockedInAt, clockedOutAt } after clocking out (from the form action)
    let { clockedInAt = null, result = null } = $props();

    // Fixed time zone so server and browser render the same time
    const timeZone = "Europe/Amsterdam";
    const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
    const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone });
    const isoDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone });

    const formatTime = (date) => timeFormat.format(new Date(date));

    // All texts per status in one place
    const statusTexts = {
        "not-clocked-in": { status: "Not clocked in", button: "Clock in", pending: "Clocking in…" },
        "clocked-in": { status: "Clocked in", button: "Clock out", pending: "Clocking out…" },
        "clocked-out": { status: "Clocked out", button: "Clock in again", pending: "Clocking in…" },
    };

    let status = $derived(clockedInAt ? "clocked-in" : result?.clockedOutAt ? "clocked-out" : "not-clocked-in");
    let texts = $derived(statusTexts[status]);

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

    const secondsBetween = (start, end) => Math.max(0, Math.floor((new Date(end) - new Date(start)) / 1000));

    // Hours and minutes only: seconds add nothing for the user and only distract
    const getDuration = (totalSeconds) => ({
        hours: Math.floor(totalSeconds / 3600),
        minutes: Math.floor(totalSeconds / 60) % 60,
    });

    // Progressive enhancement: pending text while the form is sent.
    // The button is not disabled, because a disabled button loses keyboard focus.
    function handleSubmit({ cancel, submitter }) {
        if (isSubmitting) return cancel();

        isSubmitting = true;

        return async ({ update }) => {
            await update();
            isSubmitting = false;
            // SvelteKit moves focus to the top of the page after an action.
            // The button stays and <output> announces the new status, so keep focus on the button.
            submitter?.focus();
        };
    }
</script>

{#snippet duration(totalSeconds)}
    {@const { hours, minutes } = getDuration(totalSeconds)}
    <time datetime="PT{hours}H{minutes}M">
        {#if hours}{hours} <small>h</small>{/if}
        {minutes} <small>min</small>
    </time>
{/snippet}

<article class="time-clock {status}">
    <!-- <output> is a status element: screen readers announce the new status without aria -->
    <h2><output>{texts.status}</output></h2>

    {#if status === "clocked-in"}
        <p class="since">
            You've been clocked in since
            <time datetime={clockedInAt}>{formatTime(clockedInAt)}</time>
        </p>

        {#if hasJS}
            <p class="duration">{@render duration(secondsBetween(clockedInAt, now))}</p>
        {/if}
    {:else if status === "clocked-out"}
        <p>Time worked</p>
        <p class="live-time">{@render duration(secondsBetween(result.clockedInAt, result.clockedOutAt))}</p>

        <dl>
            <dt>In</dt>
            <dd><time datetime={result.clockedInAt}>{formatTime(result.clockedInAt)}</time></dd>
            <dt>Out</dt>
            <dd><time datetime={result.clockedOutAt}>{formatTime(result.clockedOutAt)}</time></dd>
        </dl>
    {:else}
        <!-- Labelled and small, so it is not mistaken for time already logged -->
        <p class="now">
            <span class="label">{hasJS ? "Current time" : "Today"}</span>
            <span>
                <time datetime={isoDateFormat.format(now)}>{dateFormat.format(now)}</time>
                {#if hasJS}
                    <span aria-hidden="true">·</span>
                    <time class="current" datetime={now.toISOString()}>{formatTime(now)}</time>
                {/if}
            </span>
        </p>
    {/if}

    <!-- One form for both actions: the button stays the same element, so keyboard focus stays on it -->
    <form method="POST" action={status === "clocked-in" ? "?/clockOut" : "?/clockIn"} use:enhance={handleSubmit}>
        <button type="submit">{isSubmitting ? texts.pending : texts.button}</button>
    </form>
</article>

<style>
    .time-clock {
        --color-muted: color-mix(in srgb, currentColor 72%, transparent);
        --color-status: var(--color-muted);
        --color-line: color-mix(in srgb, currentColor 15%, transparent);
        --color-time: light-dark(var(--text-color-big), var(--color-text-secondary));
        --dot-size: 0.5rem;
        --radius-card: 1.5rem;
        --radius-button: 0.75rem;
        --radius-pill: 999px;
        --transition-fast: 0.2s ease;

        display: grid;
        justify-items: center;
        gap: var(--space-sm);
        inline-size: min(100%, 22rem);
        padding: var(--space-xl) var(--space-lg);
        border-radius: var(--radius-card);
        text-align: center;
        background-color: var(--color-background-card);
        filter: var(--filter-shadow-card);

        &.clocked-in {
            --color-status: var(--color-status-active);
        }

        &.clocked-out {
            --color-status: var(--color-status-done);
        }

        > p:not(.live-time, .since, .now) {
            color: var(--color-muted);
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
            background-color: color-mix(in srgb, var(--color-status) 14%, transparent);

            &::before {
                content: "";
                inline-size: var(--dot-size);
                aspect-ratio: 1;
                border-radius: 50%;
                background-color: currentColor;
            }
        }

        &.clocked-out h2::before {
            content: "✓";
            /* Progressive enhancement: alt text for content is newly available.
               It hides the decorative check mark from screen readers; older browsers use the line above. */
            content: "✓" / "";
            inline-size: auto;
            aspect-ratio: auto;
            background-color: transparent;
        }

        .live-time {
            font-size: 3rem;
            font-weight: 600;
            line-height: 1;
            letter-spacing: -0.03em;
            font-variant-numeric: tabular-nums;
            color: var(--color-time);
        }

        /* Not clocked in: the current time is small and inline with the date */
        .now {
            display: grid;
            gap: var(--space-xs);
            font-size: 1.125rem;
            font-variant-numeric: tabular-nums;

            .label {
                font-size: 0.875rem;
                color: var(--color-muted);
            }

            .current {
                font-weight: 600;
            }
        }

        /* Clocked in: the sentence is the main message, the running time is secondary */
        .since {
            font-size: 1.5rem;
            font-weight: 600;
            line-height: 1.25;
            text-wrap: balance;

            time {
                display: block;
                font-size: 2em;
                line-height: 1.1;
                letter-spacing: -0.03em;
                font-variant-numeric: tabular-nums;
                color: var(--color-time);
            }
        }

        .duration {
            font-size: 1rem;
            font-variant-numeric: tabular-nums;
        }

        small {
            font-size: 0.45em;
            font-weight: 500;
            letter-spacing: 0;
            color: var(--color-muted);
        }

        .duration small {
            font-size: 0.875em;
        }

        dl {
            display: grid;
            grid-template-columns: 1fr 1fr;
            grid-template-rows: auto auto;
            grid-auto-flow: column;
            inline-size: 100%;
            margin-block-start: var(--space-sm);
            padding-block-start: var(--space-md);
            border-block-start: 1px solid var(--color-line);

            dt {
                font-size: 0.875rem;
                color: var(--color-muted);
            }

            dd {
                font-size: 1.25rem;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
            }
        }

        form {
            inline-size: 100%;
            margin-block-start: var(--space-md);
        }

        button {
            inline-size: 100%;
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
        }

        @media (prefers-reduced-motion: no-preference) {
            > * {
                transition: opacity 0.4s ease, translate 0.4s ease;

                /* Progressive enhancement: @starting-style is newly available.
                   New content fades in; without support it simply appears. */
                @starting-style {
                    opacity: 0;
                    translate: 0 0.5rem;
                }
            }

            h2 {
                transition: color var(--transition-fast), background-color var(--transition-fast);
            }

            &.clocked-in h2::before {
                animation: pulse 2s ease-out infinite;
            }

            button {
                transition: background-color var(--transition-fast), color var(--transition-fast), scale var(--transition-fast);

                &:active {
                    scale: 0.97;
                }
            }
        }

        @media (min-width: 48em) {
            inline-size: 26rem;
            padding: var(--space-xxl) var(--space-xl) var(--space-xl);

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
