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
//
// Une ligne = [catégorie, rang, chrono, édition, nom d'équipe, membres « NOM Prénom »].
// Seule source de vérité pour savoir qui peut s'inscrire : pour ajouter ou
// retirer quelqu'un, modifier cette liste.
// ============================================================================

export const QUALIFIES = [
  ['solo-rx-h', 1, '00:54:59', 'HC #3', '', ['THIANCOURT Thomas']],
  ['solo-rx-h', 2, '00:55:04', 'HC #3', '', ['DOSSO Mathieu']],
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

  ['solo-rx-f', 1, '01:11:15', 'HC #2', '', ['BONNAL Charlotte']],
  ['solo-rx-f', 2, '01:15:04', 'HC #3', '', ['DOLPHIN Lorenza']],
  ['solo-rx-f', 3, '01:15:46', 'HC #3', '', ['TONNEAU Delphine']],
  ['solo-rx-f', 5, '01:19:35', 'HC #1', '', ['GALAOR Marie']],
  ['solo-rx-f', 7, '01:21:51', 'HC #3', '', ['CASU Emilie']],
  ['solo-rx-f', 8, '01:22:58', 'HC #1', '', ['ADIBA Sarah']],
  ['solo-rx-f', 9, '01:24:14', 'HC #2', '', ['CASU Valerie']],
  ['solo-rx-f', 10, '01:25:17', 'HC #3', '', ['GALENT Lisa']],
  ['solo-rx-f', 11, '01:25:18', 'HC #3', '', ['RENAUD Nathalie']],
  ['solo-rx-f', 12, '01:25:37', 'HC #3', '', ['FOURDIN Charlotte']],
  ['solo-rx-f', 13, '01:29:16', 'HC #3', '', ['MARTELEUR Emilie']], // repêchée le 21/12 (Abhervé a refusé)
  ['solo-rx-f', 14, '01:29:25', 'HC #3', '', ['ESNAULT Ines']], // repêchée le 21/12 (Dubroca a refusé)

  ['solo-scaled-h', 1, '00:55:58', 'HC #1', '', ['ELISABETH Patrick']],
  ['solo-scaled-h', 2, '00:58:00', 'HC #2', '', ['BERSANI DA COSTA William']],
  ['solo-scaled-h', 3, '01:00:48', 'HC #1', '', ['FLORIAN Florian']],
  ['solo-scaled-h', 4, '01:00:53', 'HC #3', '', ['MEZINO Kevin']],
  ['solo-scaled-h', 5, '01:01:47', 'HC #1', '', ['ROBIGEAU Kenny']],
  ['solo-scaled-h', 6, '01:01:50', 'HC #3', '', ['MALAFOSSE Guillaume']],
  ['solo-scaled-h', 7, '01:02:11', 'HC #2', '', ['BEGUE Florent']],
  ['solo-scaled-h', 8, '01:02:18', 'HC #1', '', ['GUILLEMIN Justin']],
  ['solo-scaled-h', 10, '01:02:26', 'HC #3', '', ['HAMBURGER BOBBY']],
  ['solo-scaled-h', 11, '01:02:37', 'HC #3', '', ['ZADVAT mohammad']],
  ['solo-scaled-h', 12, '01:04:00', 'HC #3', '', ['DELMARLE Néri']],
  ['solo-scaled-h', 14, '01:05:19', 'HC #3', '', ['GONTHIER Guillaume']], // repêché le 21/12 (Meneghello a refusé)

  ['solo-scaled-f', 1, '00:53:59', 'HC #3', '', ['VOLSAN Élodie']],
  ['solo-scaled-f', 2, '00:59:16', 'HC #2', '', ['CASU Emilie']],
  ['solo-scaled-f', 3, '01:00:35', 'HC #3', '', ['FREMIOT Marlen']],
  ['solo-scaled-f', 4, '01:00:43', 'HC #2', '', ['VITRY Mylène']],
  ['solo-scaled-f', 5, '01:02:46', 'HC #2', '', ['TECHER Elsa']],
  ['solo-scaled-f', 6, '01:02:48', 'HC #2', '', ['CORDELIER Chloë']],
  ['solo-scaled-f', 7, '01:05:38', 'HC #3', '', ['AZALBERT Océane']],
  ['solo-scaled-f', 8, '01:07:13', 'HC #3', '', ['ROBERT Lucia']],
  ['solo-scaled-f', 10, '01:07:19', 'HC #3', '', ['BUJOLI Marie Catherine']],
  ['solo-scaled-f', 11, '01:10:07', 'HC #3', '', ['KING-SOON Elsie']],
  ['solo-scaled-f', 13, '01:11:06', 'HC #3', '', ['RAOULT Charlotte']], // repêchée le 20/12 (Amodjee a refusé)
  ['solo-scaled-f', 14, '01:12:07', 'HC #2', '', ['DI PANE Fanny']], // repêchée le 22/12 (Lakane a refusé)

  ['duo-rx-h', 2, '00:54:16', 'HC #2', 'Robin & Ludo', ['DUBOIS LUDOVIC', 'GOUGON ROBIN']],
  ['duo-rx-h', 3, '00:58:17', 'HC #2', 'Les Zybrids', ['BARET Kieran', 'HOARAU Axel']],
  ['duo-rx-h', 4, '00:59:37', 'HC #3', 'Surprise', ['HOAREAU Didier', 'TERRENTROY Guillaume Alexandre']],
  ['duo-rx-h', 5, '00:59:38', 'HC #2', 'ENCORSURKOUDTET', ['PRIGENT Gaëtan', 'MARDAYE Gael']],
  ['duo-rx-h', 7, '01:02:05', 'HC #1', 'CA PART!!', ['MORENO Titouan', 'SOUALRD Lilian']],
  ['duo-rx-h', 8, '01:02:09', 'HC #1', 'LLB TEAM', ['BALOUNAÏK Samuel', 'LE LIVEC Thomas']],
  ['duo-rx-h', 9, '01:02:14', 'HC #2', 'Fitness Pork', ['SITALAPRESAD Julien', 'TRAVERS Emilien']],
  ['duo-rx-h', 10, '01:02:15', 'HC #2', 'Les zins', ['BARBEAU Killian', 'MARTIN Lyoen']],
  ['duo-rx-h', 13, '01:04:03', 'HC #3', 'Les girafes bancales', ['CAMPANELLA Damien', 'PIERSON Benoît']], // repêchés le 19/12 (duo Charretier/Jannault retiré)
  ['duo-rx-h', 15, '01:06:00', 'HC #2', 'Les Potes Corns', ['LEPINAY Nicolas', 'DROUILLET Romain']], // repêchés le 20/12 (Les DeLa Cruz ont refusé)
  ['duo-rx-h', 16, '01:06:35', 'HC #3', 'Les insolents', ['LAVILLA Yohann', 'PRUVOT Jerome']], // repêchés le 22/12 (Wall Ball au p'tit dej a refusé)
  ['duo-rx-h', 17, '01:08:04', 'HC #3', 'Les jambons de Parme', ['LANDAIS Lucas', 'FONTAINE Maheno']], // repêchés le 22/12 (Les frères trailleur ont refusé)

  ['duo-rx-f', 1, '01:04:54', 'HC #1', "LES COPINES D'ABORD", ['FAUS LLOPIS Célia', 'MEEUS Marie']],
  ['duo-rx-f', 2, '01:06:29', 'HC #3', 'Les biquettes', ['HALÉ Zoé', 'HALÉ Charlotte']],
  ['duo-rx-f', 3, '01:09:05', 'HC #3', 'Las Rey', ['CHABANNE Marie', 'GUASCO Aurélia']],
  ['duo-rx-f', 4, '01:11:08', 'HC #3', 'Girls Power', ['PAYET Lise', 'JEHANNO Celine']],
  ['duo-rx-f', 6, '01:11:54', 'HC #3', 'gold rush', ['DONNARS ELISE', 'COTTIN JUTEAU Olympe']],
  ['duo-rx-f', 8, '01:13:08', 'HC #3', 'On lâche rien!', ['CHABAUD Nadine', 'LE CLOITRE Audrey']],
  ['duo-rx-f', 9, '01:13:38', 'HC #2', '', ['LATCHOUMANE Laetitia']],
  ['duo-rx-f', 10, '01:14:39', 'HC #3', 'Sister Smile', ['JARD Valerie', 'JARD JESSIE']],
  ['duo-rx-f', 11, '01:15:26', 'HC #2', "Les Mum's", ['GUERARD Typhaine', 'BERSANI DA COSTA Cecile']],
  ['duo-rx-f', 12, '01:15:26', 'HC #3', 'Les folles furieuses', ['FONTAINE Ingrid', 'DUBARD Elsa']],
  ['duo-rx-f', 14, '01:16:56', 'HC #2', 'Camille et Zoe', ['CANONNE Zoe', 'GÉRARD Camille']], // repêchées le 21/12 (Les kremas ont refusé)
  ['duo-rx-f', 15, '01:18:16', 'HC #2', 'TEAM FANM GS', ['AMANO Karine', 'RAMIN PONAMBALOM Cathy']], // repêchées le 22/12 (Les Ma-Lynne ont refusé)

  ['duo-rx-m', 1, '00:56:28', 'HC #2', '90 POURCENTS', ['BERTHELIER MAGALIE', 'MÉNARD Samuel']],
  ['duo-rx-m', 2, '00:59:51', 'HC #3', 'Sub50’', ['GERBAL Zelie', 'MARTEAU Raphaël']],
  ['duo-rx-m', 3, '01:02:54', 'HC #2', 'Mum and Dad', ['GUILLEMIN Justin', 'FONTAINE Mirella']],
  ['duo-rx-m', 4, '01:03:26', 'HC #3', 'CBG', ['GAVANT Benoit', 'GAVANT Caroline']],
  ['duo-rx-m', 5, '01:05:35', 'HC #2', 'Les grosses myrtilles', ['BRENDLE Alicia', 'PAULE Tom']],
  ['duo-rx-m', 6, '01:09:21', 'HC #3', 'Kfé o lait', ['BUATOIS Blandine', 'TIMBOU Jonathan']],
  ['duo-rx-m', 9, '01:10:41', 'HC #3', 'bac tO tHe BoNe', ['MADI Sarah', 'HENRIETTE Thomas']],
  ['duo-rx-m', 10, '01:11:11', 'HC #2', 'A bout de souffle', ['PHILIPPE VERGNES', 'CHABAUD Nadine']],
  ['duo-rx-m', 12, '01:12:24', 'HC #1', 'FAST AND FERROUS', ['HOAREAU Elisa', 'LEDEE Nathan']],
  ['duo-rx-m', 13, '01:15:44', 'HC #3', 'Où sont madda&pich', ['PICHON Alex', 'DEL ROSARIO Maddalena']], // repêchés le 20/12 (Batman et sa robinette a refusé)
  ['duo-rx-m', 14, '01:17:31', 'HC #3', 'Les aïee !! Rox', ['TIPVEAU GABRIELLE', 'BAILLIF Simon']], // repêchés le 20/12 (BRONZETTE a refusé)
  ['duo-rx-m', 15, '01:17:48', 'HC #1', 'VOLACANIK', ['LUCAS Joris', 'ORUS Natacha']], // repêchés le 21/12 (Chocapic a refusé)

  ['duo-scaled-h', 1, '00:43:29', 'HC #1', 'BLACK AND WHITE', ['HOARAU Axel', 'VALEAMA Daya']],
  ['duo-scaled-h', 2, '00:45:58', 'HC #1', 'KOK LA KOUR', ['HOAREAU Didier', 'TATEL Erickson']],
  ['duo-scaled-h', 3, '00:45:59', 'HC #3', 'TEAM GS', ['SAFLA ABDOUL-RAHMAN', 'INGAR Kamila']],
  ['duo-scaled-h', 4, '00:46:58', 'HC #1', 'JUJU ET SEB', ['BOURDIN Julien', 'FABIANO Sebastien']],
  ['duo-scaled-h', 5, '00:47:04', 'HC #3', "Qu'est ce qu'on fou la?!", ['JUNOT Didier', 'TATHIEU Sylvain']],
  ['duo-scaled-h', 7, '00:50:39', 'HC #3', 'les cafards miteux', ['VARLET jeremy', 'CANONICA jonathan']],
  ['duo-scaled-h', 8, '00:52:20', 'HC #1', 'CRS', ['DESFEUX Dylan', 'PAULE Willy']],
  ['duo-scaled-h', 10, '00:52:50', 'HC #1', 'POWER RANGERS', ['LARTIN Cedric', 'SURATI Anass']],
  ['duo-scaled-h', 11, '00:53:12', 'HC #3', 'Les sirupiers de l ouest', ['LUCAS Joris', 'BERGEY Antoine']],
  ['duo-scaled-h', 12, '00:54:12', 'HC #2', 'zarabes', ['ZADVAT Mohammad', 'ISMAIL AARIF']],
  ['duo-scaled-h', 13, '00:54:26', 'HC #1', "INVICT'IL", ['BEGHIN Olivier', 'MALEJAC Alexis']], // repêchés le 20/12 (Fuberf a refusé)
  ['duo-scaled-h', 14, '00:54:40', 'HC #2', 'TeamFirst', ['ROBERT Emmanuel', 'CANONICA Jonathan']], // repêchés le 20/12 (SAS Levilain a refusé)

  ['duo-scaled-f', 2, '00:52:19', 'HC #1', 'HYBRID DARLING', ['BLANCHARD Elisabeth', 'PANECHOU Clémence']],
  ['duo-scaled-f', 4, '00:53:35', 'HC #3', "Les Mum's", ['GUÉRARD Typhaine', 'BERSANI DA COSTA cecile']],
  ['duo-scaled-f', 5, '00:54:05', 'HC #3', 'Les Machines', ['MERDAN Berivan', 'LINDNER Audrey']],
  ['duo-scaled-f', 7, '00:56:35', 'HC #3', 'Les Polpettes', ['WEISS Camille', 'CHOMICKI Zuzanna']],
  ['duo-scaled-f', 8, '00:57:36', 'HC #1', 'WARRIORS GIRL', ['BALMY Leslie', 'CADO Marion']],
  ['duo-scaled-f', 9, '00:58:48', 'HC #3', 'THE GRIND', ['FONTAINE MARIE JULIETTE', 'LEBON FRANCESCA']],
  ['duo-scaled-f', 11, '00:58:49', 'HC #3', 'Crazy girl', ['SAUTRON Elodie', 'GIGAN Sandra']],
  ['duo-scaled-f', 12, '00:59:29', 'HC #3', 'Las poderosas', ['BARBE Emmanuelle', 'MADEN Florence']],
  ['duo-scaled-f', 14, '00:59:41', 'HC #3', 'Girls is come Back', ['MONG-MANE Elsa', 'ROUBY Karine']], // repêchées le 20/12 (Les Ti Ninjas ont refusé)
  ['duo-scaled-f', 16, '00:59:45', 'HC #3', 'Les gourmandes gainées', ['LEPEIGNEUL Emeline', 'RIZO Alexia']], // repêchées le 21/12 (Délissa a refusé)
  ['duo-scaled-f', 18, '01:01:54', 'HC #2', 'Les Wonder matantines', ['GISSELBRECHT Elodie', 'TABAILLOUX Laure']], // repêchées le 22/12 (Engine E² a refusé)
  ['duo-scaled-f', 19, '01:02:22', 'HC #3', 'Désabusées', ['RODRIGUEZ Marina', 'LAMBERT Pauline']], // repêchées le 22/12 (Casbah a refusé)

  ['duo-scaled-m', 1, '00:45:30', 'HC #3', 'Despegirl & Dynamalt', ['HASSEN Rodolphe', 'FRANCOMME Ingrid']],
  ['duo-scaled-m', 2, '00:50:19', 'HC #3', 'Les Papangues', ['RIVIÈRE Teddy', 'MAURER Marine']],
  ['duo-scaled-m', 4, '00:52:08', 'HC #3', 'Timon & Pumbaa', ['LAURENCE Alice', 'LACOUTURE Cédric']],
  ['duo-scaled-m', 5, '00:52:12', 'HC #3', 'M. Et Mme Cookie', ['VITRY Mylène', 'VITRY Christophe']],
  ['duo-scaled-m', 6, '00:53:45', 'HC #3', 'Boulon’10', ['MAILLOT Mickaelle', 'LOMBARDO Laurent']],
  ['duo-scaled-m', 7, '00:53:55', 'HC #3', 'Cardio-sceptique', ['KHOON-YAM Brice', 'JATTEAU Jeanne']],
  ['duo-scaled-m', 9, '00:55:57', 'HC #3', 'Phaéton training', ['HALLET Louise', 'HOAREAU Julien']],
  ['duo-scaled-m', 10, '00:57:02', 'HC #3', 'SANTÉ MASTER', ['ANILHA Vanessa', 'LEPERLIER Ludovic']],
  ['duo-scaled-m', 11, '00:57:26', 'HC #3', 'Mindmotion Performance', ['NAYLS Alexandre', 'MARTIAL Marie-Laure']],
  ['duo-scaled-m', 12, '00:59:00', 'HC #1', 'LES MINOUS', ['PENA Cyril', 'PENA Manon']],
  ['duo-scaled-m', 13, '00:59:18', 'HC #1', 'KESKONFOULA', ['BERHIL Jaouad', 'VALY Erwan']], // repêchés le 21/12 (Les Garfields a refusé)
  ['duo-scaled-m', 14, '00:59:49', 'HC #3', 'Les Brouillions', ['MAILLOT Cassandra', 'CROCQ Nohlan']], // repêchés le 21/12 (Les Forceux en errance a refusé)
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
