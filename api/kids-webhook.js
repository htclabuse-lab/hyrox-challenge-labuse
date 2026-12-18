import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, CATEGORIE_INSCRIPTION, FORMULE_CARNET, SEANCES_CARNET, mailConfirmation, envoyerMail } from '../lib/kids.js';
import { TYPE_STRIPE as TYPE_ELITE_12, TYPE_STRIPE_CARTE as TYPE_ELITE_12_CARTE, traiterPaiement as traiterPaiementElite12, traiterCarte as traiterCarteElite12 } from '../lib/elite12.js';
import { TYPE_STRIPE as TYPE_PARENT_ENFANT, TYPE_STRIPE_PACK as TYPE_PARENT_ENFANT_PACK, traiterPaiement as traiterPaiementParentEnfant, traiterPackPhoto as traiterPackPhotoParentEnfant } from '../lib/parent-enfant.js';

// ============================================================================
// Webhook Stripe du compte Hyrox (cours Training Kids + Hyrox Parents / Enfants #2). Endpoint à déclarer
// dans le dashboard Stripe : https://<domaine>/api/kids-webhook
// Événements : checkout.session.completed, customer.subscription.deleted,
//              invoice.payment_failed, invoice.paid
// Variables Vercel : STRIPE_KIDS_SECRET_KEY, STRIPE_KIDS_WEBHOOK_SECRET
// ============================================================================

export const config = { api: { bodyParser: false } };

async function buffer(readable) {
  const chunks = [];
  for await (const chunk of readable) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const stripeKey = process.env.STRIPE_KIDS_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_KIDS_WEBHOOK_SECRET;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!stripeKey || !webhookSecret || !serviceKey) return res.status(500).send('Configuration incomplète');

  const stripe = new Stripe(stripeKey);
  let event;
  try {
    event = stripe.webhooks.constructEvent(await buffer(req), req.headers['stripe-signature'], webhookSecret);
  } catch (err) {
    console.error('kids-webhook signature :', err.message);
    return res.status(400).send('Webhook error: ' + err.message);
  }
  const db = createClient(SUPABASE_URL, serviceKey);

  try {
    // ------------------------------------------------ abonnement mis en place
    if (event.type === 'checkout.session.completed') {
      const s = event.data.object;
      // Hyrox Parents / Enfants (2e édition) : même compte Stripe, traité à part.
      if (s.metadata?.type === TYPE_PARENT_ENFANT) {
        return res.status(200).json({ received: true, ...(await traiterPaiementParentEnfant(db, s, resendKey)) });
      }
      // ELITE 12 (Grande Finale) : même compte Stripe, traité à part.
      if (s.metadata?.type === TYPE_ELITE_12) {
        return res.status(200).json({ received: true, ...(await traiterPaiementElite12(db, s, resendKey)) });
      }
      // ELITE 12 : carte enregistrée pour le prélèvement du 20/01/2027 (Checkout en mode setup).
      if (s.metadata?.type === TYPE_ELITE_12_CARTE) {
        return res.status(200).json({ received: true, ...(await traiterCarteElite12(db, stripe, s, resendKey)) });
      }
      if (s.metadata?.type === TYPE_PARENT_ENFANT_PACK) {
        return res.status(200).json({ received: true, ...(await traiterPackPhotoParentEnfant(db, s, resendKey)) });
      }
      if (s.mode !== 'subscription' && s.mode !== 'payment') return res.status(200).json({ received: true, ignored: 'mode ' + s.mode });
      const id = parseInt(s.client_reference_id || s.metadata?.inscription_id, 10);
      if (!id) { console.warn('kids-webhook : pas d\'inscription_id', s.id); return res.status(200).json({ received: true }); }

      const { data: r } = await db.from('Inscriptions').select('*').eq('id', id).eq('categorie', CATEGORIE_INSCRIPTION).single();
      if (!r) { console.warn('kids-webhook : fiche introuvable', id); return res.status(200).json({ received: true }); }
      const dejaPaye = r.statut_paiement === 'payé';

      const maj = {
        statut_paiement: 'payé',
        stripe_customer_id: typeof s.customer === 'string' ? s.customer : (s.customer?.id || null),
        stripe_subscription_id: typeof s.subscription === 'string' ? s.subscription : (s.subscription?.id || null),
      };
      // Carnet : paiement unique, on crédite les séances (sans écraser un carnet déjà entamé).
      if (r.nom_equipe === FORMULE_CARNET && !dejaPaye) maj.seances_restantes = SEANCES_CARNET;
      await db.from('Inscriptions').update(maj).eq('id', id);

      if (!dejaPaye && resendKey && r.email) {
        try { await envoyerMail(resendKey, r.email, mailConfirmation(r)); }
        catch (e) { console.error('Mail confirmation KO', e.message); }
      }
      return res.status(200).json({ received: true, id, statut: 'payé' });
    }

    // ------------------------------------------------ résiliation
    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      await db.from('Inscriptions').update({ statut_paiement: 'resilie' })
        .eq('categorie', CATEGORIE_INSCRIPTION).eq('stripe_subscription_id', sub.id);
      return res.status(200).json({ received: true, subscription: sub.id, statut: 'resilie' });
    }

    // ------------------------------------------------ prélèvement échoué / régularisé
    if (event.type === 'invoice.payment_failed' || event.type === 'invoice.paid') {
      const inv = event.data.object;
      const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id;
      if (subId) {
        const statut = event.type === 'invoice.paid' ? 'payé' : 'impaye';
        await db.from('Inscriptions').update({ statut_paiement: statut })
          .eq('categorie', CATEGORIE_INSCRIPTION).eq('stripe_subscription_id', subId)
          .in('statut_paiement', ['payé', 'impaye']);
      }
      return res.status(200).json({ received: true });
    }

    return res.status(200).json({ received: true, ignored: event.type });
  } catch (e) {
    console.error('kids-webhook', e);
    return res.status(500).json({ error: e.message });
  }
}
