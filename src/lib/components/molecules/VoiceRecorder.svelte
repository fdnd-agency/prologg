<script>
    import { enhance } from "$app/forms";
    import Button from "$lib/components/atoms/Button.svelte";
    import Duration from "$lib/components/atoms/Duration.svelte";
    import ErrorMessage from "$lib/components/atoms/ErrorMessage.svelte";
    import StatusBadge from "$lib/components/atoms/StatusBadge.svelte";

    // teksten per status op 1 plek
    // idle -> recording -> recorded (en dan kan je opnieuw opnemen)
    const statusTexts = {
        idle: { badge: "Ready", button: "Start recording" },
        recording: { badge: "Recording", variant: "recording", button: "Stop recording" },
        recorded: { badge: "Recorded", variant: "done", button: "Record again" },
        saved: { badge: "Saved", variant: "done", button: "Record new memo" },
    };

    // foutmeldingen van de microfoon, error.name is een van deze
    // https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia#exceptions
    const microphoneErrors = {
        NotAllowedError:
            "Prologg is not allowed to use your microphone. To allow it on Android (Chrome): tap the icon left of the web address › Permissions › Microphone › Allow. On iPhone (Safari): tap “aA” in the address bar › Website Settings › Microphone › Allow. Then try again.",
        NotFoundError:
            "No microphone was found. Connect a microphone and try again.",
        NotReadableError:
            "Your microphone is in use by another app. Close that app and try again.",
    };
    const startError = "The recording could not start. Try again.";

    let status = $state("idle");
    let texts = $derived(statusTexts[status]);
    // alleen true als de browser kan opnemen, zie $effect
    let hasRecorder = $state(false);
    let errorMessage = $state(null);

    // timer tijdens opnemen, in seconden
    let elapsed = $state(0);
    let startedAt = 0;
    let timerInterval = null;

    let recorder = null;
    // de opname zelf, pas klaar na recorder.onstop
    let audioBlob = $state(null);
    let isUploading = $state(false);
    // daarmee kan <audio> de opname afspelen
    let audioUrl = $state(null);

    // nieuwe opname? dan de oude url opruimen
    $effect(() => {
        if (!audioBlob) {
            audioUrl = null;
            return;
        }
        const url = URL.createObjectURL(audioBlob);
        audioUrl = url;
        return () => URL.revokeObjectURL(url);
    });

    // window bestaat alleen in de browser, daarom in $effect (draait niet op de server)
    // geen MediaRecorder (geen js, oude browser, geen https)? dan zie je alleen een melding
    $effect(() => {
        hasRecorder =
            "MediaRecorder" in window &&
            Boolean(navigator.mediaDevices?.getUserMedia);

        // dit draait als je weggaat van de pagina: microfoon en timer uit
        return () => {
            clearInterval(timerInterval);
            if (recorder?.state === "recording") recorder.stop();
        };
    });

    // 1 knop: starten of stoppen, ligt aan de status
    function toggleRecording() {
        if (status === "recording") {
            stopRecording();
        } else {
            startRecording();
        }
    }

    async function startRecording() {
        errorMessage = null;
        audioBlob = null;

        // vraagt de eerste keer om toestemming voor de microfoon
        // geweigerd = error, dan laten we zien hoe je het aanzet en stopt het hier
        const stream = await navigator.mediaDevices
            .getUserMedia({ audio: true })
            .catch((error) => {
                errorMessage = microphoneErrors[error.name] ?? startError;
            });
        if (!stream) return;

        recorder = new MediaRecorder(stream);

        // de browser geeft de audio in stukjes, die plakken we na het stoppen aan elkaar
        const chunks = [];
        recorder.ondataavailable = (event) => chunks.push(event.data);

        // gaat af na recorder.stop()
        // microfoon uit, anders blijft de browser laten zien dat hij aan staat
        recorder.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            audioBlob = new Blob(chunks, { type: recorder.mimeType });
        };

        recorder.start();
        elapsed = 0;
        startedAt = Date.now();
        // 4x per seconde updaten zodat de seconden niet verspringen
        timerInterval = setInterval(() => {
            elapsed = Math.floor((Date.now() - startedAt) / 1000);
        }, 250);
        status = "recording";
    }

    function stopRecording() {
        clearInterval(timerInterval);
        recorder.stop();
        status = "recorded";
    }

    // de opname zit niet in een input, dus die stoppen we zelf in de formData
    function handleUpload({ formData, cancel }) {
        if (isUploading || !audioBlob) return cancel();

        isUploading = true;
        errorMessage = null;
        // extensie uit het type halen, bv. audio/webm;codecs=opus -> webm
        const extension = audioBlob.type.split(/[/;]/)[1] || "webm";
        formData.set("audio", audioBlob, `voice-memo.${extension}`);
        // lengte in seconden, voor het overzicht
        formData.set("duration", String(elapsed));

        return async ({ result }) => {
            if (result.type === "success") {
                status = "saved";
            } else if (result.type === "failure") {
                errorMessage = result.data?.error;
            } else {
                errorMessage =
                    "Something went wrong. Check your connection and try again.";
            }
            isUploading = false;
        };
    }
</script>

