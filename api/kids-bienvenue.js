import { createClient } from '@supabase/supabase-js';

// ============================================================================
// Mails aux familles pré-inscrites au cours Training Kids.
//
// Deux modes :
//
//  1. mode 'auto' (par défaut, sans mot de passe) — appelé par la page
//     kids-preinscription.html juste après l'enregistrement d'une nouvelle
//     pré-inscription. Envoie le mail de bienvenue (texte intemporel) à UNE
//     seule fiche, identifiée par son id.
//     Garde-fous : fiche Kids uniquement, email valide, créée il y a moins de
//     FENETRE_AUTO_MIN minutes, et jamais encore envoyée (marqueur dans
//     `niveau`, colonne inutilisée pour les fiches Kids).
//
//  2. mode 'lancement' (mot de passe JUGES_PASSWORD requis) — envoi manuel du
//     mail « c'est parti samedi 19 » à une liste EXPLICITE d'ids. Il n'y a
//     volontairement aucun mode « tous » : on envoie exactement aux ids
//     fournis, rien d'autre. `dry_run: true` liste les destinataires sans
//     rien envoyer.
//
//  3. mode 'ouverture' (mot de passe JUGES_PASSWORD requis) — même principe que
//     'lancement' (ids explicites, dry_run) mais UN mail par email de parent
//     (une fratrie = un seul mail listant les enfants) : ouverture des
//     inscriptions payantes, pas de mercredi pour l'instant, groupes et règles.
//
//  5. mode 'rappel' (mot de passe JUGES_PASSWORD requis) — relance des familles
//     pré-inscrites qui n'ont pas encore finalisé leur inscription en ligne,
//     à quelques jours du premier cours.
//
//  4. mode 'travaux' (mot de passe JUGES_PASSWORD requis) — même mécanique :
//     salle en travaux, pas de cours d'ici fin septembre, reprise le samedi
//     3 octobre, et rien n'est prélevé pour septembre.
//
// 10. modes 'regul' et 'reinscription' (mot de passe JUGES_PASSWORD requis) —
//     après un prélèvement échoué, deux envois distincts et volontairement
//     séparés : régler les mois dus (`lien_paiement`), puis refaire
//     l'inscription pour que l'abonnement reparte.
//
//  9. mode 'vacances' (mot de passe JUGES_PASSWORD requis) — pause de fin
//     d'année : dernier cours le 19 décembre, rien les 26/12 et 02/01,
//     reprise le 9 janvier.
//
//  8. mode 'apres_essai' (mot de passe JUGES_PASSWORD requis) — l'enfant est
//     venu faire sa séance d'essai : on l'invite à s'inscrire pour de bon.
//
//  7. mode 'impaye' (mot de passe JUGES_PASSWORD requis) — prélèvement mensuel
//     échoué : l'abonnement Stripe a été coupé. Deux étapes pour la famille,
//     régler le mois dû via `lien_paiement`, puis refaire l'inscription.
//
//  6. mode 'pascours' (mot de passe JUGES_PASSWORD requis) — aux familles
//     INSCRITES : pas de cours le samedi 14 novembre, l'équipe est sur
//     l'organisation du Hyrox Parents / Enfants, reprise le 21 novembre.
// ============================================================================

const SUPABASE_URL = 'https://mzyfnmjzlosranptwucr.supabase.co';
const FROM = 'Training Kids — Crossfit La Buse <noreply@htclabuse.fr>';
const REPLY_TO = 'htclabuse@gmail.com';
const WHATSAPP = 'https://chat.whatsapp.com/GjaYPWaX5tK7QXMXfHZoBr?mode=gi_t';
const PAGE_INSCRIPTION = 'https://hyrox-challenge-labuse.vercel.app/kids-inscription.html';
const CATEGORIE_KIDS = 'Hyrox Kids Pré-inscription';
const CATEGORIE_KIDS_INSCRIPTION = 'Hyrox Kids Inscription';
const PAGE_RESERVATION = 'https://hyrox-challenge-labuse.vercel.app/kids-reservation.html';
const FENETRE_AUTO_MIN = 15;
const MARQUEUR = 'mail_bienvenue_envoye';

