<script>
    import { enhance } from "$app/forms";
    import Duration from "$lib/components/atoms/Duration.svelte";
    import ErrorMessage from "$lib/components/atoms/ErrorMessage.svelte";

    let { data, form } = $props();

    // met js eerst vragen, zonder js gaat hij meteen weg
    function confirmDelete({ cancel }) {
        if (!confirm("Delete this voice memo? You can't undo this.")) cancel();
    }

    const dateFormat = new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    });

    const formatSize = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
</script>

<svelte:head>
    <title>Voice memos | Prologg</title>
</svelte:head>

<section class="voice-memos">
    <header>
        <h1>Voice memos</h1>
        <p>
            {data.memos.length}
            {data.memos.length === 1 ? "recording" : "recordings"}
        </p>
        <a href="/evidence/voicememo/record" class="new-recording">New recording</a>
    </header>

    {#if form?.error}
        <ErrorMessage>{form.error}</ErrorMessage>
    {:else if form?.deleted}
        <p role="status" class="deleted">Voice memo deleted.</p>
    {/if}

    {#if data.memos.length}
        <ol>
            {#each data.memos as memo, index (memo.id)}
                <li>
                    <article>
                        <h2>Voice memo {data.memos.length - index}</h2>
                        <p>
                            <time datetime={memo.createdAt}>{dateFormat.format(new Date(memo.createdAt))}</time>
                            <span><Duration totalSeconds={memo.duration} /></span>
                            <span>{formatSize(memo.size)}</span>
                        </p>
                        <audio controls preload="none" src="/evidence/voicememo/{memo.id}"></audio>
                        <form method="POST" action="?/delete" use:enhance={confirmDelete}>
                            <input type="hidden" name="id" value={memo.id} />
                            <button type="submit" aria-label="Delete voice memo {data.memos.length - index}">Delete</button>
                        </form>
                    </article>
                </li>
            {/each}
        </ol>
    {:else}
        <div class="empty">
            <h2>No recordings yet</h2>
            <p>Record what happens, so you have proof later.</p>
        </div>
    {/if}
</section>

<style>
    .voice-memos {
        --color-muted: color-mix(in srgb, currentColor 65%, transparent);
        --icon-size: 1.5rem;
        /* ruimte onderin voor de vaste navigatie */
        --nav-space: 7rem;

        display: grid;
        align-content: start;
        gap: var(--space-lg);
        inline-size: min(100%, 30rem);
        min-block-size: 100dvh;
        margin-inline: auto;
        padding: var(--space-xl) var(--space-md) var(--nav-space);

        header {
            display: grid;
            grid-template-columns: 1fr auto;
            align-items: center;
            column-gap: var(--space-md);

            p {
                grid-column: 1;
                color: var(--color-muted);
            }
        }

        ol {
            display: grid;
            gap: var(--space-md);
            list-style: none;
        }

        article,
        .empty {
            display: grid;
            gap: var(--space-sm);
            padding: var(--space-md);
            border-radius: var(--radius-card);
            background-color: var(--color-background-card);
            filter: var(--filter-shadow-card);
        }

        /* microfoon-tegel links van de titel, zelfde stijl als RecordVoiceButton */
        article {
            grid-template-columns: auto 1fr;
            column-gap: var(--space-md);

            &::before {
                content: "";
                grid-row: span 2;
                inline-size: calc(var(--icon-size) + 2 * var(--space-sm));
                aspect-ratio: 1;
                border-radius: 8px;
                background:
                    url("/icons/micIcon.svg") center / var(--icon-size) no-repeat,
                    color-mix(in srgb, currentColor 10%, transparent);
            }

            h2 {
                font-size: 1.125rem;
                font-weight: 600;
            }

            p {
                display: flex;
                flex-wrap: wrap;
                gap: var(--space-xs) var(--space-sm);
                font-size: 0.875rem;
                color: var(--color-muted);
                font-variant-numeric: tabular-nums;

                span::before {
                    content: "· ";
                }
            }

            audio,
            form {
                grid-column: 1 / -1;
            }

            audio {
                inline-size: 100%;
                margin-block-start: var(--space-sm);
            }

            form {
                justify-self: end;
            }

            /* rustige tekstknop in de alert-kleur, dan valt hij op maar druk je er niet per ongeluk op */
            button {
                min-block-size: 2.75rem;
                padding: var(--space-sm) var(--space-md);
                border: none;
                border-radius: var(--radius-card);
                font: inherit;
                font-weight: 600;
                color: var(--alert-color);
                background: none;
                cursor: pointer;

                &:hover {
                    background-color: color-mix(in srgb, var(--alert-color) 12%, transparent);
                }

                &:focus-visible {
                    outline: 3px solid var(--color-background-accent);
                    outline-offset: 3px;
                }
            }
        }

        .deleted {
            color: var(--color-status-done);
            font-weight: 600;
        }

        .empty {
            justify-items: center;
            padding-block: var(--space-xl);
            text-align: center;

            p {
                color: var(--color-muted);
            }
        }
    }

    /* rode stip zoals de opnameknop */
    .new-recording {
        grid-row: 1 / span 2;
        grid-column: 2;
        display: inline-flex;
        align-items: center;
        gap: var(--space-sm);
        padding: var(--space-sm) var(--space-md);
        border-radius: 999px;
        color: var(--text-color-secondary);
        background-color: var(--color-background-button);
        font-weight: 600;
        text-decoration: none;

        &::before {
            content: "";
            inline-size: 0.75rem;
            aspect-ratio: 1;
            border-radius: 50%;
            background: var(--gradient-record);
            box-shadow: 0 0 0 2px var(--color-icon-record);
        }

        &:hover {
            background-color: var(--color-background-accent);
        }

        &:focus-visible {
            outline: 3px solid var(--color-background-accent);
            outline-offset: 3px;
        }
    }
</style>
