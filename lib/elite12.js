// ============================================================================
// ELITE 12 — Grande Finale (dimanche 7 mars 2027).
// Constantes et helpers partagés entre api/elite12-checkout.js et api/kids-webhook.js.
//
// Les fiches vont dans la table `Inscriptions`, catégorie « Elite 12 » : elles
// sont donc exclues des pages HC (vagues, juges, live, compteurs), comme les
// Parent-Enfant. La catégorie de course (Solo RX Hommes, Duo RX Mixte…) est
// stockée dans `niveau`.
//
// Prix unique, tenue complète (t-shirt + short) incluse, AUCUNE option et
// AUCUN remboursement (décision du 09/12/2026).
//
// Paiement : compte Stripe « Hyrox Training Club La Buse » (clé STRIPE_KIDS_*),
// comme les Kids et le Parent-Enfant. Le webhook api/kids-webhook.js reconnaît
// ces paiements grâce à metadata.type = TYPE_STRIPE.
// ============================================================================

import { createHmac, timingSafeEqual } from 'node:crypto';
import { esc } from './kids.js';
import { normNom } from './elite12-qualifies.js';

export const CATEGORIE = 'Elite 12';
export const TYPE_STRIPE = 'elite-12';
// Réservation avec carte enregistrée (Checkout en mode « setup », rien n'est débité) :
// la carte est débitée le 20/01/2027 par prelever() (cron Vercel + bouton admin). Décision du 18/12/2026.
export const TYPE_STRIPE_CARTE = 'elite-12-carte';
export const PRIX = 89;                    // € PAR ATHLÈTE (un duo paie 2 × 89 €), tenue incluse
export const DATE_LABEL = 'dimanche 7 mars 2027';
// Tenue complète DromFit, commandée sur mesure pour chaque athlète (aucun échange).
// Pour chaque coupe : un haut et un short, chacun au choix parmi les modèles listés,
// tailles = celles vendues sur dromfit.co pour chaque modèle (vérifié le 13/12/2026).
// Débardeur et t-shirt homme absents du site : alignés sur les autres modèles de la coupe.
// Le guide des tailles DromFit est le même pour tous les modèles (affiché sur la page).
// ⚠️ Côté hommes, le t-shirt est à confirmer (13/12/2026).
// Pack photo en option : prix par inscription (solo ou duo), comme au HC #3.
// Garantie : au moins PACK_PHOTO_MIN photos, sinon le pack est remboursé.
export const PACK_PHOTO_PRIX = 20;
export const PACK_PHOTO_MIN = 10;

export const TENUE = {
  Femme: {
    haut: [
      { id: 'brassiere-aimee', label: 'Brassière Aimée', tailles: ['XS', 'S', 'M', 'L'], img: 'elite12-brassiere-aimee.jpg', img2: 'elite12-brassiere-aimee-dos.jpg' },
      { id: 'debardeur', label: 'Débardeur dos nageur', tailles: ['XS', 'S', 'M', 'L'], img: 'elite12-debardeur.jpg', img2: 'elite12-debardeur-dos.jpg' },
    ],
    short: [
      { id: 'short-aimee', label: 'Short Aimée (ample)', tailles: ['XS', 'S', 'M', 'L'], img: 'elite12-short-aimee.jpg', img2: 'elite12-short-aimee-dos.jpg' },
      { id: 'short-flessi', label: 'Short Flessi (cycliste)', tailles: ['XS', 'S', 'M', 'L'], img: 'elite12-short-flessi.jpg' },
    ],
  },
  Homme: {
    haut: [
      { id: 'tshirt-homme', label: 'T-shirt Hyrox Training Center', tailles: ['S', 'M', 'L', 'XL', '2XL'], img: 'elite12-tshirt-homme.jpg', img2: 'elite12-tshirt-homme-dos.jpg' },
      { id: 'debardeur-homme', label: 'Débardeur Hyrox Training Center', tailles: ['S', 'M', 'L', 'XL', 'XXL'], img: 'elite12-debardeur-homme.jpg', img2: 'elite12-debardeur-homme-dos.jpg' },
    ],
    short: [
      { id: 'short-hybrid', label: 'Short Hybrid (2 en 1, boxer intégré)', tailles: ['S', 'M', 'L', 'XL', '2XL'], img: 'elite12-short-homme.jpg' },
    ],
  },
};

// Vérifie le choix de tenue d'un athlète ; renvoie le texte à enregistrer ou null.
export function texteTenue(coupe, haut, hautTaille, short, shortTaille) {
  const t = TENUE[coupe];
  if (!t) return null;
  const h = t.haut.find(x => x.id === haut);
  const s = t.short.find(x => x.id === short);
  if (!h || !s || !h.tailles.includes(hautTaille) || !s.tailles.includes(shortTaille)) return null;
  return `${h.label} ${hautTaille} + ${s.label} ${shortTaille}`;
}
export const CATEGORIES = {
  'solo-rx-h':     { label: 'Solo RX Hommes',     duo: false },
  'solo-rx-f':     { label: 'Solo RX Femmes',     duo: false },
  'solo-scaled-h': { label: 'Solo Scaled Hommes', duo: false },
  'solo-scaled-f': { label: 'Solo Scaled Femmes', duo: false },
  'duo-rx-h':      { label: 'Duo RX Hommes',      duo: true },
  'duo-rx-f':      { label: 'Duo RX Femmes',      duo: true },
  'duo-rx-m':      { label: 'Duo RX Mixte',       duo: true },
  'duo-scaled-h':  { label: 'Duo Scaled Hommes',  duo: true },
  'duo-scaled-f':  { label: 'Duo Scaled Femmes',  duo: true },
  'duo-scaled-m':  { label: 'Duo Scaled Mixte',   duo: true },
};

