// Deze pagina NIET van tevoren als HTML bouwen (prerender).
// Waarom: de menu-links op de site wijzen naar stukken zoals #waarom-prologg,
// en die bestaan op deze spike-pagina niet. Dat zou een foutmelding geven bij het bouwen.
export const prerender = false;
