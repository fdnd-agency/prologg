import { fail } from '@sveltejs/kit';
import { recordings } from '$lib/server/recordings.js';

export const actions = {
    upload: async ({ request, locals }) => {
        const formData = await request.formData();
        const audio = formData.get('audio');

        // geen bestand of een leeg bestand? dan valt er niks op te slaan
        if (!(audio instanceof File) || audio.size === 0) {
            return fail(400, { error: 'There is no recording to save. Record a voice memo first.' });
        }

        if (!audio.type.startsWith('audio/')) {
            return fail(400, { error: 'This file is not a voice memo.' });
        }

        // TODO: naar GlobaLeaks sturen in plaats van in de array zetten
        recordings.push({
            id: crypto.randomUUID(),
            number: locals.number,
            name: audio.name,
            type: audio.type,
            size: audio.size,
            data: await audio.arrayBuffer(),
            createdAt: new Date().toISOString()
        });

        // tijdelijk: zo zie je in de terminal (npm run dev) dat hij echt is opgeslagen
        console.log(`Voice memo saved (${audio.size} bytes), ${recordings.length} in total`);

        return { saved: true };
    }
};
