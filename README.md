# Réparations — duels d'honneur, Londres 1903

Jeu de combat en 2D½ (titre de travail) : des gentlemen en redingote et haut-de-forme règlent
leurs différends à l'épée ou au pistolet sur un terrain vague, avec le Londres industriel en
contre-jour. Ombres chinoises, voxels, et beaucoup de sang.

PWA installable, jouable hors-ligne, clavier, manette ou écran tactile.

**Jouer : https://lekstonjm.github.io/visceral/** (déployé automatiquement à chaque push sur `main`).

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # -> dist/ (statique, déployable tel quel)
npm run preview
```

## Ce qui est en place (prototype jouable)

- **Campagne « Le courrier du matin »** : 9 lettres de demande de réparation — mari trompé,
  associé floué, bagarre de pub, poète vexé, chef du Savoy humilié, pasteur dont on a vendu l'orgue,
  frère d'une fiancée éconduite par télégramme, savant dont on a volé le ballon, et enfin le maître
  d'armes engagé par les veuves et héritiers de tous les autres.
  Chaque lettre fixe l'arme, le nombre de manches et le tempérament de l'adversaire.
  Progression sauvegardée en `localStorage`.
- **Duel libre** contre l'IA (épée ou pistolets) et **duel à deux** sur le même clavier / deux manettes.
- **Épée (façon Nidhogg)** — 3 hauteurs de garde. Une attaque est bloquée si l'adversaire garde
  à la même hauteur ; sinon une seule touche tue. Poser sa lame sur celle de l'autre au contact
  le désarme ; parade, parade parfaite (désarme), épée qui se plante dans la boue et qu'on ramasse,
  coups de poing quand on est désarmé.
- **Souffle (endurance)** : parer (−25) et bloquer un coup (−18) l'usent ; attaquer (+12) ou
  rompre (reculer, +40 par mètre) le rendent. À bout de souffle, la garde cède.
- **Une seule parade** en réserve : elle se recharge en attaquant ou en rompant de 0,6 m
  (le mot « parade » sous la barre de souffle s'éteint quand elle est utilisée).
- **Parade-riposte** : l'attaque adverse s'annonce par un éclat sur la lame (≈0,2 s d'armé).
  Parer à cet instant déséquilibre l'attaquant et ouvre une riposte qui part sans armer.
- **Conseils contextuels** pendant les premiers duels (bloqué, attaque entrante, riposte, souffle…),
  indicateur de hauteur de garde et barre de souffle sous chaque nom.
- **Pistolets : duel au temps** — les témoins annoncent une durée, puis donnent le signal.
  Pas d'horloge : chacun compte de tête (un cœur qui bat de travers brouille le compte) et tire
  quand il estime le temps écoulé. Le plus proche du temps annoncé tire juste, l'autre manque.
  La hauteur choisit la cible : tête, cœur ou genou.
- **Trois manches, des morceaux en moins** — tant que le duel n'est pas décidé, une touche
  ampute (bras, jambe) et le blessé reprend la manche suivante sans ; le coup décisif est
  mortel (décapitation, cœur), avec des jets de sang qui giclent en pulsations.
- **Gore voxel** : décapitation (tête et chapeau qui volent), éventration (le torse éclate voxel
  par voxel), jambe tranchée, tête qui explose au pistolet. Jets de sang pulsés depuis les
  moignons, morceaux qui rebondissent et saignent, flaques persistantes d'une manche à l'autre,
  acharnement possible sur le cadavre. Hitstop, ralenti et zoom sur chaque mise à mort.
- **Silhouettes par adversaire** : colonel corpulent à monocle, épaulettes et moustache en guidon ;
  industriel ventru en chapeau melon ; docker trapu, casquette et barbe ; poète filiforme en
  tuyau de poêle, cheveux longs et écharpe ; maître d'armes en bicorne et cape. Hauts-de-forme
  cylindriques en demi-voxels, toque de chef, chapeau d'ecclésiastique, lunettes d'aéronaute, coudes, genoux, épaules et hanches arrondis.
- **Direction artistique** : silhouettes noires en contre-jour, seuls l'acier et le sang
  accrochent la lumière ; ciel crépusculaire, trois plans de silhouettes générés (cathédrale,
  pont basculant, usines en dents de scie, gazomètres, grues, cheminées qui fument),
  témoins, médecin, calèche ; grain de pellicule, vignette, bandes cinéma.
- **Son** entièrement synthétisé (WebAudio) : fer, chair, coups de feu, vent, usines.

## Commandes

| | Solo | J1 | J2 |
|---|---|---|---|
| Avancer / reculer | Q D · A D · ← → | Q D | ← → |
| Hauteur | Z S · W S · ↑ ↓ | Z S | ↑ ↓ |
| Attaquer / tirer | J · Espace | F | K · Pavé 1 |
| Parer (épée) | K · Maj | G | L · Pavé 2 |

Les touches sont lues par position physique : ZQSD en AZERTY, WASD en QWERTY.
Manettes : croix/stick, A attaque, B parade. Échap : menu.
Sur mobile, le jeu passe en plein écran paysage au premier bouton touché.

## Architecture

| Fichier | Rôle |
|---|---|
| `src/voxel.js` | éditeur de voxels, géométrie fusionnée (faces internes supprimées), `Part` amputable |
| `src/fighter.js` | modèle du duelliste, IK bras/jambes, états, morts localisées |
| `src/gore.js` | particules instanciées (débris, sang qui s'écrase en flaques, étincelles), morceaux détachés, jets |
| `src/game.js` | règles du duel, balles, désarmement, manches, caméra, ralenti |
| `src/scene.js` | décor procédural (ciel, silhouettes de Londres, fumées, témoins, calèche) |
| `src/ai.js` | IA paramétrée (réaction, parade, blocage, agressivité, esquive…) |
| `src/letters.js` | la campagne |
| `public/sw.js`, `public/manifest.webmanifest` | PWA |

## Pistes

- Plus de variété de mises à mort (bras tranché, lame qui traverse et reste plantée, chapeau
  transpercé), et des blessures non mortelles à l'épée pour des duels « au premier sang ».
- Sabre, canne-épée, pistolets à deux coups ; armes choisies selon la lettre.
- Lettres de réponse : refuser, s'excuser, envoyer un témoin… avec conséquences.
- Arènes : docks de la Tamise sous la pluie, cour d'usine, Hyde Park au petit matin.
- Musique (quatuor à cordes grinçant), voix des témoins.
- Multijoueur en ligne (WebRTC).

## Captures

![Lettre](docs/lettre.png)
![Duel à l'épée](docs/duel-epee.png)
![Duel au pistolet](docs/duel-pistolet.png)
![Les adversaires](docs/silhouettes.png)
