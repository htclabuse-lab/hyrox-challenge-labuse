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
export const PRIX = 89;                    // € PAR ATHLÈTE (un duo paie 2 × 89 €), tenue incluse
export const DATE_LABEL = 'dimanche 7 mars 2027';
// Tenue complète DromFit, commandée sur mesure pour chaque athlète (aucun échange).
// Pour chaque coupe : un haut et un short, chacun au choix parmi les modèles listés,
// tailles = celles vendues sur dromfit.co pour chaque modèle (vérifié le 13/12/2026).
// Débardeur et t-shirt homme absents du site : alignés sur les autres modèles de la coupe.
// Le guide des tailles DromFit est le même pour tous les modèles (affiché sur la page).
// ⚠️ Côté hommes, le t-shirt est à confirmer (13/12/2026).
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

// Renvoie { id, equipier } si le lien est valide, sinon null.
export function lireLienPerso(k) {
  const [c, sig] = String(k || '').split('.');
  if (!/^\d+e?$/.test(c || '') || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(signature(c));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { id: parseInt(c, 10), equipier: c.endsWith('e') };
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

function ligne(couleur, icone, titre, valeur) {
  return `<tr><td style="padding:0 0 10px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#161616;border-radius:10px;border-left:5px solid ${couleur};">
      <tr><td style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif;">
        <div style="font-size:11px;color:#8a8a8a;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;">${icone} ${titre}</div>
        <div style="font-size:16px;color:#ffffff;font-weight:700;margin-top:3px;">${valeur}</div>
      </td></tr>
    </table>
  </td></tr>`;
}

// Mail envoyé par le webhook quand le paiement est passé.
// Pas de lieu dans le mail (règle des communications Hyrox La Buse).
export function mailConfirmation(r, montantPaye) {
  const prenom = esc((r.prenom || '').trim()) || 'à toi';
  const duo = !!r.co1_prenom;
  const athletes = duo
    ? `${esc(r.prenom)} ${esc(r.nom)} <span style="color:#FFEE00;">+</span> ${esc(r.co1_prenom)} ${esc(r.co1_nom)}`
    : `${esc(r.prenom)} ${esc(r.nom)}`;
  const tenue = esc(r.tenue || '—').replace(' | ', '<br>');
  const prix = typeof montantPaye === 'number' ? montantPaye.toFixed(2).replace('.', ',').replace(',00', '') + ' €' : null;
  const html = `
<div style="background:#000000;padding:20px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#0a0a0a;border-radius:16px;overflow:hidden;">
  <tr><td style="background:linear-gradient(135deg,#C0392B,#FFEE00);background-color:#C0392B;padding:26px 22px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:36px;line-height:1;font-weight:900;color:#0a0a0a;letter-spacing:3px;">ELITE 12</div>
    <div style="font-size:14px;font-weight:800;color:#0a0a0a;margin-top:6px;letter-spacing:1px;">GRANDE FINALE · HYROX CHALLENGE LA BUSE</div>
  </td></tr>
  <tr><td style="padding:22px 22px 6px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:30px;font-weight:900;color:#ffffff;">C'EST VALIDÉ ! 🔥</div>
    <div style="font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.5;">Salut ${prenom}, ton inscription à la Grande Finale est confirmée.</div>
  </td></tr>
  <tr><td style="padding:16px 22px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ligne('#FFEE00', '🏆', 'Catégorie', esc(r.niveau || ''))}
      ${ligne('#C0392B', duo ? '👥' : '🏃', duo ? 'Le duo' : 'Athlète', athletes)}
      ${ligne('#FFA726', '📅', 'Quand', `${DATE_LABEL.charAt(0).toUpperCase() + DATE_LABEL.slice(1)}<div style="font-size:13px;color:#aaaaaa;font-weight:400;margin-top:2px;">Horaire de départ communiqué plus tard par mail</div>`)}
      ${ligne('#4ade80', '👕', 'Tenue complète (sur mesure)', tenue)}
      ${prix ? ligne('#FFEE00', '💳', 'Montant réglé', prix) : ''}
    </table>
  </td></tr>
  <tr><td style="padding:0 22px 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a8a8a;line-height:1.6;text-align:center;">
    Inscription ferme et non remboursable. Tenue commandée sur mesure : aucun échange possible. La tenue est obligatoire et doit être portée le jour de la finale.
  </td></tr>
  <tr><td style="padding:14px 22px 8px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <a href="${SITE}/#accueil" style="display:inline-block;background:#FFEE00;color:#0a0a0a;font-weight:900;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:10px;letter-spacing:1px;">TOUTES LES INFOS SUR LE SITE</a>
  </td></tr>
  <tr><td style="padding:14px 22px 22px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a8a8a;line-height:1.6;">
    Hyrox Training Club La Buse — Maryan, Romuald et Stéphanie<br>Une question ? Réponds à ce mail ou écris-nous à <a href="mailto:${REPLY_TO}" style="color:#FFEE00;">${REPLY_TO}</a>.
  </td></tr>
</table>
</div>`;
  return { subject: '✅ Inscription confirmée — ELITE 12, la Grande Finale', html };
}

// Mail d'invitation aux qualifiés (api/elite12-invitations.js), un par personne.
// q = { prenom, quals: [{ categorie, rang, temps, edition }], lien, duo }
export const DATE_LIMITE_LABEL = 'dimanche 20 décembre, 23h59';
export const DATE_LIMITE = new Date('2026-12-20T23:59:59+04:00');
// Temps restant au moment de l'envoi, en cases façon compte à rebours
// (un mail ne peut pas faire tourner un vrai décompte : le site, lui, est en direct).
function casesDecompte() {
  const s = Math.max(0, Math.floor((DATE_LIMITE.getTime() - Date.now()) / 1000));
  const cases = [[Math.floor(s / 86400), 'jours'], [Math.floor(s % 86400 / 3600), 'heures'], [Math.floor(s % 3600 / 60), 'min']];
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px auto 6px;"><tr>${cases.map(([v, u]) =>
    `<td style="padding:0 4px;"><div style="background:#FFEE00;color:#0a0a0a;border-radius:8px;width:68px;padding:7px 0;text-align:center;font-family:Arial,Helvetica,sans-serif;"><div style="font-size:26px;font-weight:900;line-height:1;">${String(v).padStart(2, '0')}</div><div style="font-size:11px;font-weight:800;text-transform:uppercase;">${u}</div></div></td>`).join('')}</tr></table>`;
}
export function mailInvitation(q) {
  const prenom = esc((q.prenom || '').trim()) || 'à toi';
  const quals = q.quals.map(x => `${esc(CATEGORIES[x.categorie]?.label || x.categorie)}<div style="font-size:13px;color:#aaaaaa;font-weight:400;margin-top:2px;">${x.rang}${x.rang === 1 ? 'er' : 'e'} · ${esc(x.temps)} (${esc(x.edition)})</div>`).join('<div style="height:8px;"></div>');
  const html = `
<div style="background:#000000;padding:20px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#0a0a0a;border-radius:16px;overflow:hidden;">
  <tr><td style="background:linear-gradient(135deg,#C0392B,#FFEE00);background-color:#C0392B;padding:26px 22px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:36px;line-height:1;font-weight:900;color:#0a0a0a;letter-spacing:3px;">ELITE 12</div>
    <div style="font-size:14px;font-weight:800;color:#0a0a0a;margin-top:6px;letter-spacing:1px;">GRANDE FINALE · HYROX CHALLENGE LA BUSE</div>
  </td></tr>
  <tr><td style="padding:22px 22px 6px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:26px;font-weight:900;color:#ffffff;">BRAVO ${prenom.toUpperCase()} ! 🔥</div>
    <div style="font-size:15px;color:#cfcfcf;margin-top:8px;line-height:1.5;">Tu fais partie de l'<strong style="color:#FFEE00;">ELITE 12</strong> : les 12 meilleurs chronos de ta catégorie sur nos Hyrox Challenge La Buse. Tu es invité(e) à la Grande Finale.</div>
  </td></tr>
  <tr><td style="padding:16px 22px 4px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${ligne('#FFEE00', '🏆', q.quals.length > 1 ? 'Tes qualifications' : 'Ta qualification', quals)}
      ${ligne('#FFA726', '📅', 'Quand', DATE_LABEL.charAt(0).toUpperCase() + DATE_LABEL.slice(1))}
      ${ligne('#4ade80', '💳', 'Prix', `${PRIX} € par athlète<div style="font-size:13px;color:#aaaaaa;font-weight:400;margin-top:2px;">Tenue complète DromFit incluse (un haut + un short), d'une valeur de plus de 70 €</div>`)}
    </table>
  </td></tr>
  <tr><td style="padding:6px 22px 4px;font-family:Arial,Helvetica,sans-serif;">
    <div style="background:#2a0a0a;border:2px solid #C0392B;border-radius:10px;padding:14px;color:#ffd0c8;font-size:14px;line-height:1.55;">
      <div style="font-size:24px;font-weight:900;color:#FFEE00;text-align:center;letter-spacing:1px;">⏳ TU AS 7 JOURS</div>
      <div style="font-size:16px;font-weight:800;color:#ffffff;text-align:center;margin:4px 0 0;">pour t'inscrire : jusqu'au ${DATE_LIMITE_LABEL}</div>
      ${casesDecompte()}
      <div style="font-size:12px;color:#aaaaaa;text-align:center;margin-bottom:10px;">Le compte à rebours en direct est sur la page d'inscription.</div>
      Passé ce délai, <strong style="color:#ffffff;">ta place est perdue</strong> : elle sera proposée à l'athlète suivant au classement.
    </div>
  </td></tr>
  <tr><td style="padding:18px 22px 6px;text-align:center;font-family:Arial,Helvetica,sans-serif;">
    <a href="${esc(q.lien)}" style="display:inline-block;background:#FFEE00;color:#0a0a0a;font-weight:900;font-size:17px;text-decoration:none;padding:16px 30px;border-radius:10px;letter-spacing:1px;">JE M'INSCRIS</a>
    <div style="font-size:13px;color:#aaaaaa;margin-top:10px;line-height:1.5;">Ce lien est personnel : tes infos sont déjà remplies, tu n'as qu'à les vérifier et choisir ta tenue.${q.duo ? '<br><strong style="color:#ffffff;">En duo, une seule inscription pour vous deux :</strong> l\'un de vous inscrit le duo et paie pour les deux.' : ''}</div>
  </td></tr>
  <tr><td style="padding:14px 22px 4px;font-family:Arial,Helvetica,sans-serif;">
    <div style="background:#161616;border-left:5px solid #4ade80;border-radius:10px;padding:12px 14px;color:#cfcfcf;font-size:13px;line-height:1.6;">
      👕 <strong style="color:#ffffff;">La tenue est obligatoire</strong> et doit être portée le jour de la finale.<br>
      🚫 <strong style="color:#ffffff;">Elle ne peut pas être échangée</strong> : elle est commandée spécialement à tes tailles. Vérifie bien le guide des tailles sur la page avant de choisir.
    </div>
  </td></tr>
  <tr><td style="padding:10px 22px 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a8a8a;line-height:1.6;text-align:center;">
    Inscription ferme et non remboursable.
  </td></tr>
  <tr><td style="padding:8px 22px 22px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#8a8a8a;line-height:1.6;">
    Hyrox Training Club La Buse — Maryan, Romuald et Stéphanie<br>Une question ? Réponds à ce mail ou écris-nous à <a href="mailto:${REPLY_TO}" style="color:#FFEE00;">${REPLY_TO}</a>.
  </td></tr>
</table>
</div>`;
  return { subject: `🔥 ${(q.prenom || '').trim() || 'Bravo'}, tu es qualifié(e) pour l'ELITE 12 — inscris-toi avant dimanche 20/12`, html };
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
      try { await envoyerMail(resendKey, to, mailConfirmation(r, montant)); }
      catch (e) { console.error('Mail confirmation Elite 12 KO', to, e.message); }
    }
  }
  return { id, statut: 'paye', montant };
}
