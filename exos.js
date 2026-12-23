/* Bibliothèque d'exercices, schémas animés et carte des muscles. */
const MUSCLES = {
  pecs: 'Pectoraux', dos: 'Dorsaux', traps: 'Trapèzes', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  avant: 'Avant-bras', abdos: 'Abdominaux', lombaires: 'Lombaires', fessiers: 'Fessiers', quads: 'Quadriceps', ischios: 'Ischio-jambiers', mollets: 'Mollets'
};
/* Outils, par groupe : [id, nom]. Un exercice demande des outils séparés par un espace ; « a|b » veut dire l'un ou l'autre. */
const OUTILS = [
  ['Poids libres', [['barre', 'Barre et disques'], ['ez', 'Barre EZ'], ['halteres', 'Haltères'], ['kettlebell', 'Kettlebell'], ['medball', 'Médecine-ball']]],
  ['Bancs et appuis', [['banc', 'Banc'], ['fixe', 'Barre de traction'], ['paralleles', 'Barres parallèles'], ['caisse', 'Caisse ou box'], ['lombaire', 'Banc à lombaires'], ['pupitre', 'Pupitre à biceps']]],
  ['Machines et poulies', [['poulie', 'Poulie réglable'], ['tirage', 'Tirage vertical'], ['rowing', 'Tirage horizontal'], ['smith', 'Barre guidée'], ['pec', 'Presse pectoraux'], ['presse', 'Presse à cuisses'], ['legext', 'Leg extension'], ['legcurl', 'Leg curl'], ['butterfly', 'Pec deck (butterfly)'], ['epaules_m', 'Presse épaules'], ['squat_m', 'Squat guidé (hack)'], ['mollets_m', 'Machine à mollets'], ['adducteurs', 'Adducteurs et abducteurs'], ['abdos_m', 'Machine à abdominaux'], ['assist', 'Tractions assistées']]],
  ['Petit matériel', [['elastique', 'Élastiques'], ['sangles', 'Sangles ou anneaux'], ['ballon', 'Swiss ball'], ['roue', 'Roue abdominale']]],
  ['Cardio', [['tapis', 'Tapis de course'], ['velo', 'Vélo'], ['rameur', 'Rameur'], ['elliptique', 'Elliptique'], ['corde', 'Corde à sauter']]]
];
const MATOS = Object.fromEntries(OUTILS.flatMap(g => g[1]));
const nomMat = e => e.mat.map(m => m.split('|').map(x => MATOS[x].toLowerCase()).join(' ou '));
const aOutil = (e, o) => e.outs.includes(o);

/* Poses : [hanche x, y, angle du buste, main x, y, pied x, y, sens du coude, sens du genou].
   a = départ, b = arrivée. f: vue de face. o = charge tenue. p = support épais, q = trait fin. c = ancrage du câble. */
const BANC = { p: ['34,80 100,80'], q: ['42,80 42,110', '92,80 92,110'] };
const SIEGE = { p: ['50,90 82,90', '54,88 54,42'], q: ['66,90 66,110'] };
const DEB = [74, 63, 0, 80, 61, 76, 108, -1, 1];

