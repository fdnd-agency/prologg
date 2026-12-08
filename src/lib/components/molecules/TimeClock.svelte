<script>
    import { enhance } from "$app/forms";
    import Button from "$lib/components/atoms/Button.svelte";
    import StatusBadge from "$lib/components/atoms/StatusBadge.svelte";

    // clockedInAt: ISO time of the running clock-in (from load)
    // result: { clockedInAt, clockedOutAt } after clocking out, or { error } when an action failed (from the form action)
    let { clockedInAt = null, result = null } = $props();

    // Fixed time zone so server and browser render the same time
    const timeZone = "Europe/Amsterdam";
    const timeFormat = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
    });
    const dateFormat = new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone,
    });
    const isoDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone });

    const formatTime = (date) => timeFormat.format(new Date(date));

    // All texts per status in one place
    const statusTexts = {
        "not-clocked-in": {
            button: "Clock in",
            pending: "Clocking in…",
        },
        "clocked-in": {
            status: "Clocked in",
            badge: "active",
            button: "Clock out",
            pending: "Clocking out…",
        },
        "clocked-out": {
            status: "Clocked out",
            badge: "done",
            button: "Clock in again",
            pending: "Clocking in…",
        },
    };

    // How long the clock-out summary stays visible before the start screen returns
    const resultTimeout = 10_000;

    let isResultDismissed = $state(false);

    let status = $derived(
        clockedInAt
            ? "clocked-in"
            : result?.clockedOutAt && !isResultDismissed
              ? "clocked-out"
              : "not-clocked-in",
    );
    let texts = $derived(statusTexts[status]);

    let now = $state(new Date());
    let hasJS = $state(false);
    let isSubmitting = $state(false);

    // Error from the browser (e.g. no connection); the server error comes in through result
    let clientError = $state(null);
    let errorMessage = $derived(clientError ?? result?.error);

    // Progressive enhancement: live clock, only runs in the browser
    $effect(() => {
        hasJS = true;
        now = new Date();
        const interval = setInterval(() => (now = new Date()), 1000);
        return () => clearInterval(interval);
    });

    // Progressive enhancement: after clocking out, show the summary for a moment and then
    // return to the start screen. Without JS the summary stays until the next action.
    $effect(() => {
        if (!result?.clockedOutAt) return;

        isResultDismissed = false;
        const timeout = setTimeout(
            () => (isResultDismissed = true),
            resultTimeout,
        );
        return () => clearTimeout(timeout);
    });

    const secondsBetween = (start, end) =>
        Math.max(0, Math.floor((new Date(end) - new Date(start)) / 1000));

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
        clientError = null;

        return async ({ result, update }) => {
            // An unexpected error (server crash, no connection) would otherwise replace the whole page
            // with the error page. Show it in the card instead, so the user can simply try again.
            if (result.type === "error") {
                clientError =
                    "Something went wrong. Check your connection and try again.";
            } else {
                await update();
            }

            isSubmitting = false;
            // SvelteKit moves focus to the top of the page after an action.
            // The button stays and the status/error is announced, so keep focus on the button.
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

<article class="time-clock">
    <!-- No badge before clocking in: the clock-in button already says what to do -->
    {#if status !== "not-clocked-in"}
        <StatusBadge label={texts.status} variant={texts.badge} />
    {/if}

    {#if status === "clocked-in"}
        <p class="since">
            You've been clocked in since
            <time datetime={clockedInAt}>{formatTime(clockedInAt)}</time>
        </p>

        {#if hasJS}
            <p class="duration">
                {@render duration(secondsBetween(clockedInAt, now))}
            </p>
        {/if}
    {:else if status === "clocked-out"}
        <p>Time worked</p>
        <p class="live-time">
            {@render duration(
                secondsBetween(result.clockedInAt, result.clockedOutAt),
            )}
        </p>

        <dl>
            <dt>In</dt>
            <dd>
                <time datetime={result.clockedInAt}>
                    {formatTime(result.clockedInAt)}
                </time>
            </dd>
            <dt>Out</dt>
            <dd>
                <time datetime={result.clockedOutAt}>
                    {formatTime(result.clockedOutAt)}
                </time>
            </dd>
        </dl>
    {:else}
        <!-- Labelled and small, so it is not mistaken for time already logged -->
        <p class="now">
            <span class="label">{hasJS ? "Current time" : "Today"}</span>
            <span>
                <time datetime={isoDateFormat.format(now)}>
                    {dateFormat.format(now)}
                </time>
                {#if hasJS}
                    <time class="current" datetime={now.toISOString()}>
                        {formatTime(now)}
                    </time>
                {/if}
            </span>
        </p>
    {/if}

    {#if errorMessage}
        <!-- role="alert": the error is announced right away, also when focus stays on the button -->
        <p class="error" role="alert">{errorMessage}</p>
    {/if}

    <!-- One form for both actions: the button stays the same element, so keyboard focus stays on it -->
    <form
        method="POST"
        action={status === "clocked-in" ? "?/clockOut" : "?/clockIn"}
        use:enhance={handleSubmit}
    >
        <Button type="submit">
            {isSubmitting ? texts.pending : texts.button}
        </Button>
    </form>
</article>

<style>
    .time-clock {
        --color-muted: color-mix(in srgb, currentColor 72%, transparent);
        --color-line: color-mix(in srgb, currentColor 15%, transparent);
        --color-time: light-dark(
            var(--text-color-big),
            var(--color-text-secondary)
        );

        display: grid;
        gap: var(--space-xs);
        border-radius: var(--radius-card);
        background-color: var(--color-background-card);
        filter: var(--filter-shadow-card);
        text-align: left;
        padding: var(--space-md);

        > p:not(.live-time, .since, .now, .error) {
            color: var(--color-muted);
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

        /* Error: colour + icon + text, so it does not rely on colour alone */
        .error {
            display: flex;
            align-items: flex-start;
            gap: var(--space-sm);
            inline-size: 100%;
            margin-block-start: var(--space-sm);
            padding: var(--space-sm) var(--space-md);
            border-inline-start: 4px solid var(--alert-color);
            border-radius: 0.5rem;
            font-size: 0.9375rem;
            line-height: 1.4;
            text-align: start;
            background-color: color-mix(
                in srgb,
                var(--alert-color) 12%,
                transparent
            );

            &::before {
                content: "!";
                /* Progressive enhancement: hide the decorative icon from screen readers */
                content: "!" / "";
                flex-shrink: 0;
                display: grid;
                place-items: center;
                inline-size: 1.25rem;
                aspect-ratio: 1;
                border-radius: 50%;
                font-weight: 700;
                font-size: 0.8125rem;
                color: var(--color-background-card);
                background-color: var(--alert-color);
            }
        }

        form {
            inline-size: 100%;
            margin-block-start: var(--space-md);
        }

        @media (prefers-reduced-motion: no-preference) {
            /* :global so the atoms (other components) fade in as well */
            > :global(*) {
                transition:
                    opacity 0.4s ease,
                    translate 0.4s ease;

                /* Progressive enhancement: @starting-style is newly available.
                   New content fades in; without support it simply appears. */
                @starting-style {
                    opacity: 0;
                    translate: 0 0.5rem;
                }
            }
        }
    }
</style>
