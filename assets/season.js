// Christmas mode. Comes and goes by itself, by the visitor's date; the normal site is untouched.
// MODE: 'auto' = only between FROM and TO, 'on' = always, 'off' = never.
// Preview at any time by adding ?xmas=1 (or ?xmas=0) to the address.
const MODE = 'auto', FROM = [12, 1], TO = [1, 6]; // [month, day], both included

const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate(), asked = new URLSearchParams(location.search).get('xmas');
const inSeason = day >= FROM[0] * 100 + FROM[1] || day <= TO[0] * 100 + TO[1];
export const XMAS = asked ? asked === '1' : MODE === 'on' || (MODE === 'auto' && inSeason);
export const DEFINE = XMAS ? '#define XMAS\n' : ''; // switches on the festive parts of the shaders

const load = () => import('./xmas.js'); // never downloaded out of season
export const dress = async img => XMAS ? (await load()).dress(img) : null;
export async function decorate(opt) { return XMAS ? (await load()).decorate(opt) : null; }
if (XMAS) {
  document.documentElement.classList.add('xmas');
  for (const l of document.querySelectorAll('link[rel=icon]')) { l.type = 'image/svg+xml'; l.removeAttribute('sizes'); l.href = new URL('icon-xmas.svg', import.meta.url); }
}