/* id, nom, mode (kg | corps | temps), muscles principaux, secondaires, matériel, reps, repos (s), polyarticulaire, schéma, consignes, facteur de volume */
const EXOS = [
  ['dc_barre', 'Développé couché', 'kg', 'pecs', 'triceps epaules', 'barre|smith banc', 8, 120, 1,
    { a: [88, 74, -90, 56, 43, 108, 108, -1, 1], b: [88, 74, -90, 60, 65, 108, 108, -1, 1], o: 'bar', ...BANC },
    ['Omoplates serrées, pieds ancrés au sol.', 'Descends la barre au bas des pectoraux.', 'Pousse sans décoller les fessiers.']],
  ['dc_halteres', 'Développé couché haltères', 'kg', 'pecs', 'triceps epaules', 'halteres banc', 10, 90, 1,
    { a: [88, 74, -90, 56, 43, 108, 108, -1, 1], b: [88, 74, -90, 61, 66, 108, 108, -1, 1], o: 'hal', ...BANC },
    ['Coudes à environ 45° du buste.', 'Descends jusqu’à sentir l’étirement.', 'Rapproche les haltères en haut.'], 2],
  ['di_halteres', 'Développé incliné haltères', 'kg', 'pecs epaules', 'triceps', 'halteres banc', 10, 90, 1,
    { a: [84, 82, -52, 62, 32, 106, 108, -1, 1], b: [84, 82, -52, 68, 55, 106, 108, -1, 1], o: 'hal', p: ['50,64 78,91', '78,91 98,91'], q: ['62,78 62,110', '92,91 92,110'] },
    ['Banc réglé autour de 30°.', 'Poignets au-dessus des coudes.', 'Garde la poitrine sortie.'], 2],
  ['ecarte_poulie', 'Écarté à la poulie', 'kg', 'pecs', 'epaules', 'poulie', 12, 75, 0,
    { f: 1, a: [63, 38, 40, 9, 108, 1], b: [63, 5, 58, 9, 108, 1], cf: [64, 8], q: ['16,110 16,2', '144,110 144,2'] },
    ['Légère flexion des coudes, fixe tout du long.', 'Ramène les mains devant le bassin.', 'Retour lent et contrôlé.']],
  ['presse_pecs', 'Presse pectoraux', 'kg', 'pecs', 'triceps epaules', 'pec', 10, 90, 1,
    { a: [64, 80, -3, 74, 54, 90, 108, -1, 1], b: [64, 80, -3, 92, 50, 90, 108, -1, 1], c: [112, 14], ...SIEGE },
    ['Poignées à hauteur de poitrine.', 'Pousse sans verrouiller les coudes.', 'Dos plaqué au dossier.']],
  ['pompes', 'Pompes', 'corps', 'pecs', 'triceps epaules abdos', '', 12, 75, 1,
    { a: [75, 84, 72, 108, 105, 33, 104, -1, 1], b: [78, 97, 82, 108, 105, 33, 104, -1, 1] },
    ['Corps aligné de la tête aux talons.', 'Descends la poitrine près du sol.', 'Abdominaux et fessiers gainés.']],
  ['dips', 'Dips', 'corps', 'triceps pecs', 'epaules', 'paralleles', 8, 120, 1,
    { a: [78, 64, 8, 82, 63, 62, 96, -1, 1], b: [74, 82, 20, 82, 63, 56, 105, -1, 1], p: ['66,66 104,66'], q: ['98,66 98,110'] },
    ['Épaules basses, loin des oreilles.', 'Descends jusqu’aux bras à l’horizontale.', 'Buste penché : plus de pectoraux.']],
  ['tractions', 'Tractions', 'corps', 'dos', 'biceps avant traps', 'fixe', 6, 120, 1,
    { f: 1, a: [75, 20, 12, 6, 118, -1], b: [54, 20, 12, 6, 97, -1], p: ['36,12 124,12'] },
    ['Pars bras tendus, épaules engagées.', 'Tire les coudes vers les hanches.', 'Menton au-dessus de la barre.']],
  ['tirage_vertical', 'Tirage vertical', 'kg', 'dos', 'biceps avant', 'tirage|poulie', 10, 90, 1,
    { f: 1, a: [84, 24, 23, 14, 108, -1], b: [84, 21, 48, 14, 108, -1], barre: 1, cf: [0, -12], p: ['60,92 100,92'] },
    ['Cuisses bloquées sous les boudins.', 'Barre vers le haut de la poitrine.', 'Ne tire pas derrière la nuque.']],
  ['tirage_horizontal', 'Tirage horizontal', 'kg', 'dos', 'biceps traps', 'rowing|poulie', 10, 90, 1,
    { a: [56, 90, 10, 88, 70, 98, 90, -1, 1], b: [56, 90, -4, 68, 76, 98, 90, -1, 1], c: [144, 78], p: ['36,99 74,99', '104,78 104,102'], q: ['56,99 56,110', '144,60 144,110'] },
    ['Dos droit, poitrine ouverte.', 'Tire les coudes vers l’arrière.', 'Serre les omoplates une seconde.']],
  ['rowing_barre', 'Rowing barre', 'kg', 'dos', 'traps biceps lombaires', 'barre', 8, 120, 1,
    { a: [60, 66, 60, 90, 81, 70, 108, -1, 1], b: [60, 66, 60, 76, 68, 70, 108, -1, 1], o: 'bar' },
    ['Buste penché, dos plat.', 'Tire la barre vers le nombril.', 'Le buste ne remonte pas.']],
  ['rowing_haltere', 'Rowing haltère un bras', 'kg', 'dos', 'biceps traps', 'halteres banc', 10, 75, 1,
    { a: [56, 64, 74, 88, 86, 60, 108, -1, 1], b: [56, 64, 74, 74, 68, 60, 108, -1, 1], h2: [104, 82], o: 'hal', p: ['84,87 136,87'], q: ['92,87 92,110', '128,87 128,110'] },
    ['Main libre en appui sur le banc.', 'Coude près du corps.', 'Évite de tourner le buste.']],
  ['face_pull', 'Face pull', 'kg', 'epaules traps', 'dos', 'poulie', 15, 60, 0,
    { a: [60, 63, 0, 90, 34, 62, 108, 1, 1], b: [60, 63, -3, 71, 25, 62, 108, 1, 1], c: [146, 30], q: ['146,110 146,-8'] },
    ['Poulie à hauteur du visage.', 'Tire la corde vers le front, coudes hauts.', 'Charge légère, geste propre.']],
  ['dev_militaire', 'Développé militaire', 'kg', 'epaules', 'triceps abdos', 'barre|smith', 8, 120, 1,
    { a: [70, 65, 0, 80, 31, 72, 108, -1, 1], b: [70, 65, 0, 72, 2, 72, 108, -1, 1], o: 'bar' },
    ['Fessiers et abdominaux serrés.', 'Barre au ras du visage.', 'Bras tendus, tête entre les bras.']],
  ['dev_epaules', 'Développé épaules haltères', 'kg', 'epaules', 'triceps', 'halteres banc', 10, 90, 1,
    { a: [66, 82, 0, 78, 46, 92, 108, -1, 1], b: [66, 82, 0, 69, 19, 92, 108, -1, 1], o: 'hal', ...SIEGE },
    ['Dos calé contre le dossier.', 'Haltères à hauteur des oreilles.', 'Pousse à la verticale.'], 2],
  ['elev_laterales', 'Élévations latérales', 'kg', 'epaules', 'traps', 'halteres', 12, 60, 0,
    { f: 1, a: [63, 16, 60, 9, 108, 1], b: [63, 40, 31, 9, 108, -1], o: 'hal' },
    ['Coudes légèrement fléchis.', 'Monte jusqu’à l’horizontale.', 'Descends deux fois plus lentement.'], 2],
  ['curl_barre', 'Curl barre', 'kg', 'biceps', 'avant', 'barre|ez', 10, 75, 0,
    { a: [70, 63, 0, 77, 61, 72, 108, -1, 1], b: [70, 63, 0, 82, 36, 72, 108, -1, 1], o: 'bar' },
    ['Coudes collés au corps.', 'Monte sans balancer le buste.', 'Descente contrôlée.']],
  ['curl_halteres', 'Curl haltères', 'kg', 'biceps', 'avant', 'halteres', 10, 60, 0,
    { a: [70, 63, 0, 76, 61, 72, 108, -1, 1], b: [70, 63, 0, 82, 36, 72, 108, -1, 1], o: 'hal' },
    ['Tourne la paume vers le haut en montant.', 'Coudes immobiles.', 'Bras presque tendus en bas.'], 2],
  ['curl_marteau', 'Curl marteau', 'kg', 'biceps avant', '', 'halteres', 10, 60, 0,
    { a: [70, 63, 0, 76, 61, 72, 108, -1, 1], b: [70, 63, 0, 83, 38, 72, 108, -1, 1], o: 'halv' },
    ['Paumes face à face.', 'Poignets droits.', 'Alterne ou monte les deux ensemble.'], 2],
  ['ext_poulie', 'Extension triceps poulie', 'kg', 'triceps', '', 'poulie', 12, 60, 0,
    { a: [70, 63, 4, 86, 42, 72, 108, -1, 1], b: [70, 63, 4, 80, 61, 72, 108, -1, 1], c: [94, -12] },
    ['Coudes fixes contre les côtes.', 'Tends complètement les bras.', 'Remonte jusqu’à 90° environ.']],
  ['barre_front', 'Barre au front', 'kg', 'triceps', '', 'barre|ez banc', 10, 75, 0,
    { a: [88, 74, -90, 54, 43, 108, 108, -1, 1], b: [88, 74, -90, 38, 58, 108, 108, -1, 1], o: 'bar', ...BANC },
    ['Coudes pointés vers le plafond.', 'Descends vers le front, sans à-coup.', 'Seuls les avant-bras bougent.']],
  ['ext_nuque', 'Extension nuque haltère', 'kg', 'triceps', '', 'halteres', 12, 60, 0,
    { a: [66, 82, 0, 69, 19, 92, 108, -1, 1], b: [66, 82, 0, 54, 42, 92, 108, -1, 1], o: 'halv', p: ['50,90 82,90'], q: ['66,90 66,110'] },
    ['Un haltère tenu à deux mains.', 'Coudes serrés vers l’avant.', 'Ne cambre pas.']],
  ['squat', 'Squat', 'kg', 'quads fessiers', 'ischios lombaires', 'barre|smith', 8, 150, 1,
    { a: [74, 63, 4, 72, 34, 76, 108, -1, 1], b: [54, 84, 36, 69, 60, 76, 108, -1, 1], o: 'bar' },
    ['Barre posée sur les trapèzes.', 'Descends cuisses parallèles au sol.', 'Genoux dans l’axe des pieds.']],
  ['goblet', 'Goblet squat', 'kg', 'quads fessiers', 'abdos', 'halteres', 12, 90, 1,
    { a: [74, 63, 2, 85, 42, 76, 108, -1, 1], b: [58, 86, 20, 82, 66, 76, 108, -1, 1], o: 'halv' },
    ['Haltère contre la poitrine.', 'Buste droit, talons au sol.', 'Coudes entre les genoux en bas.']],
  ['presse', 'Presse à cuisses', 'kg', 'quads fessiers', 'ischios', 'presse', 10, 120, 1,
    { a: [58, 92, -45, 54, 92, 96, 68, 1, 1], b: [58, 92, -45, 54, 92, 80, 78, 1, 1], plateau: 1, p: ['28,72 52,100', '52,100 66,102'], q: ['60,110 128,50', '40,86 40,110'] },
    ['Bas du dos plaqué au siège.', 'Descends jusqu’à 90° de flexion.', 'Ne verrouille pas les genoux.']],
  ['leg_extension', 'Leg extension', 'kg', 'quads', '', 'legext', 12, 60, 0,
    { a: [62, 74, -8, 66, 72, 84, 97, -1, 1], b: [62, 74, -8, 66, 72, 107, 70, -1, 1], o: 'rouleau', p: ['50,83 84,83', '50,82 45,42'], q: ['66,83 66,110'] },
    ['Genoux alignés avec l’axe.', 'Tends les jambes, pause en haut.', 'Redescends lentement.']],
  ['leg_curl', 'Leg curl allongé', 'kg', 'ischios', 'mollets', 'legcurl', 12, 60, 0,
    { a: [78, 70, 90, 118, 92, 33, 72, 1, 1], b: [78, 70, 90, 118, 92, 55, 47, 1, 1], o: 'rouleau', p: ['46,79 124,79'], q: ['56,79 56,110', '114,79 114,110'] },
    ['Bassin plaqué au banc.', 'Ramène les talons vers les fessiers.', 'Contrôle le retour.']],
  ['fentes', 'Fentes haltères', 'kg', 'quads fessiers', 'ischios', 'halteres', 10, 90, 1,
    { a: [70, 66, 0, 73, 66, 90, 108, -1, 1], b: [66, 82, 0, 69, 82, 90, 108, -1, 1], f2: [46, 105], o: 'hal' },
    ['Grand pas, buste droit.', 'Genou arrière près du sol.', 'Pousse dans le talon avant.'], 2],
  ['hip_thrust', 'Hip thrust', 'kg', 'fessiers', 'ischios', 'barre|smith banc', 10, 90, 1,
    { a: [72, 92, -48.8, 72, 82, 102, 108, 1, 1], b: [80, 71, -88, 76, 62, 102, 108, 1, 1], bassin: 1, p: ['22,82 48,82'], q: ['28,82 28,110', '42,82 42,110'] },
    ['Haut du dos sur le banc, barre sur les hanches.', 'Monte jusqu’à l’alignement buste-cuisses.', 'Serre les fessiers en haut.']],
  ['sdt', 'Soulevé de terre', 'kg', 'ischios fessiers lombaires', 'dos traps avant quads', 'barre', 5, 180, 1,
    { a: [56, 80, 58, 84, 94, 76, 108, 1, 1], b: [74, 63, 0, 80, 61, 76, 108, -1, 1], o: 'bar' },
    ['Barre au-dessus du milieu du pied.', 'Dos plat, bras tendus.', 'Pousse le sol, barre contre les jambes.']],
  ['sdt_roumain', 'Soulevé de terre roumain', 'kg', 'ischios fessiers', 'lombaires', 'barre', 8, 120, 1,
    { a: DEB, b: [58, 66, 70, 86, 86, 74, 108, -1, 1], o: 'bar' },
    ['Genoux à peine fléchis.', 'Recule les fessiers, dos plat.', 'Arrête-toi à l’étirement des ischios.']],
  ['swing', 'Swing kettlebell', 'kg', 'fessiers ischios', 'lombaires epaules abdos', 'kettlebell', 15, 75, 1,
    { a: [58, 70, 58, 66, 80, 74, 108, -1, 1], b: [72, 63, 0, 102, 36, 74, 108, -1, 1], o: 'kb' },
    ['La puissance vient des hanches.', 'Les bras guident, ils ne tirent pas.', 'Dos plat à la descente.']],
  ['mollets', 'Mollets debout', 'kg', 'mollets', '', 'halteres', 15, 45, 0,
    { a: [74, 63, 0, 78, 62, 76, 108, -1, 1], b: [74, 54, 0, 78, 53, 76, 99, -1, 1], pointe: [86, 109], o: 'hal' },
    ['Monte le plus haut possible.', 'Pause d’une seconde en haut.', 'Descends jusqu’à l’étirement.'], 2],
  ['ext_lombaires', 'Extension lombaires', 'corps', 'lombaires', 'fessiers ischios', 'lombaire', 12, 60, 0,
    { a: [76, 66, 138, 90, 80, 44, 98, 1, 1], b: [76, 66, 52, 92, 54, 44, 98, 1, 1], p: ['64,72 84,76', '36,104 50,108'], q: ['74,74 74,110', '43,106 74,90'] },
    ['Bassin calé sur le support.', 'Remonte jusqu’à l’alignement.', 'Pas d’hyperextension.']],
  ['crunch', 'Crunch', 'corps', 'abdos', '', '', 15, 45, 0,
    { a: [84, 100, -86, 44, 90, 114, 106, 1, 1], b: [84, 100, -56, 50, 72, 114, 106, 1, 1] },
    ['Bas du dos au sol.', 'Enroule les épaules, souffle.', 'Ne tire pas sur la nuque.']],
  ['releve_jambes', 'Relevé de jambes suspendu', 'corps', 'abdos', 'avant', 'fixe', 10, 60, 0,
    { a: [72, 68, 0, 74, 6, 72, 113, 1, 1], b: [72, 68, 0, 74, 6, 115, 56, 1, 1], p: ['44,6 104,6'] },
    ['Suspendu, sans balancer.', 'Monte les jambes à l’horizontale.', 'Plus facile : genoux fléchis.']],
  ['planche', 'Planche', 'temps', 'abdos', 'lombaires epaules', '', 45, 45, 0,
    { a: [72, 88, 78, 118, 104, 27, 103, -1, 1], b: [72, 90, 79, 118, 104, 27, 103, -1, 1] },
    ['Coudes sous les épaules.', 'Bassin ni trop haut, ni trop bas.', 'Respire calmement.']],
  /* --- Poids du corps : jambes et fessiers --- */
  ['squat_pdc', 'Squat au poids du corps', 'corps', 'quads fessiers', 'ischios', '', 20, 60, 1,
    { a: [74, 63, 2, 80, 61, 76, 108, -1, 1], b: [56, 84, 30, 101, 50, 76, 108, -1, 1] },
    ['Pieds largeur d’épaules, talons au sol.', 'Descends cuisses parallèles au sol, bras devant.', 'Trop facile : trois secondes à la descente.']],
  ['squat_saute', 'Squat sauté', 'corps', 'quads fessiers', 'mollets', '', 12, 75, 1,
    { a: [56, 84, 36, 58, 78, 76, 108, -1, 1], b: [74, 48, 0, 80, 4, 76, 93, 1, 1] },
    ['Descends en squat, puis explose vers le haut.', 'Amortis en douceur, genoux fléchis.', 'Arrête la série dès que les sauts faiblissent.']],
  ['fentes_pdc', 'Fentes alternées', 'corps', 'quads fessiers', 'ischios', '', 12, 60, 1,
    { a: [70, 66, 0, 73, 66, 90, 108, -1, 1], b: [66, 82, 0, 69, 82, 90, 108, -1, 1], f2: [46, 105] },
    ['Grand pas, buste droit.', 'Genou arrière près du sol.', 'Une série à gauche, puis à droite.']],
  ['fente_bulgare', 'Fente bulgare', 'corps', 'quads fessiers', 'ischios', '', 10, 75, 1,
    { a: [70, 66, 6, 76, 66, 86, 108, -1, 1], b: [66, 82, 12, 74, 82, 86, 108, -1, 1], f2: [34, 84], p: ['16,91 44,91'], q: ['20,91 20,110', '40,91 40,110'] },
    ['Pied arrière sur une chaise stable, calée contre un mur.', 'Descends à la verticale.', 'Une série à gauche, puis à droite.']],
  ['step_up', 'Montée sur marche', 'corps', 'quads fessiers', 'mollets', '', 12, 60, 1,
    { a: [72, 67, 12, 80, 70, 92, 88, -1, 1], b: [90, 43, 0, 95, 42, 92, 88, -1, 1], f2: [[64, 108], [82, 80]], p: ['80,95 116,95'], q: ['84,95 84,110', '112,95 112,110'] },
    ['Marche ou caisse solide, à hauteur de genou au plus.', 'Pousse avec la jambe du haut, sans élan.', 'Une série à gauche, puis à droite.']],
  ['chaise', 'Chaise contre un mur', 'temps', 'quads', 'fessiers', '', 45, 60, 0,
    { a: [56, 85, 0, 72, 81, 79, 108, -1, 1], b: [56, 85, 0, 72, 81, 79, 108, -1, 1], p: ['46,30 46,110'] },
    ['Dos plaqué au mur.', 'Genoux à 90°, au-dessus des chevilles.', 'Ne pousse pas sur les cuisses avec les mains.']],
  ['pont_fessier', 'Pont fessier', 'corps', 'fessiers', 'ischios', '', 20, 45, 0,
    { tete: [31, 102], a: [76, 103, -90, 75, 107, 98, 108, -1, 1], b: [71.7, 87, -120, 75, 107, 98, 108, -1, 1] },
    ['Allongé, talons près des fessiers.', 'Monte jusqu’à l’alignement épaules-genoux.', 'Serre les fessiers deux secondes en haut.']],
  ['pont_unijambe', 'Pont fessier une jambe', 'corps', 'fessiers', 'ischios abdos', '', 12, 60, 0,
    { tete: [31, 102], a: [76, 103, -90, 75, 107, 98, 108, -1, 1], b: [71.7, 87, -120, 75, 107, 98, 108, -1, 1], f2: [[118, 88], [111, 64]] },
    ['Une jambe tendue, l’autre pousse.', 'Garde le bassin horizontal.', 'Une série à gauche, puis à droite.']],
  ['sdt_unijambe', 'Soulevé de terre une jambe', 'corps', 'ischios fessiers', 'lombaires', '', 10, 60, 1,
    { a: [72, 63, 0, 77, 61, 74, 108, -1, 1], b: [72, 64, 80, 104, 88, 74, 108, -1, 1], f2: [[68, 108], [28, 57]] },
    ['Genou d’appui à peine fléchi.', 'Bascule le buste, jambe arrière dans l’alignement.', 'Équilibre difficile : effleure un mur.']],
  ['curl_glisse', 'Leg curl glissé au sol', 'corps', 'ischios', 'fessiers', '', 10, 60, 0,
    { tete: [31, 102], a: [73.6, 91.8, -112.5, 74, 108, 112, 106, -1, 1], b: [71.7, 88, -120, 74, 108, 92, 106, -1, 1] },
    ['Talons sur une serviette, sol lisse.', 'Bassin haut pendant tout le mouvement.', 'Éloigne les talons lentement, puis ramène.']],
  ['nordic', 'Nordic curl', 'corps', 'ischios', 'fessiers mollets', '', 5, 120, 0,
    { a: [60, 83, 0, 72, 60, 37, 106, -1, 1], b: [77.6, 91.2, 50, 116, 94, 37, 106, -1, 1], pointe: [29, 109], p: ['26,98 40,98'] },
    ['Chevilles bien bloquées, genoux sur un coussin.', 'Descends le plus lentement possible.', 'Très exigeant : rattrape-toi sur les mains.']],
  ['donkey_kick', 'Extension de hanche à quatre pattes', 'corps', 'fessiers', 'ischios', '', 15, 45, 0,
    { a: [66, 80, 82, 98, 106, 44, 104, -1, 1], b: [66, 80, 82, 98, 106, 41, 53, -1, 1], f2: [44, 104] },
    ['Mains sous les épaules.', 'Pousse le talon vers le plafond.', 'Ne creuse pas le dos.']],
  ['mollets_pdc', 'Mollets au poids du corps', 'corps', 'mollets', '', '', 20, 45, 0,
    { a: [74, 63, 0, 78, 62, 76, 108, -1, 1], b: [74, 54, 0, 78, 53, 76, 99, -1, 1], pointe: [86, 109] },
    ['Sur une marche pour plus d’amplitude.', 'Pause d’une seconde en haut.', 'Trop facile : passe sur une jambe.']],
  /* --- Poids du corps : haut du corps, tronc, cardio --- */
  ['pompes_inclinees', 'Pompes mains surélevées', 'corps', 'pecs', 'triceps epaules', '', 12, 60, 1,
    { a: [68, 74, 52, 107, 82, 40, 108, -1, 1], b: [76, 80, 60, 107, 82, 40, 108, -1, 1], p: ['98,87 132,87'], q: ['102,87 102,110', '128,87 128,110'] },
    ['Mains sur un support stable.', 'Corps aligné, abdominaux serrés.', 'Plus le support est haut, plus c’est facile.']],
  ['pompes_diamant', 'Pompes diamant', 'corps', 'triceps', 'pecs epaules', '', 8, 75, 1,
    { a: [75, 84, 72, 104, 105, 33, 104, -1, 1], b: [78, 97, 82, 104, 105, 33, 104, -1, 1] },
    ['Mains rapprochées sous la poitrine.', 'Coudes le long du corps.', 'Trop dur : pose les genoux.']],
  ['pompes_piquees', 'Pompes piquées', 'corps', 'epaules', 'triceps', '', 8, 75, 1,
    { a: [66, 66, 118, 106, 107, 44, 105, -1, 1], b: [70, 70, 127, 106, 107, 44, 105, -1, 1] },
    ['Bassin haut, corps en V inversé.', 'Descends le sommet du crâne vers le sol.', 'Coudes vers l’arrière.']],
  ['dips_chaise', 'Dips sur chaise', 'corps', 'triceps', 'epaules pecs', '', 10, 75, 0,
    { a: [72, 80, 0, 60, 76, 108, 106, -1, 1], b: [72, 97, 0, 60, 76, 108, 106, -1, 1], p: ['28,81 60,81'], q: ['32,81 32,110', '56,81 56,110'] },
    ['Chaise stable, calée contre un mur.', 'Fessiers au ras du support.', 'Arrête-toi coudes à 90°.']],
  ['superman', 'Superman', 'corps', 'lombaires', 'fessiers epaules', '', 12, 45, 0,
    { a: [76, 103, 90, 138, 104, 31, 104, 1, 1], b: [76, 103, 77, 134, 84, 32, 92, 1, 1] },
    ['À plat ventre, bras devant.', 'Décolle bras et jambes ensemble.', 'Regard vers le sol, deux secondes en haut.']],
  ['crunch_inverse', 'Crunch inversé', 'corps', 'abdos', '', '', 12, 45, 0,
    { a: [84, 100, -88, 80, 107, 114, 106, -1, 1], b: [82, 96, -98, 80, 107, 76, 62, -1, 1] },
    ['Mains au sol le long du corps.', 'Ramène les genoux vers la poitrine.', 'Décolle le bassin sans élan.']],
  ['grimpeur', 'Mountain climbers', 'temps', 'abdos', 'quads epaules', '', 30, 45, 0,
    { a: [75, 84, 72, 108, 105, 33, 104, -1, 1], b: [75, 84, 72, 108, 105, 82, 104, -1, 1], f2: [33, 104] },
    ['Position de pompe, bras tendus.', 'Ramène un genou puis l’autre.', 'Bassin stable, rythme régulier.']],
  ['burpees', 'Burpees', 'corps', 'quads pecs', 'fessiers epaules triceps abdos', '', 10, 90, 1,
    { a: [75, 84, 72, 108, 105, 33, 104, -1, 1], b: [74, 48, 0, 80, 4, 76, 93, 1, 1] },
    ['Planche, ramène les pieds, saute bras levés.', 'Réception souple.', 'Sans le saut pour ménager les genoux.']],
  /* --- Petit matériel --- */
  ['tirage_elastique', 'Tirage assis à l’élastique', 'corps', 'dos', 'biceps traps', 'elastique', 15, 60, 1,
    { a: [56, 100, 8, 88, 84, 100, 103, -1, 1], b: [56, 100, -4, 68, 84, 100, 103, -1, 1], c: [102, 94] },
    ['Élastique passé derrière les pieds.', 'Tire les coudes vers l’arrière.', 'Dos droit, retour lent.']],
  ['presse_elastique', 'Développé à l’élastique', 'corps', 'pecs', 'triceps epaules', 'elastique', 15, 60, 1,
    { a: [70, 63, 4, 82, 44, 72, 108, -1, 1], b: [70, 63, 6, 104, 34, 72, 108, -1, 1], c: [10, 38], q: ['10,110 10,-6'], f2: [54, 106] },
    ['Élastique fixé derrière toi, à hauteur de poitrine.', 'Pousse devant toi sans cambrer.', 'Contrôle le retour.']],
  ['curl_elastique', 'Curl à l’élastique', 'corps', 'biceps', 'avant', 'elastique', 15, 45, 0,
    { a: [70, 63, 0, 77, 61, 72, 108, -1, 1], b: [70, 63, 0, 82, 36, 72, 108, -1, 1], c: [80, 110] },
    ['Debout sur l’élastique.', 'Coudes collés au corps.', 'Plus le brin est court, plus c’est dur.']],
  ['elev_elastique', 'Élévations latérales à l’élastique', 'corps', 'epaules', 'traps', 'elastique', 15, 45, 0,
    { f: 1, a: [63, 16, 60, 9, 108, 1], b: [63, 40, 31, 9, 108, -1], cf: [9, 110] },
    ['Pieds sur l’élastique, une poignée par main.', 'Monte jusqu’à l’horizontale.', 'Descends lentement.']],
  ['rowing_inverse', 'Rowing inversé aux sangles', 'corps', 'dos', 'biceps traps', 'sangles|smith', 10, 75, 1,
    { a: [69, 97, 80, 104, 61, 25, 106, 1, 1], b: [70, 88, 58, 104, 61, 25, 106, 1, 1], c: [104, -12] },
    ['Corps gainé, talons au sol.', 'Tire la poitrine vers les mains.', 'Plus tu es à plat, plus c’est dur.']],
  ['curl_ballon', 'Leg curl au swiss ball', 'corps', 'ischios', 'fessiers abdos', 'ballon', 12, 60, 0,
    { a: [73, 91, -114, 74, 108, 116, 86, -1, 1], b: [70, 86, -124, 74, 108, 92, 84, -1, 1], tete: [31, 102], o: 'ballon' },
    ['Talons sur le ballon, bassin décollé.', 'Ramène le ballon vers les fessiers.', 'Garde le bassin haut.']],
  ['roue_abdos', 'Roue abdominale', 'corps', 'abdos', 'epaules lombaires', 'roue', 8, 75, 0,
    { a: [60, 83, 75, 92, 103, 37, 106, -1, 1], b: [78, 92, 82, 138, 102, 37, 106, -1, 1], pointe: [29, 109], o: 'roue' },
    ['À genoux, bras tendus.', 'Avance tant que le dos reste plat.', 'Reviens en serrant les abdos.']],
  ['saut_caisse', 'Saut sur caisse', 'corps', 'quads fessiers', 'mollets', 'caisse', 8, 90, 1,
    { a: [44, 84, 34, 46, 78, 62, 108, -1, 1], b: [110, 45, 8, 124, 36, 112, 86, -1, 1], p: ['94,93 136,93'], q: ['98,93 98,110', '132,93 132,110'] },
    ['Pars en demi-squat, bras en arrière.', 'Atterris souplement, pieds entiers sur la caisse.', 'Redescends en marchant.']],
  ['slam', 'Lancer au sol', 'corps', 'abdos', 'dos epaules', 'medball', 12, 60, 1,
    { a: [70, 63, 0, 76, 2, 72, 108, -1, 1], b: [60, 72, 52, 98, 82, 72, 108, -1, 1], o: 'mb' },
    ['Ballon au-dessus de la tête, bras tendus.', 'Enroule le buste et lance vers le sol.', 'De préférence un ballon qui ne rebondit pas.']],
  /* --- Ajoutés pour l'import Hevy : machines, variantes et exercices complémentaires --- */
  ['elev_frontale', 'Élévations frontales', 'kg', 'epaules', 'traps', 'halteres', 12, 60, 0,
    { a: [70, 63, 0, 76, 62, 72, 108, -1, 1], b: [70, 63, 0, 101, 32, 72, 108, -1, 1], o: 'hal' },
    ['Bras presque tendus, paumes vers le sol.', 'Monte jusqu’à hauteur d’épaules.', 'Sans élan du buste.'], 2],
  ['dev_militaire_hal', 'Développé militaire haltères', 'kg', 'epaules', 'triceps abdos', 'halteres', 10, 90, 1,
    { a: [70, 65, 0, 80, 31, 72, 108, -1, 1], b: [70, 65, 0, 72, 2, 72, 108, -1, 1], o: 'hal' },
    ['Debout, fessiers et abdominaux serrés.', 'Haltères à hauteur des oreilles.', 'Pousse à la verticale sans cambrer.'], 2],
  ['dev_epaules_machine', 'Développé épaules machine', 'kg', 'epaules', 'triceps', 'epaules_m', 10, 90, 1,
    { a: [66, 82, 0, 78, 46, 92, 108, -1, 1], b: [66, 82, 0, 69, 19, 92, 108, -1, 1], ...SIEGE },
    ['Poignées à hauteur des épaules.', 'Dos plaqué au dossier.', 'Pousse sans verrouiller les coudes.']],
  ['oiseau_halteres', 'Oiseau haltères', 'kg', 'epaules', 'traps dos', 'halteres', 15, 60, 0,
    { a: [60, 66, 60, 88, 82, 70, 108, -1, 1], b: [60, 66, 60, 92, 58, 70, 108, -1, 1], o: 'hal' },
    ['Buste penché, dos plat.', 'Écarte les bras, coudes légèrement fléchis.', 'Charge légère, geste lent.'], 2],
  ['oiseau_machine', 'Oiseau machine', 'kg', 'epaules', 'traps dos', 'butterfly', 15, 60, 0,
    { f: 1, a: [63, 7, 30, 9, 108, 1], b: [63, 40, 28, 9, 108, 1], q: ['44,112 44,0', '116,112 116,0'] },
    ['Face au dossier, poitrine calée.', 'Ouvre les bras à l’horizontale.', 'Serre les omoplates en fin de mouvement.']],
  ['shrug', 'Shrug haltères', 'kg', 'traps', 'avant', 'halteres', 12, 60, 0,
    { a: [70, 63, 0, 77, 64, 72, 108, -1, 1], b: [70, 63, 0, 77, 57, 72, 108, -1, 1], o: 'hal' },
    ['Bras tendus le long du corps.', 'Monte les épaules vers les oreilles.', 'Pause d’une seconde en haut.'], 2],
  ['butterfly', 'Butterfly', 'kg', 'pecs', 'epaules', 'butterfly', 12, 60, 0,
    { f: 1, a: [63, 40, 28, 9, 108, 1], b: [63, 7, 30, 9, 108, 1], q: ['44,112 44,0', '116,112 116,0'] },
    ['Dos plaqué au dossier.', 'Coudes à hauteur de poitrine.', 'Rapproche les poignées sans à-coup.']],
  ['presse_conv', 'Presse pectoraux convergente', 'kg', 'pecs', 'triceps epaules', 'pec', 10, 90, 1,
    { a: [64, 80, -3, 74, 54, 90, 108, -1, 1], b: [64, 80, -3, 92, 52, 90, 108, -1, 1], c: [112, 14], ...SIEGE },
    ['Poignées à hauteur de poitrine.', 'Les bras se rejoignent en poussant.', 'Dos plaqué au dossier.']],
  ['dd_machine', 'Développé décliné machine', 'kg', 'pecs', 'triceps', 'pec', 10, 90, 1,
    { a: [64, 80, -3, 74, 58, 90, 108, -1, 1], b: [64, 80, -3, 92, 70, 90, 108, -1, 1], c: [112, 24], ...SIEGE },
    ['Pousse vers le bas et l’avant.', 'Bas des pectoraux contractés.', 'Retour lent.']],
  ['tirage_machine', 'Tirage poitrine machine', 'kg', 'dos', 'biceps avant', 'tirage', 10, 90, 1,
    { f: 1, a: [84, 24, 23, 14, 108, -1], b: [84, 21, 48, 14, 108, -1], cf: [24, -12], p: ['60,92 100,92'] },
    ['Cuisses bloquées sous les boudins.', 'Tire les coudes vers le bas.', 'Poitrine sortie.']],
  ['rowing_machine', 'Rowing assis machine', 'kg', 'dos', 'biceps traps', 'rowing', 10, 90, 1,
    { a: [56, 90, 10, 88, 70, 98, 90, -1, 1], b: [56, 90, -4, 68, 76, 98, 90, -1, 1], p: ['36,99 74,99', '96,66 98,90'], q: ['56,99 56,110', '108,40 108,110'] },
    ['Poitrine contre l’appui.', 'Tire les coudes vers l’arrière.', 'Serre les omoplates.']],
  ['rowing_incline', 'Rowing haltères sur banc incliné', 'kg', 'dos', 'traps biceps', 'halteres banc', 10, 75, 1,
    { a: [58, 84, 50, 88, 96, 48, 108, -1, 1], b: [58, 84, 50, 74, 70, 48, 108, -1, 1], o: 'hal', p: ['54,90 98,54'], q: ['70,80 70,110', '90,62 90,110'] },
    ['Poitrine sur le banc incliné.', 'Tire les deux haltères vers les hanches.', 'Pause omoplates serrées.'], 2],
  ['pullover_poulie', 'Tirage bras tendus à la poulie', 'kg', 'dos', 'triceps abdos', 'poulie', 12, 60, 0,
    { a: [68, 63, 20, 104, 22, 72, 108, 1, 1], b: [68, 63, 20, 84, 68, 72, 108, 1, 1], c: [112, -12], q: ['112,110 112,-8'] },
    ['Bras presque tendus, buste légèrement penché.', 'Ramène la barre vers les cuisses.', 'Remonte lentement.']],
  ['tractions_ass', 'Tractions assistées', 'corps', 'dos', 'biceps avant traps', 'assist', 8, 90, 1,
    { f: 1, a: [75, 20, 12, 6, 118, -1], b: [54, 20, 12, 6, 97, -1], p: ['36,12 124,12'], q: ['56,110 104,110'] },
    ['Genoux sur la plateforme.', 'Moins d’aide = plus difficile.', 'Menton au-dessus de la barre.']],
  ['muscle_up', 'Muscle-up', 'corps', 'dos triceps', 'pecs biceps abdos', 'fixe', 3, 150, 1,
    { f: 1, a: [75, 20, 12, 6, 118, -1], b: [42, 26, 14, 6, 85, 1], p: ['36,12 124,12'] },
    ['Tirage explosif vers la poitrine.', 'Passe les poignets au-dessus de la barre.', 'Finis bras tendus en appui.']],
  ['curl_pupitre', 'Curl pupitre', 'kg', 'biceps', 'avant', 'barre|ez pupitre', 10, 75, 0,
    { a: [58, 86, 14, 96, 74, 86, 108, 1, 1], b: [58, 86, 14, 80, 40, 86, 108, -1, 1], o: 'bar', p: ['70,58 96,78'], q: ['84,70 84,110', '44,94 72,94'] },
    ['Aisselles calées en haut du pupitre.', 'Ne tends pas complètement en bas.', 'Monte sans décoller les coudes.']],
  ['curl_poignets', 'Curl poignets', 'kg', 'avant', '', 'halteres|barre banc', 15, 45, 0,
    { a: [58, 84, 30, 98, 88, 92, 108, -1, 1], b: [58, 84, 30, 98, 82, 92, 108, -1, 1], o: 'hal', p: ['40,90 76,90'], q: ['44,90 44,110', '72,90 72,110'] },
    ['Avant-bras posés sur les cuisses, paumes vers le haut.', 'Seuls les poignets bougent.', 'Amplitude complète.'], 2],
  ['crunch_machine', 'Crunch machine', 'kg', 'abdos', '', 'abdos_m', 15, 60, 0,
    { a: [64, 80, -2, 72, 46, 90, 108, -1, 1], b: [64, 80, 40, 92, 58, 90, 108, -1, 1], ...SIEGE },
    ['Enroule le buste vers les genoux.', 'Souffle en descendant.', 'Ne tire pas avec les bras.']],
  ['releve_genoux', 'Relevé de genoux suspendu', 'corps', 'abdos', 'avant', 'fixe', 12, 60, 0,
    { a: [72, 68, 0, 74, 6, 72, 113, 1, 1], b: [72, 68, 0, 74, 6, 94, 86, 1, 1], p: ['44,6 104,6'] },
    ['Suspendu, sans balancer.', 'Monte les genoux vers la poitrine.', 'Enroule le bassin en haut.']],
  ['l_sit', 'L-sit', 'temps', 'abdos', 'triceps quads', '', 20, 60, 0,
    { a: [70, 76, -4, 74, 80, 118, 76, -1, 1], b: [70, 74, -4, 74, 80, 118, 72, -1, 1], p: ['58,80 90,80'], q: ['62,80 62,110', '86,80 86,110'] },
    ['Bras tendus, épaules basses.', 'Jambes tendues à l’horizontale.', 'Plus facile : genoux fléchis.']],
  ['jumping_jack', 'Jumping jack', 'corps', 'mollets', 'epaules quads', '', 30, 45, 1,
    { f: 1, a: [63, 13, 78, 9, 108, -1], b: [60, 28, -4, 26, 108, 1] },
    ['Saute en écartant bras et jambes.', 'Reste sur l’avant des pieds.', 'Rythme régulier.']],
  ['squat_sumo', 'Squat sumo', 'corps', 'quads fessiers', 'ischios', '', 15, 60, 1,
    { a: [74, 63, 2, 78, 86, 82, 108, -1, 1], b: [64, 84, 12, 76, 104, 82, 108, -1, 1], o: 'kb' },
    ['Pieds très écartés, pointes vers l’extérieur.', 'Genoux dans l’axe des pieds.', 'Charge facultative entre les jambes.']],
  ['fentes_sautees', 'Fentes sautées', 'corps', 'quads fessiers', 'mollets ischios', '', 12, 75, 1,
    { a: [66, 82, 0, 69, 82, 90, 108, -1, 1], b: [70, 58, 0, 76, 52, 86, 100, -1, 1], f2: [[46, 105], [58, 100]] },
    ['Pars en fente, saute et change de jambe.', 'Atterris en douceur.', 'Buste droit tout du long.']],
  ['pistol', 'Squat sur une jambe', 'corps', 'quads fessiers', 'abdos', '', 6, 90, 1,
    { a: [74, 63, 2, 84, 61, 76, 108, -1, 1], b: [56, 86, 30, 104, 54, 76, 108, -1, 1], f2: [[88, 104], [116, 88]] },
    ['Jambe libre tendue devant.', 'Descends en contrôlant le genou.', 'Plus facile : assieds-toi sur un banc.']],
  ['squat_machine', 'Squat machine', 'kg', 'quads fessiers', 'ischios', 'squat_m|smith', 10, 120, 1,
    { a: [74, 63, 6, 78, 32, 80, 108, -1, 1], b: [58, 84, 34, 74, 58, 80, 108, -1, 1], q: ['40,110 72,0'] },
    ['Dos plaqué contre l’appui.', 'Descends cuisses parallèles au sol.', 'Pousse dans les talons.']],
  ['presse_horiz', 'Presse à cuisses horizontale', 'kg', 'quads fessiers', 'ischios', 'presse', 12, 90, 1,
    { a: [58, 94, -20, 60, 94, 104, 88, 1, 1], b: [58, 94, -20, 60, 94, 84, 86, 1, 1], plateau: 1, p: ['40,100 66,100', '40,100 30,72'], q: ['52,100 52,110'] },
    ['Bas du dos plaqué au dossier.', 'Pieds largeur de bassin sur le plateau.', 'Ne verrouille pas les genoux.']],
  ['leg_curl_assis', 'Leg curl assis', 'kg', 'ischios', 'mollets', 'legcurl', 12, 60, 0,
    { a: [62, 74, -8, 66, 72, 107, 72, -1, 1], b: [62, 74, -8, 66, 72, 82, 98, -1, 1], o: 'rouleau', p: ['50,83 84,83', '50,82 45,42'], q: ['66,83 66,110'] },
    ['Cuisses bloquées sous l’appui.', 'Ramène les talons sous le siège.', 'Remonte lentement.']],
  ['adduction', 'Adduction machine', 'kg', 'quads', 'fessiers', 'adducteurs', 15, 60, 0,
    { f: 1, a: [80, 14, 86, 30, 104, -1], b: [80, 14, 86, 11, 106, -1], p: ['58,82 102,82'], q: ['80,82 80,110'] },
    ['Dos calé contre le dossier.', 'Resserre les jambes sans à-coup.', 'Retour lent.']],
  ['abduction', 'Abduction machine', 'kg', 'fessiers', '', 'adducteurs', 15, 60, 0,
    { f: 1, a: [80, 14, 86, 11, 106, -1], b: [80, 14, 86, 30, 104, -1], p: ['58,82 102,82'], q: ['80,82 80,110'] },
    ['Dos calé, buste immobile.', 'Écarte les genoux le plus possible.', 'Pause en position ouverte.']],
  ['sdt_halteres', 'Soulevé de terre haltères', 'kg', 'ischios fessiers lombaires', 'dos traps avant quads', 'halteres', 8, 120, 1,
    { a: [56, 80, 58, 84, 94, 76, 108, 1, 1], b: [74, 63, 0, 80, 61, 76, 108, -1, 1], o: 'hal' },
    ['Haltères le long des jambes.', 'Dos plat, poitrine sortie.', 'Pousse le sol avec les pieds.'], 2],
  ['presse_mollets', 'Mollets à la presse', 'kg', 'mollets', '', 'presse', 15, 60, 0,
    { a: [58, 92, -45, 54, 92, 90, 62, 1, 1], b: [58, 92, -45, 54, 92, 93, 58, 1, 1], pointe: [100, 55], plateau: 1, p: ['28,72 52,100', '52,100 66,102'], q: ['60,110 128,50', '40,86 40,110'] },
    ['Avant des pieds sur le bas du plateau.', 'Jambes tendues, seules les chevilles bougent.', 'Étirement complet en bas.']],
  ['mollets_machine', 'Mollets debout machine', 'kg', 'mollets', '', 'mollets_m|smith', 15, 45, 0,
    { a: [74, 63, 0, 72, 32, 76, 108, -1, 1], b: [74, 54, 0, 72, 23, 76, 99, -1, 1], pointe: [86, 109], p: ['62,30 88,30'] },
    ['Épaules sous les appuis.', 'Monte le plus haut possible.', 'Descends jusqu’à l’étirement.']],
  ['mollets_assis', 'Mollets assis', 'kg', 'mollets', '', 'mollets_m', 15, 45, 0,
    { a: [56, 84, 0, 80, 84, 86, 108, -1, 1], b: [56, 84, 0, 80, 80, 86, 102, -1, 1], pointe: [96, 108], p: ['40,90 66,90', '72,80 90,80'], q: ['48,90 48,110'] },
    ['Genoux calés sous l’appui.', 'Monte sur la pointe des pieds.', 'Descends lentement.']],
  ['tirage_vertical_serree', 'Tirage vertical prise serrée', 'kg', 'dos', 'biceps avant', 'tirage|poulie', 10, 90, 1,
    { f: 1, a: [84, 12, 23, 14, 108, -1], b: [84, 12, 48, 14, 108, -1], barre: 1, cf: [0, -12], p: ['60,92 100,92'] },
    ['Poignée triangle ou mains rapprochées.', 'Tire vers le haut de la poitrine.', 'Coudes le long du corps.']],
  ['tirage_vertical_large', 'Tirage vertical prise large', 'kg', 'dos', 'biceps avant', 'tirage|poulie', 10, 90, 1,
    { f: 1, a: [84, 34, 23, 14, 108, -1], b: [84, 30, 48, 14, 108, -1], barre: 1, cf: [0, -12], p: ['60,92 100,92'] },
    ['Mains bien plus larges que les épaules.', 'Barre vers le haut de la poitrine.', 'Ne tire pas derrière la nuque.']],
  ['tirage_horizontal_serree', 'Tirage horizontal prise serrée', 'kg', 'dos', 'biceps traps', 'rowing|poulie', 10, 90, 1,
    { a: [56, 90, 10, 88, 70, 98, 90, -1, 1], b: [56, 90, -4, 68, 76, 98, 90, -1, 1], c: [144, 78], p: ['36,99 74,99', '104,78 104,102'], q: ['56,99 56,110', '144,60 144,110'] },
    ['Poignée triangle, dos droit.', 'Coudes le long du corps.', 'Serre les omoplates une seconde.']],
  ['tirage_horizontal_large', 'Tirage horizontal prise large', 'kg', 'dos', 'traps epaules', 'rowing|poulie', 10, 90, 1,
    { a: [56, 90, 10, 88, 66, 98, 90, -1, 1], b: [56, 90, -4, 70, 64, 98, 90, -1, 1], c: [144, 70], p: ['36,99 74,99', '104,78 104,102'], q: ['56,99 56,110', '144,60 144,110'] },
    ['Barre longue, mains larges.', 'Tire vers le haut du ventre, coudes ouverts.', 'Serre les omoplates.']]
].map(([id, nom, mode, prim, sec, mat, reps, repos, poly, fig, cues, vf]) =>
  ({ id, nom, mode, prim: prim.split(' '), sec: sec ? sec.split(' ') : [], mat: mat ? mat.split(' ') : [], outs: mat ? mat.split(/[ |]/) : [], reps, repos, poly, fig, cues, vf: vf || 1 }));