function emailValide(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim()); }
function esc(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// Âge et créneau selon la date de naissance de l'enfant.
function infosEnfant(dob) {
  let age = null;
  if (dob) {
    const [y, m, d] = dob.split('-').map(Number);
    const t = new Date();
    age = t.getFullYear() - y - ((t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) ? 1 : 0);
  }
  const grand = age !== null && age >= 9;
  return {
    age,
    groupe: grand ? 'Groupe 2' : 'Groupe 1',
    samedi: grand ? '9h30' : '8h45',
  };
}

function enveloppe(titre, corps) {
  return `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;background:#0a0a0a;color:#fff;padding:2rem 1.5rem;border-radius:12px;">
  <div style="text-align:center;margin-bottom:1.5rem;">
    <div style="font-size:26px;font-weight:900;letter-spacing:2px;">TRAINING <span style="color:#A6D402;">KIDS</span></div>
    <div style="font-size:12px;color:#888;">Crossfit La Buse — Saint-Paul</div>
  </div>
  <h1 style="font-size:20px;color:#A6D402;margin:0 0 1rem;">${titre}</h1>
  <div style="font-size:15px;line-height:1.65;color:#eee;">${corps}</div>
  <div style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid #333;font-size:12px;color:#888;">
    L'équipe Training Kids — Crossfit La Buse<br>Une question ? Réponds à ce mail, écris-nous à <a href="mailto:htclabuse@gmail.com" style="color:#A6D402;">htclabuse@gmail.com</a> ou sur le groupe WhatsApp.
  </div>
</div>`;
}

// Mail « c'est parti samedi 19 » (mode lancement, texte validé par Stéphanie le 16/09/2026)
function mailLancement(r) {
  const parent = esc((r.prenom || '').trim()) || 'à vous';
  const enfant = esc((r.co1_prenom || '').trim()) || 'votre enfant';
  const i = infosEnfant(r.co1_date_naissance);
  const ageTxt = i.age !== null ? ` (${i.age} ans)` : '';
  const corps = `
<p>Salut ${parent},</p>
<p>Super nouvelle : les cours Training Kids démarrent <strong>ce samedi 19 septembre</strong> à Crossfit La Buse, et <strong>${enfant}</strong> est sur la liste ! 🙌</p>
<p>📅 <strong>Premier cours — samedi 19 septembre</strong><br>
&nbsp;&nbsp;• Groupe 1 : 8h45 à 9h30<br>
&nbsp;&nbsp;• Groupe 2 : 9h30 à 10h30<br>
&nbsp;&nbsp;👉 Pour ${enfant}${ageTxt}, c'est le créneau de <strong>${i.samedi}</strong>.</p>
<p>Cette première séance est une <strong>séance d'essai, gratuite et sans engagement</strong> : on bouge, on rigole, on découvre — et on voit si ça lui plaît (spoiler : oui 😄).</p>
<p><strong>Petite chose à faire : dis-nous si ${enfant} sera là samedi !</strong> Réponds simplement à ce mail, ou viens le dire directement sur le groupe WhatsApp des parents :<br>
<a href="${WHATSAPP}" style="color:#A6D402;font-weight:700;">Rejoindre le groupe WhatsApp</a></p>
<p>💡 <strong>Les formules :</strong><br>
&nbsp;&nbsp;• Abonnement : <strong>30 €/mois</strong> — un cours par semaine, le samedi matin<br>
&nbsp;&nbsp;• Sans abonnement : carnet de <strong>10 séances pour 120 €</strong><br>
On en parle sur place !</p>
<p>À prévoir : une tenue de sport, des baskets et une gourde. On s'occupe du reste 💪</p>
<p>À samedi !</p>`;
  return { subject: "🎉 Training Kids : c'est parti samedi 19 !", html: enveloppe("C'est parti samedi 19 !", corps) };
}

// Mail de bienvenue intemporel (mode auto, envoyé à chaque nouvelle pré-inscription)
function mailBienvenue(r) {
  const parent = esc((r.prenom || '').trim()) || 'à vous';
  const enfant = esc((r.co1_prenom || '').trim()) || 'votre enfant';
  const i = infosEnfant(r.co1_date_naissance);
  const ageTxt = i.age !== null ? ` (${i.age} ans)` : '';
  // Depuis le 21/09/2026 : uniquement le samedi matin (plus de mercredi), 30 €/mois
  const lignesJours = `&nbsp;&nbsp;• Samedi matin à <strong>${i.samedi}</strong><br>`;
  const formuleTxt = '';
  const corps = `
<p>Salut ${parent},</p>
<p>Ta demande de <strong>séance d'essai</strong> pour <strong>${enfant}</strong> est bien reçue 🙌</p>
<p>📅 <strong>Les cours de ${enfant}${ageTxt} — ${i.groupe}</strong><br>
${lignesJours}
&nbsp;&nbsp;à Crossfit La Buse, Saint-Paul. ${enfant} vient quand il/elle peut, sans obligation de présence.</p>
${formuleTxt}
<p>La <strong>première séance est offerte</strong>, sans engagement : on bouge, on rigole, on découvre — et on voit si ça lui plaît (spoiler : oui 😄).</p>
<p><strong>Petite chose à faire : dis-nous à quelle séance ${enfant} vient pour son essai !</strong> Réponds simplement à ce mail, ou viens le dire directement sur le groupe WhatsApp des parents :<br>
<a href="${WHATSAPP}" style="color:#A6D402;font-weight:700;">Rejoindre le groupe WhatsApp</a></p>
<p>💡 <strong>Les formules :</strong><br>
&nbsp;&nbsp;• Abonnement : <strong>30 €/mois</strong> — un cours par semaine, le samedi matin<br>
&nbsp;&nbsp;• Sans abonnement : carnet de <strong>10 séances pour 120 €</strong><br>
On en parle sur place !</p>
<p>À prévoir : une tenue de sport, des baskets et une gourde. On s'occupe du reste 💪</p>
<p>Si ça lui plaît, l'inscription se fait ensuite en ligne :<br>
<a href="${PAGE_INSCRIPTION}" style="color:#A6D402;font-weight:700;">👉 Inscrire mon enfant au Training Kids</a></p>
<p>À très vite !</p>`;
  return { subject: `🎉 La séance d'essai de ${enfant} au Training Kids`, html: enveloppe('Séance d\'essai — c\'est noté !', corps) };
}

// Mail « ouverture des inscriptions » (mode ouverture, texte validé par Stéphanie le 22/09/2026).
// `rows` = toutes les fiches d'un même parent (fratrie possible) : un seul mail pour la famille.
function mailOuverture(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => {
    const i = infosEnfant(r.co1_date_naissance);
    // Groupe 2 dès 9 ans ; le coach peut avoir placé l'enfant ailleurs (colonne `groupe`).
    const auto = (i.age !== null && i.age >= 9) ? 'grands' : 'petits';
    const g = (r.groupe === 'petits' || r.groupe === 'grands') ? r.groupe : auto;
    return {
      nom: esc((r.co1_prenom || '').trim()) || 'votre enfant',
      age: i.age,
      groupe: g,
      label: g === 'grands' ? 'Groupe 2' : 'Groupe 1',
      heure: g === 'grands' ? '9h30' : '8h45',
      // Monté chez les grands alors que son âge ne l'imposait pas : on lui explique.
      monte: g === 'grands' && auto === 'petits',
    };
  });
  const lignesEnfants = enfants.map(e =>
    `&nbsp;&nbsp;👉 <strong>${e.nom}</strong>${e.age !== null ? ` (${e.age} ans)` : ''} est dans le <strong>${e.label}</strong>, de <strong>${e.heure}</strong>.<br>`
  ).join('\n');
  const montes = enfants.filter(e => e.monte);
  const blocMonte = montes.length
    ? `<p style="background:#141400;border-left:3px solid #A6D402;padding:10px 12px;margin:1rem 0;"><strong>Changement de créneau :</strong> ${montes.map(e => e.nom).join(' et ')} ${montes.length > 1 ? 'passent' : 'passe'} dans le groupe suivant, à <strong>9h30</strong>. Le coach préfère ${montes.length > 1 ? 'qu\'ils s\'entraînent' : `que ${montes[0].nom} s\'entraîne`} avec les plus grands, c'est mieux adapté à ${montes.length > 1 ? 'leur' : 'son'} niveau.</p>`
    : '';
  const listeNoms = enfants.map(e => e.nom).join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Merci pour ces premières séances d'essai, les enfants ont bien bougé 💪<br>Voici tout ce qu'il faut savoir pour la suite.</p>

<p><strong>📅 Pour le moment, les cours ont lieu uniquement le samedi matin</strong></p>
<p>Le créneau du mercredi après-midi <strong>n'ouvre pas pour l'instant</strong> : pas assez d'enfants dessus pour le lancer. Si ça évolue dans l'année, on vous préviendra en premier.</p>
<p>Rendez-vous donc le samedi, à Crossfit La Buse :<br>
&nbsp;&nbsp;• Groupe 1 — les plus jeunes : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 — les plus grands : <strong>9h30 à 10h30</strong><br>
${lignesEnfants}</p>
<p style="font-size:13px;color:#aaa;">Les groupes sont faits par le coach selon l'âge et le niveau de chacun.</p>
${blocMonte}

<p><strong>📝 Comment inscrire ${listeNoms}</strong></p>
<p>L'inscription se fait <strong>uniquement en ligne</strong>, sur cette page :<br>
<a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Inscrire mon enfant</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p>Tu y remplis les infos de l'enfant et du parent, tu attestes qu'il peut pratiquer une activité sportive, et tu mets en place le paiement. C'est tout, ça prend 3 minutes.</p>
<p>⚠️ <strong>Sans inscription en ligne, l'enfant ne pourra pas être accepté au cours</strong>, même s'il est déjà venu à l'essai. On sait que c'est strict, mais c'est la seule façon de savoir qui est là, de respecter les 12 places par groupe et d'être assurés correctement.</p>

<p><strong>⚠️ 12 places par groupe</strong></p>
<p>Ce sont les <strong>12 premiers inscrits</strong> de chaque groupe qui ont leur place. Au-delà, l'inscription bascule automatiquement en <strong>liste d'attente</strong> (rien n'est payé) et on te rappelle dès qu'une place se libère dans l'année.</p>

<p><strong>💰 Le tarif</strong><br>
&nbsp;&nbsp;• <strong>30 €/mois</strong>, prélevés automatiquement le 1er de chaque mois<br>
&nbsp;&nbsp;• <strong>Sans engagement de durée.</strong> Pour arrêter : un simple mail à <a href="mailto:${REPLY_TO}" style="color:#A6D402;">${REPLY_TO}</a> <strong>avant le 25 du mois</strong>, et le mois suivant n'est pas prélevé<br>
&nbsp;&nbsp;• Le premier mois est calculé au prorata des jours restants<br>
&nbsp;&nbsp;• Sans abonnement : carnet de 10 séances pour 120 €, à voir sur place</p>

<p>À prévoir chaque samedi : une tenue de sport, des baskets et une gourde.</p>
<p>Une question ? Réponds à ce mail, ou viens sur le groupe WhatsApp des parents :<br>
<a href="${WHATSAPP}" style="color:#A6D402;font-weight:700;">Rejoindre le groupe WhatsApp</a></p>
<p>À samedi !</p>`;
  return { subject: 'Training Kids — les inscriptions sont ouvertes', html: enveloppe('Les inscriptions sont ouvertes', corps) };
}

