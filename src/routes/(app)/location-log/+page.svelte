<svelte:head>
    <title>Locationlog | Prologg</title>
</svelte:head>

<section class="location-log">
    <header class="topbar">
        <h1>Locationlog</h1>
        <button type="button" class="icon-button" title="Hide location">
            <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
        </button>
    </header>

    <article class="status">
        <time datetime="2026-11-10T08:01">Monday 10 November 08:01</time>
        <h2>Enable location</h2>
        <p>
            <svg viewBox="0 0 24 24" width="14" height="14">
                <path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="12" cy="10" r="2.5" fill="currentColor" />
            </svg>
            Now: Wibautstraat 2-4
        </p>
    </article>

    <div class="start">
        <button type="button">Start</button>
        <p>Start to log every 5 minutes</p>
    </div>
</section>
