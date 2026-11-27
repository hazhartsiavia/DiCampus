import type { QuizQuestion } from "../db";
import modules from "./design-ui-ux.json";

export const COURSE = {
  slug: "principes-design-ui-ux",
  title: "Principes de design d’interface et d’expérience utilisateur",
  subtitle: "Concevoir des produits utiles et des interfaces claires.",
  description:
    "Ce cours de Master aborde la recherche utilisateur, le prototypage et les tests, puis la conception visuelle et la livraison d’interfaces. Les lectures sont accompagnées de travaux pratiques, de cinq quiz corrigés et de deux projets de synthèse. Un examen final évalue l’application des principes à des situations de conception.",
  domain: "sciences",
  partner: "dicampus",
  instructor: "Équipe DiegoCampus",
  level: "Master",
  hours: 30,
  hue: 255,
  outcomes: [
    "Appliquer les fondamentaux de l’expérience utilisateur à un produit numérique",
    "Composer une interface avec une mise en page, des couleurs et une typographie cohérentes",
    "Mettre en pratique les principes UI et UX dans les projets des supports",
  ],
  skills: ["UX design", "UI design", "Design systems", "Typographie"],
};

const summaries = [
  "Expérience utilisateur, interface, utilisabilité et éthique.",
  "Conception centrée utilisateur, simplicité, usages mobiles, personas et affordances.",
  "Design thinking, recherche, prototypage et tests utilisateurs.",
  "Design systems, Atomic Design, Material Design, responsive et direction visuelle.",
  "Mise en page, patterns, couleur, typographie, détails et livraison des maquettes.",
];

const supports = ["UX-Design.pdf", "UI.pdf"];

export function buildModules() {
  return modules.map(({ title, file, intro, chapters, resources, exercises, quiz, project }, index) => ({
    title,
    summary: summaries[index],
    support: file,
    items: [
      ...(file ? [{ kind: "reading", title: "Support PDF original", minutes: 5, content: file }] : []),
      ...(intro ? [{ kind: "reading", title: "Introduction", minutes: 10, content: intro }] : []),
      ...chapters.map((chapter) => ({ kind: "reading", minutes: 15, ...chapter })),
      ...(resources ? [{ kind: "reading", title: "Ressources et annexes", minutes: 15, content: resources }] : []),
      { kind: "quiz", title: "Quiz d’entraînement", minutes: 10, content: JSON.stringify(quiz) },
      { kind: "tp", title: "Travaux pratiques du module", minutes: 90, content: exercises },
      ...(project ? [{ kind: "tp", title: "Projet de synthèse", minutes: 180, content: project }] : []),
    ],
  }));
}

export function getSupportUrl(slug: string, content: string) {
  return slug === COURSE.slug && supports.includes(content) ? `/supports/${COURSE.slug}/${content}` : null;
}

