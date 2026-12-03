import { redirect } from '@sveltejs/kit';

// Temporary storage in a cookie until there is a database.
// The cookie name contains the login number, so every user on a device has their own clock.
const getClockCookie = (number) => `clockedInAt-${number}`;

const clockCookieOptions = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24
};

export function load({ locals, cookies }) {
    return {
        number: locals.number,
        clockedInAt: cookies.get(getClockCookie(locals.number)) ?? null
    };
}

export const actions = {
    clockIn: async ({ locals, cookies }) => {
        const clockCookie = getClockCookie(locals.number);

        // Keep the first clock-in time when the form is sent again
        if (!cookies.get(clockCookie)) {
            cookies.set(clockCookie, new Date().toISOString(), clockCookieOptions);
        }
    },

    clockOut: async ({ locals, cookies }) => {
        const clockCookie = getClockCookie(locals.number);
        const clockedInAt = cookies.get(clockCookie);

        // Not clocked in: nothing to clock out (error message follows in a separate issue)
        if (!clockedInAt) return;

        cookies.delete(clockCookie, { path: '/' });

        return { clockedInAt, clockedOutAt: new Date().toISOString() };
    },

    logout: async ({ cookies }) => {
        cookies.delete('loginNumber', { path: '/' });
        redirect(303, '/login');
    }
};
