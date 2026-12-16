<script>
    import { onMount } from "svelte";
    import "leaflet/dist/leaflet.css";

    let mapElement;
    let map;
    let address = $state("");

    // startpunt van de kaart tot de echte locatie bekend is (Wibautstraat 2-4)
    const startPosition = [52.3597, 4.9087];

    // straatnaam opzoeken bij coördinaten (OpenStreetMap Nominatim)
    async function getStreetName(lat, lng) {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
            const data = await response.json();
            const { road, house_number } = data.address;
            address = house_number ? `${road} ${house_number}` : road ?? data.display_name;
        } catch {
            address = "Street name not found";
        }
    }

    // vervang de svg door de inhoud van marker.svg
    const markerSvg = `
        <svg width="27" height="41" viewBox="0 0 27 41" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path opacity="0.04" d="M13.5 40.0508C19.299 40.0508 24 37.7003 24 34.8008C24 31.9013 19.299 29.5508 13.5 29.5508C7.70101 29.5508 3 31.9013 3 34.8008C3 37.7003 7.70101 40.0508 13.5 40.0508Z" fill="black"/><path opacity="0.04" d="M13.5 40.0508C19.299 40.0508 24 37.7003 24 34.8008C24 31.9013 19.299 29.5508 13.5 29.5508C7.70101 29.5508 3 31.9013 3 34.8008C3 37.7003 7.70101 40.0508 13.5 40.0508Z" fill="black"/><path opacity="0.04" d="M13.5 39.5728C18.7467 39.5728 23 37.436 23 34.8001C23 32.1642 18.7467 30.0273 13.5 30.0273C8.25329 30.0273 4 32.1642 4 34.8001C4 37.436 8.25329 39.5728 13.5 39.5728Z" fill="black"/><path opacity="0.04" d="M13.5 39.0969C18.1944 39.0969 22 37.1737 22 34.8014C22 32.429 18.1944 30.5059 13.5 30.5059C8.80558 30.5059 5 32.429 5 34.8014C5 37.1737 8.80558 39.0969 13.5 39.0969Z" fill="black"/><path opacity="0.04" d="M13.5 38.6189C17.6421 38.6189 21 36.9094 21 34.8006C21 32.6919 17.6421 30.9824 13.5 30.9824C9.35786 30.9824 6 32.6919 6 34.8006C6 36.9094 9.35786 38.6189 13.5 38.6189Z" fill="black"/><path opacity="0.04" d="M13.5 38.1409C17.0899 38.1409 20 36.6451 20 34.7999C20 32.9548 17.0899 31.459 13.5 31.459C9.91015 31.459 7 32.9548 7 34.7999C7 36.6451 9.91015 38.1409 13.5 38.1409Z" fill="black"/><path opacity="0.04" d="M13.5 37.6648C16.5376 37.6648 19 36.3827 19 34.8012C19 33.2196 16.5376 31.9375 13.5 31.9375C10.4624 31.9375 8 33.2196 8 34.8012C8 36.3827 10.4624 37.6648 13.5 37.6648Z" fill="black"/><path opacity="0.04" d="M13.5 37.1868C15.9853 37.1868 18 36.1184 18 34.8004C18 33.4825 15.9853 32.4141 13.5 32.4141C11.0147 32.4141 9 33.4825 9 34.8004C9 36.1184 11.0147 37.1868 13.5 37.1868Z" fill="black"/><path d="M27 13.5C27 19.0746 20.25 27 14.75 34.5C14.0167 35.5 12.9833 35.5 12.25 34.5C6.75 27 0 19.2226 0 13.5C0 6.04416 6.04416 0 13.5 0C20.9558 0 27 6.04416 27 13.5Z" fill="#A93629"/><g opacity="0.25"><path d="M13.5 0C6.04416 0 0 6.04416 0 13.5C0 19.2226 6.75 27 12.25 34.5C13 35.5227 14.0167 35.5 14.75 34.5C20.25 27 27 19.0746 27 13.5C27 6.04416 20.9558 0 13.5 0ZM13.5 1C20.4154 1 26 6.5846 26 13.5C26 15.8987 24.4956 19.1814 22.2207 22.7383C19.9458 26.2951 16.7051 30.1422 13.9434 33.9082C13.7434 34.1808 13.6127 34.3227 13.5 34.4414C13.3873 34.3227 13.2566 34.1808 13.0566 33.9082C10.2845 30.128 7.41487 26.3142 5.01562 22.7734C2.61638 19.2327 1 15.9535 1 13.5C1 6.5846 6.5846 1 13.5 1Z" fill="black"/></g><path opacity="0.25" d="M13.5 19C16.5376 19 19 16.5376 19 13.5C19 10.4624 16.5376 8 13.5 8C10.4624 8 8 10.4624 8 13.5C8 16.5376 10.4624 19 13.5 19Z" fill="black"/><path d="M13.5 19C16.5376 19 19 16.5376 19 13.5C19 10.4624 16.5376 8 13.5 8C10.4624 8 8 10.4624 8 13.5C8 16.5376 10.4624 19 13.5 19Z" fill="white"/>
        </svg>
    `;

    onMount(() => {
        // pas tonen als JavaScript werkt, anders blijft "Searching…" staan
        address = "Searching…";

        // leaflet gebruikt `window`, dus pas in de browser laden (niet op de server)
        import("leaflet").then(({ default: L }) => {
            map = L.map(mapElement, {
                center: startPosition,
                zoom: 15,
                zoomControl: false,
                attributionControl: false
            });

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19
            }).addTo(map);

            const pinIcon = L.divIcon({
                className: "pin",
                html: markerSvg,
                iconSize: [27, 41],    // breedte, hoogte
                iconAnchor: [13.5, 35] // punt van de pin
            });

            const marker = L.marker(startPosition, {
                icon: pinIcon,
                title: "Jouw locatie"
            }).addTo(map);

            // echte locatie één keer ophalen (browser vraagt eerst om toestemming)
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const { latitude, longitude } = pos.coords;
                    marker.setLatLng([latitude, longitude]);
                    map.setView([latitude, longitude], 17);
                    getStreetName(latitude, longitude);
                },
                () => {
                    address = "Location not available";
                }
            );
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
            <span>
                Now: {address}
                <noscript>location is not available</noscript>
            </span>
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
<<<<<<< Updated upstream:src/routes/(app)/evidence/location/track/+page.svelte
        padding-top: calc(var(--top-nav-space) + var(--space-md));    }
=======
        padding-bottom: var(--space-xl);
    }
>>>>>>> Stashed changes:src/routes/(app)/location-log/+page.svelte

    .map {
        position: absolute;
        inset: 0;
        z-index: -1;
        background-color: var(--color-background-dark); /* zichtbaar zolang de kaart niet geladen is */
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
        background-color: var(--color-background-card-dark);
        color: var(--white);
        filter: var(--filter-shadow-card);

        /* groter scherm: article niet meer over de hele breedte */
        @media (min-width: 768px) {
            justify-self: start;
            inline-size: 24rem;
            margin-inline: var(--space-lg);
        }

        h2 {
            color: inherit;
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
                outline: 3px solid var(--alert-color);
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