<script>
    import { enhance } from "$app/forms";

    let { form } = $props();

    let hasJS = $state(false);
    $effect(() => {
        hasJS = true;
    });

    function formatNumber(value) {
        const digits = value.replace(/\D/g, "").slice(0, 16);
        return (digits.match(/.{1,4}/g) ?? []).join(" ");
    }

    function handleInput(event) {
        event.currentTarget.value = formatNumber(event.currentTarget.value);
    }
</script>

<main>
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
                maxlength={hasJS ? 19 : 16}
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
</main>

<style>
    .login {
        height: 100dvh;
        justify-self: center;
        align-self: center;

        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;

        label,
        input {
            color: light-dark(
                var(--text-color-primary),
                var(--color-text-secondary)
            );
        }

        form {
            display: flex;
            align-items: center;
            flex-direction: column;
            gap: var(--space-xs);
            margin-top: var(--space-md);

            &:valid {
                input {
                    background-color: light-dark(
                        var(--color-background-valid-input),
                        var(--color-background-card)
                    );
                    border-bottom: none;
                    border-radius: 16px;
                    transition: all 0.3s ease;
                    color: var(--text-color-primary);
                    color: light-dark(
                        var(--text-color-primary),
                        var(--text-color-accent)
                    );
                }

                button {
                    color: var(--text-color-secondary);
                    background-color: var(--color-background-button);
                    transition: all 0.3s ease;
                    background-color: light-dark(
                        var(--color-background-button),
                        var(--color-background-accent)
                    );
                }
            }

            input {
                text-align: center;
                font-size: 1.5rem;
                background-color: transparent;
                border: transparent;
                border-bottom: var(--border-usp);
                padding: var(--space-sm);

                margin-block: var(--space-md);
                transition: all 0.3s ease;

                &:focus {
                    outline: none;
                }
            }

            button {
                border-radius: 12px;
                padding: 16px 32px;
                display: flex;
                width: max-content;
                gap: 8px;
                font-size: 1.1rem;
                border: transparent;
                cursor: pointer;

                color: black;
                background-color: rgb(180, 180, 180);

                transition: all 0.3s ease;

                @media (any-pointer: fine) {
                    &:hover {
                        scale: 1.03;
                        transition: all 0.3s ease;
                    }
                }
                &:focus-visible {
                    outline: 5px solid yellow;
                    outline-offset: 3px;
                }
            }
        }
    }
</style>
