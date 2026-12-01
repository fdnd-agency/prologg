import { fail, redirect } from '@sveltejs/kit';

// code with claude AI

export const actions = {
    default: async ({ request, cookies }) => {
        const data = await request.formData();

        const number = String(data.get('number') ?? '').replace(/\s/g, '');

        if (!/^\d{16}$/.test(number)) {
            return fail(400, { error: 'Please enter exactly 16 digits.', number });
        }

        cookies.set('loginNumber', number, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 365
        });

        redirect(303, '/');
    }
};