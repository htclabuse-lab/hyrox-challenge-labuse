import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, emailValide } from '../lib/kids.js';
import { CATEGORIE, CATEGORIES, lienPerso, lienContact, mailInvitation, envoyerMail, prelever } from '../lib/elite12.js';
import { QUALIFIES, normNom } from '../lib/elite12-qualifies.js';

// ============================================================================
// Mail d'invitation aux qualifiés ELITE 12 (un mail par athlète, avec son lien
// perso). Utilisé par la page admin elite12-invitations.html.
// Mot de passe JUGES_PASSWORD requis pour tous les modes.
//
//  - 'liste'  : qui sont les qualifiés, quel email on a trouvé pour chacun
//               (fiche Hyrox Challenge la plus récente à leur nom), qui est
//               déjà inscrit. N'envoie RIEN.
//  - 'apercu' : le mail tel qu'il partira pour un qualifié. N'envoie RIEN.
//  - 'test'   : envoie le mail d'un qualifié à UNE adresse de test choisie
//               par l'orga (jamais au qualifié).
//  - 'envoi'  : envoie aux emails listés EXPLICITEMENT dans `emails`, et
//               seulement s'ils font partie des qualifiés non inscrits.
//               Exige `confirmer: 'ENVOYER'`. Aucun mode « tous ».
// ============================================================================

// Même adresse email qu'un autre athlète déjà inscrit : ce n'est pas la même personne.
const ADRESSE_PARTAGEE = new Set(['brabant ophelie']);

export const config = { maxDuration: 60 };

const COLONNES = 'id,categorie,statut_paiement,nom,prenom,email,co1_nom,co1_prenom,co1_email,telephone';

async function toutesLesFiches(db) {
  const fiches = [];
  for (let debut = 0; ; debut += 1000) {
    const { data, error } = await db.from('Inscriptions').select(COLONNES).order('id').range(debut, debut + 999);
    if (error) throw new Error(error.message);
    fiches.push(...data);
    if (data.length < 1000) return fiches;
  }
}