const EX = Object.fromEntries(EXOS.map(e => [e.id, e]));
/* Un côté à la fois : chaque série se fait et se valide à gauche, puis à droite. */
'rowing_haltere fentes fentes_pdc fente_bulgare step_up pont_unijambe sdt_unijambe donkey_kick pistol'.split(' ').forEach(i => EX[i].uni = 1);
EX.tractions_ass.aide = 1; // la charge notée est l'aide de la machine : moins, c'est plus dur
/* Variantes de prise : même exercice, suivi à part. La première est la version de base, seule montrée dans la bibliothèque. */
const PRISES = [['tirage_vertical', 'tirage_vertical_serree', 'tirage_vertical_large'], ['tirage_horizontal', 'tirage_horizontal_serree', 'tirage_horizontal_large']];
const NOM_PRISE = { '': 'Normale', serree: 'Serrée', large: 'Large' };
PRISES.forEach(l => l.forEach((id, i) => { EX[id].prises = l; if (i) EX[id].base = l[0]; }));
const prise = id => NOM_PRISE[id.split('_').at(-1)] || NOM_PRISE[''];
const BASES = EXOS.filter(e => !e.base);

/* Échauffements : id, nom, minutes, étapes */
const ECHAUFFEMENTS = [
  ['tapis', 'Course sur tapis', 5, ['Première minute en marchant.', 'Accélère petit à petit, sans t’essouffler.'], 'tapis', 'quads ischios mollets fessiers'],
  ['marche', 'Marche inclinée sur tapis', 5, ['Pente légère, pas rapide.'], 'tapis', 'fessiers ischios mollets quads'],
  ['velo', 'Vélo', 5, ['Résistance légère, cadence régulière.'], 'velo', 'quads fessiers mollets'],
  ['rameur', 'Rameur', 5, ['Pousse d’abord avec les jambes, puis tire.'], 'rameur', 'dos quads biceps ischios'],
  ['elliptique', 'Vélo elliptique', 5, ['Utilise aussi les bras.'], 'elliptique', 'quads fessiers ischios dos'],
  ['corde', 'Corde à sauter', 3, ['Petits sauts, genoux souples.'], 'corde', 'mollets quads avant epaules'],
  ['mobilite', 'Mobilité articulaire', 5, ['Cercles de bras, puis de poignets.', 'Rotations du buste.', 'Cercles de hanches et de chevilles.', 'Squats lents, sans charge.'], '', 'epaules lombaires fessiers traps'],
  ['dynamique', 'Échauffement dynamique', 5, ['Jumping jacks.', 'Montées de genoux.', 'Talons-fesses.', 'Fentes marchées.', 'Moulinets de bras.'], '', 'quads mollets epaules fessiers']
].map(([id, nom, min, etapes, outil, m]) => ({ id, nom, min, etapes, outil, muscles: Object.fromEntries(m.split(' ').map((x, i) => [x, i < 2 ? 1 : .5])) }));

