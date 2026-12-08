<script>
    let { checked = false, label, onchange } = $props();
</script>

<label class="switch">
    {label}
    <input type="checkbox" class="switch-input" {checked} {onchange} />
</label>

<style>
    .switch {
        display: inline-flex;
        align-items: center;
        gap: var(--space-md);
        cursor: pointer;
        justify-self: start;
    }

    .switch-input {
        appearance: none;
        position: relative;
        flex-shrink: 0;
        inline-size: 3rem;
        block-size: 1.75rem;
        margin: 0;
        border-radius: 999px;
        background-color: var(--color-switch-off);
        cursor: pointer;

        &::before {
            content: "";
            position: absolute;
            inset: 0.187rem;
            inline-size: 1.375rem;
            border-radius: 50%;
            background-color: var(--white);
            box-shadow: 0 1px 3px hsl(0 0% 0% / 0.25);
        }

        &:checked {
            background-color: var(--color-active);
        }

        &:checked::before {
            translate: 1.25rem;
        }

        &:focus-visible {
            outline: var(--space-xs) solid var(--color-background-accent);
            outline-offset: var(--space-xs);
        }

        @media (prefers-reduced-motion: no-preference) {
            transition: background-color 0.25s ease;
            &::before {
                transition: translate 0.6s linear(
                    0, 0.141 4.4%, 0.938 16.7%, 1.149 24.3%, 1.154 29.9%, 1.017 43.1%, 0.977 51%, 1.003 76.9%, 1
                );
            }
        }
    }
</style>