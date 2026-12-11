export const COURSE = {
  slug: "outils-methodologiques-de-recherche-l2",
  title: "Outils méthodologiques de recherche",
  subtitle: "Examen écrit de Licence 2",
  description: "Examen sur 20 points en trois parties : QCM, questions de cours et étude de cas.",
  domain: "sciences-humaines",
  partner: "dicampus",
  instructor: "Équipe DiegoCampus",
  level: "Licence 2",
  hours: 2,
  hue: 205,
  outcomes: ["Formuler une problématique et une hypothèse", "Choisir une méthode de collecte et un échantillonnage", "Interpréter des données et citer une source"],
  skills: ["Méthodologie de recherche", "Enquête", "Échantillonnage"],
};

const SUBJECT = `**Licence 2 · Durée : 2 heures · Total : 20 points · Documents non autorisés · Calculatrice autorisée**

## Partie I : questions à choix multiple (5 points, 0,5 par question)

Une seule réponse est correcte.

1. L'hypothèse est : a) un fait prouvé ; b) une réponse provisoire à vérifier ; c) le titre de l'étude.
2. La variable dépendante est : a) la cause supposée ; b) l'effet mesuré ; c) la population.
3. Pour comprendre des expériences vécues, on privilégie : a) l'entretien ; b) le questionnaire fermé ; c) le recensement.
4. L'opérateur qui élargit une recherche documentaire est : a) ET ; b) SAUF ; c) OU.
5. Un échantillonnage probabiliste est : a) la boule de neige ; b) le stratifié aléatoire ; c) la convenance.
6. Le pré-test sert à : a) essayer l'outil avant la collecte ; b) noter les enquêtés ; c) publier les résultats.
7. La fiabilité désigne : a) la stabilité des résultats ; b) la longueur du questionnaire ; c) le nombre de sources.
8. Dans IMRaD, la lettre D signifie : a) Données ; b) Discussion ; c) Définition.
9. Reformuler une idée d'un auteur sans le citer est : a) permis ; b) une synthèse ; c) un plagiat.
10. La population d'une étude est : a) la partie interrogée ; b) l'ensemble étudié ; c) l'équipe de recherche.

## Partie II : questions de cours (5 points)

1. Distinguez méthodologie, méthode et technique. (1,5 point)
2. Comparez le questionnaire et l'entretien : un avantage et une limite pour chacun. (1 point)
3. Citez trois principes éthiques de la recherche et expliquez brièvement l'un d'eux. (1,5 point)
4. Distinguez la collecte et l'analyse des données, puis donnez un outil pour chacune. (1 point)

## Partie III : étude de cas (10 points)

Un enseignant constate que beaucoup d'étudiants de L2 de sa faculté arrivent souvent en retard ou s'absentent. Il pense que la distance entre le domicile et l'université en est une cause. La faculté compte 400 étudiants de L2.

1. Formulez un sujet délimité et une problématique. (2 points)
2. Formulez une question de recherche, une hypothèse et un objectif. (1,5 point)
3. Identifiez les variables indépendante et dépendante. (1 point)
4. Choisissez une méthode et un échantillonnage pour 80 étudiants. Justifiez. (2 points)
5. Rédigez trois questions pour un questionnaire, dont une avec une échelle de Likert. (1,5 point)
6. Sur les 80 enquêtés, 56 habitent à plus de 5 km. Calculez le pourcentage. Cela prouve-t-il que la distance cause les absences ? Justifiez. (1 point)
7. Rédigez la référence APA du livre fictif *La recherche en pratique*, de Lala Andria, publié en 2020 par les Éditions Campus. (1 point)`;

const [, quiz, theory, caseStudy] = SUBJECT.split(/^## Partie /m);
const caseContext = caseStudy.split("\n\n")[1];
const questions = (text: string) => Array.from(text.matchAll(/^\d+\. (.+)$/gm), ([, question]) => question);
const answerKey = [1, 1, 0, 2, 1, 0, 0, 1, 2, 1];

export const EXAM = {
  title: "Examen final — Outils méthodologiques de recherche (L2)",
  durationMinutes: 120,
  penaltyMinutes: 10,
  maxSwitches: 3,
  questions: questions(quiz).map((line, index) => {
    const [question, ...options] = line.split(/ : a\) | ; [bc]\) |; [bc]\) /);
    return { question, options: options.map((option) => option.replace(/\.$/, "")), answer: answerKey[index] };
  }),
  written: [
    ...questions(theory).map((question) => ({ question, section: "Partie II · Questions de cours" })),
    ...questions(caseStudy).map((question) => ({ question, section: "Partie III · Étude de cas", context: caseContext })),
  ],
};

export function isResearchExam(slug: string, kind: string) {
  return slug === COURSE.slug && kind === "tp";
}
