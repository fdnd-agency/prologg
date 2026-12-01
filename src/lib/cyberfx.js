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
    }, 80);

    return function stopCyberFx() {
        clearInterval(flicker);
        fx.remove();
    };
}
