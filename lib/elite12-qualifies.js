// ============================================================================
// ELITE 12 — liste FIGÉE des qualifiés (calculée le 10/12/2026).
// Top 12 par catégorie, meilleur chrono gardé quand une même équipe a couru
// plusieurs fois, sur HC #1 (data/event-1.json) + HC #2 + HC #3 (api/event2-resultats).
// Correction manuelle : « PRIGENT Gaet » (HC #1) = « PRIGENT Gaëtan » (HC #2),
// même équipe comptée une seule fois en Duo RX Hommes.
// Correction du 16/12/2026 : « PANECHOU Clémence » seule (HC #2) = duo BLANCHARD + PANECHOU (HC #1),
// compté une seule fois en Duo Scaled Femmes ; BARBE + MADEN prennent la 12e place.
// Repêchages du 20/12/2026 (refus WhatsApp) : BULOT → MENEGHELLO (Solo Scaled H) ; Team Yasuke 2 + Les DeLa Cruz → Les frères trailleur + Les Potes Corns (Duo RX H) ;
// Batman et sa robinette + BRONZETTE → Où sont madda&pich + Les aïee !! Rox (Duo RX Mixte).
// Repêchages du 20/12/2026 (refus reçus) : Calore + Les Ti Ninjas (Duo Scaled F) → Engine E² + Girls is come Back ;
// Fuberf + SAS Levilain (Duo Scaled H) → INVICT'IL + TeamFirst ; AMODJEE (Solo Scaled F) → RAOULT ; JUAN (Duo RX F) → Les kremas.
// Repêchage du 18/12/2026 : PATELLI Melvin (Solo RX H, 6e) ne viendra pas → retiré,
// CHARRETIER Nicolas (13e, 01:06:13, HC #3) prend la place.
// Repêchage du 19/12/2026 : Sled & Furious (CHARRETIER + JANNAULT, Duo RX H, 1ers) ne fait pas le duo
// (tous deux inscrits en solo) → retiré, Les girafes bancales (13e, 01:04:03, HC #3) prennent la place.
// Repêchage général du 26/12/2026 : les qualifiés non inscrits au 23/12 perdent leur place (retirés de la liste) ;
// chaque place restante va au suivant du classement qui n'a ni place, ni refus, ni invitation restée sans réponse.
// Sautés faute de tout contact : LES PUPUCES (Duo RX H), DS TEAM (Duo Scaled Mixte).
//
// Une ligne = [catégorie, rang, chrono, édition, nom d'équipe, membres « NOM Prénom »].
// Seule source de vérité pour savoir qui peut s'inscrire : pour ajouter ou
// retirer quelqu'un, modifier cette liste.
// ============================================================================

