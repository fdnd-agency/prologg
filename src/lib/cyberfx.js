import { createAsciiFace } from './asciiface.js';
import { createPopupWindows } from './popupwindows.js';

// Moving "cyberpunk" decorations shown while the language scramble runs.
// Everything lives in one overlay appended to <html> (not <body>), so the
// body.cyberpunk styles and the text scramble don't touch it.
// Inspired by https://the-web-you-want.org/?css=sanne (snail on the borders, falling cupcakes).

const GLYPHS = '01アイウエオカキクケコサシスセソ<>/\\[]{}#*+=?';
const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const rand = (min, max) => min + Math.random() * (max - min);

// elements that get a neon runner racing around their border
const RUNNER_TARGETS = 'h1, h2, h3, img, button, a, li';
const MAX_RUNNERS = 14;
const RAIN_DROPS = 28;
const RAIN_COLUMNS = 40;
const RAIN_COLORS = ['#b026ff', '#ff1744', '#e040fb', '#ff2d55'];
// katakana + a few kanji, like the classic "hacker rain"
const KANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン日月火水木金土東京夜電脳';
const randomKana = () => KANA[Math.floor(Math.random() * KANA.length)];
const kanaString = (n) => Array.from({ length: n }, randomKana).join('');
const SIGN_WORDS = [
    '東京', 'ラーメン', '酒場', '居酒屋', '電脳', '夜', 'ネオン',
    '未来都市', 'カラオケ', '寿司', '翻訳中', '言語', '新宿', '営業中'
];

// Binary wizard: a silhouette mask; every letter becomes a flickering 0 or 1.
// H = hat, * = hat star, F = face (spaces inside are the eyes), B = beard,
// R = robe, S = staff, O = orb. Spaces stay empty.
const WIZARD = [
    '                 H                   ',
    '                HH                   ',
    '               HHH             OOO   ',
    '              HHHH            OOOOO  ',
    '             HHHHHH           OOOOO  ',
    '            HHH*HHH            OOO   ',
    '           HHHHHHHHH            S    ',
    '          HHHHHHHHHHH           S    ',
    '         HHHHHHH*HHHHH          S    ',
    '    HHHHHHHHHHHHHHHHHHHHHHH     S    ',
    '      HHHHHHHHHHHHHHHHHHH       S    ',
    '          FFFFFFFFFFF           S    ',
    '          FF  FFF  FF           S    ',
    '          FFFFFFFFFFF           S    ',
    '         BBBBBBBBBBBBB        RRS    ',
    '        RBBBBBBBBBBBBBR      RRRS    ',
    '       RRBBBBBBBBBBBBBRR    RRR S    ',
    '      RRRRBBBBBBBBBBBRRRRRRRRR  S    ',
    '     RRRRRBBBBBBBBBBBRRRRRRR    S    ',
    '     RRRRRRBBBBBBBBBRRRRRR      S    ',
    '    RRRRRRRRBBBBBBBRRRRRRR      S    ',
    '    RRRRRRRRRBBBBBRRRRRRRR      S    ',
    '   RRRRRRRRRRRBBBRRRRRRRRRR     S    ',
    '   RRRRRRRRRRRRBRRRRRRRRRRR     S    ',
    '  RRRRRRRRRRRRRRRRRRRRRRRRRR    S    ',
    '  RRRRRRRRRRRRRRRRRRRRRRRRRR    S    ',
    ' RRRRRRRRRRRRRRRRRRRRRRRRRRRR   S    ',
    ' RRRRRRRRRRRRRRRRRRRRRRRRRRRR   S    ',
    'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR  S    '
];
const WIZARD_PARTS = { H: 'hat', '*': 'star', F: 'face', B: 'beard', R: 'robe', S: 'staff', O: 'orb' };

// the character drawn in one cell of the given part ('hat', 'robe', ...)
function bitFor(part) {
    // TODO(human)
    return Math.random() < 0.5 ? '0' : '1';
}

const bits = (run) => Array.from({ length: run.length }, () => bitFor(run.part)).join('');

// turns the mask into <pre> rows of spans, one span per run of the same part
function buildWizard() {
    const wizard = document.createElement('pre');
    wizard.className = 'cyber-fx__wizard';
    const runs = [];

    for (const line of WIZARD) {
        const row = document.createElement('span');
        row.className = 'cyber-fx__wizard-row';

        for (const [chunk] of line.matchAll(/(.)\1*/g)) {
            const part = WIZARD_PARTS[chunk[0]];
            if (!part) {
                row.append(chunk); // empty space keeps its width
                continue;
            }
            const span = document.createElement('span');
            span.className = `cyber-fx__wizard--${part}`;
            const run = { el: span, part, length: chunk.length };
            span.textContent = bits(run);
            row.append(span);
            runs.push(run);
        }

        wizard.append(row, '\n');
    }

    return { wizard, runs };
}

// Repel: everything within REPEL_RADIUS px of the pointer is pushed outwards,
// up to REPEL_FORCE px when it sits right under the cursor.
const REPEL_TARGETS = 'h1, h2, h3, h4, p, img, svg, button, a, li, label, input';
const REPEL_RADIUS = 260;
const REPEL_FORCE = 240;
const REPEL_EASE = 0.35; // how quickly elements glide to / back from their pushed spot

