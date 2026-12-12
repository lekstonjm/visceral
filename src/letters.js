// La campagne : chaque lettre de « demande de réparation » est un duel.
// Le héros : Edmund Ashford, gentleman notoirement indélicat.

export const HERO = { name: 'E. Ashford', accent: 0xd8cfbd, look: { hat: 'top', mustache: 'thin' } };

export const LETTERS = [
  {
    id: 'cocu',
    seal: 'P',
    from: 'Colonel Archibald Pemberton',
    place: 'Belgravia, le 3 mars 1903',
    title: "L'affaire du cabriolet",
    weapon: 'sword',
    rounds: 2,
    body: `Monsieur,

Il m'est revenu de source sûre — à savoir ma propre épouse, surprise mardi dernier dans votre cabriolet, ses gants posés sur la banquette et sa réputation sur le marchepied — que vous aviez entrepris de lui enseigner la botanique.

Je n'ai rien contre la botanique. J'ai tout contre vous.

Mes témoins se présenteront chez vous demain. Je vous laisse le choix de l'heure ; je garde celui de l'arme : l'épée, comme il sied entre gens qui savent encore viser une gorge.`,
    ps: "P.-S. Inutile d'apporter des fleurs.",
    opponent: { name: 'Col. Pemberton', accent: 0x8a1c12, look: { build: 'stout', hat: 'top', mustache: 'handlebar', chops: true, monocle: true, epaulettes: true } },
    ai: { reaction: 0.34, parry: 0.08, block: 0.25, aggr: 0.35, disarm: 0.05, think: 0.6 },
    win: "Le Colonel gît dans la boue de Wapping, sa moustache toujours impeccable. Son épouse vous envoie ses condoléances — et son adresse d'été.",
  },
  {
    id: 'associe',
    seal: 'C',
    from: 'Bartholomew Crane',
    place: 'Filature Crane & Fils, Bermondsey, le 19 avril 1903',
    title: 'Le coton qui n’existait pas',
    weapon: 'pistol',
    rounds: 2,
    body: `Ashford,

Quatre cents balles de coton égyptien, payées comptant, livrées « sous huitaine » par votre société. Huit semaines ont passé. J'ai reçu une caisse de navets et une facture.

Mes avocats estiment que la justice de Sa Majesté vous rattrapera d'ici trois ou quatre ans. Je ne suis pas un homme patient.

Pistolets de duel, vingt pas, à l'aube, derrière les gazomètres de Rotherhithe. Nos témoins fixeront le temps ; le premier qui l'estime au plus juste tire juste. Je fournirai les balles ; vous fournirez le reste.`,
    ps: 'P.-S. Gardez les navets.',
    opponent: { name: 'B. Crane', accent: 0x6a5020, look: { build: 'stout', hat: 'bowler', chops: true } },
    ai: { timing: 0.75, bias: -0.08 }, // nerveux : tire trop tôt
    win: 'Crane & Fils devient Fils tout court. Le jeune Crane vous fait savoir, par carte, que vous lui avez rendu un fier service.',
  },
  {
    id: 'pub',
    seal: 'D',
    from: "Seamus Doyle, docker (lettre dictée au patron du Crooked Anchor)",
    place: 'Wapping, un jeudi',
    title: 'Une pinte renversée',
    weapon: 'sword',
    rounds: 2,
    body: `Toi le rupin,

T'as renversé ma pinte au Crooked Anchor, t'as traité ma sœur de « charmante » et t'as cassé une chaise sur Mick. Mick dit que c'est pas grave. Moi je dis que si.

Le patron dit qu'entre gentlemen on fait ça avec des épées alors j'en ai emprunté une au musée de la Marine. Elle est un peu rouillée mais elle coupe.

Terrain vague derrière la voie ferrée, samedi. Viens tout seul ou viens avec tes amis, j'm'en fiche.`,
    ps: '(Le patron ajoute : il est en colère et il frappe fort. Mes amitiés.)',
    opponent: { name: 'S. Doyle', accent: 0x3a5a28, look: { build: 'broad', hat: 'cap', beard: true, tails: false } },
    ai: { reaction: 0.26, parry: 0.05, block: 0.2, aggr: 0.75, disarm: 0.25, think: 0.3, retreat: 0.05 },
    win: "Le musée de la Marine récupère son sabre, un peu plus rouillé qu'avant. Le Crooked Anchor vous offre une ardoise à vie, par prudence.",
  },
  {
    id: 'poete',
    seal: 'T',
    from: 'Sir Percival Thornbury, poète',
    place: 'Bloomsbury, le 2 juin 1903',
    title: 'Critique d’un critique',
    weapon: 'pistol',
    rounds: 2,
    body: `Monsieur,

Dans le Pall Mall Gazette de ce matin, vous qualifiez mon recueil « Les Ailes de l'Aube » de « bréviaire de la sieste ».

J'ai passé onze ans sur ces vers. Vous avez passé, je le devine, onze minutes sur leur lecture.

Je vous propose une forme de critique plus directe. J'ai beaucoup pratiqué le tir au pigeon d'argile, et je trouve qu'il y a quelque chose de l'alexandrin dans une balle bien placée.`,
    ps: "P.-S. J'écrirai votre éloge funèbre. En vers libres.",
    opponent: { name: 'Sir P. Thornbury', accent: 0x6a2a7a, look: { hat: 'stovepipe', hair: 'long', scarf: true, flower: true } },
    ai: { timing: 0.35, bias: 0.02 }, // méticuleux, compte en alexandrins
    win: "Le recueil posthume de Sir Percival se vend admirablement. Vous en rédigez la préface : « Un bréviaire, en effet. »",
  },
  {
    id: 'chef',
    seal: 'M',
    from: 'Auguste Marmiton, chef des cuisines de l’hôtel Savoy',
    place: 'Strand, le 9 juin 1903',
    title: 'La béchamel',
    weapon: 'sword',
    rounds: 2,
    body: `Monsieur,

Vendredi soir, devant trente-deux couverts et l'ambassadeur de Belgique, vous avez renvoyé ma sole Dugléré en cuisine avec ce commentaire, que le maître d'hôtel m'a répété mot pour mot : « Dites au chef que sa béchamel conviendrait mieux pour coller des affiches. »

J'ai été formé chez Escoffier. J'ai nourri deux têtes couronnées et un pape. Aucun de ces messieurs ne s'est plaint de ma béchamel ; l'un d'eux en a même redemandé, alors qu'il était à jeun pour raisons liturgiques.

Je vous attends lundi à l'aube, derrière les entrepôts frigorifiques. J'aurais volontiers apporté mes couteaux, mais on me dit que l'usage, entre gentlemen, est l'épée. Soit. Je sais découper.`,
    ps: 'P.-S. Ne dînez pas avant. Je déteste le gâchis.',
    opponent: { name: 'A. Marmiton', accent: 0xeee6d2, look: { build: 'stout', hat: 'toque', mustache: 'handlebar' } },
    ai: { reaction: 0.24, parry: 0.12, block: 0.3, aggr: 0.72, disarm: 0.2, think: 0.34, retreat: 0.1 },
    win: 'Le Savoy retire la sole Dugléré de sa carte en signe de deuil. La béchamel, elle, reste — et vous concédez, en privé, qu’elle était excellente.',
  },
  {
    id: 'pasteur',
    seal: 'O',
    from: 'Le révérend Obadiah Thrumble, recteur de St Botolph-without-Aldgate',
    place: 'Le presbytère, le jour de la Saint-Barnabé 1903',
    title: 'L’orgue de St Botolph',
    weapon: 'pistol',
    rounds: 2,
    body: `Mon fils,

Il m'en coûte de prendre la plume, car l'Écriture nous enseigne à tendre l'autre joue. Je l'ai tendue. Vous avez vendu l'orgue.

Pour être exact : vous vous êtes présenté au conseil paroissial comme « expert en restauration d'instruments sacrés », vous avez emporté l'orgue « pour révision », et il accompagne depuis trois semaines les numéros de danse du music-hall de Whitechapel, où je suis allé l'entendre — en civil, et dans un but strictement pastoral.

Le Seigneur pardonne. Moi aussi, d'ailleurs, mais plus tard. Les pistolets ont appartenu à mon grand-père, aumônier dans la Marine, qui ne manquait jamais un mécréant à vingt pas.`,
    ps: 'P.-S. Je prierai pour vous. Avant, de préférence.',
    opponent: { name: 'Rév. Thrumble', accent: 0xeee6d2, look: { hat: 'clerical', collar: true, chops: true } },
    ai: { timing: 0.5, bias: 0.1 }, // compte au rythme des cantiques : trop lentement
    win: 'Le révérend rejoint son grand-père plus tôt que prévu. L’orgue revient à St Botolph avec un penchant pour le cancan que le nouvel organiste ne parvient pas à corriger. Jamais les bancs n’ont été aussi pleins.',
  },
  {
    id: 'frere',
    seal: 'H',
    from: 'L’honorable Reginald Hartley-Vane',
    place: 'Mayfair, le 17 juin 1903',
    title: 'Un télégramme',
    weapon: 'sword',
    rounds: 2,
    body: `Monsieur,

Ma sœur, Miss Constance Hartley-Vane, a reçu mardi un télégramme ainsi rédigé : « FIANÇAILLES ANNULÉES STOP PARS POUR BIARRITZ STOP GARDEZ LA BAGUE STOP ELLE EST FAUSSE STOP ».

Quinze mots — j'ai compté — pour solder six mois de promenades à Hyde Park, deux bals, un pique-nique à Henley et la promesse, faite devant notre mère, de « ne jamais regarder une autre femme ». Vous n'êtes pas allé à Biarritz. On vous a vu hier au Café Royal, regardant une autre femme.

J'ai vingt-trois ans, j'ai été deux fois champion d'escrime à Oxford, et je n'ai encore jamais tué personne. Je vous propose de corriger ce dernier point ensemble.`,
    ps: 'P.-S. Constance a fait expertiser la bague. Elle vous fait dire beaucoup d’autres choses, que je ne saurais écrire.',
    opponent: { name: 'R. Hartley-Vane', accent: 0x2a3a6a, look: { hat: 'top', flower: true } },
    ai: { reaction: 0.19, parry: 0.26, block: 0.42, aggr: 0.5, disarm: 0.35, think: 0.36, retreat: 0.2 },
    win: 'Oxford perd un champion d’escrime. À l’automne, Miss Constance épouse le joaillier qui a expertisé la bague. Elle vous envoie un faire-part. Et la bague.',
  },
  {
    id: 'savant',
    seal: 'E',
    from: 'Professeur Erasmus Plunkett, membre de la Royal Society',
    place: 'Observatoire de Greenwich, le 24 juin 1903',
    title: 'Le Prométhée II',
    weapon: 'pistol',
    rounds: 2,
    body: `Monsieur,

Le 20 courant, à 6 h 14 (heure de Greenwich, naturellement), vous avez emprunté sans autorisation mon aérostat expérimental, le Prométhée II, en expliquant au gardien que vous étiez « l'assistant du professeur, chargé de vérifier la météo depuis le haut ».

On vous a vu survoler Kew Gardens en compagnie de deux danseuses et d'une caisse de champagne, puis lâcher votre lest sur la garden-party de l'archevêque. Le Prométhée II a été retrouvé dans un champ de navets près de Reading. Je note au passage que vous semblez avoir un problème avec les navets.

Je suis un homme de science : je ne crois qu'à la mesure. Je vous propose donc un duel au temps, où seule la précision fait foi. Je compte les secondes depuis l'âge de quatre ans.`,
    ps: 'P.-S. J’ai calculé votre trajectoire probable après impact. Elle est décevante.',
    opponent: { name: 'Pr Plunkett', accent: 0x6a4a20, look: { hat: 'top', goggles: true, chops: true, scarf: true } },
    ai: { timing: 0.22, bias: 0 }, // un métronome
    win: 'La Royal Society publie à titre posthume le dernier mémoire du professeur : « De l’incertitude du compte mental sous l’effet de l’émotion ». Vous y figurez en note de bas de page, comme variable.',
  },
  {
    id: 'maitre',
    seal: 'V',
    from: 'Le comte Anatole de Valmorel, maître d’armes',
    place: 'Hôtel Savoy, Londres, le 30 juin 1903',
    title: 'Pour solde de tout compte',
    weapon: 'sword',
    rounds: 3,
    body: `Monsieur,

Je n'ai personnellement rien contre vous. Je ne vous ai jamais vu. On me dit que vous êtes grand, que vous portez le chapeau de travers et que vous devez de l'argent à la moitié de Londres.

C'est précisément cette moitié de Londres — ou plutôt ce qu'il en reste : les veuves, héritiers et exécuteurs testamentaires d'un colonel, d'un filateur, d'un docker, d'un poète, d'un chef, d'un pasteur, d'un champion d'Oxford et d'un savant, réunis en syndicat — qui m'a engagé, à prix d'or, pour régler la question.

J'ai tué dix-sept hommes en Europe, toujours proprement. Je vous accorde le choix du lieu. Choisissez-en un où l'on vous regrettera.`,
    ps: 'P.-S. Ne prenez pas froid : la rosée tache les redingotes.',
    opponent: { name: 'Cte de Valmorel', accent: 0xc8b070, look: { hat: 'bicorne', cape: true, goatee: true, mustache: 'thin' } },
    ai: { reaction: 0.15, parry: 0.32, block: 0.45, aggr: 0.55, disarm: 0.45, think: 0.32, retreat: 0.25 },
    win: "Le syndicat des créanciers se dissout dans l'heure. Il reste, sur le pré, un chapeau haut-de-forme et une odeur de poudre. Votre courrier, pour la première fois depuis des années, est vide.",
  },
];

export const EPITAPHS = [
  'Ci-gît Edmund Ashford, qui avait raison, mais trop lentement.',
  'Ci-gît Edmund Ashford. Il a enfin payé ses dettes.',
  "Ci-gît Edmund Ashford. Le médecin n'a même pas ouvert sa sacoche.",
  'Ci-gît Edmund Ashford. Son chapeau, lui, a survécu.',
];
