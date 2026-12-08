import { fail, redirect } from '@sveltejs/kit';

// actions moeten in +page.server.js, in een layout werken ze niet

// tijdelijk in een cookie tot we een database hebben
// nummer zit in de naam zodat iedereen op hetzelfde apparaat een eigen klok heeft
const getClockCookie = (number) => `clockedInAt-${number}`;

const clockCookieOptions = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24
};

export function load({ locals, cookies }) {
    return {
        clockedInAt: cookies.get(getClockCookie(locals.number)) ?? null
    };
}

export const actions = {
    clockIn: async ({ locals, cookies }) => {
        const clockCookie = getClockCookie(locals.number);

        // al ingeklokt? dan de eerste tijd houden
        if (!cookies.get(clockCookie)) {
            cookies.set(clockCookie, new Date().toISOString(), clockCookieOptions);
        }
    },

    clockOut: async ({ locals, cookies }) => {
        const clockCookie = getClockCookie(locals.number);
        const clockedInAt = cookies.get(clockCookie);

        // bv. al uitgeklokt in een ander tabblad
        if (!clockedInAt) {
            return fail(400, { error: "You're not clocked in." });
        }

        cookies.delete(clockCookie, { path: '/' });

        return { clockedInAt, clockedOutAt: new Date().toISOString() };
    },

    logout: async ({ cookies }) => {
        cookies.delete('loginNumber', { path: '/' });
        redirect(303, '/login');
    }
};