const PRESETS = [
  ['push', 'Push', 'Pectoraux, épaules, triceps', 'dc_barre:4 di_halteres:3 dev_epaules:3 elev_laterales:3 ext_poulie:3'],
  ['pull', 'Pull', 'Dos, biceps, arrière d’épaules', 'tractions:4 rowing_barre:4 tirage_horizontal:3 face_pull:3 curl_halteres:3'],
  ['jambes', 'Jambes', 'Quadriceps, ischios, mollets', 'squat:4 sdt_roumain:3 presse:3 leg_curl:3 mollets:4'],
  ['full_barre', 'Full body barre', 'Les grands mouvements', 'squat:4 dc_barre:4 rowing_barre:4 dev_militaire:3 planche:3'],
  ['full_halteres', 'Full body haltères', 'Tout le corps, peu de matériel', 'goblet:3 dc_halteres:3 rowing_haltere:3 dev_epaules:3 curl_halteres:2 crunch:3'],
  ['maison', 'Corps entier sans matériel', 'À faire partout', 'squat_pdc:4 pompes:4 fentes_pdc:3 dips_chaise:3 superman:3 planche:3'],
  ['jambes_pdc', 'Jambes sans matériel', 'Poids du corps, une chaise suffit', 'fente_bulgare:4 squat_pdc:4 sdt_unijambe:3 pont_unijambe:3 chaise:3 mollets_pdc:4'],
  ['fessiers_pdc', 'Fessiers sans matériel', 'Fessiers et ischios au sol', 'pont_unijambe:4 step_up:3 curl_glisse:3 donkey_kick:3 pont_fessier:3'],
  ['cardio_pdc', 'Circuit cardio', 'Court et intense, sans matériel', 'burpees:3 squat_saute:3 grimpeur:3 fentes_pdc:3 crunch_inverse:3'],
  ['machines', 'Haut du corps guidé', 'Machines et poulies', 'presse_pecs:4 tirage_vertical:4 tirage_horizontal:3 ecarte_poulie:3 ext_poulie:3'],
  ['posterieur', 'Fessiers et ischios', 'Chaîne postérieure', 'hip_thrust:4 sdt_roumain:3 fentes:3 leg_curl:3 ext_lombaires:3'],
  ['bras', 'Bras', 'Biceps et triceps', 'curl_barre:3 barre_front:3 curl_marteau:3 ext_poulie:3 ext_nuque:2'],
  ['elastique', 'Tout à l’élastique', 'Un élastique suffit', 'squat_pdc:3 presse_elastique:3 tirage_elastique:3 elev_elastique:3 curl_elastique:3'],
  ['force', 'Force', 'Séries courtes, longs repos', 'squat:5 dc_barre:5 sdt:3']
].map(([id, nom, desc, l]) => ({
  id: 'p_' + id, nom, desc,
  exos: l.split(' ').map(x => { const [i, n] = x.split(':'), e = EX[i]; return { id: i, n: +n, reps: id === 'force' ? 5 : e.reps, kg: null, repos: id === 'force' ? 180 : e.repos }; })
}));

