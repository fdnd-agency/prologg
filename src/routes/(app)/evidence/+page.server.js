import { redirect } from '@sveltejs/kit';

// tijdelijk: er is nog geen evidence-overzicht, dus door naar de voice recorder
// weghalen als /evidence een eigen pagina krijgt
export function load() {
    redirect(307, '/evidence/voicememo/record');
}
