<script>
    // totalSeconds: lengte in hele seconden, laat het zien als 00:14:32
    let { totalSeconds } = $props();

    let hours = $derived(Math.floor(totalSeconds / 3600));
    let minutes = $derived(Math.floor(totalSeconds / 60) % 60);
    let seconds = $derived(totalSeconds % 60);

    // 5 -> "05"
    const pad = (number) => String(number).padStart(2, "0");
</script>

<time datetime="PT{hours}H{minutes}M{seconds}S">{pad(hours)}:{pad(minutes)}:{pad(seconds)}</time>
