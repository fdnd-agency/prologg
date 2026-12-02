// Retro popup windows that keep popping up during the cyberpunk effect
// (see cyberfx.js) until they cover the whole screen. Each one shows a moving
// ASCII pattern.

const FILL_MS = 5000; // time until the screen is completely covered
const OVERLAP = 0.7; // grid step as a fraction of a window's size (< 1 = windows overlap)
const BODY_COLS = 24;
const BODY_ROWS = 12;
const FRAME_MS = 100;
const PATTERN = ' .·:+=oO0@'; // dark -> bright

const rand = (min, max) => min + Math.random() * (max - min);
const hex6 = () => Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');

// shuffled grid of spots covering the viewport, so popups appear "everywhere at random"
function fillPositions(width, height) {
    const stepX = width * OVERLAP;
    const stepY = height * OVERLAP;
    const spots = [];
    for (let y = -height * 0.3; y < innerHeight; y += stepY) {
        for (let x = -width * 0.3; x < innerWidth; x += stepX) {
            spots.push({ x: x + rand(-0.15, 0.15) * width, y: y + rand(-0.15, 0.15) * height });
        }
    }
    // Fisher-Yates shuffle
    for (let i = spots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    return spots;
}

// "plasma": a few overlapping sine waves, each window with its own frequencies
function pattern({ fx, fy, fd, phase }, time) {
    let out = '';
    for (let y = 0; y < BODY_ROWS; y++) {
        for (let x = 0; x < BODY_COLS; x++) {
            const v =
                Math.sin(x * fx + time) +
                Math.sin(y * fy - time * 1.3) +
                Math.sin((x + y) * fd + phase + time * 0.7);
            // v is in [-3, 3] -> map to [0, 1]
            out += PATTERN[Math.floor(((v + 3) / 6) * (PATTERN.length - 0.001))];
        }
        out += '\n';
    }
    return out;
}

function makeWindow(x, y) {
    const win = document.createElement('div');
    win.className = 'cyber-fx__window';
    win.style.left = `${x}px`;
    win.style.top = `${y}px`;

    const bar = document.createElement('div');
    bar.className = 'cyber-fx__window-bar';
    bar.textContent = `0x${hex6()}`;
    const close = document.createElement('span');
    close.className = 'cyber-fx__window-close';
    close.textContent = '×';
    bar.append(close);

    const body = document.createElement('pre');
    body.className = 'cyber-fx__window-body';

    win.append(bar, body);
    const wave = { fx: rand(0.15, 0.5), fy: rand(0.2, 0.7), fd: rand(0.1, 0.35), phase: rand(0, 6) };
    body.textContent = pattern(wave, 0);
    return { win, body, wave };
}

export function createPopupWindows() {
    const layer = document.createElement('div');
    layer.className = 'cyber-fx__windows';

    const windows = [];
    let spots = null; // built after the first window is on screen, so we know the real size

    function spawn(x, y) {
        const popup = makeWindow(x, y);
        layer.append(popup.win);
        windows.push(popup);
        return popup;
    }

    const start = performance.now();
    let last = 0;
    let frame;
    function tick(now) {
        const elapsed = now - start;

        if (!spots) {
            const first = spawn(rand(0, innerWidth * 0.8), rand(0, innerHeight * 0.8));
            // offsetWidth ignores the pop-in `scale` animation (getBoundingClientRect wouldn't)
            const { offsetWidth, offsetHeight } = first.win;
            spots = fillPositions(offsetWidth || 160, offsetHeight || 150);
        }

        // ease-in: a few popups at first, then faster and faster until the screen is full
        const progress = Math.min(1, elapsed / FILL_MS);
        const target = Math.ceil(spots.length * progress * progress);
        while (windows.length - 1 < target && spots.length > windows.length - 1) {
            const spot = spots[windows.length - 1];
            spawn(spot.x, spot.y);
        }

        if (now - last >= FRAME_MS) {
            last = now;
            const time = elapsed / 400;
            for (const { body, wave } of windows) body.textContent = pattern(wave, time);
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);

    return {
        element: layer,
        stop: () => cancelAnimationFrame(frame)
    };
}
