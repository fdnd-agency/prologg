<script>
    import { enhance } from "$app/forms";

    let { form } = $props();

    function formatNumber(value) {
        const digits = value.replace(/\D/g, "").slice(0, 16);
        return (digits.match(/.{1,4}/g) ?? []).join(" ");
    }

    function handleInput(event) {
        event.currentTarget.value = formatNumber(event.currentTarget.value);
    }
</script>

<section class="login">
    <h1>Log in</h1>

    <form method="POST" use:enhance>
        <label for="login">Enter your 16 digit number</label>
        <input
            id="login"
            name="number"
            value={form?.number ?? ""}
            oninput={handleInput}
            inputmode="numeric"
            maxlength="19"
            pattern={"[0-9]{4}( ?[0-9]{4}){3}"}
            title="Exactly 16 digits"
            autocomplete="off"
            required
        />
        <button type="submit">Log in</button>

        {#if form?.error}
            <p style="color: red">{form.error}</p>
        {/if}
    </form>
</section>

<style>
    .login {
        height: 100dvh;
        justify-self: center;
        align-self: center;

        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;

        form {
            display: flex;
            align-items: center;
            flex-direction: column;
            gap: var(--space-xs);
            margin-top: var(--space-md);

            input {
                text-align: center;
                font-size: 1.5rem;
                background-color: transparent;
                border: transparent;
                border-bottom: var(--border-usp);

                margin-block: var(--space-md);
            }

            button {
                text-decoration: none;
                border-radius: 12px;
                padding: 16px 32px;
                display: flex;
                width: max-content;
                gap: 8px;
                font-size: 1.1rem;
                transition: all 0.2s ease;
                border: transparent;

                color: var(--text-color-secondary);
                background-color: var(--color-background-button);

                @media (any-pointer: fine) {
                    &:hover {
                        scale: 1.03;
                        transition: all 0.2s ease;
                    }
                }
            }
        }
    }
</style>