// --------------------------------------------------------------------------
// Lien perso des qualifiés : elite12-inscription.html?k=<id>[e].<signature>
// <id> = la fiche Inscriptions d'un Hyrox Challenge où l'athlète s'est qualifié,
// suivi de « e » si l'athlète est l'équipier (co1) de cette fiche et non le titulaire.
// La signature empêche de deviner le lien d'un autre athlète : la page n'affiche
// les infos personnelles (téléphone, date de naissance) qu'avec un lien valide.
// --------------------------------------------------------------------------
function cleLien() {
  const k = process.env.SUPABASE_SERVICE_KEY;
  if (!k) throw new Error('Configuration serveur incomplète');
  return 'elite12-lien:' + k;
}
function signature(id) {
  return createHmac('sha256', cleLien()).update(String(id)).digest('base64url').slice(0, 16);
}
export function cleLienPerso(id, equipier = false) { const c = id + (equipier ? 'e' : ''); return c + '.' + signature(c); }
export function lienPerso(id, equipier = false) { return SITE + '/elite12-inscription.html?k=' + cleLienPerso(id, equipier); }

// Athlète dont l'adresse vient de la table privée elite12_contacts (HC #1, équipiers sans email) : clé « c<id> ».
export function lienContact(id) { const c = 'c' + id; return SITE + '/elite12-inscription.html?k=' + c + '.' + signature(c); }