export const QUALIFIES = [
  ['solo-rx-h', 1, '00:54:59', 'HC #3', '', ['THIANCOURT Thomas']],
  ['solo-rx-h', 3, '01:00:36', 'HC #1', '', ['JANNAULT Clément']],
  ['solo-rx-h', 4, '01:01:48', 'HC #2', '', ['BERTIL Loïc']],
  ['solo-rx-h', 5, '01:02:59', 'HC #3', '', ['RÉGNIER Théo']],
  ['solo-rx-h', 8, '01:03:46', 'HC #2', '', ['RIOU Martin']],
  ['solo-rx-h', 9, '01:05:10', 'HC #2', '', ['DERAND Guillaume']],
  ['solo-rx-h', 10, '01:05:28', 'HC #2', '', ['MOREL JT']],
  ['solo-rx-h', 11, '01:05:39', 'HC #2', '', ['CERVEAUX Damien']],
  ['solo-rx-h', 12, '01:06:02', 'HC #3', '', ['DIJOUX Matthieu']],
  ['solo-rx-h', 13, '01:06:13', 'HC #3', '', ['CHARRETIER Nicolas']], // repêché le 18/12 (désistement PATELLI)
  ['solo-rx-h', 14, '01:06:30', 'HC #3', '', ['GERARD Rodrigues']], // repêché le 21/12 (Durand a refusé)
  ['solo-rx-h', 15, '01:06:47', 'HC #1', '', ['EMMA Julien']], // repêchage du 26/12

  ['solo-rx-f', 2, '01:15:04', 'HC #3', '', ['DOLPHIN Lorenza']],
  ['solo-rx-f', 5, '01:19:35', 'HC #1', '', ['GALAOR Marie']],
  ['solo-rx-f', 9, '01:24:14', 'HC #2', '', ['CASU Valerie']],
  ['solo-rx-f', 10, '01:25:17', 'HC #3', '', ['GALENT Lisa']],
  ['solo-rx-f', 11, '01:25:18', 'HC #3', '', ['RENAUD Nathalie']],
  ['solo-rx-f', 14, '01:29:25', 'HC #3', '', ['ESNAULT Ines']], // repêchée le 21/12 (Dubroca a refusé)
  ['solo-rx-f', 15, '01:30:21', 'HC #3', '', ['HOAREAU Jennifer']], // repêchage du 26/12
  ['solo-rx-f', 17, '01:31:46', 'HC #3', '', ['WATTEYNE Nolwenn']], // repêchage du 26/12
  ['solo-rx-f', 18, '01:32:26', 'HC #3', '', ['HENRY Gwendoline']], // repêchage du 26/12
  ['solo-rx-f', 19, '01:44:57', 'HC #3', '', ['ROMIEU Sabine']], // repêchage du 26/12
  ['solo-rx-f', 20, '01:53:45', 'HC #1', '', ['HUET Anaëlle']], // repêchage du 26/12

  ['solo-scaled-h', 1, '00:55:58', 'HC #1', '', ['ELISABETH Patrick']],
  ['solo-scaled-h', 4, '01:00:53', 'HC #3', '', ['MEZINO Kevin']],
  ['solo-scaled-h', 6, '01:01:50', 'HC #3', '', ['MALAFOSSE Guillaume']],
  ['solo-scaled-h', 7, '01:02:11', 'HC #2', '', ['BEGUE Florent']],
  ['solo-scaled-h', 10, '01:02:26', 'HC #3', '', ['HAMBURGER BOBBY']],
  ['solo-scaled-h', 11, '01:02:37', 'HC #3', '', ['ZADVAT mohammad']],
  ['solo-scaled-h', 12, '01:04:00', 'HC #3', '', ['DELMARLE Néri']],
  ['solo-scaled-h', 14, '01:05:19', 'HC #3', '', ['GONTHIER Guillaume']], // repêché le 21/12 (Meneghello a refusé)
  ['solo-scaled-h', 15, '01:07:45', 'HC #3', '', ['SUMBHOO Douchill']], // repêchage du 26/12
  ['solo-scaled-h', 16, '01:09:00', 'HC #2', '', ['CELESTIN Pascal']], // repêchage du 26/12
  ['solo-scaled-h', 17, '01:09:51', 'HC #3', '', ['AGÉNOR Nicolas']], // repêchage du 26/12
  ['solo-scaled-h', 18, '01:10:41', 'HC #3', '', ['AZHARHOUSSEN Houssen']], // repêchage du 26/12

  ['solo-scaled-f', 1, '00:53:59', 'HC #3', '', ['VOLSAN Élodie']],
  ['solo-scaled-f', 2, '00:59:16', 'HC #2', '', ['CASU Emilie']],
  ['solo-scaled-f', 3, '01:00:35', 'HC #3', '', ['FREMIOT Marlen']],
  ['solo-scaled-f', 5, '01:02:46', 'HC #2', '', ['TECHER Elsa']],
  ['solo-scaled-f', 6, '01:02:48', 'HC #2', '', ['CORDELIER Chloë']],
  ['solo-scaled-f', 7, '01:05:38', 'HC #3', '', ['AZALBERT Océane']],
  ['solo-scaled-f', 8, '01:07:13', 'HC #3', '', ['ROBERT Lucia']],
  ['solo-scaled-f', 10, '01:07:19', 'HC #3', '', ['BUJOLI Marie Catherine']],
  ['solo-scaled-f', 11, '01:10:07', 'HC #3', '', ['KING-SOON Elsie']],
  ['solo-scaled-f', 13, '01:11:06', 'HC #3', '', ['RAOULT Charlotte']], // repêchée le 20/12 (Amodjee a refusé)
  ['solo-scaled-f', 14, '01:12:07', 'HC #2', '', ['DI PANE Fanny']], // repêchée le 22/12 (Lakane a refusé)
  ['solo-scaled-f', 15, '01:12:10', 'HC #3', '', ['JULIENNE Ophélie-Léa']], // repêchage du 26/12

  ['duo-rx-h', 2, '00:54:16', 'HC #2', 'Robin & Ludo', ['DUBOIS LUDOVIC', 'GOUGON ROBIN']],
  ['duo-rx-h', 3, '00:58:17', 'HC #2', 'Les Zybrids', ['BARET Kieran', 'HOARAU Axel']],
  ['duo-rx-h', 4, '00:59:37', 'HC #3', 'Surprise', ['HOAREAU Didier', 'TERRENTROY Guillaume Alexandre']],
  ['duo-rx-h', 8, '01:02:09', 'HC #1', 'LLB TEAM', ['BALOUNAÏK Samuel', 'LE LIVEC Thomas']], // remis le 27/12 (accord de Stéphanie) à la place d'Impro Duo (LE BAIL + TURONNET), qui a refusé
  ['duo-rx-h', 9, '01:02:14', 'HC #2', 'Fitness Pork', ['SITALAPRESAD Julien', 'TRAVERS Emilien']],
  ['duo-rx-h', 16, '01:06:35', 'HC #3', 'Les insolents', ['LAVILLA Yohann', 'PRUVOT Jerome']], // repêchés le 22/12 (Wall Ball au p'tit dej a refusé)
  ['duo-rx-h', 17, '01:08:04', 'HC #3', 'Les jambons de Parme', ['LANDAIS Lucas', 'CHRYSOCHOOS Jérémy']], // repêchés le 22/12 ; Jérémy a couru le HC #3 à la place de FONTAINE Maheno (nom pas changé à l'inscription), confirmé par Stéphanie le 26/12
  ['duo-rx-h', 18, '01:08:33', 'HC #3', 'Saucisse c’est pas de la viande !', ['CHAN FUNG TING Xavier', 'BEDAN Florent']], // repêchage du 26/12
  ['duo-rx-h', 19, '01:09:19', 'HC #3', 'Les Inconnus', ['LERIVAIN Simon', 'FOLIO Nicolas']], // repêchage du 26/12
  ['duo-rx-h', 21, '01:11:45', 'HC #2', 'Team Yasuke', ['FONTAINE Boris', 'MOUSTAPHA SAYER Yousha']], // repêchage du 26/12
  ['duo-rx-h', 23, '01:12:30', 'HC #3', 'Les zourites', ['MAUNIER Remi', 'CHANE SI KEN Nash']], // repêchage du 26/12
  ['duo-rx-h', 26, '01:13:09', 'HC #3', 'Team Crossmann', ['DUCHEMANN Jeremy', 'MALOUET Quentin']], // repêchage du 26/12

  ['duo-rx-f', 4, '01:11:08', 'HC #3', 'Girls Power', ['PAYET Lise', 'JEHANNO Celine']],
  ['duo-rx-f', 6, '01:11:54', 'HC #3', 'gold rush', ['DONNARS ELISE', 'COTTIN JUTEAU Olympe']],
  ['duo-rx-f', 9, '01:13:38', 'HC #2', '', ['LATCHOUMANE Laetitia']],
  ['duo-rx-f', 10, '01:14:39', 'HC #3', 'Sister Smile', ['JARD Valerie', 'JARD JESSIE']],
  ['duo-rx-f', 12, '01:15:26', 'HC #3', 'Les folles furieuses', ['FONTAINE Ingrid', 'DUBARD Elsa']],
  ['duo-rx-f', 16, '01:20:18', 'HC #3', 'Les mams', ['ESPINOZA Emma', 'POUEYS Ilona']], // repêchage du 26/12
  ['duo-rx-f', 17, '01:21:32', 'HC #2', 'Sista lova lova', ['SAINT-JEAN Chloe', 'SAINT-JEAN Maéva']], // repêchage du 26/12
  ['duo-rx-f', 18, '01:23:46', 'HC #3', 'Leslona', ['MAHAVANDE Leslie', 'JUAN Elona']], // repêchage du 26/12
  ['duo-rx-f', 19, '01:24:40', 'HC #2', 'Pipelettes musclées', ['SMITH Marion', 'MAZEAU Anita']], // repêchage du 26/12
  ['duo-rx-f', 20, '01:26:50', 'HC #1', 'No pain No champaign', ['HOAREAU Jennifer', 'WYZEN Ophelie']], // repêchage du 26/12
  ['duo-rx-f', 21, '01:32:17', 'HC #2', 'Ladies Lafé', ['ROSALIE Julie', 'TOUAK Candice']], // repêchage du 26/12
  ['duo-rx-f', 22, '01:42:58', 'HC #2', 'Les BRATZ', ['POIRIER Laurine', 'SALAMBEAU Allison']], // repêchage du 26/12

  ['duo-rx-m', 1, '00:56:28', 'HC #2', '90 POURCENTS', ['BERTHELIER MAGALIE', 'MÉNARD Samuel']],
  ['duo-rx-m', 2, '00:59:51', 'HC #3', 'Sub50’', ['GERBAL Zelie', 'MARTEAU Raphaël']],
  ['duo-rx-m', 3, '01:02:54', 'HC #2', 'Mum and Dad', ['GUILLEMIN Justin', 'FONTAINE Mirella']],
  ['duo-rx-m', 4, '01:03:26', 'HC #3', 'CBG', ['GAVANT Benoit', 'GAVANT Caroline']],
  ['duo-rx-m', 6, '01:09:21', 'HC #3', 'Kfé o lait', ['BUATOIS Blandine', 'TIMBOU Jonathan']],
  ['duo-rx-m', 9, '01:10:41', 'HC #3', 'bac tO tHe BoNe', ['MADI Sarah', 'HENRIETTE Thomas']],
  ['duo-rx-m', 10, '01:11:11', 'HC #2', 'A bout de souffle', ['PHILIPPE VERGNES', 'CHABAUD Nadine']],
  ['duo-rx-m', 12, '01:12:24', 'HC #1', 'FAST AND FERROUS', ['HOAREAU Elisa', 'LEDEE Nathan']],
  ['duo-rx-m', 13, '01:15:44', 'HC #3', 'Où sont madda&pich', ['PICHON Alex', 'DEL ROSARIO Maddalena']], // repêchés le 20/12 (Batman et sa robinette a refusé)
  ['duo-rx-m', 16, '01:20:22', 'HC #2', 'Glow Team', ['BOILAY Perrine', 'MULLA Karim']], // repêchage du 26/12
  ['duo-rx-m', 17, '01:21:17', 'HC #3', 'Big BaleZ', ['EDMAR Jill', 'BALUSSON Sophie']], // repêchage du 26/12
  ['duo-rx-m', 18, '01:21:36', 'HC #3', 'Du dancefloor au sledfloor', ['HUET Anaelle', 'CSY Christophe']], // repêchage du 26/12

  ['duo-scaled-h', 1, '00:43:29', 'HC #1', 'BLACK AND WHITE', ['HOARAU Axel', 'VALEAMA Daya']],
  ['duo-scaled-h', 5, '00:47:04', 'HC #3', "Qu'est ce qu'on fou la?!", ['JUNOT Didier', 'TATHIEU Sylvain']],
  ['duo-scaled-h', 7, '00:50:39', 'HC #3', 'les cafards miteux', ['VARLET jeremy', 'CANONICA jonathan']],
  ['duo-scaled-h', 11, '00:53:12', 'HC #3', 'Les sirupiers de l ouest', ['LUCAS Joris', 'BERGEY Antoine']],
  ['duo-scaled-h', 13, '00:54:26', 'HC #1', "INVICT'IL", ['BEGHIN Olivier', 'MALEJAC Alexis']], // repêchés le 20/12 (Fuberf a refusé)
  ['duo-scaled-h', 15, '00:54:46', 'HC #3', 'À bout de souffle', ['FONTAINE Guillaume', 'GRONDIN Richard']], // repêchage du 26/12
  ['duo-scaled-h', 16, '00:55:17', 'HC #2', 'Les dingos', ['MAKHLOUF Farid', 'METRO Nicolas']], // repêchage du 26/12
  ['duo-scaled-h', 17, '00:55:42', 'HC #3', 'Les 310', ['HOAREAU Willy', 'HIBON Bertrand']], // repêchage du 26/12
  ['duo-scaled-h', 18, '00:55:57', 'HC #3', 'Zomkapab', ['DENA Vincent', 'FELIX Mattias']], // repêchage du 26/12
  ['duo-scaled-h', 19, '00:58:15', 'HC #2', 'Les vieux pistons', ['BRET Alexandre', 'SERY Johan']], // repêchage du 26/12
  ['duo-scaled-h', 20, '00:58:38', 'HC #3', 'Les Frero', ['MAHOMUDALLY Ayaz', 'GHANTY Irchaade']], // repêchage du 26/12
  ['duo-scaled-h', 21, '00:59:23', 'HC #2', '', ['PALAMA Cedric', 'LEPRINCE Mehdi']], // repêchage du 26/12

  ['duo-scaled-f', 2, '00:52:19', 'HC #1', 'HYBRID DARLING', ['BLANCHARD Elisabeth', 'PANECHOU Clémence']],
  ['duo-scaled-f', 4, '00:53:35', 'HC #3', "Les Mum's", ['GUÉRARD Typhaine', 'BERSANI DA COSTA cecile']],
  ['duo-scaled-f', 5, '00:54:05', 'HC #3', 'Les Machines', ['MERDAN Berivan', 'LINDNER Audrey']],
  ['duo-scaled-f', 9, '00:58:48', 'HC #3', 'THE GRIND', ['FONTAINE MARIE JULIETTE', 'LEBON FRANCESCA']],
  ['duo-scaled-f', 11, '00:58:49', 'HC #3', 'Crazy girl', ['SAUTRON Elodie', 'GIGAN Sandra']],
  ['duo-scaled-f', 12, '00:59:29', 'HC #3', 'Las poderosas', ['BARBE Emmanuelle', 'MADEN Florence']],
  ['duo-scaled-f', 14, '00:59:41', 'HC #3', 'Girls is come Back', ['MONG-MANE Elsa', 'ROUBY Karine']], // repêchées le 20/12 (Les Ti Ninjas ont refusé)
  ['duo-scaled-f', 20, '01:02:34', 'HC #3', 'Les foldingues', ['FONTAINE Fabienne', 'FONTAINE Morgane']], // repêchage du 26/12
  ['duo-scaled-f', 21, '01:03:04', 'HC #3', 'Les Baddies', ['MUSSARD Dorynda', 'POIRIER Laurine']], // repêchage du 26/12
  ['duo-scaled-f', 22, '01:03:14', 'HC #3', 'Passion & burpees', ['URBISTONDOY Marie', 'EVRARD Léanna']], // repêchage du 26/12
  ['duo-scaled-f', 23, '01:03:32', 'HC #3', '', ['LION Mélinda', 'PLAGNARD Claire']], // repêchage du 26/12
  ['duo-scaled-f', 24, '01:03:35', 'HC #3', 'Lulu et Lilou', ['SIOULONE Lucie', 'POYNIN Leslie']], // repêchage du 26/12

  ['duo-scaled-m', 1, '00:45:30', 'HC #3', 'Despegirl & Dynamalt', ['HASSEN Rodolphe', 'FRANCOMME Ingrid']],
  ['duo-scaled-m', 2, '00:50:19', 'HC #3', 'Les Papangues', ['RIVIÈRE Teddy', 'MAURER Marine']],
  ['duo-scaled-m', 4, '00:52:08', 'HC #3', 'Timon & Pumbaa', ['LAURENCE Alice', 'LACOUTURE Cédric']],
  ['duo-scaled-m', 5, '00:52:12', 'HC #3', 'M. Et Mme Cookie', ['VITRY Mylène', 'VITRY Christophe']],
  ['duo-scaled-m', 6, '00:53:45', 'HC #3', 'Boulon’10', ['MAILLOT Mickaelle', 'LOMBARDO Laurent']],
  ['duo-scaled-m', 10, '00:57:02', 'HC #3', 'SANTÉ MASTER', ['ANILHA Vanessa', 'LEPERLIER Ludovic']],
  ['duo-scaled-m', 11, '00:57:26', 'HC #3', 'Mindmotion Performance', ['NAYLS Alexandre', 'MARTIAL Marie-Laure']],
  ['duo-scaled-m', 15, '01:00:48', 'HC #2', 'Baboukes', ['CHRYSOCHOOS Maelle', 'CHRYSOCHOOS Jérémy']], // repêchage du 26/12
  ['duo-scaled-m', 17, '01:02:05', 'HC #2', 'Les furieux', ['BEGUE Jean rené', 'BEGUE Murielle']], // repêchage du 26/12
  ['duo-scaled-m', 18, '01:02:28', 'HC #2', 'Oxygène', ['BRABANT Ophélie', 'GERARD Patrick']], // repêchage du 26/12
  ['duo-scaled-m', 20, '01:03:18', 'HC #3', 'FITFAMILY', ['LARAVINE Laura', 'BILLOT Yohan']], // repêchage du 26/12
  ['duo-scaled-m', 21, '01:03:22', 'HC #3', 'THE ASTRAL WARRIOR', ['LEPERLIER Frédéric', 'ESCHEMBRENNER Laure']], // repêchage du 26/12
];