<!-- data-status: daarmee verandert de knop (css) -->
<article class="voice-recorder" data-status={status}>
    <!-- badge zit in een <output>, dus screenreaders lezen de nieuwe status voor -->
    <StatusBadge label={texts.badge} variant={texts.variant} />

    {#if hasRecorder}
        <!-- geen <output> hier, anders leest hij elke seconde voor -->
        <p class="timer"><Duration totalSeconds={elapsed} /></p>

        <!-- de rode cirkel en het icoon zijn ::before en ::after, de tekst staat eronder -->
        <button type="button" onclick={toggleRecording}>
            <span>{texts.button}</span>
        </button>

        <!-- terugluisteren, controls geeft de play-knop van de browser -->
        {#if audioUrl && status !== "recording"}
            <figure>
                <figcaption>Listen to your recording</figcaption>
                <audio controls src={audioUrl}></audio>
            </figure>
        {/if}

        {#if status === "recorded" && audioBlob}
            <form
                method="POST"
                action="?/upload"
                enctype="multipart/form-data"
                use:enhance={handleUpload}
            >
                <Button type="submit">
                    {isUploading ? "Saving…" : "Save recording"}
                </Button>
            </form>
        {/if}
    {:else}
        <p>To record, use a browser with JavaScript turned on.</p>
    {/if}

    {#if errorMessage}
        <ErrorMessage>{errorMessage}</ErrorMessage>
    {/if}

    {#if status === "saved"}
        <p>Your recording is saved. <a href="/evidence/voicememo">View all voice memos</a></p>
    {:else}
        <p>Not saved yet: your recording is gone when you leave this page.</p>
    {/if}
</article>

<style>
    .voice-recorder {
        --color-muted: color-mix(in srgb, currentColor 65%, transparent);
        --record-button-size: 5.5rem;
        --icon-size: 1.75rem;
        /* dunne ring om de knop, met een randje achtergrondkleur ertussen */
        --ring-gap: 0 0 0 0.375rem var(--background-color-primary);
        --ring-color: color-mix(in srgb, var(--alert-color) 40%, transparent);
        /* ruimte onderin voor de vaste navigatie */
        --nav-space: 7rem;

        display: grid;
        justify-items: center;
        align-content: center;
        gap: var(--space-md);
        min-block-size: 100dvh;
        padding: var(--space-xl) var(--space-md) var(--nav-space);
        text-align: center;

        .timer {
            margin-block-end: var(--space-xxl);
            font-size: clamp(3.5rem, 2.5rem + 5vw, 5rem);
            font-weight: 600;
            line-height: 1;
            letter-spacing: -0.03em;
            /* alle cijfers even breed, anders springt de timer heen en weer */
            font-variant-numeric: tabular-nums;
            color: var(--color-muted);
        }

        /* cirkel en icoon op dezelfde plek (grid-area), tekst eronder */
        > button {
            display: grid;
            grid-template-areas: "circle" "label";
            justify-items: center;
            gap: var(--space-md);
            padding: var(--space-sm);
            border: none;
            border-radius: var(--radius-card);
            font: inherit;
            color: inherit;
            background: none;
            cursor: pointer;

            /* rode cirkel */
            &::before {
                content: "";
                grid-area: circle;
                inline-size: var(--record-button-size);
                aspect-ratio: 1;
                border-radius: 50%;
                background: var(--gradient-record);
                box-shadow:
                    var(--ring-gap),
                    0 0 0 0.5rem var(--ring-color);
            }

            /* icoon, standaard een rondje (opnemen) */
            &::after {
                content: "";
                grid-area: circle;
                align-self: center;
                inline-size: var(--icon-size);
                aspect-ratio: 1;
                border-radius: 50%;
                background-color: var(--color-icon-record);
            }

            span {
                font-weight: 600;
            }

            &:hover {
                --ring-color: var(--alert-color);
            }

            &:focus-visible {
                outline: 3px solid var(--color-background-accent);
                outline-offset: 3px;
            }

            @media (prefers-reduced-motion: no-preference) {
                &::before {
                    transition:
                        box-shadow 0.2s ease,
                        scale 0.2s ease;
                }

                &:active::before {
                    scale: 0.95;
                }
            }
        }

        figure {
            display: grid;
            justify-items: center;
            gap: var(--space-sm);
            inline-size: min(100%, 20rem);

            figcaption {
                font-size: 0.875rem;
                color: var(--color-muted);
            }

            audio {
                inline-size: 100%;
            }
        }

        > p:last-child {
            margin-block-start: var(--space-xl);
            font-size: 0.875rem;
            color: var(--color-muted);
        }
    }

    /* tijdens opnemen: timer in volle kleur, vierkantje = stoppen en de ring pulseert */
    [data-status="recording"] {
        .timer {
            color: var(--text-color-big);
        }

        > button::after {
            inline-size: 1.5rem;
            border-radius: 0.25rem;
        }

        @media (prefers-reduced-motion: no-preference) {
            > button::before {
                animation: pulse 1.6s ease-in-out infinite;
            }
        }
    }

    /* ring wordt groter en vervaagt */
    @keyframes pulse {
        50% {
            box-shadow:
                var(--ring-gap),
                0 0 0 1rem color-mix(in srgb, var(--alert-color) 15%, transparent);
        }
    }
</style>
