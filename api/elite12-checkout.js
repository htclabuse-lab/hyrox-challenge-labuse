import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, emailValide } from '../lib/kids.js';
import { CATEGORIE, TYPE_STRIPE, PRIX, DATE_LABEL, TENUE, CATEGORIES, lireLienPerso, texteTenue, DATE_LIMITE, PACK_PHOTO_PRIX, PACK_PHOTO_MIN,
  DATE_LIMITE_PAIEMENT, lienPaiement, lirePaiement, TYPE_STRIPE_CARTE, DATE_PRELEVEMENT, DATE_PRELEVEMENT_LABEL,
  DATE_LIMITE_APRES_ECHEC, prelever, mailReservation, envoyerMail } from '../lib/elite12.js';

export const config = { maxDuration: 60 }; // prélèvement du 20/01 : une carte après l'autre
import { qualificationsDe, normNom, memeAthlete } from '../lib/elite12-qualifies.js';

// ============================================================================
// Inscription ELITE 12 — Grande Finale (page elite12-inscription.html).
//
//  GET ?k=… ou ?email=… → pré-remplissage (lien perso envoyé aux qualifiés,
//         ou email tapé sur la page).
//  POST → enregistre la fiche (catégorie « Elite 12 », statut 'en_attente')
//         puis crée une session Stripe Checkout sur le compte Training Club
//         (STRIPE_KIDS_SECRET_KEY) : 89 € par athlète, tenue incluse, sans
//         option ni code promo. Le webhook api/kids-webhook.js passe la fiche
//         en 'paye' et envoie la confirmation.
//
// Duo : un seul paiement pour les deux (2 × 89 €), l'équipier est dans co1_*.
//
// Décision du 18/12/2026 (fêtes) : on peut aussi RÉSERVER sans payer (POST reserver: true,
// jusqu'au 22/12) : l'athlète enregistre sa carte sur Stripe (Checkout mode « setup », rien
// n'est débité), le webhook passe la fiche en 'reserve', et la carte est débitée le 20/01/2027
// (cron Vercel → GET ?prelevement=1, voir prelever() dans lib/elite12.js). Carte refusée :
// statut 'prelevement_echoue' et mail avec le lien ?payer=p<id>.<signature> (3 jours).
// Les 3 réservations du 18/12 au matin (avant la carte) n'ont pas de carte : elles paient
// avec ce même lien avant le 20/01. « Je ne viendrai pas »
// (POST refus: true depuis le lien perso) enregistre une fiche statut 'refuse'
// pour libérer la place au repêchage. Les fiches 'refuse' ne bloquent rien.
// ============================================================================

// Passer à false pour fermer les inscriptions.
// Repêchage : ouvert jusqu'au dimanche 03/01/2027 23h59 (heure de La Réunion), puis fermeture automatique.
// DATE_LIMITE vient de lib/elite12.js (même date que le décompte de la page).
const INSCRIPTIONS_OUVERTES = () => Date.now() <= DATE_LIMITE.getTime();

function nettoie(s, max = 80) { return String(s || '').trim().slice(0, max); }

function athlete(b, p) {
  return {
    prenom: nettoie(b[p + 'prenom']),
    nom: nettoie(b[p + 'nom']).toUpperCase(),
    email: nettoie(b[p + 'email'], 120).toLowerCase(),
    tel: nettoie(b[p + 'tel'], 20),
    dob: nettoie(b[p + 'dob'], 10),
    coupe: nettoie(b[p + 'coupe'], 10),
    haut: nettoie(b[p + 'haut'], 30),
    haut_taille: nettoie(b[p + 'haut_taille'], 5),
    short: nettoie(b[p + 'short'], 30),
    short_taille: nettoie(b[p + 'short_taille'], 5),
  };
}

function erreurAthlete(a, qui) {
  if (Object.values(a).some(v => !v)) return `Tous les champs ${qui} sont requis.`;
  if (!emailValide(a.email)) return `Email ${qui} invalide.`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.dob)) return `Date de naissance ${qui} invalide.`;
  a.tenue = texteTenue(a.coupe, a.haut, a.haut_taille, a.short, a.short_taille);
  if (!a.tenue) return `Choix de tenue ${qui} incomplet.`;
  return null;
}