/* HIIT prêts : effort / repos en secondes, tours, pause entre les tours */
const HIITS = [
  ['doux', 'HIIT découverte', 'Pour commencer, autant de repos que d’effort', [30, 30, 3, 60], 'jumping_jack squat_pdc pompes_inclinees pont_fessier grimpeur'],
  ['tabata', 'Tabata', 'Très court, très intense', [20, 10, 4, 0], 'burpees squat_saute grimpeur jumping_jack'],
  ['complet', 'Corps entier', 'Jambes, haut du corps et abdos', [40, 20, 3, 60], 'squat_saute pompes grimpeur fentes_sautees dips_chaise crunch'],
  ['silence', 'Sans saut', 'Pour ne pas déranger les voisins', [40, 20, 3, 60], 'squat_pdc pompes pont_fessier grimpeur superman planche'],
  ['jambes', 'Jambes et fessiers', 'Ça va brûler', [40, 20, 4, 60], 'squat_saute fentes_sautees pont_fessier squat_sumo chaise'],
  ['abdos', 'Abdos', 'Court, à ajouter en fin de séance', [30, 15, 3, 30], 'grimpeur crunch planche crunch_inverse']
].map(([id, nom, desc, [w, r, t, p], l]) => ({ id: 'h_' + id, nom, desc, hiit: { w, r, t, p }, exos: l.split(' ') }));
const HIIT_ZONES = [['squat_pdc', 'squat_saute', 'fentes_sautees', 'squat_sumo', 'pont_fessier', 'chaise'], ['pompes', 'pompes_inclinees', 'dips_chaise', 'pompes_piquees', 'superman'], ['crunch', 'planche', 'crunch_inverse'], ['burpees', 'jumping_jack', 'grimpeur', 'swing', 'saut_caisse']]; // jambes, haut, abdos, cardio

