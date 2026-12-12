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
    id: 'maitre',
    seal: 'V',
    from: 'Le comte Anatole de Valmorel, maître d’armes',
    place: 'Hôtel Savoy, Londres, le 30 juin 1903',
    title: 'Pour solde de tout compte',
    weapon: 'sword',
    rounds: 3,
    body: `Monsieur,

Je n'ai personnellement rien contre vous. Je ne vous ai jamais vu. On me dit que vous êtes grand, que vous portez le chapeau de travers et que vous devez de l'argent à la moitié de Londres.

C'est précisément cette moitié de Londres — créanciers, maris, associés et poètes réunis en syndicat — qui m'a engagé, à prix d'or, pour régler la question.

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
