<a href="tel:+31" class="emergency-button">
    <p>112</p>
    <img src="icons/emergencyIcon.svg" alt="" />
    <p>Emergency service</p>
</a>

<style>
    a.emergency-button {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        grid-template-rows: repeat(2, 1fr);
        background: #a93629;
        background: linear-gradient(
            90deg,
            rgba(169, 54, 41, 1) 0%,
            rgba(253, 115, 97, 1) 100%
        );
        color: light-dark(
            var(--text-color-secondary),
            var(--text-color-primary)
        );
        text-align: left;
        border-radius: var(--radius-card);
        padding: var(--space-md);
        text-decoration: none;
        filter: var(--filter-shadow-card);

        img {
            padding: var(--space-sm);
            background-color: rgba(249, 249, 249, 0.221);
            border-radius: 8px;
            justify-self: end;
        }

        p:first-of-type {
            font-weight: bolder;
            font-size: 1.5rem;
        }

        p:last-of-type {
            align-self: end;
        }

        &:focus-visible {
            outline: 3px solid var(--color-background-accent);
            outline-offset: 3px;
        }
    }
</style>