/* ---------- Schémas ---------- */
const L = { torse: 32, bras: 16, avb: 15.5, cuisse: 23, jambe: 23 };
function ik(ax, ay, bx, by, l1, l2, s) { // articulation entre a et b, et extrémité ramenée à portée
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01; const m = (l1 + l2) * .999;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [ax + dx / d * k + dy / d * h * s, ay + dy / d * k - dx / d * h * s, ax + dx, ay + dy];
}
const R = n => Math.round(n * 10) / 10;
const seg = (c, ...p) => `<polyline class="${c}" points="${p.map(R).join(' ')}"/>`;
function hot(e) { // segments du corps à mettre en couleur
  const z = {}, set = (l, v) => l.forEach(m => {
    const k = { pecs: 'to', dos: 'to', abdos: 'to', lombaires: 'to', traps: 'ep', epaules: 'ep', biceps: 'br', triceps: 'br', avant: 'av', fessiers: 'ha', quads: 'cu', ischios: 'cu', mollets: 'ja' }[m];
    if (!z[k]) z[k] = v;
  });
  set(e.prim, ' h1'); set(e.sec, ' h2'); return z;
}
function charge(o, x, y) {
  x = R(x); y = R(y);
  if (o === 'bar') return `<circle class="ch" cx="${x}" cy="${y}" r="10.5"/><circle class="ax" cx="${x}" cy="${y}" r="2.5"/>`;
  if (o === 'hal') return `<rect class="ch" x="${x - 9}" y="${y - 4.5}" width="5" height="9" rx="1.5"/><rect class="ch" x="${x + 4}" y="${y - 4.5}" width="5" height="9" rx="1.5"/><path class="tg" d="M${x - 5} ${y}h10"/>`;
  if (o === 'halv') return `<rect class="ch" x="${x - 4.5}" y="${y - 9}" width="9" height="5" rx="1.5"/><rect class="ch" x="${x - 4.5}" y="${y + 4}" width="9" height="5" rx="1.5"/><path class="tg" d="M${x} ${y - 5}v10"/>`;
  if (o === 'kb') return `<path class="tg" d="M${x - 4} ${y + 6}v-5h8v5"/><circle class="ch" cx="${x}" cy="${y + 10}" r="6.5"/>`;
  if (o === 'ballon') return `<circle class="ba2" cx="${x}" cy="${y}" r="13"/>`;
  if (o === 'mb') return `<circle class="ch" cx="${x}" cy="${y}" r="7"/>`;
  if (o === 'roue') return `<circle class="ch" cx="${x}" cy="${y}" r="8"/><circle class="ax" cx="${x}" cy="${y}" r="2.5"/>`;
  if (o === 'rouleau') return `<circle class="ch" cx="${x}" cy="${y}" r="5"/>`;
  return '';
}
function corps(e, t, fant) { // t de 0 (départ) à 1 (arrivée)
  const g = e.fig, z = fant ? {} : hot(e), P = g.a.map((v, i) => v + (g.b[i] - v) * t), s = i => (t < .5 ? g.a : g.b)[i];
  const c = k => 'm' + (z[k] || ''); let o = '';
  if (g.f) {
    const [hy, hx, hd, fx, fy] = P, sy = hy - L.torse, cx = 80;
    let mains = [];
    for (const m of [-1, 1]) {
      const [ex, ey, wx, wy] = ik(10, sy, hx, hd, L.bras, L.avb, s(5));
      o += seg(c('cu'), cx + m * 5, hy, cx + m * (5 + fx) / 2, (hy + fy) / 2) + seg(c('ja'), cx + m * (5 + fx) / 2, (hy + fy) / 2, cx + m * fx, fy) + seg('m', cx + m * fx, fy, cx + m * (fx + 5), fy + 1);
      mains.push([cx + m * wx, wy, seg(c('br'), cx + m * 10, sy, cx + m * ex, ey) + seg(c('av'), cx + m * ex, ey, cx + m * wx, wy)]);
    }
    o += `<path class="to${z.to || ''}" d="M${cx - 9} ${R(sy)}H${cx + 9}L${cx + 5} ${R(hy)}H${cx - 5}Z"/>`
      + `<circle class="te" cx="${cx}" cy="${R(sy - 14)}" r="7.5"/>`;
    if (!fant) {
      if (g.cf) mains.forEach((w, i) => o += seg('cb', cx + (i ? 1 : -1) * g.cf[0], g.cf[1], g.cf[0] ? w[0] : cx, w[1]));
      if (g.barre) o += seg('bt', mains[0][0] - 6, mains[0][1], mains[1][0] + 6, mains[1][1]);
    }
    return o + mains.map(w => w[2] + (fant ? '' : charge(g.o, w[0], w[1]))).join('') + seg(c('ep') + ' gr', cx - 10, sy, cx - 9.9, sy) + seg(c('ep') + ' gr', cx + 10, sy, cx + 10.1, sy);
  }
  const [hx, hy, an, wx, wy, fx, fy] = P, r = an * Math.PI / 180, sx = hx + L.torse * Math.sin(r), sy = hy - L.torse * Math.cos(r);
  const [tx, ty] = g.tete || [hx + (L.torse + 13) * Math.sin(r), hy - (L.torse + 13) * Math.cos(r)];
  const jambe = (px, py, loin) => {
    const [kx, ky, ax, ay] = ik(hx, hy, px, py, L.cuisse, L.jambe, s(8)), q = loin ? ' lo' : '';
    let dx = 9, dy = 1; if (g.pointe) { dx = g.pointe[0] - ax; dy = g.pointe[1] - ay; } else if (ay < 100) { const d = Math.hypot(ax - kx, ay - ky) || 1; dx = (ay - ky) / d * 8; dy = -(ax - kx) / d * 8; }
    return [seg(c('cu') + q, hx, hy, kx, ky) + seg(c('ja') + q, kx, ky, ax, ay) + seg('m fi' + q, ax, ay, ax + dx, ay + dy), ax, ay];
  };
  if (g.f2) { const [p, q] = g.f2; o += jambe(...(Array.isArray(p) ? p.map((v, i) => v + (q[i] - v) * t) : g.f2), 1)[0]; }
  if (g.h2) { const [ex, ey, x, y] = ik(sx, sy, ...g.h2, L.bras, L.avb, -1); o += seg('m lo', sx, sy, ex, ey, x, y); }
  const [ja, ax, ay] = jambe(fx, fy); o += ja;
  if (g.plateau && !fant) o += seg('pl', ax - 5, ay - 14, ax + 12, ay + 12);
  o += seg('bu' + (z.to || ''), hx, hy, sx, sy) + seg(c('ha') + ' gr', hx, hy, hx + .1, hy) + `<circle class="te" cx="${R(tx)}" cy="${R(ty)}" r="7.5"/>`;
  const [ex, ey, mx, my] = ik(sx, sy, wx, wy, L.bras, L.avb, s(7));
  if (g.c && !fant) o += seg('cb', ...g.c, mx, my);
  const main = seg(c('br'), sx, sy, ex, ey) + seg(c('av'), ex, ey, mx, my) + seg(c('ep') + ' gr', sx, sy, sx + .1, sy);
  if (fant) return o + main;
  if (g.bassin) return o + main + charge('bar', hx + 9 * Math.cos(r), hy + 9 * Math.sin(r) - 3);
  if (g.o === 'ballon') return charge(g.o, ax, ay + 14) + o + main;
  if (g.o === 'rouleau') return o + main + charge(g.o, ax, ay - 4);
  return g.o === 'bar' ? o + charge(g.o, mx, my) + main : o + main + charge(g.o, mx, my);
}
function schema(id, anim) {
  const e = EX[id], g = e.fig;
  return `<svg class="fig" viewBox="0 -14 160 130" role="img" aria-label="Schéma : ${e.nom}"${anim ? ` data-fig="${id}"` : ''}><path class="sol" d="M6 112H154"/>`
    + (g.q || []).map(p => `<polyline class="sf" points="${p}"/>`).join('') + (g.p || []).map(p => `<polyline class="se" points="${p}"/>`).join('')
    + `<g class="fa">${corps(e, 0, 1)}</g><g class="vi">${corps(e, 1)}</g></svg>`;
}
const calme = matchMedia('(prefers-reduced-motion: reduce)');
let figT = 0;
function boucle(now) {
  if (now - figT > 32 && !calme.matches && !document.hidden) {
    figT = now; const p = (now % 3200) / 3200, t = p < .1 ? 0 : p < .45 ? (1 - Math.cos((p - .1) / .35 * Math.PI)) / 2 : p < .6 ? 1 : p < .95 ? (1 + Math.cos((p - .6) / .35 * Math.PI)) / 2 : 0;
    document.querySelectorAll('[data-fig]').forEach(s => { s.querySelector('.vi').innerHTML = corps(EX[s.dataset.fig], t); });
  }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

/* ---------- Carte des muscles (moitié droite, reflétée) ---------- */
const BRAS_C = [['epaules', 'M18 36C27 34 33 41 32 53C27 54 22 48 17 44Z'], [0, 'M24 55C31 54 35 61 35 73C34 80 29 81 27 75C25 68 23 61 24 55Z'], ['avant', 'M29 82C35 79 39 86 40 95C41 104 40 110 39 114L35 114C32 105 28 94 29 82Z'], ['', 'M35 116h5c2 5 1 11-2 13c-3-1-4-8-3-13Z']];
const FACE = [['', 'M0 2C8 2 10 9 9 16C8 22 5 26 0 27Z'], ['', 'M0 24H5V32H0Z'], ['traps', 'M5 28L7 32L18 35L16 38L2 37V32Z'], ['pecs', 'M1 40L16 40C22 45 22 55 18 59C12 63 5 62 1 58Z'],
['abdos', 'M1 62L9 64V72H1ZM1 74H9V83H1ZM1 85H9L8 97L1 106Z'], ['abdos', 'M11 65L20 61C18 72 18 84 20 95L10 104Z'], ['quads', 'M4 112L20 98C27 114 26 138 19 155L9 155C5 140 2 126 4 112Z'], ['', 'M9 157H19V164H9Z'],
['mollets', 'M9 166L19 165C23 176 20 193 16 206L11 206C9 192 8 178 9 166Z'], ['', 'M10 208H17L22 215H9Z'], ...BRAS_C.map(([m, d]) => [m === 0 ? 'biceps' : m, d])];
const DOSV = [['', 'M0 2C8 2 10 9 9 16C8 22 5 26 0 27Z'], ['traps', 'M0 26H5L7 32L18 36L8 47L1 67Z'], ['dos', 'M9 49L20 45C24 57 21 72 13 84L2 78V69Z'], ['lombaires', 'M1 80L13 86L18 96L1 100Z'],
['fessiers', 'M1 102L19 98C26 106 25 120 17 124L1 121Z'], ['ischios', 'M3 124L22 125C24 137 22 148 18 156L8 156C5 146 3 135 3 124Z'], ['', 'M9 158H18V162H9Z'], ['mollets', 'M8 164L19 163C24 174 21 188 16 198L11 198C8 188 7 176 8 164Z'], ['', 'M11 200H16L18 214H9Z'], ...BRAS_C.map(([m, d]) => [m === 0 ? 'triceps' : m, d])];
/* v : {muscle: 0..1} */
function carte(v, cls = '') {
  const vue = (l, x) => [1, -1].map(s => `<g transform="translate(${x} 2) scale(${s} 1)">` + l.map(([m, d]) => {
    const n = Math.min(1, v[m] || 0); return `<path d="${d}"${n ? ` class="on" style="--n:${Math.round(35 + n * 65)}%"` : ''}/>`;
  }).join('') + '</g>').join('');
  const noms = Object.keys(v).filter(m => v[m] > 0).map(m => MUSCLES[m]).join(', ');
  return `<svg class="carte ${cls}" viewBox="0 0 190 220" role="img" aria-label="Muscles : ${noms || 'aucun'}">${vue(FACE, 46)}${vue(DOSV, 144)}</svg>`;
}

/* ---------- Roue des groupes musculaires ---------- */
const ROUE = [['Épaules', 'epaules'], ['Pectoraux', 'pecs'], ['Triceps', 'triceps'], ['Abdos', 'abdos'], ['Quadriceps', 'quads'], ['Mollets', 'mollets'], ['Ischios', 'ischios'], ['Fessiers', 'fessiers'], ['Dos', 'dos traps lombaires'], ['Biceps', 'biceps avant']].map(([n, l]) => [n, l.split(' ')]);
/* v, avant : une valeur par branche de ROUE ; avant (facultatif) trace la période précédente */
function roue(v, avant) {
  const cx = 180, cy = 150, r = 100, mx = Math.max(1, ...v, ...(avant || [])), n = ROUE.length, nb = x => (Math.round(x * 10) / 10).toLocaleString('fr-FR');
  const pt = (i, d) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return [R(cx + Math.cos(a) * d), R(cy + Math.sin(a) * d)]; }, poly = f => ROUE.map((_, i) => pt(i, f(i)).join(' ')).join(' ');
  return `<svg class="roue" viewBox="0 0 360 304" role="img" aria-label="Séries par groupe musculaire : ${ROUE.map(([x], i) => `${x} ${nb(v[i])}`).join(', ')}"><g fill="none" stroke="var(--line)">${[.25, .5, .75, 1].map(k => `<polygon points="${poly(() => r * k)}"/>`).join('')}${ROUE.map((_, i) => `<path d="M${cx} ${cy}L${pt(i, r).join(' ')}"/>`).join('')}</g>
    ${avant && avant.some(x => x) ? `<polygon points="${poly(i => r * avant[i] / mx)}" fill="none" stroke="var(--mut)" stroke-width="1.8" stroke-dasharray="5 4" stroke-linejoin="round"/>` : ''}
    <g class="toile"><polygon points="${poly(i => r * v[i] / mx)}" fill="var(--mus)" fill-opacity=".28" stroke="var(--mus)" stroke-width="2.5" stroke-linejoin="round"/>${v.map((x, i) => x ? `<circle cx="${pt(i, r * x / mx)[0]}" cy="${pt(i, r * x / mx)[1]}" r="4" fill="var(--mus)"/>` : '').join('')}</g>
    ${ROUE.map(([x], i) => { const [a, b] = pt(i, r + 13), c = a - cx, t = Math.abs(c) < 8 ? 'middle' : c > 0 ? 'start' : 'end', y = b + (b < cy - 60 ? -8 : b > cy + 60 ? 10 : -2); return `<text x="${a}" y="${R(y)}" text-anchor="${t}" font-size="14" fill="var(--ink)">${x}<tspan x="${a}" dy="16" fill="var(--mut)">${nb(v[i])}</tspan></text>`; }).join('')}</svg>`;
}

