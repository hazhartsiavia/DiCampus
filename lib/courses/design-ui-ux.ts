export const COURSE = {
  slug: "principes-design-ui-ux",
  title: "Principes de design d’interface et d’expérience utilisateur",
  subtitle: "Concevoir des produits utiles et des interfaces claires.",
  description:
    "Deux supports de cours couvrent les fondamentaux de l’expérience utilisateur (UX) et le design d’interface (UI). Chaque support propose des chapitres, des exercices, des quiz corrigés et un projet de synthèse.",
  domain: "sciences",
  partner: "dicampus",
  instructor: "Équipe DiegoCampus",
  level: "Licence 1",
  hours: 2,
  hue: 255,
  outcomes: [
    "Appliquer les fondamentaux de l’expérience utilisateur à un produit numérique",
    "Composer une interface avec une mise en page, des couleurs et une typographie cohérentes",
    "Mettre en pratique les principes UI et UX dans les projets des supports",
  ],
  skills: ["UX design", "UI design", "Design systems", "Typographie"],
};

const modules = [
  {
    title: "Les fondamentaux de l’UX design",
    summary: "14 chapitres, des exercices, 3 quiz corrigés et un projet de synthèse.",
    file: "UX-Design.pdf",
  },
  {
    title: "UI design",
    summary: "12 chapitres sur les design systems, la mise en page, la couleur, la typographie et la finition des interfaces.",
    file: "UI.pdf",
  },
];

export function buildModules() {
  return modules.map(({ title, summary, file }) => ({
    title,
    summary,
    items: [{ kind: "reading", title, minutes: 60, content: file }],
  }));
}

export function getSupportUrl(slug: string, content: string) {
  const support = slug === COURSE.slug && modules.find(({ file }) => file === content);
  return support ? `/supports/${COURSE.slug}/${support.file}` : null;
}