// GET ?k=<lien perso> ou ?email=… → infos de l'athlète QUALIFIÉ pour pré-remplir la page.
// Seuls les qualifiés (lib/elite12-qualifies.js) peuvent s'inscrire : la page part
// toujours d'ici. La recherche par email remplit tout, téléphone et date de naissance
// compris : choix assumé par Stéphanie le 10/12/2026 pour aller plus vite.
const COLONNES = 'id,prenom,nom,email,telephone,date_naissance,genre,categorie,co1_prenom,co1_nom,co1_email,co1_date_naissance';

function titulaireDe(r) {
  return { prenom: r.prenom || '', nom: r.nom || '', email: r.email || '', tel: r.telephone || '', dob: r.date_naissance || '', coupe: TENUE[r.genre] ? r.genre : '' };
}
function equipierDe(r) {
  return { prenom: r.co1_prenom || '', nom: r.co1_nom || '', email: r.co1_email || '', tel: '', dob: r.co1_date_naissance || '', coupe: '' };
}
// « NOM Prénom » de la liste → { nom, prenom } : les mots tout en majuscules forment le nom.
function decoupe(m) {
  const mots = String(m).split(' ');
  const nom = mots.filter(w => w === w.toUpperCase() && /[A-Z]/i.test(w));
  const prenom = mots.filter(w => !nom.includes(w));
  return { prenom: prenom.join(' '), nom: nom.join(' '), email: '', tel: '', dob: '', coupe: '' };
}

// Cherche la personne derrière un email (titulaire ou équipier d'une fiche) et ses qualifications.
// Renvoie null si l'email est inconnu, { qualifications: [] } s'il n'est pas qualifié.
async function athleteQualifie(db, email) {
  const motif = email.replace(/_/g, '\\_'); // « _ » est un joker de ilike
  const { data: rows } = await db.from('Inscriptions').select(COLONNES)
    .or(`email.ilike.${motif},co1_email.ilike.${motif}`)
    .order('id', { ascending: false }).limit(30);
  // Adresses retrouvées hors inscriptions (table privée, voir sql/elite12-contacts.sql).
  const { data: contacts } = await db.from('elite12_contacts').select('membre,email').ilike('email', motif);
  if (!(rows || []).length && !(contacts || []).length) return null;
  const fiches = (rows || []).map(r => {
    const equipier = String(r.email || '').toLowerCase() !== email;
    return { r, moi: equipier ? equipierDe(r) : titulaireDe(r), autre: equipier ? titulaireDe(r) : equipierDe(r) };
  });
  for (const c of contacts || []) fiches.push({ r: {}, moi: { ...decoupe(c.membre), email: c.email }, autre: { prenom: '', nom: '', email: '', tel: '', dob: '', coupe: '' } });
  const quals = [];
  for (const f of fiches) {
    for (const q of qualificationsDe(f.moi.nom, f.moi.prenom)) {
      if (!quals.some(x => x.categorie === q.categorie)) quals.push(q);
    }
  }
  return { fiches, quals };
}

function versPage(trouve, categorieVoulue) {
  const { fiches, quals } = trouve;
  const q = quals.find(x => x.categorie === categorieVoulue) || quals[0];
  // Adresse partagée par deux athlètes : on prend celui qui est qualifié dans cette catégorie.
  const cles = q.membres.map(normNom);
  const moi = { ...(fiches.find(f => cles.includes(normNom(`${f.moi.nom} ${f.moi.prenom}`))) || fiches[0]).moi };
  if (!moi.coupe) moi.coupe = (fiches.find(f => f.moi.coupe) || {}).moi?.coupe || '';
  let a2 = null;
  if (CATEGORIES[q.categorie].duo) {
    // L'équipier qualifié : l'autre membre de l'équipe dans la liste.
    // Le même athlète peut être écrit différemment d'une fiche à l'autre (Elisabeth / Elizabeth).
    const mesNoms = fiches.map(f => normNom(`${f.moi.nom} ${f.moi.prenom}`));
    const autreNom = q.membres.find(m => !mesNoms.includes(normNom(m)));
    if (autreNom) {
      const f = fiches.find(x => normNom(`${x.autre.nom} ${x.autre.prenom}`) === normNom(autreNom));
      a2 = f ? f.autre : decoupe(autreNom);
    }
  }
  return {
    categorie: q.categorie,
    qualifications: quals.map(x => ({ categorie: x.categorie, rang: x.rang, temps: x.temps, edition: x.edition })),
    a1: moi, a2,
  };
}