export const EXAM = {
  title: "Examen final — Principes de design d’interface et d’expérience utilisateur",
  durationMinutes: 45,
  penaltyMinutes: 10,
  maxSwitches: 3,
  questions: [
    {
      question: "Les étudiants trouvent l’application de réservation agréable. Beaucoup abandonnent cependant avant de recevoir la confirmation. Quelle démarche permet le mieux d’identifier la cause ?",
      options: ["Changer la direction visuelle", "Comparer les couleurs des concurrents", "Repérer les abandons dans les données et observer des réservations complètes en test", "Ajouter une animation à chaque étape"],
      answer: 2,
    },
    {
      question: "Pour la même tâche, la version B obtient autant de réussites que A, demande moins de temps et reçoit les mêmes évaluations. Quelle dimension s’améliore ?",
      options: ["L’efficience", "L’efficacité", "La satisfaction", "La désirabilité"],
      answer: 0,
    },
    {
      question: "Une inscription se fait en un clic, mais la résiliation requiert une succession d’écrans aux libellés ambigus. Quelle correction agit le plus directement sur le problème ?",
      options: ["Moderniser les icônes", "Ajouter une offre de rétention obligatoire", "Déplacer le lien dans l’aide", "Rendre la résiliation aussi facile à trouver et à effectuer que l’inscription"],
      answer: 3,
    },
    {
      question: "Une équipe invente un persona avant de rencontrer des utilisateurs. Comment doit-elle s’en servir ?",
      options: ["Comme résultat représentatif de l’étude", "Comme hypothèse à valider auprès des utilisateurs", "Comme profil imposé à tous les participants", "Comme preuve que le produit répond au besoin"],
      answer: 1,
    },
    {
      question: "Quel énoncé convient le mieux pour tester un formulaire de demande de bourse ?",
      options: ["Allez dans Services, cliquez sur Bourses, puis validez", "Les boutons sont-ils assez visibles ?", "Vous voulez savoir si vous pouvez demander une bourse. Montrez comment vous vous y prendriez", "Avez-vous remarqué que le formulaire est plus simple ?"],
      answer: 2,
    },
    {
      question: "Des étudiants tapent sur un texte souligné qui ne déclenche aucune action. Quel problème l’observation met-elle en évidence ?",
      options: ["Une affordance trompeuse", "Un manque d’élévation Material Design", "Une absence de point de rupture", "Une variation excessive de la taille du texte"],
      answer: 0,
    },
    {
      question: "Un prototype papier révèle que plusieurs participants prennent un mauvais chemin avant même de voir les écrans détaillés. Quelle décision permet de vérifier la correction au moindre coût ?",
      options: ["Développer l’interface finale", "Figer le parcours et tester seulement les couleurs", "Augmenter le nombre d’écrans du prototype", "Modifier le parcours à basse fidélité et le tester de nouveau"],
      answer: 3,
    },
    {
      question: "Un design system doit permettre de modifier la couleur d’action dans toutes les variantes sans retoucher chaque composant. Quelle solution répond au besoin ?",
      options: ["Enregistrer toutes les variantes en images", "Référencer un token de couleur sémantique dans les composants", "Créer une palette indépendante par écran", "Remplacer les composants par des styles locaux"],
      answer: 1,
    },
    {
      question: "Dans une décomposition Atomic Design, comment classer un champ, un bouton et un libellé assemblés pour former une barre de recherche réutilisable ?",
      options: ["Page", "Template", "Molécule", "Atome"],
      answer: 2,
    },
    {
      question: "Un tableau devient illisible avant le point de rupture prévu pour la tablette. Que faut-il ajuster en priorité ?",
      options: ["Le point de rupture au moment où le contenu cesse de tenir", "La taille du texte jusqu’à ce qu’il tienne", "La liste des marques de tablettes prises en charge", "La densité de pixels annoncée"],
      answer: 0,
    },
    {
      question: "Un champ invalide utilise uniquement une bordure rouge. Quelle modification rend l’erreur compréhensible et actionnable ?",
      options: ["Assombrir le rouge", "Ajouter une animation", "Présenter un message clair près du champ et conserver un indice visuel complémentaire", "Déplacer tous les messages dans les paramètres"],
      answer: 2,
    },
    {
      question: "Une police très fine sur fond clair rend le texte courant difficile à lire. Quelle vérification est prioritaire avant livraison ?",
      options: ["Le taux d’occupation de la grille", "Le contraste du texte et sa lisibilité à sa taille réelle", "Le format de l’icône d’application", "Le nombre d’états vides"],
      answer: 1,
    },
    {
      question: "Une action récurrente de retour fonctionne avec un geste inédit que les participants ne découvrent pas. Quel choix est le mieux étayé par le test ?",
      options: ["Remplacer le geste par un autre geste inédit", "Rendre l’animation du geste plus longue", "Former chaque utilisateur à l’avance", "Adopter une commande visible conforme aux conventions de la plateforme"],
      answer: 3,
    },
    {
      question: "Sur une interface navigable au clavier, quel état indique où se trouve l’utilisateur avant d’activer un élément ?",
      options: ["Focus", "Survol", "Chargement", "Désactivé"],
      answer: 0,
    },
    {
      question: "L’équipe de développement ne sait pas quoi afficher si la recherche échoue ou si aucun résultat ne remonte. Que doit préciser la livraison ?",
      options: ["Uniquement les couleurs finales", "Les états chargement, vide et erreur, avec leurs comportements et messages", "La direction visuelle sous forme de mots-clés seulement", "Un export PNG de l’écran de résultats rempli"],
      answer: 1,
    },
  ] satisfies QuizQuestion[],
};
