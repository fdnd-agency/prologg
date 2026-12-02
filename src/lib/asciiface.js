// 3D face made of symbols, shown during the cyberpunk effect (see cyberfx.js).
// A tiny ray-marcher: the head is a signed distance function (SDF) built from
// blended ellipsoids, lit by one light, and every screen cell is drawn as a
// character whose "density" matches how bright that spot is. The head slowly
// turns, so the shading moves and the depth reads as real 3D.

const RAMP = ' .,:;-~=+*xoX#%@'; // dark -> bright
const COLS = 72;
const ROWS = 44;
const CELL_H = 2.6 / ROWS; // world units per text row
const CELL_W = CELL_H * 0.55; // monospace cells are ~0.55x as wide as tall
const MAX_STEPS = 48;
const FRAME_MS = 66; // ~15 fps is plenty for text and keeps the CPU calm

// ---------- SDF helpers ----------

function ellipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
    const x = (px - cx) / rx;
    const y = (py - cy) / ry;
    const z = (pz - cz) / rz;
    const k0 = Math.sqrt(x * x + y * y + z * z);
    const k1 = Math.sqrt((x * x) / (rx * rx) + (y * y) / (ry * ry) + (z * z) / (rz * rz)) || 1e-6;
    return (k0 * (k0 - 1)) / k1;
}

// smooth union / smooth subtraction: blend shapes like clay instead of hard seams
function smin(a, b, k) {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a, b, k) => -smin(-a, -b, k);

// the head; +z points at the viewer, +y is up. `ax` mirrors paired features (eyes, cheeks, ears).
function head(px, py, pz) {
    const ax = Math.abs(px);
    let d = ellipsoid(px, py, pz, 0, 0.05, 0, 0.72, 0.95, 0.8); // skull
    d = smin(d, ellipsoid(px, py, pz, 0, -0.62, 0.25, 0.42, 0.35, 0.5), 0.2); // jaw + chin
    d = smin(d, ellipsoid(px, py, pz, 0, -1.05, -0.1, 0.33, 0.5, 0.33), 0.15); // neck
    d = smin(d, ellipsoid(ax, py, pz, 0.38, -0.15, 0.45, 0.25, 0.22, 0.3), 0.15); // cheeks
    d = smin(d, ellipsoid(ax, py, pz, 0.72, 0.05, 0, 0.08, 0.2, 0.12), 0.05); // ears
    d = smin(d, ellipsoid(px, py, pz, 0, 0.32, 0.62, 0.55, 0.1, 0.15), 0.1); // brow ridge
    d = smax(d, -ellipsoid(ax, py, pz, 0.27, 0.17, 0.72, 0.2, 0.13, 0.2), 0.08); // eye sockets
    d = Math.min(d, ellipsoid(ax, py, pz, 0.27, 0.15, 0.6, 0.12, 0.1, 0.1)); // eyeballs
    d = smin(d, ellipsoid(px, py, pz, 0, -0.02, 0.76, 0.09, 0.24, 0.14), 0.08); // nose bridge
    d = smin(d, ellipsoid(px, py, pz, 0, -0.2, 0.82, 0.13, 0.1, 0.14), 0.06); // nose tip
    d = smin(d, ellipsoid(px, py, pz, 0, -0.45, 0.68, 0.24, 0.07, 0.12), 0.06); // lips
    d = smax(d, -ellipsoid(px, py, pz, 0, -0.45, 0.8, 0.22, 0.015, 0.2), 0.02); // mouth line
    return d;
}

// ---------- renderer ----------

function render(yaw, pitch) {
    // rotate the camera around the head (cheaper than rotating every SDF sample)
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rotate = (x, y, z) => {
        const x1 = x * cy + z * sy; // yaw around the y axis
        const z1 = -x * sy + z * cy;
        return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; // pitch around the x axis
    };

    const [dx, dy, dz] = rotate(0, 0, -1); // orthographic: every ray goes the same way
    const [lx, ly, lz] = rotate(-0.5, 0.45, 0.75); // light from the upper left, fixed to the camera
    const lightLen = Math.hypot(lx, ly, lz);

    let out = '';
    for (let row = 0; row < ROWS; row++) {
        const sy0 = (ROWS / 2 - row - 0.5) * CELL_H - 0.05; // slight shift so the crown has headroom
        for (let col = 0; col < COLS; col++) {
            const sx0 = (col - COLS / 2 + 0.5) * CELL_W;
            if (sx0 * sx0 + sy0 * sy0 > 2.2) {
                out += ' '; // outside the head's bounding circle: skip the march
                continue;
            }

            let [ox, oy, oz] = rotate(sx0, sy0, 2.5);
            let t = 0;
            let hit = false;
            for (let i = 0; i < MAX_STEPS && t < 5; i++) {
                const d = head(ox + dx * t, oy + dy * t, oz + dz * t);
                if (d < 0.002) { hit = true; break; }
                t += d;
            }
            if (!hit) { out += ' '; continue; }

            // surface normal from the SDF gradient (tetrahedron trick: 4 samples)
            const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t;
            const e = 0.003;
            const a = head(px + e, py - e, pz - e);
            const b = head(px - e, py - e, pz + e);
            const c = head(px - e, py + e, pz - e);
            const f = head(px + e, py + e, pz + e);
            let nx = a - b - c + f, ny = -a - b + c + f, nz = -a + b - c + f;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen; ny /= nLen; nz /= nLen;

            const diffuse = Math.max(0, (nx * lx + ny * ly + nz * lz) / lightLen);
            const rim = Math.pow(1 - Math.abs(nx * dx + ny * dy + nz * dz), 3) * 0.35; // edge glow
            const light = Math.min(1, 0.08 + diffuse * 0.85 + rim);
            out += RAMP[Math.round(light * (RAMP.length - 1))];
        }
        out += '\n';
    }
    return out;
}

// ---------- HUD (green scan readout next to the face) ----------

const hex = () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');

function hudText(yaw, progress) {
    const filled = Math.round(progress * 12);
    return [
        `> SUBJECT SCAN ...... [ACTIVE]`,
        `> ID 0x${hex()}-${hex()}`,
        `> LANG  NL <-> EN`,
        `──────────────────────────────`,
        `  YAW ${(yaw * 57.3).toFixed(0).padStart(4)}°   DEPTH ${(0.8 + Math.random() * 0.1).toFixed(2)}`,
        `  [${'█'.repeat(filled)}${'░'.repeat(12 - filled)}] ${Math.round(progress * 100)}%`,
        `──────────────────────────────`,
        `  ${Array.from({ length: 4 }, hex).join(' ')}`
    ].join('\n');
}

export function createAsciiFace() {
    const root = document.createElement('div');
    root.className = 'cyber-fx__face-wrap';
    const face = document.createElement('pre');
    face.className = 'cyber-fx__face';
    const hud = document.createElement('pre');
    hud.className = 'cyber-fx__hud';
    root.append(hud, face);

    const start = performance.now();
    let last = 0;
    let frame;

    function tick(now) {
        if (now - last >= FRAME_MS) {
            last = now;
            const time = now - start;
            const yaw = Math.sin(time * 0.0009) * 0.75;
            const pitch = Math.sin(time * 0.0006) * 0.15;
            face.textContent = render(yaw, pitch);
            hud.textContent = hudText(yaw, Math.min(1, time / 6000));
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);

    return {
        element: root,
        stop: () => cancelAnimationFrame(frame)
    };
}
