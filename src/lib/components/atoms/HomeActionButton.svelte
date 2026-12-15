<script>
    const { link, icon, content } = $props();
</script>

<a href={link} class="home-action-button">
    <span class="icon" style:--icon="url({icon})" aria-hidden="true"></span>
    {content}
</a>

<style>
    .home-action-button {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-direction: row-reverse;
        padding: var(--space-md);
        border-radius: var(--radius-card);
        background-color: var(--color-background-card);
        color: inherit;
        text-decoration: none;
        filter: var(--filter-shadow-card);
        text-align: left;
        font-weight: 600;

        @media (width > 24em) {
            display: flex;
            flex-direction: column;
            align-items: start;
        }

        .icon {
            display: grid;
            place-items: center;
            width: 2.75rem;
            height: 2.75rem;
            border-radius: 8px;
            background-color: color-mix(in srgb, currentColor 10%, transparent);

            &::before {
                content: "";
                width: 1.75rem;
                height: 1.75rem;
                background-color: currentColor;
                mask: var(--icon) center / contain no-repeat;
            }
        }

        &:focus-visible {
            outline: 3px solid var(--color-background-accent);
            outline-offset: 3px;
        }
    }
</style>
