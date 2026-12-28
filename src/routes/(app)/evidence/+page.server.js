import { redirect } from '@sveltejs/kit';

// tijdelijk: nog geen evidence pagina, dus door naar het overzicht van de voice memos
export function load() {
    redirect(307, '/evidence/voicememo');
}