// Même normalisation que la page elite12.html : sans accents ni ponctuation, minuscules.
export function normNom(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9\s]/g, '')
    .trim().toLowerCase().replace(/\s+/g, ' ');
}

// Qualifications d'une personne (« NOM Prénom » tel qu'enregistré dans Inscriptions).
// Renvoie [{ categorie, rang, temps, edition, equipe, membres }], vide si non qualifiée.
export function qualificationsDe(nom, prenom) {
  const cle = normNom(`${nom || ''} ${prenom || ''}`);
  if (!cle) return [];
  return QUALIFIES
    .filter(q => q[5].some(m => normNom(m) === cle))
    .map(([categorie, rang, temps, edition, equipe, membres]) => ({ categorie, rang, temps, edition, equipe, membres }));
}

// Le duo doit rester celui qui s'est qualifié (décision de Stéphanie du 16/12/2026).
// Contrôle souple : un mot du nom ou du prénom en commun suffit, à une ou deux lettres près
// (Elisabeth / Elizabeth, nom d'usage…), pour ne pas bloquer un vrai équipier mal orthographié.
function proches(a, b) {
  if (a === b) return true;
  const max = Math.min(a.length, b.length) >= 7 ? 2 : Math.min(a.length, b.length) >= 5 ? 1 : 0;
  if (!max || Math.abs(a.length - b.length) > max) return false;
  let l = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    l = n;
  }
  return l[b.length] <= max;
}
export function memeAthlete(nomA, nomB) {
  const mots = s => normNom(s).split(' ').filter(m => m.length >= 3);
  return mots(nomA).some(a => mots(nomB).some(b => proches(a, b)));
}