function startRepel(getElements) {
    const pointer = { x: null, y: null };
    const offsets = new Map(); // element -> current {x, y} push
    const onMove = (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
    };
    addEventListener('pointermove', onMove, { passive: true });

    let frame;
    function tick() {
        for (const el of getElements()) {
            const offset = offsets.get(el) ?? { x: 0, y: 0 };
            const rect = el.getBoundingClientRect();
            // subtract our own push, so the element's resting spot is measured, not where we moved it
            const cx = rect.left + rect.width / 2 - offset.x;
            const cy = rect.top + rect.height / 2 - offset.y;

            let targetX = 0;
            let targetY = 0;
            if (pointer.x !== null) {
                const dx = cx - pointer.x;
                const dy = cy - pointer.y;
                const distance = Math.hypot(dx, dy) || 1;
                if (distance < REPEL_RADIUS) {
                    const push = (1 - distance / REPEL_RADIUS) * REPEL_FORCE;
                    targetX = (dx / distance) * push;
                    targetY = (dy / distance) * push;
                }
            }

            offset.x += (targetX - offset.x) * REPEL_EASE;
            offset.y += (targetY - offset.y) * REPEL_EASE;
            offsets.set(el, offset);
            // `transform` stacks on top of the `translate` the CSS animations use
            el.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);

    return function stopRepel() {
        removeEventListener('pointermove', onMove);
        cancelAnimationFrame(frame);
        for (const el of offsets.keys()) el.style.removeProperty('transform');
    };
}

function isInViewport(rect) {
    return (
        rect.width > 24 &&
        rect.height > 16 &&
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.top < innerHeight &&
        rect.left < innerWidth
    );
}

export function startCyberFx() {
    const fx = document.createElement('div');
    fx.className = 'cyber-fx';
    fx.setAttribute('aria-hidden', 'true');

    // 1. runners: a glowing glyph travelling around the border of visible elements
    const targets = [...document.body.querySelectorAll(RUNNER_TARGETS)]
        .map((el) => el.getBoundingClientRect())
        .filter(isInViewport)
        .slice(0, MAX_RUNNERS);

    for (const rect of targets) {
        const track = document.createElement('div');
        track.className = 'cyber-fx__track';
        track.style.cssText = `top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px`;

        const runner = document.createElement('span');
        runner.className = 'cyber-fx__runner';
        runner.textContent = randomGlyph();
        runner.style.animationDuration = `${rand(0.9, 1.6)}s`;
        runner.style.animationDelay = `${-rand(0, 1.5)}s`;

        track.append(runner);
        fx.append(track);
    }

    // 2. glyph rain: characters dropping from the top and bouncing off the bottom
    const drops = [];
    for (let i = 0; i < RAIN_DROPS; i++) {
        const drop = document.createElement('span');
        drop.className = 'cyber-fx__drop';
        drop.textContent = randomGlyph();
        drop.style.left = `${rand(0, 100)}%`;
        drop.style.fontSize = `${rand(1, 2.4)}rem`;
        drop.style.animationDuration = `${rand(0.8, 1.6)}s`;
        drop.style.animationDelay = `${-rand(0, 0.6)}s`;
        fx.append(drop);
        drops.push(drop);
    }

    // 3. hacker rain: thin columns of small Japanese characters falling down (purple / red)
    const columns = [];
    for (let i = 0; i < RAIN_COLUMNS; i++) {
        const column = document.createElement('span');
        column.className = 'cyber-fx__column';
        column.textContent = kanaString(Math.floor(rand(8, 22)));
        column.style.setProperty('--rain-color', RAIN_COLORS[i % RAIN_COLORS.length]);
        column.style.left = `${(i / RAIN_COLUMNS) * 100 + rand(-1, 1)}%`;
        column.style.fontSize = `${rand(0.7, 1.05)}rem`;
        column.style.animationDuration = `${rand(0.9, 2)}s`;
        // negative delay so the rain is already falling when the effect starts
        column.style.animationDelay = `${-rand(0, 2)}s`;
        fx.append(column);
        columns.push(column);
    }

    // 4. a turning 3D face made of symbols, behind the wizard
    const face = createAsciiFace();
    fx.append(face.element);

    // 5. retro popup windows that keep popping up until the screen is full
    const popups = createPopupWindows();
    fx.append(popups.element);

    // 6. the binary wizard, in the middle of everything
    const { wizard, runs: wizardRuns } = buildWizard();
    fx.append(wizard);

    document.documentElement.append(fx);

    // keep the glyphs flickering, like the scrambled text
    const flicker = setInterval(() => {
        for (const el of fx.querySelectorAll('.cyber-fx__runner, .cyber-fx__drop')) {
            if (Math.random() < 0.5) el.textContent = randomGlyph();
        }
        for (const column of columns) {
            const chars = [...column.textContent];
            chars[Math.floor(Math.random() * chars.length)] = randomKana();
            column.textContent = chars.join('');
        }
        for (const run of wizardRuns) {
            if (Math.random() < 0.6) run.el.textContent = bits(run);
        }
    }, 80);

    // 7. repel: page content + rain + wizard bits flee from the cursor.
    // Only the innermost targets, so an <a> inside an <li> isn't pushed twice.
    const pageItems = [...document.body.querySelectorAll(REPEL_TARGETS)].filter(
        (el) => !el.querySelector(REPEL_TARGETS) && isInViewport(el.getBoundingClientRect())
    );
    const fxItems = [...drops, ...columns, ...wizardRuns.map((run) => run.el)];
    const allItems = [...pageItems, ...fxItems];
    const stopRepel = startRepel(() => allItems);

    return function stopCyberFx() {
        clearInterval(flicker);
        face.stop();
        popups.stop();
        stopRepel();
        fx.remove();
    };
}
