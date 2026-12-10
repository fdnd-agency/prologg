<a href="/evidence/voicememo/record" class="record-voice-button">
    <p>Record voice</p>
</a>

<style>
    .record-voice-button {
        --icon-size: 1.5rem;
        --icon-box-size: calc(var(--icon-size) + 2 * var(--space-sm));

        display: grid;
        grid-template-areas: "icon" "label";
        gap: var(--space-lg);
        align-content: space-between;
        padding: var(--space-md);
        border-radius: var(--radius-card);
        background-color: var(--color-background-card);
        color: inherit;
        text-align: left;
        text-decoration: none;
        filter: var(--filter-shadow-card);

        &::before {
            content: "";
            grid-area: icon;
            inline-size: var(--icon-box-size);
            aspect-ratio: 1;
            border-radius: 8px;
            background-color: color-mix(in srgb, currentColor 10%, transparent);
        }

        &::after {
            content: "";
            grid-area: icon;
            align-self: center;
            margin-inline-start: var(--space-sm);
            inline-size: var(--icon-size);
            aspect-ratio: 1;
            background-color: currentColor;
            mask: url("/icons/micIcon.svg") center / contain no-repeat;
        }

        p {
            grid-area: label;
            font-size: 1.25rem;
            font-weight: 500;
        }

        &:hover::before {
            background-color: color-mix(in srgb, currentColor 20%, transparent);
        }

        &:focus-visible {
            outline: 3px solid var(--color-background-accent);
            outline-offset: 3px;
        }
    }
</style>