async function preRemplissage(db, q, res) {
  let email, lien = null;
  if (q.k) {
    lien = lireLienPerso(q.k);
    if (!lien) return res.status(404).json({ error: 'Lien invalide.' });
    const { data: r } = await (lien.contact
      ? db.from('elite12_contacts').select('email').eq('id', lien.id).single()
      : db.from('Inscriptions').select('email,co1_email').eq('id', lien.id).single());
    const e = r && (lien.equipier ? r.co1_email : r.email);
    if (!e) return res.status(404).json({ error: 'Lien invalide.' });
    email = String(e).trim().toLowerCase();
  } else {
    email = nettoie(q.email, 120).toLowerCase();
  }
  // Pas de % * , ( ) : jokers ou caractères qui casseraient le filtre (« %@%.% » trouverait n'importe qui).
  if (!emailValide(email) || /[%*,()\\]/.test(email)) return res.status(400).json({ error: 'Email invalide.' });
  const trouve = await athleteQualifie(db, email);
  if (!trouve) return res.status(404).json({ error: 'introuvable' });
  if (!trouve.quals.length) return res.status(403).json({ error: 'non qualifié' });
  // Lien perso : la catégorie de la personne du lien d'abord (adresse parfois partagée par deux athlètes).
  const fl = lien && !lien.contact && trouve.fiches.find(f => f.r.id === lien.id);
  const parDefaut = fl && (qualificationsDe(fl.moi.nom, fl.moi.prenom)[0] || {}).categorie;
  return res.status(200).json(versPage(trouve, q.categorie || parDefaut));
}

// « Je ne viendrai pas » : depuis le lien perso (k) ou l'email retrouvé sur la page.
// En duo, la place est celle du duo : le refus libère la place des deux.
async function refus(db, b, res) {
  let email;
  if (b.k) {
    const lien = lireLienPerso(b.k);
    if (!lien) return res.status(404).json({ error: 'Lien invalide.' });
    const { data: r } = await (lien.contact
      ? db.from('elite12_contacts').select('email').eq('id', lien.id).single()
      : db.from('Inscriptions').select('email,co1_email').eq('id', lien.id).single());
    email = String((r && (lien.equipier ? r.co1_email : r.email)) || '').trim().toLowerCase();
  } else {
    email = nettoie(b.email, 120).toLowerCase();
  }
  if (!emailValide(email) || /[%*,()\\]/.test(email)) return res.status(400).json({ error: 'Email invalide.' });
  const trouve = await athleteQualifie(db, email);
  if (!trouve || !trouve.quals.length) return res.status(403).json({ error: 'non qualifié' });
  const page = versPage(trouve, b.categorie);
  const cat = CATEGORIES[page.categorie];
  const a1 = page.a1, a2 = page.a2;
  // Déjà payé ou réservé dans cette catégorie : on ne remplace pas une inscription par un refus.
  const { data: fiches } = await db.from('Inscriptions').select('nom,prenom,co1_nom,co1_prenom,statut_paiement')
    .eq('categorie', CATEGORIE).eq('niveau', cat.label).in('statut_paiement', ['paye', 'reserve', 'prelevement_echoue', 'refuse']);
  const cles = [a1, a2].filter(Boolean).map(a => normNom(`${a.nom} ${a.prenom}`));
  const deja = (fiches || []).find(r => [`${r.nom || ''} ${r.prenom || ''}`, r.co1_nom ? `${r.co1_nom} ${r.co1_prenom || ''}` : ''].map(normNom).some(c => c && cles.includes(c)));
  if (deja && deja.statut_paiement !== 'refuse') return res.status(409).json({ error: `Une inscription existe déjà en ${cat.label}${deja.statut_paiement === 'reserve' ? ' (place réservée)' : ''}. Pour l'annuler, écris-nous à htclabuse@gmail.com.` });
  if (!deja) {
    const { error } = await db.from('Inscriptions').insert({
      nom: String(a1.nom || '').toUpperCase(), prenom: a1.prenom, email, telephone: a1.tel || null,
      categorie: CATEGORIE, niveau: cat.label, prix: 0, statut_paiement: 'refuse',
      ...(a2 ? { co1_prenom: a2.prenom, co1_nom: String(a2.nom || '').toUpperCase(), co1_email: a2.email || null } : {}),
    });
    if (error) return res.status(500).json({ error: 'Enregistrement impossible : ' + error.message });
  }
  return res.status(200).json({ ok: true, categorie: cat.label, duo: !!a2 });
}