// Un athlète qualifié = une ligne par personne (fusion des catégories si qualifié deux fois).
async function qualifies(db) {
  const fiches = await toutesLesFiches(db);
  const parNom = new Map();   // nom normalisé → [{ id, equipier, email, prenom }]
  const inscrits = new Set(); // noms normalisés déjà inscrits (payés ou place réservée) à l'ELITE 12
  const refus = new Set();    // noms normalisés qui ont répondu « je ne viendrai pas »
  const emailsInscrits = new Set();
  const { data: contacts } = await db.from('elite12_contacts').select('id,membre,email');
  const contactDe = new Map((contacts || []).map(c => [normNom(c.membre), c]));
  const ajoute = (cle, v) => { if (!parNom.has(cle)) parNom.set(cle, []); parNom.get(cle).push(v); };
  for (const r of fiches) {
    const titulaire = normNom(`${r.nom || ''} ${r.prenom || ''}`);
    const equipier = r.co1_nom ? normNom(`${r.co1_nom} ${r.co1_prenom || ''}`) : null;
    if (r.categorie === CATEGORIE) {
      if (r.statut_paiement === 'refuse') { refus.add(titulaire); if (equipier) refus.add(equipier); }
      if (['paye', 'reserve', 'prelevement_echoue'].includes(r.statut_paiement)) { [r.email, r.co1_email].filter(Boolean).forEach(e => emailsInscrits.add(String(e).trim().toLowerCase())); inscrits.add(titulaire); if (equipier) inscrits.add(equipier); }
      continue;
    }
    if (emailValide(r.email)) ajoute(titulaire, { id: r.id, equipier: false, email: r.email.trim().toLowerCase(), prenom: r.prenom || '', tel: r.telephone || '' });
    else if (r.telephone) ajoute(titulaire, { id: r.id, equipier: false, email: null, prenom: r.prenom || '', tel: r.telephone, sansEmail: true });
    if (equipier && emailValide(r.co1_email)) ajoute(equipier, { id: r.id, equipier: true, email: r.co1_email.trim().toLowerCase(), prenom: r.co1_prenom || '' });
  }

  const personnes = new Map();
  for (const [categorie, rang, temps, edition, equipe, membres] of QUALIFIES) {
    for (const membre of membres) {
      const cle = normNom(membre);
      if (!personnes.has(cle)) {
        const tous = (parNom.get(cle) || []).sort((a, b) => b.id - a.id);
        const trouves = tous.filter(x => !x.sansEmail);
        const tel = (tous.find(x => x.tel) || {}).tel || null; // téléphone : seulement quand l'athlète était titulaire d'une inscription
        const f = trouves[0] || null; // fiche la plus récente
        const c = f ? null : contactDe.get(cle) || null; // adresse retrouvée hors inscriptions
        const motsPrenom = membre.split(' ').filter(w => w !== w.toUpperCase());
        personnes.set(cle, {
          membre,
          prenom: (f && f.prenom) || motsPrenom.join(' '),
          email: f ? f.email : c ? c.email.trim().toLowerCase() : null,
          lien: f ? lienPerso(f.id, f.equipier) : c ? lienContact(c.id) : null,
          contact: !!c,
          telephone: tel,
          deja_inscrit: inscrits.has(cle),
          refus: refus.has(cle),
          duo: false,
          quals: [],
        });
      }
      const p = personnes.get(cle);
      p.quals.push({ categorie, rang, temps, edition, equipe, membres });
      if (CATEGORIES[categorie]?.duo) p.duo = true;
    }
  }
  // Même personne écrite de deux façons (LAKANE Lynne / LAKANE Lynne Laetitia) : un seul mail.
  for (const [cle, p] of personnes) {
    if (!p.contact) continue;
    const autre = [...personnes.values()].find(x => x !== p && !x.contact && x.email === p.email);
    if (autre) { autre.quals.push(...p.quals); autre.duo = autre.duo || p.duo; personnes.delete(cle); }
  }
  for (const p of personnes.values()) {
    if (p.email && emailsInscrits.has(p.email) && !ADRESSE_PARTAGEE.has(normNom(p.membre))) p.deja_inscrit = true;
    // Équipiers dont on n'a pas l'adresse : le mail demande de les prévenir.
    p.sans_email = [...new Set(p.quals.flatMap(q => q.membres))]
      .filter(m => { const x = personnes.get(normNom(m)); return x && x !== p && !x.email; });
  }
  return [...personnes.values()];
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const body = req.body || {};
  if (!body.password || body.password !== process.env.JUGES_PASSWORD) return res.status(401).json({ error: 'Non autorisé' });
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!serviceKey || !resendKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });
  const db = createClient(SUPABASE_URL, serviceKey);

  try {
    const liste = await qualifies(db);
    // Adresse partagée par deux athlètes : celui qui n'est pas encore inscrit d'abord.
    const pourEmail = e => { const l = liste.filter(p => p.email && p.email === String(e || '').trim().toLowerCase()); return l.find(p => !p.deja_inscrit && !p.refus) || l[0]; };

    if (body.mode === 'liste') {
      return res.status(200).json({
        total: liste.length,
        avec_email: liste.filter(p => p.email).length,
        deja_inscrits: liste.filter(p => p.deja_inscrit).length,
        qualifies: liste.map(({ lien, telephone, ...p }) => ({ ...p, a_un_lien: !!lien })),
      });
    }

    // Relance WhatsApp à la main : non-inscrits (ni refus) avec téléphone et lien perso, pour la page locale de Stéphanie.
    if (body.mode === 'whatsapp') {
      return res.status(200).json({ athletes: liste.filter(p => !p.deja_inscrit && !p.refus).map(p => ({
        membre: p.membre, prenom: p.prenom, email: p.email, telephone: p.telephone, lien: p.lien, duo: p.duo,
        quals: p.quals.map(q => ({ categorie: CATEGORIES[q.categorie]?.label || q.categorie, rang: q.rang, membres: q.membres })),
      })) });
    }

    if (body.mode === 'apercu') {
      const p = pourEmail(body.email) || liste.find(x => x.email);
      if (!p) return res.status(404).json({ error: 'Aucun qualifié avec email' });
      return res.status(200).json({ pour: p.membre, email: p.email, ...mailInvitation(p, body.relance === true, body.liberee === true, body.prolonge === true, body.repeche === true) });
    }

    if (body.mode === 'test') {
      const p = pourEmail(body.email);
      if (!p) return res.status(404).json({ error: 'Qualifié introuvable pour cet email' });
      const dest = String(body.email_test || '').trim();
      if (!emailValide(dest)) return res.status(400).json({ error: 'Adresse de test invalide' });
      const m = mailInvitation(p, body.relance === true, body.liberee === true, body.prolonge === true, body.repeche === true);
      const id = await envoyerMail(resendKey, dest, { subject: '[TEST] ' + m.subject, html: m.html });
      return res.status(200).json({ success: true, envoye_a: dest, mail_de: p.membre, resend_id: id });
    }

    if (body.mode === 'envoi') {
      if (body.confirmer !== 'ENVOYER') return res.status(400).json({ error: "Confirmation manquante (confirmer: 'ENVOYER')" });
      const emails = Array.isArray(body.emails) ? [...new Set(body.emails.map(e => String(e).trim().toLowerCase()))] : [];
      if (!emails.length) return res.status(400).json({ error: 'emails requis (liste explicite, non vide)' });
      if (emails.length > 20) return res.status(400).json({ error: 'Maximum 20 emails par appel (la page envoie par paquets)' });
      const resultats = [];
      for (const e of emails) {
        const p = pourEmail(e);
        if (!p) { resultats.push({ email: e, statut: 'ignoré : pas un qualifié' }); continue; }
        if (p.deja_inscrit) { resultats.push({ email: e, statut: 'ignoré : déjà inscrit' }); continue; }
        if (p.refus) { resultats.push({ email: e, statut: 'ignoré : a répondu non' }); continue; }
        try {
          const id = await envoyerMail(resendKey, p.email, mailInvitation(p, body.relance === true, body.liberee === true, body.prolonge === true, body.repeche === true));
          resultats.push({ email: e, membre: p.membre, statut: 'envoyé', resend_id: id });
        } catch (err) {
          resultats.push({ email: e, membre: p.membre, statut: 'erreur : ' + err.message });
        }
        await new Promise(r => setTimeout(r, 150)); // ne pas saturer Resend
      }
      return res.status(200).json({ envoyes: resultats.filter(r => r.statut === 'envoyé').length, resultats });
    }

    // Prélèvement des cartes enregistrées (normalement fait par le cron du 20/01).
    // Sans confirmer:'PRELEVER' : liste seulement, rien n'est débité.
    if (body.mode === 'prelevement') {
      const stripeKey = process.env.STRIPE_KIDS_SECRET_KEY;
      if (!stripeKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });
      const reel = body.confirmer === 'PRELEVER';
      return res.status(200).json({ reel, ...(await prelever(db, new Stripe(stripeKey), resendKey, { dryRun: !reel, force: !reel })) });
    }

    return res.status(400).json({ error: 'mode inconnu' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