// Renvoie { id, equipier, contact } si le lien est valide, sinon null.
// Lien de paiement d'une place réservée (fiche Inscriptions en statut 'reserve') : clé « p<id> ».
export function lienPaiement(id) { const c = 'p' + id; return SITE + '/elite12-inscription.html?payer=' + c + '.' + signature(c); }
export function lirePaiement(k) {
  const [c, sig] = String(k || '').split('.');
  if (!/^p\d+$/.test(c || '') || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(signature(c));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return parseInt(c.slice(1), 10);
}

export function lireLienPerso(k) {
  const [c, sig] = String(k || '').split('.');
  if (!/^(\d+e?|c\d+)$/.test(c || '') || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(signature(c));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { id: parseInt(c.replace('c', ''), 10), equipier: c.endsWith('e'), contact: c.startsWith('c') };
}

// Catégorie Hyrox Challenge (texte libre de la fiche) → clé de CATEGORIES.
export function categorieDepuisHC(categorie) {
  const c = String(categorie || '').toLowerCase();
  const type = c.includes('duo') ? 'duo' : c.includes('solo') ? 'solo' : null;
  const niveau = c.includes('scaled') ? 'scaled' : c.includes('rx') ? 'rx' : null;
  if (!type || !niveau) return null;
  const genre = c.includes('mixte') ? 'm'
    : (c.includes('femme') || c.includes('féminin')) ? 'f'
    : (c.includes('homme') || c.includes('masculin')) ? 'h' : null;
  if (!genre || (type === 'solo' && genre === 'm')) return null;
  return `${type}-${niveau}-${genre}`;
}

export const FROM = 'ELITE 12 — Hyrox La Buse <noreply@htclabuse.fr>';
export const REPLY_TO = 'htclabuse@gmail.com';
const SITE = 'https://hyrox-challenge-labuse.vercel.app';

// ---------------------------------------------------------------------------
// Mails : même direction artistique que la page (noir, cartes #181818, texte
// #F2F2F2 / #8C8C8C, jaune #FFE500 seulement pour le bouton et le décompte,
// rouge #E5484D seulement pour la date limite, pas de dégradé, pas d'emoji).
// Anton n'est pas chargée par tous les logiciels de mail : repli Impact.
// ---------------------------------------------------------------------------
const POLICE_TITRE = "Anton,Impact,'Arial Narrow Bold','Arial Narrow',Arial,sans-serif";
const POLICE = "Inter,-apple-system,'Segoe UI',Arial,Helvetica,sans-serif";

function ligne(titre, valeur) {
  return `<tr><td style="padding:0 0 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:1px solid #2A2A2A;border-radius:10px;">
      <tr><td style="padding:12px 14px;font-family:${POLICE};">
        <div style="font-size:11px;color:#8C8C8C;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">${titre}</div>
        <div style="font-size:16px;color:#F2F2F2;font-weight:700;margin-top:3px;">${valeur}</div>
      </td></tr>
    </table>
  </td></tr>`;
}

function cadreMail(contenu) {
  return `
<div style="background:#0D0D0D;padding:20px 8px;">
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#0D0D0D;">
  <tr><td style="padding:28px 22px 22px;text-align:center;border-bottom:1px solid #2A2A2A;">
    <div style="font-family:${POLICE_TITRE};font-size:60px;line-height:1;color:#F2F2F2;letter-spacing:1px;">ELITE 12</div>
    <div style="font-family:${POLICE};font-size:11px;font-weight:600;color:#8C8C8C;margin-top:10px;letter-spacing:3px;text-transform:uppercase;">La Grande Finale · Hyrox Challenge La Buse</div>
  </td></tr>
  ${contenu}
  <tr><td style="padding:18px 22px 24px;text-align:center;font-family:${POLICE};font-size:12px;color:#8C8C8C;line-height:1.6;border-top:1px solid #2A2A2A;">
    Hyrox Training Club La Buse — Maryan, Romuald et Stéphanie<br>Une question ? Réponds à ce mail ou écris-nous à <a href="mailto:${REPLY_TO}" style="color:#F2F2F2;">${REPLY_TO}</a>.
  </td></tr>
</table>
</div>`;
}

function bouton(lien, texte) {
  return `<a href="${lien}" style="display:inline-block;background:#FFE500;color:#0D0D0D;font-family:${POLICE};font-weight:700;font-size:16px;text-decoration:none;padding:16px 30px;border-radius:10px;letter-spacing:0.5px;text-transform:uppercase;">${texte}</a>`;
}

function dateMaj() { return DATE_LABEL.charAt(0).toUpperCase() + DATE_LABEL.slice(1); }

// Mail envoyé par le webhook quand le paiement est passé.
// Pas de lieu dans le mail (règle des communications Hyrox La Buse).
export function mailConfirmation(r, montantPaye, sessionId) {
  const prenom = esc((r.prenom || '').trim()) || 'à toi';
  const duo = !!r.co1_prenom;
  const noms = [`${esc(r.prenom)} ${esc(r.nom)}`].concat(duo ? [`${esc(r.co1_prenom)} ${esc(r.co1_nom)}`] : []);
  const qualifie = duo ? 'Qualifiés' : (/Femmes$/.test(r.niveau || '') ? 'Qualifiée' : 'Qualifié');
  const tenue = esc(r.tenue || '—').replace(' | ', '<br>');
  const prix = typeof montantPaye === 'number' ? montantPaye.toFixed(2).replace('.', ',').replace(',00', '') + ' €' : null;
  const lienVisuel = sessionId ? `${SITE}/elite12-inscription.html?succes=1&s=${encodeURIComponent(sessionId)}` : null;
  const html = cadreMail(`
  <tr><td style="padding:24px 22px 4px;text-align:center;font-family:${POLICE};font-size:15px;color:#cfcfcf;line-height:1.5;">
    Salut ${prenom}, ton inscription est confirmée.
  </td></tr>
  <tr><td style="padding:14px 22px 6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:1px solid #2A2A2A;border-radius:12px;">
      <tr><td style="padding:30px 18px 28px;text-align:center;">
        <div style="font-family:${POLICE};font-size:12px;font-weight:600;color:#8C8C8C;letter-spacing:2px;text-transform:uppercase;">${qualifie} pour la Grande Finale</div>
        ${noms.map(n => `<div style="font-family:${POLICE_TITRE};font-size:38px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;margin-top:12px;">${n}</div>`).join('')}
        <div style="font-family:${POLICE};font-size:16px;font-weight:700;color:#F2F2F2;margin-top:14px;text-transform:uppercase;letter-spacing:1px;">${esc(r.niveau || '')}</div>
        <div style="width:90px;height:3px;background:#FFE500;margin:18px auto;"></div>
        <div style="font-family:${POLICE_TITRE};font-size:28px;line-height:1;color:#F2F2F2;text-transform:uppercase;">${dateMaj()}</div>
      </td></tr>
    </table>
  </td></tr>
  ${lienVisuel ? `<tr><td style="padding:16px 22px 4px;text-align:center;">${bouton(lienVisuel, 'Mon visuel pour Instagram')}
    <div style="font-family:${POLICE};font-size:12px;color:#8C8C8C;margin-top:8px;">Une image au format story, à partager.</div></td></tr>` : ''}
  <tr><td style="padding:26px 22px 8px;font-family:${POLICE};font-size:11px;font-weight:600;color:#8C8C8C;letter-spacing:1.5px;text-transform:uppercase;">Récapitulatif</td></tr>
  <tr><td style="padding:0 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ligne('Quand', `${dateMaj()}<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">Horaire de départ communiqué plus tard par mail</div>`)}
      ${ligne('Tenue complète (sur mesure)', `${tenue}<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:4px;">Elle va être commandée à ces tailles, fabriquée sur mesure pour ${duo ? 'vous' : 'toi'} : plus de changement possible.</div>`)}
      ${r.pack_photo ? ligne('Pack photo', `${PACK_PHOTO_MIN} photos garanties${duo ? ' par équipe' : ''} ou pack remboursé${duo ? '<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">Un pack pour vous deux, pas par athlète</div>' : ''}`) : ''}
      ${prix ? ligne('Montant réglé', prix) : ''}
    </table>
  </td></tr>
  <tr><td style="padding:6px 22px 4px;font-family:${POLICE};font-size:13px;color:#8C8C8C;line-height:1.6;text-align:center;">
    Inscription ferme et non remboursable${r.pack_photo ? ` (sauf le pack photo, ${duo ? "si l'équipe a" : 'si tu as'} moins de ${PACK_PHOTO_MIN} photos)` : ''}. Tenue commandée sur mesure : aucun échange possible. La tenue est obligatoire et doit être portée le jour de la finale (les hommes peuvent courir sans le haut, le short reste obligatoire).
  </td></tr>
  <tr><td style="padding:16px 22px 22px;text-align:center;">
    <a href="${SITE}/#accueil" style="font-family:${POLICE};font-size:14px;color:#F2F2F2;font-weight:600;">Toutes les infos sur le site</a>
  </td></tr>`);
  return { subject: 'Inscription confirmée — ELITE 12, la Grande Finale', html };
}

// Mail d'invitation aux qualifiés (api/elite12-invitations.js), un par personne.
// q = { prenom, quals: [{ categorie, rang, temps, edition }], lien, duo }
// Repêchage général (décision du 26/12/2026) : une semaine pour les repêchés.
export const DATE_LIMITE_LABEL = 'dimanche 3 janvier, 23h59';
export const DATE_LIMITE = new Date('2027-01-03T23:59:59+04:00');
// Décision du 18/12/2026 (fêtes de fin d'année) : on RÉSERVE sa place jusqu'au 23/12 (prolongé de 24 h le 22/12),
// on la PAIE jusqu'au 20/01/2027. Sans paiement à cette date, la place part au repêchage.
export const DATE_LIMITE_PAIEMENT_LABEL = 'mercredi 20 janvier 2027, 23h59';
export const DATE_LIMITE_PAIEMENT = new Date('2027-01-20T23:59:59+04:00');
export const DATE_PRELEVEMENT_LABEL = 'mercredi 20 janvier 2027';
export const DATE_PRELEVEMENT = new Date('2027-01-20T00:00:00+04:00'); // pas de prélèvement avant
// Carte refusée le 20/01 : l'athlète a encore 3 jours pour payer avec le lien du mail.
export const DATE_LIMITE_APRES_ECHEC_LABEL = 'samedi 23 janvier 2027, 23h59';
export const DATE_LIMITE_APRES_ECHEC = new Date('2027-01-23T23:59:59+04:00');
// Temps restant au moment de l'envoi, façon compte à rebours (un mail ne peut pas
// faire tourner un vrai décompte : le site, lui, est en direct).
function decompteMail() {
  const s = Math.max(0, Math.floor((DATE_LIMITE.getTime() - Date.now()) / 1000));
  const cases = [[Math.floor(s / 86400), 'jours'], [Math.floor(s % 86400 / 3600), 'heures'], [Math.floor(s % 3600 / 60), 'min']];
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:14px auto 0;border-bottom:2px solid #FFE500;"><tr>${cases.map(([v, u]) =>
    `<td style="padding:0 12px 10px;text-align:center;"><div style="font-family:${POLICE_TITRE};font-size:40px;line-height:1;color:#F2F2F2;">${String(v).padStart(2, '0')}</div><div style="font-family:${POLICE};font-size:11px;font-weight:600;color:#8C8C8C;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">${u}</div></td>`).join('')}</tr></table>`;
}
// Photos des modèles, 2 par ligne (carrées : elite12-mail-*.jpg, les mails ne savent pas recadrer).
// Catégorie hommes ou femmes : seulement la tenue concernée. Mixte : les deux.
function visuelsTenue(quals) {
  const cats = quals.map(x => x.categorie);
  const coupes = ['Femme', 'Homme'].filter(c => cats.some(k => k.endsWith('-m') || k.endsWith(c === 'Femme' ? '-f' : '-h')));
  const carte = m => m ? `<td width="50%" valign="top" style="padding:4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:1px solid #2A2A2A;border-radius:10px;">
        <tr><td style="background:#ffffff;border-radius:9px 9px 0 0;font-size:0;line-height:0;"><img src="${SITE}/${m.img.replace('elite12-', 'elite12-mail-')}" alt="${esc(m.label)}" width="240" style="display:block;width:100%;height:auto;border:0;border-radius:9px 9px 0 0;"></td></tr>
        <tr><td style="padding:9px 10px;font-family:${POLICE};font-size:13px;font-weight:600;color:#F2F2F2;line-height:1.3;">${esc(m.label)}</td></tr>
      </table></td>` : '<td width="50%" style="padding:4px;"></td>';
  const rangee = l => `<tr>${carte(l[0])}${carte(l[1])}</tr>`;
  return `<tr><td style="padding:22px 18px 4px;">
    <div style="font-family:${POLICE_TITRE};font-size:26px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;text-align:center;">Ta tenue DromFit</div>
    <div style="font-family:${POLICE};font-size:14px;color:#cfcfcf;text-align:center;margin:6px 0 10px;line-height:1.5;">Comprise dans ton inscription, d'une valeur d'environ 80 €.<br>Un haut et un short par athlète, à choisir sur la page.</div>
    ${coupes.map(c => `<div style="font-family:${POLICE};font-size:11px;font-weight:600;color:#8C8C8C;letter-spacing:1.5px;text-transform:uppercase;padding:10px 4px 4px;">Tenue ${c.toLowerCase()}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rangee(TENUE[c].haut)}${rangee(TENUE[c].short)}</table>`).join('')}
  </td></tr>`;
}

// Jours pleins restants au moment de l'envoi (invitations envoyées plus tard que les premières).
function joursRestants() {
  const j = Math.floor((DATE_LIMITE.getTime() - Date.now()) / 86400000);
  return j > 1 ? `Tu as ${j} jours pour réserver ta place` : 'Dernières heures pour réserver ta place';
}

// relance : même mail, objet et phrase d'accroche de relance (paiement en janvier).
// prolonge : dernier rappel aux non-inscrits, délai prolongé de 24 h (22/12), tenue et paiement différé mis en avant.
// repeche : repêchage général du 26/12, tenue comprise et paiement différé mis en avant.
// liberee : repêchage, une place s'est libérée (désistement) et cet athlète est le suivant au classement.
export function mailInvitation(q, relance = false, liberee = false, prolonge = false, repeche = false) {
  const prenom = esc((q.prenom || '').trim()) || 'à toi';
  const quals = q.quals.map(x => `${esc(CATEGORIES[x.categorie]?.label || x.categorie)}<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">${x.rang}${x.rang === 1 ? 'er' : 'e'} · ${esc(x.temps)} (${esc(x.edition)})</div>`).join('<div style="height:8px;"></div>');
  const html = cadreMail(`
  <tr><td style="padding:24px 22px 4px;text-align:center;">
    ${repeche ? `<div style="font-family:${POLICE};font-size:12px;font-weight:600;color:#8C8C8C;letter-spacing:2px;text-transform:uppercase;">Grande nouvelle</div>
    <div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;margin-top:8px;">${prenom}, tu es repêché(e)</div>
    <div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Des places se sont libérées pour la Grande Finale de l'<strong style="color:#F2F2F2;">ELITE 12</strong>, et <strong style="color:#F2F2F2;">la prochaine place au classement est pour ${q.duo ? 'ton duo' : 'toi'}</strong>. Ta place t'attend : tu as jusqu'au <strong style="color:#F2F2F2;">${DATE_LIMITE_LABEL}</strong> pour la réserver.</div>`
    : prolonge ? `<div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">${prenom}, tu as 24 h de plus</div>
    <div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Ta place pour la Grande Finale de l'<strong style="color:#F2F2F2;">ELITE 12</strong> t'attend encore. On prolonge les inscriptions de 24 h : tu as <strong style="color:#F2F2F2;">jusqu'au ${DATE_LIMITE_LABEL}</strong> pour la réserver.</div>`
    : liberee ? `<div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">${prenom}, une place s'est libérée</div>
    <div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Un athlète qualifié pour l'<strong style="color:#F2F2F2;">ELITE 12</strong> ne pourra pas venir à la Grande Finale. <strong style="color:#F2F2F2;">Tu es le suivant au classement : la place est à toi</strong> si tu la veux.</div>`
    : `<div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">Bravo ${prenom}</div>
    <div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Tu fais partie de l'<strong style="color:#F2F2F2;">ELITE 12</strong> : les 12 meilleurs chronos de ta catégorie sur nos Hyrox Challenge La Buse. Tu es invité(e) à la Grande Finale.</div>`}
  </td></tr>
  ${prolonge || repeche ? `<tr><td style="padding:18px 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:2px solid #FFE500;border-radius:12px;">
      <tr><td style="padding:22px 18px;text-align:center;">
        <div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">Ta tenue est comprise</div>
        <div style="font-family:${POLICE};font-size:16px;color:#F2F2F2;margin-top:10px;line-height:1.5;">Une tenue complète DromFit (un haut + un short) d'une <strong>valeur d'environ 80 €</strong>, dans une inscription à <strong>${PRIX} €</strong> par athlète.</div>
      </td></tr>
    </table>
  </td></tr>` : ''}
  <tr><td style="padding:18px 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:2px solid #FFE500;border-radius:12px;">
      <tr><td style="padding:22px 18px;text-align:center;">
        ${relance ? `<div style="font-family:${POLICE};font-size:12px;font-weight:600;color:#8C8C8C;letter-spacing:2px;text-transform:uppercase;">Vous avez été plusieurs à nous le dire</div><div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:6px;line-height:1.5;">Avec les fêtes, payer maintenant tombe mal. Alors on s'adapte :</div>` : ''}
        <div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;margin-top:${relance ? '8px' : '0'};">Pas besoin de payer tout de suite</div>
        <div style="font-family:${POLICE};font-size:16px;color:#F2F2F2;margin-top:10px;line-height:1.5;"><strong>Réserve ta place maintenant</strong> avec ta carte : rien n'est débité avant le <strong>${DATE_PRELEVEMENT_LABEL}</strong>.</div>
        <div style="font-family:${POLICE};font-size:13px;color:#8C8C8C;margin-top:10px;line-height:1.5;">Réserver t'engage : ta tenue sera commandée à tes tailles avant ce paiement.</div>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:22px 22px 6px;text-align:center;">
    <div style="font-family:${POLICE_TITRE};font-size:26px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">${joursRestants()}</div>
    <div style="font-family:${POLICE};font-size:15px;font-weight:600;color:#E5484D;margin-top:6px;">Jusqu'au ${DATE_LIMITE_LABEL}</div>
    ${decompteMail()}
    <div style="font-family:${POLICE};font-size:12px;color:#8C8C8C;margin-top:10px;">Le compte à rebours en direct est sur la page d'inscription.</div>
    <div style="font-family:${POLICE};font-size:14px;color:#cfcfcf;margin-top:12px;line-height:1.55;">Passé ce délai, <strong style="color:#F2F2F2;">ta place est perdue</strong> : elle sera proposée à l'athlète suivant au classement.</div>
  </td></tr>
  <tr><td style="padding:20px 22px 6px;text-align:center;">
    ${bouton(esc(q.lien), 'Je réserve ma place')}
    <div style="font-family:${POLICE};font-size:13px;color:#8C8C8C;margin-top:12px;line-height:1.55;">Ce lien est personnel : les infos qu'on a déjà sont remplies. Vérifie-les, complète ce qui manque et choisis ta tenue.${q.duo ? '<br><strong style="color:#F2F2F2;">En duo, une seule inscription pour vous deux :</strong> l\'un de vous réserve pour le duo et paie pour les deux.' : ''}${(q.sans_email || []).length ? `<br>On n'a pas l'adresse email de <strong style="color:#F2F2F2;">${esc(q.sans_email.join(', '))}</strong> : transmets-lui l'info.` : ''}</div>
  </td></tr>
  <tr><td style="padding:16px 22px 4px;text-align:center;font-family:${POLICE};font-size:14px;color:#cfcfcf;line-height:1.55;">
    Tu ne pourras pas venir ? <a href="${esc(q.lien)}&amp;non=1" style="color:#F2F2F2;font-weight:700;">Dis-le-nous en un clic</a>.<br><span style="font-size:13px;color:#8C8C8C;">Ta place sera proposée à l'athlète suivant au classement : c'est une info précieuse pour nous.</span>
  </td></tr>
  ${visuelsTenue(q.quals)}
  <tr><td style="padding:18px 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ligne(q.quals.length > 1 ? 'Tes qualifications' : 'Ta qualification', quals)}
      ${ligne('Quand', dateMaj())}
      ${ligne('Prix', `${PRIX} € par athlète<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">Tenue complète DromFit incluse (un haut + un short), d'une valeur d'environ 80 €</div>`)}
      ${ligne('Tenue', `Obligatoire, à porter le jour de la finale (haut facultatif pour les hommes)<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">Elle ne peut pas être échangée : elle est commandée spécialement à tes tailles. Vérifie bien le guide des tailles sur la page avant de choisir.</div>`)}
      ${ligne('Pack photo (en option)', `${PACK_PHOTO_PRIX} €${q.duo ? ' par équipe' : ''}<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:2px;">${PACK_PHOTO_MIN} photos garanties${q.duo ? ' par équipe (pour vous deux, pas par athlète)' : ''}, ou le pack est remboursé. À cocher pendant l'inscription.</div>`)}
    </table>
  </td></tr>
  <tr><td style="padding:6px 22px 18px;font-family:${POLICE};font-size:12px;color:#8C8C8C;text-align:center;">Inscription ferme et non remboursable.</td></tr>`);
  const p = (q.prenom || '').trim();
  if (repeche) return { subject: `Grande nouvelle${p ? ' ' + p : ''} : tu es repêché(e) pour la finale de l'ELITE 12 🏆`, html };
  if (prolonge) return { subject: `${p || 'Rappel'}, 24 h de plus pour l'ELITE 12 : tenue à 80 € comprise, paiement le 20 janvier`, html };
  if (liberee) return { subject: `${p || 'Bonne nouvelle'}, une place s'est libérée pour l'ELITE 12 — réserve-la avant le 23/12`, html };
  return { subject: relance
    ? `${p || 'Rappel'}, réserve ta place ELITE 12 avant le 23/12 — tu paieras en janvier`
    : `${p || 'Bravo'}, tu es qualifié(e) pour l'ELITE 12 — réserve ta place jusqu'au mercredi 23/12`, html };
}

// Mail envoyé quand une place est réservée sans paiement (bouton « Réserver » de la page).
// carte = true : carte enregistrée, débitée automatiquement le 20/01 (pas de bouton payer).
export function mailReservation(r, lien, carte = false) {
  const prenom = esc((r.prenom || '').trim()) || 'à toi';
  const duo = !!r.co1_prenom;
  const noms = [`${esc(r.prenom)} ${esc(r.nom)}`].concat(duo ? [`${esc(r.co1_prenom)} ${esc(r.co1_nom)}`] : []);
  const total = String(r.prix || 0).replace('.', ',') + ' €';
  const html = cadreMail(`
  <tr><td style="padding:24px 22px 4px;text-align:center;font-family:${POLICE};font-size:15px;color:#cfcfcf;line-height:1.5;">
    Salut ${prenom}, ${duo ? 'votre place est réservée' : 'ta place est réservée'}.
  </td></tr>
  <tr><td style="padding:14px 22px 6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#181818;border:1px solid #2A2A2A;border-radius:12px;">
      <tr><td style="padding:26px 18px 24px;text-align:center;">
        <div style="font-family:${POLICE};font-size:12px;font-weight:600;color:#8C8C8C;letter-spacing:2px;text-transform:uppercase;">Place réservée · à payer</div>
        ${noms.map(n => `<div style="font-family:${POLICE_TITRE};font-size:34px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;margin-top:12px;">${n}</div>`).join('')}
        <div style="font-family:${POLICE};font-size:16px;font-weight:700;color:#F2F2F2;margin-top:14px;text-transform:uppercase;letter-spacing:1px;">${esc(r.niveau || '')}</div>
        <div style="width:90px;height:3px;background:#FFE500;margin:18px auto;"></div>
        <div style="font-family:${POLICE_TITRE};font-size:26px;line-height:1;color:#F2F2F2;text-transform:uppercase;">${dateMaj()}</div>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:18px 22px 4px;text-align:center;">
    ${carte ? `<div style="font-family:${POLICE_TITRE};font-size:24px;line-height:1.2;color:#F2F2F2;text-transform:uppercase;">Ta carte sera débitée de ${total}<br>le ${DATE_PRELEVEMENT_LABEL}</div>
    <div style="font-family:${POLICE};font-size:14px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Rien à faire d'ici là. Si le paiement est refusé ce jour-là, on t'enverra un mail avec un lien pour payer.</div>`
    : `<div style="font-family:${POLICE};font-size:15px;font-weight:600;color:#E5484D;">À payer avant le ${DATE_LIMITE_PAIEMENT_LABEL}</div>
    <div style="font-family:${POLICE};font-size:14px;color:#cfcfcf;margin-top:8px;line-height:1.55;">Sans paiement à cette date, ${duo ? 'votre' : 'ta'} place sera proposée à l'athlète suivant au classement.</div>
    <div style="margin-top:16px;">${bouton(esc(lien), `Payer ${total}`)}</div>
    <div style="font-family:${POLICE};font-size:12px;color:#8C8C8C;margin-top:10px;">Garde ce mail : ce lien te permet de payer quand tu veux d'ici là.</div>`}
  </td></tr>
  <tr><td style="padding:22px 22px 8px;font-family:${POLICE};font-size:11px;font-weight:600;color:#8C8C8C;letter-spacing:1.5px;text-transform:uppercase;">Récapitulatif</td></tr>
  <tr><td style="padding:0 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ligne('Tenue complète (sur mesure)', `${esc(r.tenue || '—').replace(' | ', '<br>')}<div style="font-size:13px;color:#8C8C8C;font-weight:400;margin-top:4px;">Commandée à ces tailles avant même ton paiement, fabriquée sur mesure : plus de changement possible.</div>`)}
      ${r.pack_photo ? ligne('Pack photo', `${PACK_PHOTO_MIN} photos garanties${duo ? ' par équipe' : ''} ou pack remboursé`) : ''}
      ${ligne(carte ? `Débité le ${DATE_PRELEVEMENT_LABEL}` : 'Montant à payer', total)}
    </table>
  </td></tr>
  <tr><td style="padding:6px 22px 18px;font-family:${POLICE};font-size:13px;color:#8C8C8C;line-height:1.6;text-align:center;">
    Ta réservation t'engage : ta tenue est commandée avant ton paiement, ce qui nous engage des frais. L'inscription est donc ferme et non remboursable, même si elle n'est pas encore payée${r.pack_photo ? ' (sauf le pack photo, s\'il y a moins de ' + PACK_PHOTO_MIN + ' photos)' : ''}. Tenue commandée sur mesure : aucun échange possible.
  </td></tr>`);
  return { subject: carte ? 'Place réservée — ELITE 12, carte débitée le 20 janvier' : 'Place réservée — ELITE 12, à payer avant le 20 janvier', html };
}

// Prélèvement du 20/01 refusé (carte refusée, ou banque qui demande une validation).
export function mailEchecPrelevement(r, lien) {
  const prenom = esc((r.prenom || '').trim()) || 'à toi';
  const total = String(r.prix || 0).replace('.', ',') + ' €';
  const html = cadreMail(`
  <tr><td style="padding:24px 22px 4px;text-align:center;">
    <div style="font-family:${POLICE_TITRE};font-size:30px;line-height:1.1;color:#F2F2F2;text-transform:uppercase;">Ton paiement n'est pas passé</div>
    <div style="font-family:${POLICE};font-size:15px;color:#cfcfcf;margin-top:10px;line-height:1.55;">Salut ${prenom}, on a essayé de débiter ${total} sur ta carte pour l'ELITE 12 (${esc(r.niveau || '')}), mais ta banque a refusé ou demande une validation. Ça arrive souvent, pas d'inquiétude.</div>
  </td></tr>
  <tr><td style="padding:18px 22px 4px;text-align:center;">
    <div style="font-family:${POLICE};font-size:15px;font-weight:600;color:#E5484D;">À payer avant le ${DATE_LIMITE_APRES_ECHEC_LABEL}</div>
    <div style="margin-top:16px;">${bouton(esc(lien), `Payer ${total}`)}</div>
    <div style="font-family:${POLICE};font-size:13px;color:#8C8C8C;margin-top:12px;line-height:1.55;">Sans paiement à cette date, ta place sera proposée à l'athlète suivant au classement.</div>
  </td></tr>`);
  return { subject: 'ELITE 12 — ton paiement n\'est pas passé, il reste 3 jours', html };
}

// Une fiche « réservée avec carte » : statut 'reserve' + stripe_customer_id (client Stripe créé à la réservation).
// Débite chaque carte (une fois : clé d'idempotence par fiche). dryRun : liste sans rien débiter.
export async function prelever(db, stripe, resendKey, { dryRun = true, force = false } = {}) {
  if (!force && Date.now() < DATE_PRELEVEMENT.getTime()) return { erreur: 'Pas de prélèvement avant le 20 janvier 2027.', fiches: [] };
  const { data: fiches, error } = await db.from('Inscriptions').select('*')
    .eq('categorie', CATEGORIE).eq('statut_paiement', 'reserve').not('stripe_customer_id', 'is', null).order('id');
  if (error) throw new Error(error.message);
  const resultats = [];
  for (const r of fiches || []) {
    const qui = `${r.prenom} ${r.nom}` + (r.co1_nom ? ` + ${r.co1_prenom} ${r.co1_nom}` : '');
    const montant = Math.round(Number(r.prix || 0) * 100);
    if (!montant) { resultats.push({ id: r.id, qui, statut: 'ignoré : montant nul' }); continue; }
    if (dryRun) { resultats.push({ id: r.id, qui, niveau: r.niveau, montant: montant / 100, statut: 'à prélever' }); continue; }
    // Relecture juste avant : payée entre-temps avec le lien du mail ?
    const { data: frais } = await db.from('Inscriptions').select('statut_paiement').eq('id', r.id).single();
    if (!frais || frais.statut_paiement !== 'reserve') { resultats.push({ id: r.id, qui, statut: 'ignoré : ' + (frais && frais.statut_paiement) }); continue; }
    try {
      const pms = await stripe.paymentMethods.list({ customer: r.stripe_customer_id, type: 'card', limit: 1 });
      const pm = pms.data[0];
      if (!pm) throw Object.assign(new Error('aucune carte enregistrée'), { code: 'pas_de_carte' });
      const pi = await stripe.paymentIntents.create({
        amount: montant, currency: 'eur', customer: r.stripe_customer_id, payment_method: pm.id,
        off_session: true, confirm: true,
        description: `ELITE 12 — ${r.niveau} — ${qui} — ${DATE_LABEL}`,
        metadata: { type: 'elite-12-prelevement', inscription_id: String(r.id), athletes: qui },
      }, { idempotencyKey: 'elite12-prelevement-' + r.id });
      if (pi.status !== 'succeeded') throw Object.assign(new Error('statut ' + pi.status), { code: pi.status });
      const t = await traiterPaiement(db, { client_reference_id: String(r.id), amount_total: pi.amount, id: null }, resendKey);
      resultats.push({ id: r.id, qui, montant: montant / 100, statut: t.statut === 'paye' ? 'prélevé' : t.statut });
    } catch (e) {
      await db.from('Inscriptions').update({ statut_paiement: 'prelevement_echoue' }).eq('id', r.id);
      if (resendKey) {
        for (const to of [...new Set([r.email, r.co1_email].filter(Boolean))]) {
          try { await envoyerMail(resendKey, to, mailEchecPrelevement(r, lienPaiement(r.id))); }
          catch (m) { console.error('Mail échec prélèvement KO', to, m.message); }
        }
      }
      resultats.push({ id: r.id, qui, montant: montant / 100, statut: 'refusé : ' + (e.code || e.message) });
    }
  }
  if (!dryRun && resendKey && resultats.length) {
    try {
      await envoyerMail(resendKey, REPLY_TO, { subject: `ELITE 12 : prélèvements du 20 janvier (${resultats.filter(x => x.statut === 'prélevé').length}/${resultats.length} passés)`,
        html: '<p>Résultat des prélèvements ELITE 12 :</p><ul>' + resultats.map(x => `<li>${esc(x.qui)} (${x.montant ?? '—'} €) : <b>${esc(x.statut)}</b></li>`).join('') + '</ul><p>Les refusés ont reçu un mail avec un lien pour payer avant le samedi 23 janvier.</p>' });
    } catch (e) { console.error('Récap prélèvements KO', e.message); }
  }
  return { fiches: resultats };
}

export async function envoyerMail(resendKey, to, { subject, html }) {
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + resendKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, subject, html, reply_to: REPLY_TO }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error('Resend ' + resp.status + ' : ' + (json.message || JSON.stringify(json)));
  return json.id;
}

// Traite un checkout.session.completed du compte Training Club portant
// metadata.type = TYPE_STRIPE. Appelé par api/kids-webhook.js.
export async function traiterPaiement(db, session, resendKey) {
  const id = parseInt(session.client_reference_id || session.metadata?.inscription_id, 10);
  if (!id) return { ignored: 'pas d\'inscription_id' };
  const { data: r } = await db.from('Inscriptions').select('*').eq('id', id).eq('categorie', CATEGORIE).single();
  if (!r) return { ignored: 'fiche introuvable ' + id };
  const dejaPaye = r.statut_paiement === 'paye';
  const montant = (session.amount_total || 0) / 100;

  // Filet de sécurité : le même athlète (ou duo) a-t-il DÉJÀ une autre inscription payée
  // dans cette catégorie ? Alors c'est un double paiement : on ne confirme pas, on prévient l'orga.
  if (!dejaPaye) {
    const { data: autres } = await db.from('Inscriptions').select('id,nom,prenom,co1_nom,co1_prenom')
      .eq('categorie', CATEGORIE).eq('statut_paiement', 'paye').eq('niveau', r.niveau).neq('id', id);
    const cles = r2 => [`${r2.nom || ''} ${r2.prenom || ''}`, r2.co1_nom ? `${r2.co1_nom} ${r2.co1_prenom || ''}` : null].filter(Boolean).map(normNom);
    const miennes = cles(r);
    const doublon = (autres || []).find(o => cles(o).some(c => miennes.includes(c)));
    if (doublon) {
      await db.from('Inscriptions').update({ statut_paiement: 'doublon_a_rembourser', prix: montant }).eq('id', id);
      if (resendKey) {
        try {
          await envoyerMail(resendKey, REPLY_TO, { subject: `⚠️ ELITE 12 : double paiement à rembourser (fiche ${id})`,
            html: `<p>La fiche <b>${id}</b> (${esc(r.prenom)} ${esc(r.nom)}${r.co1_nom ? ' + ' + esc(r.co1_prenom) + ' ' + esc(r.co1_nom) : ''}, ${esc(r.niveau)}) vient d'être payée (${montant} €), mais la fiche <b>${doublon.id}</b> était déjà payée pour le même athlète / duo.</p><p>À rembourser dans Stripe (compte Training Club). Aucun mail de confirmation n'a été envoyé pour la fiche ${id}.</p>` });
        } catch (e) { console.error('Alerte doublon Elite 12 KO', e.message); }
      }
      return { id, statut: 'doublon_a_rembourser', doublon_de: doublon.id, montant };
    }
  }

  await db.from('Inscriptions').update({ statut_paiement: 'paye', prix: montant }).eq('id', id);

  if (!dejaPaye && resendKey) {
    // Duo : chaque équipier reçoit la confirmation.
    const dest = [r.email, r.co1_email].filter(Boolean);
    for (const to of dest) {
      try { await envoyerMail(resendKey, to, mailConfirmation(r, montant, session.id)); }
      catch (e) { console.error('Mail confirmation Elite 12 KO', to, e.message); }
    }
  }
  return { id, statut: 'paye', montant };
}

// Webhook : Checkout « setup » terminé (metadata.type = TYPE_STRIPE_CARTE) → carte enregistrée,
// la fiche passe de 'en_attente' à 'reserve' et l'athlète reçoit le mail « Place réservée ».
export async function traiterCarte(db, stripe, session, resendKey) {
  const id = parseInt(session.client_reference_id || session.metadata?.inscription_id, 10);
  if (!id) return { ignored: 'pas d\'inscription_id' };
  const { data: r } = await db.from('Inscriptions').select('*').eq('id', id).eq('categorie', CATEGORIE).single();
  if (!r) return { ignored: 'fiche introuvable ' + id };
  if (r.statut_paiement !== 'en_attente') return { id, ignored: 'déjà traitée : ' + r.statut_paiement };
  const customer = typeof session.customer === 'string' ? session.customer : session.customer?.id;
  try {
    const si = await stripe.setupIntents.retrieve(typeof session.setup_intent === 'string' ? session.setup_intent : session.setup_intent?.id);
    const pm = typeof si.payment_method === 'string' ? si.payment_method : si.payment_method?.id;
    if (customer && pm) await stripe.customers.update(customer, { invoice_settings: { default_payment_method: pm } });
  } catch (e) { console.error('Elite 12 carte : carte par défaut KO', e.message); }
  // Même athlète / duo déjà payé ou réservé dans cette catégorie (deux onglets) : on ne garde pas cette réservation.
  const { data: autres } = await db.from('Inscriptions').select('id,nom,prenom,co1_nom,co1_prenom')
    .eq('categorie', CATEGORIE).in('statut_paiement', ['paye', 'reserve', 'prelevement_echoue']).eq('niveau', r.niveau).neq('id', id);
  const cles = r2 => [`${r2.nom || ''} ${r2.prenom || ''}`, r2.co1_nom ? `${r2.co1_nom} ${r2.co1_prenom || ''}` : null].filter(Boolean).map(normNom);
  const doublon = (autres || []).find(o => cles(o).some(c => cles(r).includes(c)));
  if (doublon) {
    await db.from('Inscriptions').update({ statut_paiement: 'doublon_annule', stripe_customer_id: customer || null }).eq('id', id);
    return { id, statut: 'doublon_annule', doublon_de: doublon.id };
  }
  await db.from('Inscriptions').update({ statut_paiement: 'reserve', stripe_customer_id: customer || null }).eq('id', id);
  if (resendKey) {
    for (const to of [...new Set([r.email, r.co1_email].filter(Boolean))]) {
      try { await envoyerMail(resendKey, to, mailReservation(r, lienPaiement(id), true)); }
      catch (e) { console.error('Mail réservation carte Elite 12 KO', to, e.message); }
    }
  }
  return { id, statut: 'reserve' };
}