// Session Stripe Checkout pour une fiche ELITE 12 (nouvelle inscription ou place réservée).
async function sessionPaiement(stripe, req, f, id) {
  const nb = f.co1_nom ? 2 : 1;
  const qui = f.co1_nom ? `${f.prenom} ${f.nom} + ${f.co1_prenom} ${f.co1_nom}` : `${f.prenom} ${f.nom}`;
  const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  return stripe.checkout.sessions.create({
    mode: 'payment',
    locale: 'fr',
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 min (minimum Stripe)
    customer_email: f.email,
    client_reference_id: String(id),
    metadata: { type: TYPE_STRIPE, inscription_id: String(id), categorie: f.niveau, athletes: qui, pack_photo: f.pack_photo ? 'oui' : 'non', tenue: String(f.tenue || '').slice(0, 480) },
    line_items: [{ quantity: nb, price_data: { currency: 'eur', unit_amount: PRIX * 100,
      product_data: { name: 'ELITE 12 — Grande Finale (tenue complète incluse)',
        description: `${f.niveau} — ${qui} — ${DATE_LABEL} — non remboursable` } } },
      ...(f.pack_photo ? [{ quantity: 1, price_data: { currency: 'eur', unit_amount: PACK_PHOTO_PRIX * 100,
        product_data: { name: `Pack photo${nb === 2 ? ' (1 pack par équipe)' : ''}`,
          description: `${PACK_PHOTO_MIN} photos garanties${nb === 2 ? ' par équipe' : ''}, ou le pack est remboursé` } } }] : [])],
    success_url: `${origin}/elite12-inscription.html?succes=1&s={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/elite12-inscription.html?annule=1`,
  });
}

// Place réservée : ?payer=<clé> → { fiche } pour la page, POST { payer } → URL Stripe.
async function placeReservee(db, k) {
  const id = lirePaiement(k);
  if (!id) return { code: 404, error: 'Lien de paiement invalide.' };
  const { data: r } = await db.from('Inscriptions').select('*').eq('id', id).eq('categorie', CATEGORIE).single();
  if (!r) return { code: 404, error: 'Lien de paiement invalide.' };
  if (r.statut_paiement === 'paye') return { code: 409, error: 'Cette place est déjà payée : tu as reçu le mail de confirmation. Une question ? Écris-nous à htclabuse@gmail.com.' };
  if (r.statut_paiement !== 'reserve' && r.statut_paiement !== 'prelevement_echoue') return { code: 410, error: "Cette réservation n'est plus valable. Une question ? Écris-nous à htclabuse@gmail.com." };
  // Carte enregistrée : à partir du 20/01 c'est le prélèvement automatique qui paie (pas de double débit).
  if (r.statut_paiement === 'reserve' && r.stripe_customer_id && Date.now() >= DATE_PRELEVEMENT.getTime()) return { code: 409, error: `Ta carte est débitée automatiquement le ${DATE_PRELEVEMENT_LABEL} : rien à faire. Une question ? Écris-nous à htclabuse@gmail.com.` };
  if (r.statut_paiement === 'prelevement_echoue' && Date.now() > DATE_LIMITE_APRES_ECHEC.getTime()) return { code: 410, error: "Le délai de paiement est passé : la place a été proposée au repêchage. Une question ? Écris-nous à htclabuse@gmail.com." };
  if (r.statut_paiement === 'reserve' && Date.now() > DATE_LIMITE_PAIEMENT.getTime()) return { code: 410, error: "La date limite de paiement (20 janvier 2027) est passée : la place a été proposée au repêchage. Une question ? Écris-nous à htclabuse@gmail.com." };
  return { r };
}