// Mail « salle en travaux, reprise le 3 octobre » (mode travaux, validé par Stéphanie le 23/09/2026).
function mailTravaux(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const plusieurs = enfants.length > 1;
  const corps = `
<p>Salut ${parent},</p>
<p>Petit contretemps : <strong>la salle est en travaux</strong>, il n'y aura donc <strong>pas de cours d'ici la fin du mois</strong>. Les Training Kids reprennent le <strong>samedi 3 octobre</strong>, aux horaires habituels.</p>
<p><strong>Rien n'est prélevé pour septembre</strong> — pas un centime. Si tu inscris ${listeNoms} dès maintenant, tu enregistres simplement ta carte et le premier prélèvement de 30 € aura lieu le <strong>1er octobre</strong>, quand les cours reprennent.</p>
<p>Tu peux donc ${plusieurs ? 'les' : 'l\''}inscrire tranquillement dès aujourd'hui, ça réserve ${plusieurs ? 'leurs places' : 'sa place'} :<br>
<a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Inscrire mon enfant</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p>Désolés pour ce décalage, on a hâte de ${plusieurs ? 'les' : 'le/la'} retrouver le 3 octobre 💪</p>`;
  return { subject: 'Training Kids — reprise le samedi 3 octobre', html: enveloppe('Reprise le samedi 3 octobre', corps) };
}

