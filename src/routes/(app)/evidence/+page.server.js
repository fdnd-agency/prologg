import { redirect } from '@sveltejs/kit';

// tijdelijk: nog geen evidence pagina, dus door naar de recorder
export function load() {
    redirect(307, '/evidence/voicememo/record');
}
