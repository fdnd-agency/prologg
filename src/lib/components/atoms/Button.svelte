<script>
    let { type = "button", children, ...rest } = $props();
</script>

<button {type} {...rest}>{@render children()}</button>

<style>
    button {
        inline-size: 100%;
        min-block-size: 3rem;
        padding: var(--space-md) var(--space-xl);
        border: none;
        border-radius: 0.75rem;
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

        @media (prefers-reduced-motion: no-preference) {
            transition: background-color 0.2s ease, color 0.2s ease, scale 0.2s ease;

            &:active {
                scale: 0.97;
            }
        }
    }
</style>