// Mail de relance « premier cours samedi, inscription pas encore faite » (mode rappel).
function mailRappel(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const plusieurs = enfants.length > 1;
  const corps = `
<p>Salut ${parent},</p>
<p><strong>Le premier cours, c'est ce samedi 3 octobre !</strong> 🎉</p>
<p>En regardant la liste, je vois que l'inscription de ${listeNoms} n'est pas encore finalisée. Comme les places sont limitées à 12 par groupe et que ${plusieurs ? 'ils ne pourront pas être acceptés' : 'il/elle ne pourra pas être accepté(e)'} au cours sans inscription en ligne, je préfère te le rappeler 😊</p>
<p>Ça prend 3 minutes :<br>
<a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Inscrire mon enfant</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p>💰 <strong>30 €/mois</strong>, prélevés le 1er de chaque mois, sans engagement de durée — ou <strong>carnet de 10 séances à 120 €</strong> si ${plusieurs ? 'ils viennent' : 'il/elle vient'} de temps en temps.</p>
<p>⏰ <strong>Samedi 3 octobre</strong> à Crossfit La Buse :<br>
&nbsp;&nbsp;• Groupe 1 : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 : <strong>9h30 à 10h30</strong><br>
<span style="font-size:13px;color:#aaa;">Si tu ne sais plus dans quel groupe est ${listeNoms}, réponds-moi et je te le confirme.</span></p>
<p>À prévoir : une tenue de sport, des baskets et une gourde.</p>
<p style="background:#141400;border-left:3px solid #A6D402;padding:10px 12px;margin:1rem 0;">🏅 <strong>Et bonne nouvelle :</strong> on prépare un prochain <strong>Hyrox Parent-Enfant</strong>, une course à faire à deux. Les enfants inscrits au Training Kids bénéficieront d'un <strong>tarif réduit</strong> sur cet événement. On vous en dit plus très vite !</p>
<p>Si tu as changé d'avis ou si quelque chose bloque, dis-le-moi simplement, ça libère la place pour une autre famille 😊</p>
<p>À samedi j'espère 💪</p>`;
  return { subject: 'Training Kids — premier cours samedi, il manque ton inscription', html: enveloppe('Premier cours samedi 3 octobre', corps) };
}

// Mail aux familles au carnet : rappel qu'il faut réserver chaque séance en ligne.
function mailCarnet(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const plusieurs = enfants.length > 1;
  const restantes = rows.map(r => `${esc((r.co1_prenom || '').trim())} : <strong>${r.seances_restantes === null || r.seances_restantes === undefined ? 10 : r.seances_restantes} séance(s)</strong>`).join(' · ');
  const corps = `
<p>Salut ${parent},</p>
<p>Un point important sur le <strong>carnet de 10 séances</strong> de ${listeNoms}, parce que ça se joue en ligne 😊</p>
<p>Contrairement à l'abonnement, le carnet <strong>ne garde pas de place à l'année</strong>. Il faut donc <strong>réserver chaque samedi où ${plusieurs ? 'ils viennent' : 'il/elle vient'}</strong>, sinon ${plusieurs ? 'ils ne sont pas attendus' : 'il/elle n\'est pas attendu(e)'} et la place peut partir à un autre enfant.</p>
<p>Ça se fait ici, en deux clics :<br>
<a href="${PAGE_RESERVATION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">🎟️ Réserver une séance</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_RESERVATION}" style="color:#A6D402;">${PAGE_RESERVATION}</a></span></p>
<p>👉 Tu saisis <strong>ton email d'inscription</strong> et <strong>le prénom de l'enfant</strong>, tu vois les 8 prochains samedis avec les places restantes, et tu cliques sur ceux qui t'arrangent.</p>
<p>Une séance est décomptée à la réservation, et <strong>elle t'est rendue si tu annules avant le vendredi 20h</strong>.</p>
<p>🎟️ Il reste aujourd'hui — ${restantes}.</p>
<p>⚠️ À savoir : les cours sont limités à <strong>12 enfants</strong>. Le groupe du samedi 8h45 est déjà complet, celui de 9h30 a encore de la place. Réserver tôt, c'est l'assurance d'avoir sa place.</p>
<p>⏰ Les créneaux du samedi à Crossfit La Buse :<br>
&nbsp;&nbsp;• Groupe 1 : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 : <strong>9h30 à 10h30</strong></p>
<p>Une question ? Réponds simplement à ce mail 😊</p>`;
  return { subject: '🎟️ Training Kids — pense à réserver les séances de ton carnet', html: enveloppe('Réserver avec le carnet', corps) };
}

