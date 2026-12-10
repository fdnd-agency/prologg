<script>
    import { onMount } from "svelte";
    import "leaflet/dist/leaflet.css";

    let mapElement;
    let map;

    // vaste plek (Wibautstraat 2-4), in de volgende stap de echte locatie
    const startPosition = [52.3597, 4.9087];

    onMount(() => {
        // leaflet gebruikt `window`, dus pas in de browser laden (niet op de server)
        import("leaflet").then(({ default: L }) => {
            map = L.map(mapElement, {
                center: startPosition,
                zoom: 15,
                zoomControl: false
            });

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap contributors"
            }).addTo(map);

            // markerkleur uit app.css halen
            const markerColor = getComputedStyle(mapElement).getPropertyValue("--alert-color");

            marker = L.circleMarker(startPosition, {
                radius: 9,
                color: "#fff",
                weight: 3,
                fillColor: markerColor,
                fillOpacity: 1
            }).addTo(map);
        });

        // map opruimen als je de pagina verlaat
        return () => map?.remove();
    });
</script>

<svelte:head>
    <title>Locationlog | Prologg</title>
</svelte:head>

<section class="location-log">
    <div class="map" bind:this={mapElement}></div>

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

<style>
    .location-log {
        position: relative;
        min-height: 100dvh;
        display: grid;
        grid-template-rows: auto auto 1fr;
        gap: var(--space-md);
        padding-bottom: var(--space-xl);
    }

    .map {
        position: absolute;
        inset: 0;
        z-index: -1;
    }

    .topbar {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        padding: var(--space-sm) var(--space-md);
        background-color: var(--background-color-secondary);

        h1 {
            grid-column: 2;
            font-size: var(--font-size-body);
        }
    }

    .icon-button {
        justify-self: end;
        display: grid;
        place-items: center;
        min-inline-size: 2.75rem;
        min-block-size: 2.75rem;
        border: none;
        background: transparent;
        color: var(--color-text-primary);
        cursor: pointer;

        &:focus-visible {
            outline: 3px solid var(--color-background-accent);
            outline-offset: 3px;
        }
    }

    .status {
        display: grid;
        gap: var(--space-xs);
        margin-inline: var(--space-md);
        padding: var(--space-md);
        border-radius: var(--radius-card);
        background-color: var(--background-color-secondary);
        color: light-dark(var(--text-color-primary), var(--color-text-secondary));
        filter: var(--filter-shadow-card);

        /* groter scherm: article niet meer over de hele breedte */
        @media (min-width: 768px) {
            justify-self: start;
            inline-size: 24rem;
            margin-inline: var(--space-lg);
        }

        time {
            font-family: var(--font-mono);
            font-size: 0.85rem;
            opacity: 0.8;
        }

        p {
            display: flex;
            align-items: center;
            gap: var(--space-xs);
        }
    }

    .start {
        padding-bottom: var(--space-xxl); /* tijdelijke ruimte voor de bottomnav */
        align-self: end;
        justify-self: center;
        display: grid;
        justify-items: center;
        gap: var(--space-sm);

        button {
            inline-size: 6rem;
            aspect-ratio: 1;
            border: 4px solid var(--white);
            border-radius: 50%;
            background: linear-gradient( 90deg,
                rgba(169, 54, 41, 1) 0%,
                rgba(253, 115, 97, 1) 100%);
            font-family: var(--font-heading);
            font-weight: 700;
            text-transform: uppercase;
            filter: var(--filter-shadow-card);
            cursor: pointer;
            color: var(--white);

            @media (min-width: 768px) {
                inline-size: 7.5rem;
                font-size: 1.25rem;
            }

            &:active {
                scale: 0.96;
            }

            &:focus-visible {
                outline: 3px solid var(--color-background-accent);
                outline-offset: 4px;
            }
        }

        p {
            padding: var(--space-xs) var(--space-md);
            border-radius: 999px;
            background-color: var(--color-background-button-light);
            color: var(--text-color-button);
            font-size: 0.8rem;
            filter: var(--filter-shadow-card-sm);
        }
    }
</style>