/* ---------- Un mois : jours = [{ t, n }], du premier au dernier jour, n = nombre de séances ---------- */
function calendrier(jours) {
  const a = new Date().setHours(0, 0, 0, 0), vide = (new Date(jours[0].t).getDay() + 6) % 7;
  return `<div class="vue cal" style="--l:${Math.ceil((vide + jours.length) / 7)}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => `<small aria-hidden="true">${j}</small>`).join('')}${'<span></span>'.repeat(vide)}${jours.map(({ t, n }) => { const x = new Date(t), c = `jr${n ? ' fait' : ''}${t === a ? ' auj' : t > a ? ' futur' : ''}`, i = `<i>${x.getDate()}</i>`; return n ? `<button class="${c}" data-a="jour" data-v="${t}" aria-label="${x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${n} séance${n > 1 ? 's' : ''}">${i}</button>` : `<span class="${c}">${i}</span>`; }).join('')}</div>`;
}

/* Sept jours : jours = [{ t, d }] du plus ancien au plus récent, d = durée totale en secondes */
function semaine(jours, dire) {
  const mx = Math.max(1, ...jours.map(j => j.d)), a = new Date().toDateString();
  return `<div class="vue sem">${jours.map(({ t, d }) => { const x = new Date(t), auj = x.toDateString() === a, c = `<em>${d ? dire(d) : ''}</em><span class="pil"><i style="height:${d ? Math.max(8, d / mx * 100) : 0}%"></i></span><small>${x.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small><b class="${auj ? 'auj' : ''}">${x.getDate()}</b>`; return d ? `<button data-a="jour" data-v="${t}" aria-label="${x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${dire(d)}">${c}</button>` : `<div>${c}</div>`; }).join('')}</div>`;
}
/* Douze mois : mois = [{ t, n }], t = premier jour du mois */
function annee(mois) {
  const mx = Math.max(1, ...mois.map(m => m.n));
  return `<div class="vue ann">${mois.map(({ t, n }) => { const x = new Date(t); return `<button data-a="listemois" data-v="${t}" ${n ? '' : 'disabled'} class="${n ? '' : 'nul'}" aria-label="${x.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}, ${n} séance${n > 1 ? 's' : ''}"><small>${x.toLocaleDateString('fr-FR', { month: 'short' })}</small><b>${n}</b><span class="jge"><i style="width:${n / mx * 100}%"></i></span></button>`; }).join('')}</div>`;
}

/* Le même corps, en grand, dont on touche les muscles : choisis = [ids] */
function carteChoix(choisis) {
  const vue = (l, x) => { const g = {}; l.forEach(([m, d]) => (g[m] ??= []).push(d)); const p = (d, k = '') => [1, -1].map(q => d.map(z => `<path d="${z}" transform="translate(${x} 2) scale(${q} 1)"${k}/>`).join('')).join(''); return p(g['']) + Object.entries(g).filter(([m]) => m).map(([m, d]) => `<g role="button" tabindex="0" data-a="mus" data-v="${m}" aria-pressed="${choisis.includes(m)}" aria-label="${MUSCLES[m]}">${p(d, ' class="zone"')}${p(d)}</g>`).join(''); };
  return `<svg class="carte choix" viewBox="0 0 190 220" role="group" aria-label="Choisis les muscles à travailler">${vue(FACE, 46)}${vue(DOSV, 144)}</svg>`;
}
