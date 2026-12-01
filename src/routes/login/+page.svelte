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

<h1>Log in</h1>

<form method="POST" use:enhance>
    <label>
        16-digit number
        <input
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
    </label>
    <button type="submit">Log in</button>

    {#if form?.error}
        <p style="color: red">{form.error}</p>
    {/if}
</form>

<style>
    input {
        width: min-content;
    }
</style>