// Mail aux familles qui viennent pour une séance d'essai : rappel de l'horaire.
function mailEssai(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => {
    const i = infosEnfant(r.co1_date_naissance);
    const auto = (i.age !== null && i.age >= 9) ? 'grands' : 'petits';
    const g = (r.groupe === 'petits' || r.groupe === 'grands') ? r.groupe : auto;
    return { nom: esc((r.co1_prenom || '').trim()) || 'votre enfant', heure: g === 'grands' ? '9h30' : '8h45',
             fin: g === 'grands' ? '10h30' : '9h30', label: g === 'grands' ? 'Groupe 2' : 'Groupe 1' };
  });
  const listeNoms = enfants.map(e => e.nom).join(' et ');
  const plusieurs = enfants.length > 1;
  const lignes = enfants.map(e => `&nbsp;&nbsp;👉 <strong>${e.nom}</strong> — ${e.label}, de <strong>${e.heure} à ${e.fin}</strong><br>`).join('\n');
  const corps = `
<p>Salut ${parent},</p>
<p>C'est noté pour la <strong>séance d'essai</strong> de ${listeNoms} 🎉</p>
<p>📅 <strong>Ce samedi</strong>, à Crossfit La Buse — Saint-Paul :<br>
${lignes}</p>
<p>Essaie d'arriver <strong>5 minutes en avance</strong> pour qu'on ait le temps de ${plusieurs ? 'les' : 'l\''}accueillir tranquillement et de faire connaissance 😊</p>
<p>🎒 À prévoir : une tenue de sport, des baskets et une gourde. On s'occupe du reste 💪</p>
<p>La séance est <strong>gratuite et sans engagement</strong> : on bouge, on rigole, on découvre — et on voit si ça ${plusieurs ? 'leur' : 'lui'} plaît. Si c'est le cas, l'inscription se fait ensuite en ligne :<br>
<a href="${PAGE_INSCRIPTION}" style="color:#A6D402;font-weight:700;">👉 ${PAGE_INSCRIPTION}</a></p>
<p>Un empêchement ? Préviens-moi, ça libère la place pour un autre enfant 😊</p>
<p>À samedi !</p>`;
  return { subject: `🧪 Séance d'essai de ${listeNoms} — samedi à ${enfants[0].heure}`, html: enveloppe("Séance d'essai — à samedi !", corps) };
}

// Mail aux familles inscrites : pas de cours un samedi donné (événement Hyrox).
function mailPasCours(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Une info importante pour ${listeNoms} : <strong>il n'y aura exceptionnellement pas de cours ce samedi 14 novembre.</strong></p>
<p>Toute l'équipe sera mobilisée sur l'organisation du <strong>Hyrox Parents / Enfants</strong>, qui a lieu ce jour-là à Crossfit La Buse 💪</p>
<p>📅 <strong>Reprise normale le samedi 21 novembre</strong>, aux horaires habituels :<br>
&nbsp;&nbsp;• Groupe 1 : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 : <strong>9h30 à 10h30</strong></p>
<p>Merci de votre compréhension, et à très vite 😊</p>`;
  return { subject: 'Training Kids — pas de cours ce samedi 14 novembre', html: enveloppe('Pas de cours samedi 14 novembre', corps) };
}

// Mail de régularisation : prélèvement échoué, abonnement coupé par Stripe.
// `lien` est le lien de paiement Stripe du mois dû, créé à la main par l'orga.
function mailImpaye(rows, lien) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Je t'écris au sujet de l'abonnement Training Kids de ${listeNoms}. Le prélèvement de <strong>30 €</strong> du 1er novembre n'est pas passé, et Stripe a automatiquement mis fin à l'abonnement après plusieurs tentatives. Celui d'octobre était bien passé, c'est novembre qui n'est pas réglé.</p>
<p>Il y a donc <strong>deux choses à faire</strong>, et les deux sont nécessaires 😊</p>
<p style="background:#141400;border-left:3px solid #A6D402;padding:12px 14px;margin:1rem 0;">
<strong>① Régler le mois de novembre — 30 €</strong><br>
C'est le mois qui n'a pas été prélevé. Tu peux payer ici, avec la carte de ton choix :<br>
<a href="${lien}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">💳 Payer les 30 € de novembre</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas :<br><a href="${lien}" style="color:#A6D402;">${lien}</a></span></p>
<p style="background:#141400;border-left:3px solid #A6D402;padding:12px 14px;margin:1rem 0;">
<strong>② Remettre l'abonnement en route pour la suite</strong><br>
L'abonnement n'existe plus, le paiement ci-dessus ne le relance pas. Il faut refaire l'inscription de ${listeNoms} sur la page du club :<br>
<a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Refaire l'inscription</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p><strong>Rien ne te sera prélevé le jour de l'inscription</strong> : le premier prélèvement tombera le <strong>1er décembre</strong>, puis tous les 1ers du mois. Les conditions ne changent pas, 30 €/mois sans engagement de durée.</p>
<p>En résumé : le lien ① paie novembre, la page ② couvre décembre et les mois suivants. Si tu ne fais que l'un des deux, il manquera quelque chose.</p>
<p>L'abonnement de Maelys, lui, est parfaitement à jour — il n'y a rien à faire de ce côté-là.</p>
<p>${listeNoms} continue de venir au cours pendant ce temps. Si quoi que ce soit bloque, réponds-moi.</p>
<p>À samedi !</p>`;
  return { subject: `Training Kids — deux choses à faire pour ${listeNoms}`, html: enveloppe('Régulariser l\'abonnement', corps) };
}

