<script>
    // variant: "neutral", "active" (pulsing dot), "recording" (red pulsing dot) or "done" (check mark)
    let { label, variant = "neutral" } = $props();
</script>

<!-- <output> is a status element: screen readers announce the new status without aria -->
<h2 class="status-badge {variant}"><output>{label}</output></h2>

<style>
    .status-badge {
        --color-status: color-mix(in srgb, currentColor 72%, transparent);
        --dot-size: 0.5rem;

        display: inline-flex;
        align-items: center;
        gap: var(--space-sm);
        margin: 0 0 var(--space-sm);
        padding: var(--space-xs) var(--space-md);
        border-radius: 999px;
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

        &.active {
            --color-status: var(--color-status-active);
        }

        &.recording {
            --color-status: var(--alert-color);
        }

        &.done {
            --color-status: var(--color-status-done);

            &::before {
                content: "✓";
                /* Progressive enhancement: alt text for content is newly available.
                   It hides the decorative check mark from screen readers; older browsers use the line above. */
                content: "✓" / "";
                inline-size: auto;
                aspect-ratio: auto;
                background-color: transparent;
            }
        }

        @media (prefers-reduced-motion: no-preference) {
            transition: color 0.2s ease, background-color 0.2s ease;

            &:is(.active, .recording)::before {
                animation: pulse 2s ease-out infinite;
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
