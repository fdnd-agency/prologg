import { fail, redirect } from '@sveltejs/kit';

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
        try {
            const clockCookie = getClockCookie(locals.number);

            // Keep the first clock-in time when the form is sent again
            if (!cookies.get(clockCookie)) {
                cookies.set(clockCookie, new Date().toISOString(), clockCookieOptions);
            }
        } catch {
            return fail(500, { error: "Clocking in didn't work. Please try again." });
        }
    },

    clockOut: async ({ locals, cookies }) => {
        const clockCookie = getClockCookie(locals.number);
        const clockedInAt = cookies.get(clockCookie);

        // E.g. already clocked out in another tab, or the clock-in expired
        if (!clockedInAt) {
            return fail(400, { error: "You're not clocked in, so there is nothing to clock out. Clock in first." });
        }

        try {
            cookies.delete(clockCookie, { path: '/' });
        } catch {
            return fail(500, { error: "Clocking out didn't work. You're still clocked in, please try again." });
        }

        return { clockedInAt, clockedOutAt: new Date().toISOString() };
    },

    logout: async ({ cookies }) => {
        cookies.delete('loginNumber', { path: '/' });
        redirect(303, '/login');
    }
};
