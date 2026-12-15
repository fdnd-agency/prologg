<script>
    let { children } = $props();
</script>

<!-- role="alert": the error is announced right away, also when focus stays on a button -->
<p role="alert">{@render children()}</p>

<style>
    /* Error: colour + icon + text, so it does not rely on colour alone */
    p {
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
        background-color: color-mix(in srgb, var(--alert-color) 12%, transparent);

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
</style>