// Mail après la séance d'essai : proposer l'inscription.
function mailApresEssai(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.length > 2
    ? enfants.slice(0, -1).join(', ') + ' et ' + enfants[enfants.length - 1]
    : enfants.join(' et ');
  const plusieurs = enfants.length > 1;
  const corps = `
<p>Salut ${parent},</p>
<p>Merci d'avoir amené ${listeNoms} à la séance d'essai samedi dernier 😊</p>
<p>Si ça ${plusieurs ? 'leur' : 'lui'} a plu, voici comment ${plusieurs ? 'les inscrire' : "l'inscrire"} pour de bon :</p>
<p><a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Inscrire mon enfant</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p>💰 Deux formules :<br>
&nbsp;&nbsp;• <strong>30 €/mois</strong>, prélevés le 1er de chaque mois, sans engagement de durée<br>
&nbsp;&nbsp;• ou un <strong>carnet de 10 séances à 120 €</strong>, si ${plusieurs ? 'ils viennent' : 'il/elle vient'} de temps en temps</p>
<p>⏰ Les cours ont lieu le samedi à Crossfit La Buse :<br>
&nbsp;&nbsp;• Groupe 1 : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 : <strong>9h30 à 10h30</strong></p>
<p>⚠️ Les groupes sont limités à <strong>12 enfants</strong>, et les places partent vite. Tant que l'inscription n'est pas faite, ${plusieurs ? 'ils ne sont pas attendus' : "il/elle n'est pas attendu(e)"} au cours.</p>
<p>Si ce n'est finalement pas pour ${plusieurs ? 'eux' : 'lui/elle'}, dis-le-moi simplement, ça libère la place pour une autre famille — aucun souci 😊</p>
<p>Une question ? Réponds à ce mail.</p>`;
  return { subject: `Training Kids — inscrire ${listeNoms} après la séance d'essai ?`, html: enveloppe("Alors, cette séance d'essai ?", corps) };
}

// Mail aux carnets quand le créneau s'affichait complet à tort : des fiches
// d'essai y occupaient une place. Le créneau est rouvert, on les prévient.
function mailCarnetDebloque(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.join(' et ');
  const restantes = rows.map(r => `${esc((r.co1_prenom || '').trim())} : <strong>${r.seances_restantes === null || r.seances_restantes === undefined ? 0 : r.seances_restantes} séance(s)</strong>`).join(' · ');
  const corps = `
<p>Salut ${parent},</p>
<p>Tu n'arrivais pas à réserver les séances de ${listeNoms} : <strong>le problème venait de chez nous</strong>, et il est réglé 🙏</p>
<p>Des enfants venus faire une séance d'essai étaient restés comptés dans le créneau, qui s'affichait donc complet à tort. Leurs fiches ont été retirées, <strong>la réservation est de nouveau ouverte</strong> — pour ce samedi comme pour les suivants.</p>
<p><a href="${PAGE_RESERVATION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">🎟️ Réserver une séance</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas, copie cette adresse dans ton navigateur :<br><a href="${PAGE_RESERVATION}" style="color:#A6D402;">${PAGE_RESERVATION}</a></span></p>
<p>👉 Tu saisis <strong>ton email d'inscription</strong> et <strong>le prénom de l'enfant</strong>, et tu coches les samedis qui t'arrangent.</p>
<p>🎟️ Il reste — ${restantes}.</p>
<p>Désolée pour le dérangement, et merci de nous avoir prévenus 😊</p>`;
  return { subject: '🎟️ Training Kids — la réservation est de nouveau ouverte', html: enveloppe('Réservation débloquée', corps) };
}

