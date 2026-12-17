import type { DocumentType, FilterModeConfig, FilterModeId } from './types';

export const FILTER_MODES: Record<FilterModeId, FilterModeConfig> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    shortLabel: 'Standard',
    description: 'Équilibre entre mots-clés de l’offre, structure ATS, impact chiffré et lisibilité.',
    weights: { offer: 40, structure: 25, impact: 20, readability: 15 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 4,
    minWordCount: 220,
    maxWordCount: 950,
    penalizePassive: true,
  },
  strict: {
    id: 'strict',
    name: 'Strict (Grand groupe)',
    shortLabel: 'Strict',
    description: 'Filtre dur : correspondance exacte exigée, pénalité forte sur sections ou mots-clés absents.',
    weights: { offer: 55, structure: 25, impact: 15, readability: 5 },
    matchSynonyms: false,
    strictSections: true,
    minMetricsTarget: 6,
    minWordCount: 300,
    maxWordCount: 850,
    penalizePassive: true,
  },
  recruiter: {
    id: 'recruiter',
    name: 'Recruteur (6 secondes)',
    shortLabel: 'Recruteur',
    description: 'Privilégie les résultats chiffrés, les verbes d’action, la concision et la clarté visuelle.',
    weights: { offer: 25, structure: 20, impact: 35, readability: 20 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 6,
    minWordCount: 200,
    maxWordCount: 700,
    penalizePassive: true,
  },
  keywords: {
    id: 'keywords',
    name: 'Mots-clés purs',
    shortLabel: 'Mots-clés',
    description: 'Simule un robot basique centré sur la couverture lexicale exacte de l’offre.',
    weights: { offer: 80, structure: 10, impact: 5, readability: 5 },
    matchSynonyms: false,
    strictSections: false,
    minMetricsTarget: 2,
    minWordCount: 150,
    maxWordCount: 1200,
    penalizePassive: false,
  },
  custom: {
    id: 'custom',
    name: 'Personnalisé',
    shortLabel: 'Custom',
    description: 'Règle tes propres pondérations et options de filtrage en temps réel.',
    weights: { offer: 40, structure: 25, impact: 20, readability: 15 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 4,
    minWordCount: 220,
    maxWordCount: 950,
    penalizePassive: true,
  },
};

export const SAMPLE_CV = `CAMILLE LAURENT
Développeuse Full-Stack TypeScript & React
Paris, France | camille.laurent@email.fr | 06 42 18 90 34 | linkedin.com/in/camille-laurent | github.com/claurent

PROFIL
Développeuse Full-Stack avec 4 ans d'expérience sur des applications SaaS B2B en TypeScript, React et Node.js. Habituée aux environnements Agile, aux architectures API REST et à l'optimisation des performances front-end.

EXPÉRIENCES PROFESSIONNELLES

Développeuse Full-Stack — Atelier Nord (Paris) | 2023 – Présent
- Conçu et déployé une nouvelle interface de facturation React / TypeScript utilisée par 18 000 clients actifs.
- Réduit le temps de chargement initial de 42% grâce au découpage de bundle et à la mise en cache API.
- Mis en place une pipeline CI/CD sur GitHub Actions avec tests automatisés Playwright et Vitest (couverture 82%).
- Collaboré avec 2 designers produit et 4 développeurs en sprints Scrum de 2 semaines.

Développeuse Front-End — Studio Kora (Lyon) | 2021 – 2023
- Développé un design system interne de 35 composants accessibles (WCAG AA) partagé sur 3 produits web.
- Migré une base de code JavaScript vers TypeScript, réduisant les bugs en production de 28%.
- Responsable de la maintenance des intégrations API REST et PostgreSQL.

FORMATION
Master Informatique & Génie Logiciel — Université Lyon 1 | 2019 – 2021
Licence Informatique — Université Lyon 1 | 2016 – 2019

COMPÉTENCES TECHNIQUES
Langages : TypeScript, JavaScript (ES2023), HTML5, CSS3, SQL
Front-End : React, Next.js, Tailwind CSS, Vite, Accessibilité WCAG
Back-End & Données : Node.js, Express, PostgreSQL, REST API
Qualité & DevOps : Git, GitHub Actions, CI/CD, Playwright, Vitest, Docker

LANGUES
Français : Natif
Anglais : Courant (C1, environnement technique quotidien)`;

export const COVER_LETTER_MODES: Record<FilterModeId, FilterModeConfig> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    shortLabel: 'Standard',
    description: 'Équilibre entre mots-clés clés de l’offre, structure de lettre, personnalisation et concision.',
    weights: { offer: 30, structure: 25, impact: 25, readability: 20 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 2,
    minWordCount: 150,
    maxWordCount: 400,
    penalizePassive: true,
  },
  strict: {
    id: 'strict',
    name: 'Strict (Grand groupe)',
    shortLabel: 'Strict',
    description: 'Exige objet, salutation personnalisée, mots-clés exacts et zéro formule bateau.',
    weights: { offer: 45, structure: 30, impact: 15, readability: 10 },
    matchSynonyms: false,
    strictSections: true,
    minMetricsTarget: 3,
    minWordCount: 180,
    maxWordCount: 380,
    penalizePassive: true,
  },
  recruiter: {
    id: 'recruiter',
    name: 'Recruteur (30 secondes)',
    shortLabel: 'Recruteur',
    description: 'Privilégie l’impact chiffré, l’équilibre entre vos besoins et mon parcours, et un ton direct.',
    weights: { offer: 20, structure: 20, impact: 35, readability: 25 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 2,
    minWordCount: 140,
    maxWordCount: 320,
    penalizePassive: true,
  },
  keywords: {
    id: 'keywords',
    name: 'Mots-clés purs',
    shortLabel: 'Mots-clés',
    description: 'Centre le score sur la présence des mots-clés essentiels de l’offre dans la lettre.',
    weights: { offer: 75, structure: 10, impact: 10, readability: 5 },
    matchSynonyms: false,
    strictSections: false,
    minMetricsTarget: 1,
    minWordCount: 120,
    maxWordCount: 480,
    penalizePassive: false,
  },
  custom: {
    id: 'custom',
    name: 'Personnalisé',
    shortLabel: 'Custom',
    description: 'Règle tes propres pondérations et options de filtrage en temps réel.',
    weights: { offer: 30, structure: 25, impact: 25, readability: 20 },
    matchSynonyms: true,
    strictSections: false,
    minMetricsTarget: 2,
    minWordCount: 150,
    maxWordCount: 400,
    penalizePassive: true,
  },
};

export function getFilterModes(documentType: DocumentType): Record<FilterModeId, FilterModeConfig> {
  return documentType === 'cover_letter' ? COVER_LETTER_MODES : FILTER_MODES;
}

export const SAMPLE_COVER_LETTER = `Camille Laurent
Paris, France | camille.laurent@email.fr | 06 42 18 90 34 | linkedin.com/in/camille-laurent

Paris, le 15 décembre 2026

Objet : Candidature au poste de Développeuse Full-Stack Senior (TypeScript / React / Node.js)

Bonjour Madame Martin,

Votre plateforme SaaS B2B accompagne déjà plus de 30 000 utilisateurs, et le renforcement de votre équipe Produit autour de la performance front-end et de la qualité logicielle répond directement aux défis sur lesquels j’interviens depuis 4 ans.

Chez Atelier Nord, j’ai conçu et déployé une interface de facturation en React et TypeScript utilisée par 18 000 clients actifs. En optimisant le découpage de bundle et le cache des API REST, j’ai réduit le temps de chargement initial de 42%. J’ai également structuré la pipeline CI/CD sur GitHub Actions avec Playwright et Vitest pour atteindre 82% de couverture de tests.

Auparavant, chez Studio Kora, j’ai développé un design system de 35 composants accessibles (WCAG AA) et migré une base JavaScript vers TypeScript, ce qui a diminué les bugs en production de 28%. Habituée à PostgreSQL, Docker et aux rituels Agile Scrum, je souhaite mettre cette double culture produit et technique au service de vos prochains chantiers, notamment autour de Next.js et Node.js.

Je serais ravie d’échanger avec vous lors d’un entretien pour discuter de vos priorités techniques et de la manière dont je peux contribuer à votre équipe.

Bien cordialement,
Camille Laurent`;

export const SAMPLE_OFFER = `Développeur / Développeuse Full-Stack Senior (TypeScript / React / Node.js)
Paris (Hybride) — CDI

Votre mission :
Au sein de notre équipe Produit (10 personnes), vous concevez et faites évoluer notre plateforme SaaS B2B utilisée par plus de 30 000 utilisateurs.

Responsabilités :
- Concevoir et développer des fonctionnalités front-end performantes en React, TypeScript et Next.js.
- Développer des API REST et GraphQL robustes en Node.js avec PostgreSQL et Redis.
- Améliorer la qualité logicielle via les tests automatisés (Playwright, Jest ou Vitest) et la CI/CD (GitHub Actions).
- Déployer et monitorer les services dans Docker et Kubernetes sur AWS.
- Participer aux revues de code, à l'architecture technique et aux rituels Agile / Scrum.

Profil recherché :
- 3 à 6 ans d'expérience en développement Full-Stack TypeScript / React / Node.js.
- Solide maîtrise de PostgreSQL, Docker, Git et des bonnes pratiques d'accessibilité web (WCAG).
- Sensibilité à la performance web, aux tests automatisés et à la sécurité.
- Anglais professionnel indispensable.`;
