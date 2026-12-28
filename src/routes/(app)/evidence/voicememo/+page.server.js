import { fail } from '@sveltejs/kit';
import { recordings } from '$lib/server/recordings.js';

// alleen je eigen opnames, nieuwste bovenaan, zonder de audio zelf (die komt via [id])
export function load({ locals }) {
    const memos = recordings
        .filter((recording) => recording.number === locals.number)
        .map(({ id, size, duration, createdAt }) => ({ id, size, duration, createdAt }))
        .toReversed();

    return { memos };
}

export const actions = {
    delete: async ({ request, locals }) => {
        const id = (await request.formData()).get('id');

        // alleen je eigen opname mag weg
        const index = recordings.findIndex(
            (recording) => recording.id === id && recording.number === locals.number
        );

        if (index === -1) {
            return fail(404, { error: 'This voice memo does not exist (anymore).' });
        }

        recordings.splice(index, 1);

        return { deleted: true };
    }
};