// Mail de pause vacances : les samedis sans cours et la date de reprise.
function mailVacances(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant');
  const listeNoms = enfants.length > 2
    ? enfants.slice(0, -1).join(', ') + ' et ' + enfants[enfants.length - 1]
    : enfants.join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Un petit mot sur le calendrier de fin d'année pour ${listeNoms}.</p>
<p>📅 <strong>Le dernier cours de l'année est le samedi 19 décembre.</strong></p>
<p>Il n'y aura <strong>pas de cours le samedi 26 décembre ni le samedi 2 janvier</strong> : on fait une pause pendant les vacances, et toute l'équipe en profite pour souffler un peu 😊</p>
<p>🎉 <strong>Reprise le samedi 9 janvier</strong>, aux horaires habituels :<br>
&nbsp;&nbsp;• Groupe 1 : <strong>8h45 à 9h30</strong><br>
&nbsp;&nbsp;• Groupe 2 : <strong>9h30 à 10h30</strong></p>
<p>Pour les familles au carnet : ces deux samedis ne sont plus proposés à la réservation, vos séances sont donc intactes.</p>
<p>Très belles fêtes à tous, et à l'année prochaine 💪</p>`;
  return { subject: 'Training Kids — pause pendant les vacances', html: enveloppe('Pause pendant les vacances', corps) };
}

// Règlement des mois dus, via un lien de paiement créé à la main dans Stripe.
function mailRegul(rows, lien) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant').join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Comme convenu, voici de quoi régler les deux mois en attente pour ${enfants}.</p>
<p>Le prélèvement du 1er novembre n'est pas passé et Stripe a mis fin à l'abonnement automatiquement. Novembre et décembre n'ont donc pas été prélevés, alors que ${enfants} a suivi les cours.</p>
<p><a href="${lien}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">💳 Régler les 60 € (novembre et décembre)</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas :<br><a href="${lien}" style="color:#A6D402;">${lien}</a></span></p>
<p>Octobre était bien réglé, et l'abonnement de Maelys n'est pas concerné.</p>
<p>Merci à toi,</p>`;
  return { subject: 'Training Kids — régularisation de novembre et décembre', html: enveloppe('Régularisation de novembre et décembre', corps) };
}

// Relance de l'inscription : payer les mois dus ne recrée pas l'abonnement.
function mailReinscription(rows) {
  const r0 = rows[0];
  const parent = esc((r0.prenom || '').trim()) || 'à vous';
  const enfants = rows.map(r => esc((r.co1_prenom || '').trim()) || 'votre enfant').join(' et ');
  const corps = `
<p>Salut ${parent},</p>
<p>Deuxième point, indépendant du règlement : <strong>l'abonnement de ${enfants} n'existe plus.</strong> Stripe l'a supprimé après l'échec du prélèvement, et le paiement des mois en retard ne le relance pas.</p>
<p>Pour qu'il reparte, il faut refaire l'inscription avec une carte à jour :<br>
<a href="${PAGE_INSCRIPTION}" style="display:inline-block;background:#A6D402;color:#0a0a0a;font-weight:800;padding:12px 20px;border-radius:8px;text-decoration:none;margin:8px 0;">👉 Refaire l'inscription</a><br>
<span style="font-size:12px;color:#888;">Si le bouton ne marche pas :<br><a href="${PAGE_INSCRIPTION}" style="color:#A6D402;">${PAGE_INSCRIPTION}</a></span></p>
<p>Rien n'est prélevé le jour de l'inscription. Le premier prélèvement tombera le <strong>1er janvier</strong>, puis tous les 1ers du mois. Mêmes conditions qu'avant : 30 €/mois, sans engagement de durée.</p>
<p>Sans cette réinscription, ${enfants} n'est plus comptée dans l'effectif à la reprise du <strong>samedi 9 janvier</strong>.</p>
<p>À très vite,</p>`;
  return { subject: `Training Kids — remettre l'abonnement de ${enfants} en place`, html: enveloppe("Remettre l'abonnement en place", corps) };
}

