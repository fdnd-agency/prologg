<script>
    let { type = "button", children, ...rest } = $props();
</script>

<button {type} {...rest}>{@render children()}</button>

<style>
    button {
        padding: var(--space-sm) var(--space-md);
        border: none;
        border-radius: var(--radius-card);
        font: inherit;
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

        @media (prefers-reduced-motion: no-preference) {
            transition:
                background-color 0.2s ease,
                color 0.2s ease,
                scale 0.2s ease;

            &:active {
                scale: 0.97;
            }
        }
    }
</style>