export default async function handler(req, res) {
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!serviceKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });
  const db = createClient(SUPABASE_URL, serviceKey);
  if (req.method === 'GET' && 'tenue' in (req.query || {})) return res.status(200).json({ tenue: TENUE });
  // Visuel Instagram après paiement : ?session=<id de session Stripe> → noms + catégorie (jamais de tailles).
  if (req.method === 'GET' && (req.query || {}).session) {
    try {
      const sid = String(req.query.session);
      if (!/^cs_[A-Za-z0-9_]+$/.test(sid)) return res.status(400).json({ error: 'Session invalide' });
      const s = await new Stripe(process.env.STRIPE_KIDS_SECRET_KEY).checkout.sessions.retrieve(sid);
      if (s.payment_status !== 'paid' || s.metadata?.type !== TYPE_STRIPE) return res.status(404).json({ error: 'introuvable' });
      const { data: r } = await db.from('Inscriptions').select('prenom,nom,co1_prenom,co1_nom,niveau').eq('id', parseInt(s.metadata.inscription_id, 10)).single();
      if (!r) return res.status(404).json({ error: 'introuvable' });
      const duo = !!r.co1_nom;
      return res.status(200).json({
        duo, categorie: r.niveau || '', feminin: /Femmes$/.test(r.niveau || ''),
        athletes: [`${r.prenom} ${r.nom}`].concat(duo ? [`${r.co1_prenom} ${r.co1_nom}`] : []),
      });
    } catch (e) { return res.status(404).json({ error: 'introuvable' }); }
  }
  // Cron Vercel du 20 janvier (vercel.json) : débite les cartes enregistrées.
  // Reconnu à son en-tête Authorization: Bearer CRON_SECRET (envoyé par Vercel uniquement).
  if (req.method === 'GET' && process.env.CRON_SECRET && req.headers.authorization === 'Bearer ' + process.env.CRON_SECRET) {
    try { return res.status(200).json(await prelever(db, new Stripe(process.env.STRIPE_KIDS_SECRET_KEY), process.env.RESEND_API_KEY, { dryRun: false })); }
    catch (e) { console.error('elite12 prélèvement', e); return res.status(500).json({ error: e.message }); }
  }
  if (req.method === 'GET' && (req.query || {}).payer) {
    try {
      const p = await placeReservee(db, req.query.payer);
      if (p.error) return res.status(p.code).json({ error: p.error });
      const r = p.r;
      return res.status(200).json({ categorie: r.niveau, prix: r.prix, pack_photo: !!r.pack_photo,
        athletes: [`${r.prenom} ${r.nom}`].concat(r.co1_nom ? [`${r.co1_prenom} ${r.co1_nom}`] : []) });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }
  if (req.method === 'POST' && (req.body || {}).payer) {
    try {
      const p = await placeReservee(db, req.body.payer);
      if (p.error) return res.status(p.code).json({ error: p.error });
      const stripeKey = process.env.STRIPE_KIDS_SECRET_KEY;
      if (!stripeKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });
      const session = await sessionPaiement(new Stripe(stripeKey), req, p.r, p.r.id);
      return res.status(200).json({ url: session.url, id: p.r.id });
    } catch (e) { console.error('elite12-checkout payer', e); return res.status(500).json({ error: e.message }); }
  }
  if (req.method === 'POST' && (req.body || {}).refus === true) {
    if (!INSCRIPTIONS_OUVERTES()) return res.status(403).json({ error: 'Le délai est passé, mais merci de nous prévenir : écris-nous à htclabuse@gmail.com.' });
    try { return await refus(db, req.body, res); }
    catch (e) { console.error('elite12-checkout refus', e); return res.status(500).json({ error: e.message }); }
  }
  if (req.method === 'GET') {
    if (!INSCRIPTIONS_OUVERTES()) return res.status(410).json({ error: 'fermé' });
    try { return await preRemplissage(db, req.query || {}, res); }
    catch (e) { return res.status(500).json({ error: e.message }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (!INSCRIPTIONS_OUVERTES()) return res.status(403).json({ error: 'Les inscriptions ELITE 12 sont fermées depuis le dimanche 3 janvier à 23h59.' });
  const stripeKey = process.env.STRIPE_KIDS_SECRET_KEY;
  if (!stripeKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });

  const b = req.body || {};
  const cat = CATEGORIES[b.categorie];
  if (!cat) return res.status(400).json({ error: 'Choisis ta catégorie.' });
  const a1 = athlete(b, 'a1_');
  const e1 = erreurAthlete(a1, cat.duo ? "de l'athlète 1" : 'athlète');
  if (e1) return res.status(400).json({ error: e1 });
  let a2 = null;
  if (cat.duo) {
    a2 = athlete(b, 'a2_');
    const e2 = erreurAthlete(a2, "de l'athlète 2");
    if (e2) return res.status(400).json({ error: e2 });
  }
  const urg = { prenom: nettoie(b.urg_prenom), nom: nettoie(b.urg_nom).toUpperCase(), tel: nettoie(b.urg_tel, 20) };
  if (Object.values(urg).some(v => !v)) return res.status(400).json({ error: "Le contact d'urgence est requis." });
  if (b.sante !== true) return res.status(400).json({ error: "L'attestation de santé est obligatoire." });
  if (b.tenue_sur_mesure !== true) return res.status(400).json({ error: "Il faut accepter que la tenue est commandée sur mesure, sans échange possible." });
  if (b.non_remboursable !== true) return res.status(400).json({ error: "Il faut accepter que l'inscription n'est pas remboursable." });

  const nb = cat.duo ? 2 : 1;
  const pack = b.pack_photo === true; // option, un seul pack par inscription (solo ou duo)
  try {
    // Réservé aux qualifiés : l'email de l'athlète 1 doit être celui d'un qualifié de cette catégorie.
    if (/[%*,()\\]/.test(a1.email)) return res.status(400).json({ error: 'Email invalide.' });
    const trouve = await athleteQualifie(db, a1.email);
    if (!trouve || !trouve.quals.some(q => q.categorie === b.categorie)) {
      return res.status(403).json({ error: `L'ELITE 12 est réservée aux qualifiés : cet email ne correspond pas à un athlète qualifié en ${cat.label}. Une erreur ? Écris-nous à htclabuse@gmail.com.` });
    }
    // Duo : même équipe que celle qui s'est qualifiée, pas de changement de partenaire.
    if (a2) {
      const nom2 = `${a2.nom} ${a2.prenom}`;
      // Toutes ses équipes qualifiées dans la catégorie. Équipier inconnu dans la liste (PANECHOU, HC #2) : on ne bloque pas.
      const equipes = trouve.fiches.flatMap(f => qualificationsDe(f.moi.nom, f.moi.prenom)
        .filter(q => q.categorie === b.categorie)
        .map(q => ({ membres: q.membres, autres: q.membres.filter(m => normNom(m) !== normNom(`${f.moi.nom} ${f.moi.prenom}`)) })));
      if (!equipes.some(e => !e.autres.length || e.autres.some(m => memeAthlete(m, nom2)))) {
        const duos = [...new Set(equipes.map(e => e.membres.join(' + ')))].join(' ou ');
        return res.status(403).json({ error: `Le duo doit être celui qui s'est qualifié : ${duos}. On ne peut pas changer de partenaire. Une erreur ? Écris-nous à htclabuse@gmail.com.` });
      }
    }
    // Déjà inscrit et payé ? Pas de doublon. On regarde titulaire ET équipier des
    // inscriptions payées : en duo, les deux reçoivent l'invitation et le second
    // ne doit pas pouvoir réinscrire (et repayer) le même duo.
    // Paiement en cours (fiche en attente de moins de 31 min, durée de vie d'une session
    // Stripe ici) : si c'est l'AUTRE équipier qui paie, on bloque ; si c'est le même
    // athlète qui recommence, on ferme ses anciennes sessions Stripe (voir plus bas).
    const depuis = new Date(Date.now() - 31 * 60 * 1000).toISOString();
    const { data: fichesElite } = await db.from('Inscriptions')
      .select('id,email,statut_paiement,created_at,nom,prenom,co1_nom,co1_prenom,niveau').eq('categorie', CATEGORIE)
      .or(`statut_paiement.in.(paye,reserve,prelevement_echoue),and(statut_paiement.eq.en_attente,created_at.gte."${depuis}")`);
    const membresDe = r => [normNom(`${r.nom || ''} ${r.prenom || ''}`), r.co1_nom ? normNom(`${r.co1_nom} ${r.co1_prenom || ''}`) : null].filter(Boolean);
    const mesMembres = [a1, a2].filter(Boolean).map(a => ({ a, cle: normNom(`${a.nom} ${a.prenom}`) }));
    const enCoursDuMeme = [];
    for (const r of fichesElite || []) {
      if (r.niveau !== cat.label) continue;
      const m = mesMembres.find(x => membresDe(r).includes(x.cle));
      if (!m) continue;
      if (r.statut_paiement === 'reserve' || r.statut_paiement === 'prelevement_echoue') {
        return res.status(409).json({ error: `La place de ${m.a.prenom} ${m.a.nom} en ${cat.label} est déjà réservée. Pour la payer, utilise le lien reçu par mail (« Place réservée ») ou écris-nous à htclabuse@gmail.com.` });
      }
      if (r.statut_paiement === 'paye') {
        return res.status(409).json({ error: `${m.a.prenom} ${m.a.nom} est déjà inscrit(e) à l'ELITE 12 en ${cat.label}${cat.duo ? ' (ton équipier a peut-être déjà inscrit le duo)' : ''}. Une question ? Écris-nous à htclabuse@gmail.com.` });
      }
      if (String(r.email || '').toLowerCase() !== a1.email) {
        return res.status(409).json({ error: `Une inscription est déjà en cours de paiement pour ${m.a.prenom} ${m.a.nom} en ${cat.label}${cat.duo ? ' : ton équipier est sûrement en train d\'inscrire le duo' : ''}. Si ce n'est pas le cas, réessaie dans 30 minutes ou écris-nous à htclabuse@gmail.com.` });
      }
      enCoursDuMeme.push(r.id);
    }

    const fiche = {
      nom: a1.nom, prenom: a1.prenom, email: a1.email, telephone: a1.tel, date_naissance: a1.dob, genre: a1.coupe,
      categorie: CATEGORIE, niveau: cat.label, prix: PRIX * nb + (pack ? PACK_PHOTO_PRIX : 0), pack_photo: pack, statut_paiement: 'en_attente',
      tshirt_coupe: a1.coupe, tenue: a2 ? `${a1.prenom} : ${a1.tenue} | ${a2.prenom} : ${a2.tenue}` : a1.tenue,
      ...(a2 ? { co1_prenom: a2.prenom, co1_nom: a2.nom, co1_email: a2.email, co1_date_naissance: a2.dob,
        co1_tshirt: a2.coupe } : {}),
      contact_urgence_prenom: urg.prenom, contact_urgence_nom: urg.nom, contact_urgence_tel: urg.tel,
      sante_declaree: true,
    };
    const { data: inserted, error: insErr } = await db.from('Inscriptions').insert(fiche).select('id').single();
    if (insErr) return res.status(500).json({ error: 'Enregistrement impossible : ' + insErr.message });
    const id = inserted.id;

    const stripe = new Stripe(stripeKey);
    // Même athlète qui recommence : ses anciennes sessions encore ouvertes sont fermées,
    // pour qu'il ne puisse pas payer deux fois depuis deux onglets.
    if (enCoursDuMeme.length) {
      try {
        const ouvertes = await stripe.checkout.sessions.list({ status: 'open', limit: 100, created: { gte: Math.floor(Date.now() / 1000) - 3600 } });
        for (const s of ouvertes.data) {
          if ((s.metadata?.type === TYPE_STRIPE || s.metadata?.type === TYPE_STRIPE_CARTE) && enCoursDuMeme.includes(parseInt(s.metadata.inscription_id, 10))) await stripe.checkout.sessions.expire(s.id);
        }
      } catch (e) { console.error('elite12 : fermeture anciennes sessions KO', e.message); }
    }
    // Réservation : la carte est enregistrée (rien n'est débité), débit automatique le 20/01/2027.
    if (b.reserver === true) {
      const origin = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
      const qui = a2 ? `${a1.prenom} ${a1.nom} + ${a2.prenom} ${a2.nom}` : `${a1.prenom} ${a1.nom}`;
      const montant = String(fiche.prix).replace('.', ',') + ' €';
      try {
      const client = await stripe.customers.create({ email: a1.email, name: `${a1.prenom} ${a1.nom}`, phone: a1.tel || undefined,
        metadata: { type: TYPE_STRIPE_CARTE, inscription_id: String(id) } });
      const session = await stripe.checkout.sessions.create({
        mode: 'setup', locale: 'fr', currency: 'eur', payment_method_types: ['card'],
        customer: client.id,
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        client_reference_id: String(id),
        metadata: { type: TYPE_STRIPE_CARTE, inscription_id: String(id), categorie: cat.label, athletes: qui, montant: String(fiche.prix) },
        setup_intent_data: { description: `ELITE 12 — ${cat.label} — ${qui} — ${montant} débités le ${DATE_PRELEVEMENT_LABEL}`, metadata: { type: TYPE_STRIPE_CARTE, inscription_id: String(id) } },
        custom_text: { submit: { message: `Rien n'est débité aujourd'hui. En validant, tu autorises Hyrox Training Club La Buse à débiter ${montant} sur cette carte le ${DATE_PRELEVEMENT_LABEL} pour ton inscription ELITE 12 (${cat.label}, ${qui}). Réservation ferme : ta tenue est commandée avant ce paiement.` } },
        success_url: `${origin}/elite12-inscription.html?reserve=1`,
        cancel_url: `${origin}/elite12-inscription.html?annule=1`,
      });
      return res.status(200).json({ url: session.url, id });
      } catch (e) {
        // Filet de sécurité : Stripe refuse la page carte → réservation avec lien de paiement (comme le 18/12 au matin).
        console.error('elite12 : page carte KO, réservation avec lien', e.message);
        await db.from('Inscriptions').update({ statut_paiement: 'reserve' }).eq('id', id);
        const lien = lienPaiement(id);
        const resendKey = process.env.RESEND_API_KEY;
        if (resendKey) {
          for (const to of [...new Set([a1.email, a2 && a2.email].filter(Boolean))]) {
            try { await envoyerMail(resendKey, to, mailReservation(fiche, lien)); } catch (m) { console.error('Mail réservation KO', to, m.message); }
          }
          try { await envoyerMail(resendKey, 'htclabuse@gmail.com', { subject: `⚠️ ELITE 12 : page carte Stripe KO (fiche ${id})`, html: `<p>La page Stripe d'enregistrement de carte a échoué : ${String(e.message).replace(/[<>&]/g, '')}</p><p>La fiche ${id} a été réservée avec le lien de paiement à la place.</p>` }); } catch (m) {}
        }
        return res.status(200).json({ reserve: true, id, payer: lien.split('?payer=')[1] });
      }
    }
    const session = await sessionPaiement(stripe, req, fiche, id);
    return res.status(200).json({ url: session.url, id });
  } catch (e) {
    console.error('elite12-checkout', e);
    return res.status(500).json({ error: e.message });
  }
}