async function envoyer(resendKey, to, { subject, html }) {
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + resendKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, subject, html, reply_to: REPLY_TO }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error('Resend ' + resp.status + ' : ' + JSON.stringify(data));
  return data.id || null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });

  const resendKey = process.env.RESEND_API_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!resendKey || !serviceKey) return res.status(500).json({ error: 'Configuration serveur incomplète' });
  const db = createClient(SUPABASE_URL, serviceKey);

  const body = req.body || {};
  const mode = body.mode === 'lancement' ? 'lancement' : body.mode === 'ouverture' ? 'ouverture' : body.mode === 'travaux' ? 'travaux' : body.mode === 'rappel' ? 'rappel' : body.mode === 'carnet' ? 'carnet' : body.mode === 'essai' ? 'essai' : body.mode === 'pascours' ? 'pascours' : body.mode === 'impaye' ? 'impaye' : body.mode === 'apres_essai' ? 'apres_essai' : body.mode === 'carnet_debloque' ? 'carnet_debloque' : body.mode === 'vacances' ? 'vacances' : body.mode === 'regul' ? 'regul' : body.mode === 'reinscription' ? 'reinscription' : 'auto';

  try {
    // ------------------------------------------------------------ mode auto
    if (mode === 'auto') {
      const id = parseInt(body.id, 10);
      if (!id) return res.status(400).json({ error: 'id requis' });

      const { data: r, error } = await db.from('Inscriptions').select('*').eq('id', id).single();
      if (error || !r) return res.status(404).json({ error: 'Fiche introuvable' });
      if (r.categorie !== CATEGORIE_KIDS) return res.status(400).json({ error: 'Pas une pré-inscription Kids' });
      if (!emailValide(r.email)) return res.status(400).json({ error: 'Email invalide' });
      if (String(r.niveau || '').startsWith(MARQUEUR)) return res.status(200).json({ success: true, skipped: 'déjà envoyé' });
      const ageMin = (Date.now() - new Date(r.created_at).getTime()) / 60000;
      if (ageMin > FENETRE_AUTO_MIN) return res.status(400).json({ error: 'Fiche trop ancienne pour un envoi automatique' });

      const resendId = await envoyer(resendKey, r.email.trim(), mailBienvenue(r));
      await db.from('Inscriptions').update({ niveau: MARQUEUR + ':' + new Date().toISOString() }).eq('id', id);
      return res.status(200).json({ success: true, id, sent_to: r.email.trim(), resend_id: resendId });
    }

    // -------------------------------------- modes manuels (lancement, ouverture)
    if (!body.password || body.password !== process.env.JUGES_PASSWORD) {
      return res.status(401).json({ error: 'Non autorisé' });
    }
    const ids = Array.isArray(body.ids) ? body.ids.map(n => parseInt(n, 10)).filter(Boolean) : [];
    if (ids.length === 0) return res.status(400).json({ error: 'ids requis (liste explicite, non vide)' });
    const dryRun = body.dry_run === true || body.dry_run === 1 || body.dry_run === '1';

    const categorieAttendue = (mode === 'carnet' || mode === 'essai' || mode === 'pascours' || mode === 'impaye' || mode === 'apres_essai' || mode === 'carnet_debloque' || mode === 'vacances' || mode === 'regul' || mode === 'reinscription') ? CATEGORIE_KIDS_INSCRIPTION : CATEGORIE_KIDS;
    // Lien de paiement Stripe du mois dû, fourni par l'orga (mode 'impaye').
    const lienPaiement = String(body.lien_paiement || '').trim();
    if ((mode === 'impaye' || mode === 'regul') && !/^https:\/\//.test(lienPaiement)) return res.status(400).json({ error: 'lien_paiement requis (https://…)' });
    const { data: rows, error } = await db.from('Inscriptions').select('*').in('id', ids).eq('categorie', categorieAttendue);
    if (error) return res.status(500).json({ error: error.message });

    const resultats = [];
    if (mode === 'ouverture' || mode === 'travaux' || mode === 'rappel' || mode === 'carnet' || mode === 'essai' || mode === 'pascours' || mode === 'impaye' || mode === 'apres_essai' || mode === 'carnet_debloque' || mode === 'vacances' || mode === 'regul' || mode === 'reinscription') {
      // Un mail par parent : regroupe les fiches par email (fratrie)
      const parEmail = new Map();
      for (const r of rows) {
        const to = String(r.email || '').trim().toLowerCase();
        if (!parEmail.has(to)) parEmail.set(to, []);
        parEmail.get(to).push(r);
      }
      let premier = true;
      for (const [to, grp] of parEmail) {
        // Resend limite à 10 envois/seconde : on espace de 150 ms (constaté le 22/09/2026).
        if (!dryRun && !premier) await new Promise(r => setTimeout(r, 150));
        premier = false;
        const m = mode === 'travaux' ? mailTravaux(grp) : mode === 'rappel' ? mailRappel(grp)
          : mode === 'carnet' ? mailCarnet(grp) : mode === 'essai' ? mailEssai(grp)
          : mode === 'pascours' ? mailPasCours(grp)
          : mode === 'impaye' ? mailImpaye(grp, lienPaiement)
          : mode === 'apres_essai' ? mailApresEssai(grp)
          : mode === 'carnet_debloque' ? mailCarnetDebloque(grp)
          : mode === 'vacances' ? mailVacances(grp)
          : mode === 'regul' ? mailRegul(grp, lienPaiement)
          : mode === 'reinscription' ? mailReinscription(grp) : mailOuverture(grp);
        const ids = grp.map(r => r.id), enfants = grp.map(r => r.co1_prenom);
        if (!emailValide(to)) { resultats.push({ ids, skipped: 'email invalide' }); continue; }
        if (dryRun) { resultats.push({ ids, to, enfants, subject: m.subject, dry_run: true }); continue; }
        try {
          const resendId = await envoyer(resendKey, to, m);
          resultats.push({ ids, to, enfants, sent: true, resend_id: resendId });
        } catch (e) {
          resultats.push({ ids, to, enfants, sent: false, error: e.message });
        }
      }
    }
    for (const r of (mode === 'lancement' ? rows : [])) {
      const to = String(r.email || '').trim();
      const m = mailLancement(r);
      if (!emailValide(to)) { resultats.push({ id: r.id, skipped: 'email invalide' }); continue; }
      if (dryRun) { resultats.push({ id: r.id, to, enfant: r.co1_prenom, subject: m.subject, dry_run: true }); continue; }
      try {
        const resendId = await envoyer(resendKey, to, m);
        resultats.push({ id: r.id, to, sent: true, resend_id: resendId });
      } catch (e) {
        resultats.push({ id: r.id, to, sent: false, error: e.message });
      }
    }
    const manquants = ids.filter(i => !rows.some(r => r.id === i));
    return res.status(200).json({
      success: true, mode, dry_run: dryRun,
      demandes: ids.length, trouves: rows.length, envoyes: resultats.filter(x => x.sent).length,
      ids_introuvables_ou_non_kids: manquants, resultats,
    });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
