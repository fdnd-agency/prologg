import { fail } from '@sveltejs/kit';
import { recordings } from '$lib/server/recordings.js';

export const actions = {
    upload: async ({ request, locals }) => {
        const formData = await request.formData();
        const audio = formData.get('audio');

        // geen opname of geen audio? dan niks opslaan
        if (!(audio instanceof File) || audio.size === 0) {
            return fail(400, { error: 'There is no recording to save. Record a voice memo first.' });
        }

        if (!audio.type.startsWith('audio/')) {
            return fail(400, { error: 'This file is not a voice memo.' });
        }

        // TODO: naar GlobaLeaks sturen
        recordings.push({
            id: crypto.randomUUID(),
            number: locals.number,
            name: audio.name,
            type: audio.type,
            size: audio.size,
            data: await audio.arrayBuffer(),
            createdAt: new Date().toISOString()
        });

        // check in de terminal of hij is opgeslagen
        console.log(`Voice memo saved, ${recordings.length} in total`);

        return { saved: true };
    }
};
