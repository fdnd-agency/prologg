import { error } from '@sveltejs/kit';
import { recordings } from '$lib/server/recordings.js';

// geeft de audio van 1 opname, alleen als hij van jou is
export function GET({ params, locals, request }) {
    const memo = recordings.find(
        (recording) => recording.id === params.id && recording.number === locals.number
    );

    if (!memo) error(404, 'Voice memo not found');

    const headers = {
        'Content-Type': memo.type,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, no-store'
    };

    // Safari vraagt audio in stukjes op (Range), zonder 206 speelt hij niet af
    const range = request.headers.get('range')?.match(/bytes=(\d+)-(\d*)/);

    if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Math.min(Number(range[2]), memo.size - 1) : memo.size - 1;

        return new Response(memo.data.slice(start, end + 1), {
            status: 206,
            headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${memo.size}` }
        });
    }

    return new Response(memo.data, { headers });
}
