// Cyberpunk text scramble: scrambles every visible text node in `root`
// for `duration` ms, then restores the original text exactly.

const CHARS = '!<>-_\\/[]{}—=+*^?#01ABCDEFXYZ';
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);

function getTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            if (SKIP.has(node.parentElement?.tagName)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
}

const randomChar = () => CHARS[Math.floor(Math.random() * CHARS.length)];

// keep whitespace so words keep roughly the same shape
const scrambleString = (str) => str.replace(/\S/g, randomChar);

// Pass an AbortSignal as `signal` to end the scramble early (e.g. on Escape).
export function scrambleText(root = document.body, duration = 3000, signal) {
    const nodes = getTextNodes(root).map((node) => ({ node, original: node.nodeValue }));

    return new Promise((resolve) => {
        const start = performance.now();
        let lastTick = 0;

        function frame(now) {
            if (now - start >= duration || signal?.aborted) {
                // restore original text so Svelte's own bookkeeping stays in sync
                for (const { node, original } of nodes) node.nodeValue = original;
                resolve();
                return;
            }

            // ~20 updates per second feels "glitchy" without being a blur
            if (now - lastTick > 50) {
                lastTick = now;
                for (const { node, original } of nodes) node.nodeValue = scrambleString(original);
            }

            requestAnimationFrame(frame);
        }

        requestAnimationFrame(frame);
    });
}
