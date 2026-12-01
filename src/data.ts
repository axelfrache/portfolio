export type Tool = [name: string, slug: string];
export type Proof = [name: string, comment: string];

export interface Stage {
  id: string;
  k: string;
  c: string;
  t: string;
  d: string;
  groups: [label: string, tools: Tool[]][];
  proofs: Proof[];
  talk?: { ev: string; t: string; url: string };
}

export const STAGES: Stage[] = [
  { id: '01', k: 'CODE', c: '#ff7a3d', t: 'Développer', d: "Du back au front, souvent en microservices : Java / Spring Boot et React en alternance, Go, Rust et Python sur mes projets.", groups: [['Langages', [['Java', 'openjdk'], ['Go', 'go'], ['Rust', 'rust'], ['TypeScript', 'typescript'], ['JavaScript', 'javascript'], ['Python', 'python']]], ['Frameworks', [['Spring Boot', 'springboot'], ['React', 'react'], ['Django', 'django'], ['FastAPI', 'fastapi']]]],
    proofs: [['Meowsik', "Équivalent de Spotify en microservices, projet fil rouge à 15 que j'ai en partie encadré."], ['Questify', 'To-do list gamifiée, application perso en microservices.'], ['Paper', 'Prise de notes avec diagrammes isométriques et flat.']] },
  { id: '02', k: 'BUILD', c: '#f5c518', t: 'Intégrer et publier', d: "Chaque projet a sa CI : tests, images Docker et versionnage sémantique automatique (semver, latest) qui alimente directement le flux GitOps.", groups: [['CI/CD', [['GitLab CI/CD', 'gitlab'], ['GitHub Actions', 'githubactions'], ['Jenkins', 'jenkins']]], ['Conteneurs', [['Docker', 'docker']]]],
    proofs: [['Questify', 'Une image par microservice, taguée à chaque release.'], ['Meowsik', "Pipelines CI partagés par toute l'équipe."], ['Homelab', 'Les releases déclenchent le déploiement GitOps.']] },
  { id: '03', k: 'INFRA', c: '#a78bfa', t: 'Provisionner', d: "Une infrastructure décrite en code, versionnée et rejouable, pratiquée en cours comme sur mon homelab.", groups: [['Infra as code', [['Terraform', 'terraform'], ['OpenTofu', 'opentofu'], ['Heat', 'openstack']]], ['Configuration', [['Ansible', 'ansible']]]],
    proofs: [['Homelab Firelink', 'Proxmox et cluster de 5 nœuds reconstructibles depuis le code.'], ["Projets d'études", 'Stacks cloud provisionnées avec Terraform et Heat.']] },
  { id: '04', k: 'DEPLOY', c: '#4f86f0', t: 'Livrer en GitOps', d: "Git comme source de vérité : FluxCD réconcilie les clusters Kubernetes, sur plusieurs distributions, avec une exposition réseau propre.", groups: [['GitOps', [['FluxCD', 'flux'], ['Helm', 'helm'], ['Kustomize', 'kubernetes']]], ['Kubernetes', [['Talos', 'kubernetes'], ['k3s', 'k3s'], ['RKE2', 'rancher']]], ['Réseau', [['Envoy Gateway', 'envoyproxy'], ['Cloudflared', 'cloudflare']]]],
    proofs: [['Questify', 'Microservices déployés en GitOps avec FluxCD.'], ['Meowsik', 'Déploiement continu de la plateforme.'], ['MuViCo', 'Projet réalisé en Finlande pendant ma mobilité internationale.'], ['Homelab', "Envoy Gateway pour le routage, Cloudflared pour l'exposition."]] },
  { id: '05', k: 'OBSERVE', c: '#2bc4b1', t: 'Observer', d: "Métriques, traces et alertes au quotidien. J'ai mis en place le monitoring chez Agysoft et instrumenté Questify avec OpenTelemetry.", groups: [['Monitoring', [['Prometheus', 'prometheus'], ['Grafana', 'grafana'], ['Alertmanager', 'prometheus']]], ['Traces', [['OpenTelemetry', 'opentelemetry']]]],
    proofs: [['Agysoft', 'Mise en place du monitoring en entreprise.'], ['Homelab', 'Prometheus, Grafana et Alertmanager sur tout le cluster.'], ['Questify', 'Traces distribuées OpenTelemetry entre microservices.']],
    talk: { ev: 'Talk · Polycloud 2026', t: 'OpenTelemetry dans une architecture microservices', url: 'https://www.youtube.com/watch?v=-_txtcO375E' } },
];

/** [abbr, name, context, projects] */
export type InvItem = [ab: string, name: string, ctx: string, proj: string[]];
export interface InvCat { name: string; k: string; color: string; items: InvItem[] }

export const INVENTORY: InvCat[] = [
  { name: 'Code', k: 'code', color: '#ff7a3d', items: [
    ['JV', 'Java', "Mon langage principal en alternance.", ['Agysoft', 'Meowsik']], ['SB', 'Spring Boot', "Back-ends REST et microservices.", ['Agysoft', 'Meowsik']], ['RE', 'React', "Les interfaces de mes applications.", ['Agysoft']],
    ['TS', 'TypeScript', "Le typage côté front.", []], ['GO', 'Go', "Architecture hexagonale sur Paper.", ['Paper']], ['RS', 'Rust', "Outils en ligne de commande.", []],
    ['PY', 'Python', "Scripts, APIs et projets d'études.", []], ['FA', 'FastAPI', "APIs Python légères.", []], ['DJ', 'Django', "Applications web Python.", []]] },
  { name: 'Build', k: 'build', color: '#f5c518', items: [
    ['DK', 'Docker', "Chaque service est conteneurisé, images multi-plateforme.", ['Questify', 'Meowsik', 'Homelab']], ['GL', 'GitLab CI/CD', "Tests, build et publication d'images à chaque release.", ['Meowsik']], ['GH', 'GitHub Actions', "CI de mes projets perso avec versionnage sémantique (semver, latest).", ['Questify', 'Homelab']]] },
  { name: 'Infra', k: 'infra', color: '#a78bfa', items: [
    ['TF', 'Terraform', "Infrastructure décrite en code, versionnée et rejouable.", ['Homelab', 'Études']], ['OT2', 'OpenTofu', "L'alternative open source à Terraform, sur mon homelab.", ['Homelab']], ['AN', 'Ansible', "Configuration des machines et des nœuds.", ['Homelab']]] },
  { name: 'Deploy', k: 'deploy', color: '#4f86f0', items: [
    ['K8', 'Kubernetes', "Talos, k3s et RKE2 selon les projets.", ['Homelab', 'Questify', 'MuViCo']], ['FX', 'FluxCD', "GitOps : le dépôt Git est la source de vérité du cluster.", ['Questify', 'Meowsik', 'MuViCo', 'Homelab']], ['HM', 'Helm', "Packaging et déploiement des applications.", []],
    ['K3', 'k3s', "Distribution Kubernetes légère.", []], ['EG', 'Envoy Gateway', "Routage et redirection du trafic du homelab.", ['Homelab']], ['CF', 'Cloudflared', "Exposition réseau du homelab via tunnel.", ['Homelab']]] },
  { name: 'Observe', k: 'observe', color: '#2bc4b1', items: [
    ['PR', 'Prometheus', "Collecte des métriques, avec Alertmanager pour les alertes.", ['Agysoft', 'Homelab']], ['GF', 'Grafana', "Dashboards au quotidien.", ['Agysoft', 'Homelab']], ['OT', 'OpenTelemetry', "Traces distribuées entre microservices, présentées à Polycloud 2026.", ['Questify']]] },
];

export type LabId = 'cluster' | 'gitops' | 'virt' | 'obs';
export const LAB: { id: LabId; color: string; t: string; d: string }[] = [
  { id: 'cluster', color: '#9b6cf0', t: 'Cluster Kubernetes, 5 nœuds', d: "Le cluster « firelink », de firelink-01 à firelink-05, au centre de tout." },
  { id: 'gitops', color: '#ecebe6', t: 'GitOps', d: "Un dépôt dédié que le cluster vient tirer : la config est versionnée, les déploiements automatisés." },
  { id: 'virt', color: '#4f86f0', t: 'Virtualisation', d: "Proxmox héberge un NAS et une VM de dev qui me sert de bac à sable." },
  { id: 'obs', color: '#f5c518', t: 'Observabilité', d: "Prometheus collecte la télémétrie du cluster, Grafana la met en dashboards." },
];

const LOGO: Record<string, string> = { JV: 'openjdk', SB: 'springboot', RE: 'react', TS: 'typescript', GO: 'go', RS: 'rust', PY: 'python', FA: 'fastapi', DJ: 'django', DK: 'docker', GL: 'gitlab', GH: 'githubactions', JK: 'jenkins', TF: 'terraform', OT2: 'opentofu', AN: 'ansible', K8: 'kubernetes', FX: 'flux', HM: 'helm', K3: 'k3s', EG: 'envoyproxy', CF: 'cloudflare', PR: 'prometheus', GF: 'grafana', AM: 'prometheus', OT: 'opentelemetry' };
export const iconUrl = (slug: string, col: string) => 'https://cdn.simpleicons.org/' + slug + '/' + col;
export const logoUrl = (ab: string, col = '0d0e10') => iconUrl(LOGO[ab] || 'docker', col);

export const GH = 'https://github.com/axelfrache';

export interface Project {
  name: string;
  role: string;
  type: string;
  color: string;
  url: string;
  live?: string;
  liveLabel?: string;
  desc: string;
  tags: string[];
}

export const PROJECTS: Project[] = [
  { name: 'Meowsik', role: 'lead · équipe de 15', type: 'Open source', color: '#ff6a2b', url: GH, desc: "Équivalent de Spotify en microservices, réalisé à 15 et en partie encadré par moi, déployé en GitOps sur Kubernetes.", tags: ['Microservices', 'Kubernetes', 'FluxCD'] },
  { name: 'Questify', role: 'auteur', type: 'Perso', color: '#9b6cf0', url: 'https://github.com/axelfrache/questify', live: 'https://getquestify.com', liveLabel: 'getquestify.com', desc: "To-do list gamifiée en microservices : les tâches deviennent des quêtes, avec XP, niveaux et succès. Instrumentée avec OpenTelemetry.", tags: ['Microservices', 'OpenTelemetry', 'FluxCD'] },
  { name: 'Paper', role: 'auteur', type: 'Perso', color: '#4f86f0', url: 'https://github.com/axelfrache/paper', live: 'https://paper.getquestify.com', liveLabel: 'paper.getquestify.com', desc: "Prise de notes assistée par IA : éditeur markdown fait main, diagrammes isométriques et flat, backend Go hexagonal.", tags: ['Go', 'React', 'Postgres', 'S3'] },
  { name: 'MuViCo', role: 'Finlande', type: 'Open source', color: '#2bc4b1', url: GH, live: 'https://muvico.live', liveLabel: 'muvico.live', desc: "Projet réalisé en Finlande pendant ma mobilité internationale, livré en GitOps sur Kubernetes.", tags: ['Kubernetes', 'FluxCD'] },
  { name: 'db9s', role: 'contributeur', type: 'Open source', color: '#8a93a6', url: 'https://github.com/axelfrache/db9s', desc: "TUI façon k9s pour parcourir, requêter et éditer bases de données et files de messages.", tags: ['Rust', 'TUI'] },
  { name: 'ratatui-snake', role: 'auteur', type: 'Open source', color: '#5fd068', url: 'https://blog.axelfrache.com/learning-ratatui-by-building-and-publishing-a-snake-in-rust/', desc: "Un Snake en terminal pour apprendre Ratatui, publié comme crate : cargo install ratatui-snake.", tags: ['Rust', 'Ratatui'] },
  { name: 'SaveSync', role: 'projet école', type: 'École', color: '#f5c518', url: GH, desc: "Sauvegarde et gestion de données à distance, en deux briques : un client et un serveur Java.", tags: ['Java', 'Client/Serveur'] },
];
export const PTYPES = ['Tous', 'Open source', 'Perso', 'École'];
export const PTECH = ['Kubernetes', 'Microservices', 'Go', 'Rust', 'Java', 'React'];
export const PMAX = 6;

export interface TrackItem { date: string; now?: boolean; t: string; org: string; d: string; tags?: string[] }
export const TRACKS: { name: string; color: string; items: TrackItem[] }[] = [
  { name: 'expérience', color: '#f5c518', items: [
    { date: '2023 - aujourd’hui', now: true, t: 'Apprenti ingénieur DevOps', org: 'MARCO par Agysoft · Montpellier', d: "Backend, automatisation des déploiements et amélioration des pratiques d'exploitation.", tags: ['Java', 'Spring', 'React', 'CI/CD'] },
    { date: '2023', t: 'Assistant développeur', org: 'MARCO par Agysoft', d: "Développement de fonctionnalités sur le produit, aux côtés de l'équipe." },
    { date: '2023', t: 'Stagiaire développement web', org: 'MARCO par Agysoft', d: "Premier pied dans l'équipe, sur la partie web." },
    { date: '2026', t: 'Speaker à Polycloud', org: 'Polytech Montpellier', d: "Retour d'expérience OpenTelemetry et observabilité, sur Questify déployé dans mon homelab Kubernetes.", tags: ['OpenTelemetry', 'Kubernetes'] },
  ] },
  { name: 'formation', color: '#2bc4b1', items: [
    { date: '2024 - 2027', now: true, t: "Diplôme d'ingénieur, Développement et Exploitation (DO)", org: 'Polytech Montpellier', d: "Cycle ingénieur en alternance : génie logiciel, cloud, DevOps, réseaux et sécurité." },
    { date: '2021 - 2024', t: 'BUT Informatique', org: 'IUT Montpellier-Sète', d: "" },
    { date: '2018 - 2021', t: 'Bac STI2D, spécialité SIN', org: 'Lycée Dhuoda', d: "" },
  ] },
];

export const MARQUEE = ['Docker', 'Kubernetes', 'Terraform', 'OpenTofu', 'Helm', 'GitLab CI', 'Prometheus', 'Grafana', 'OpenTelemetry', 'Java', 'Spring Boot', 'React', 'Go', 'Rust'];

export const TRUCK = [
  'BBBBBBBBBBB.......',
  'BbBbBbBbBbB..OOOO.',
  'BbBbBbBbBbB.OOWWWO',
  'BbBbBbBbBbB.OOWWWO',
  'BBBBBBBBBBB.OOOOOO',
  'KKKKKKKKKKKKOOOOOO',
  'KKKKKKKKKKKKKKKKKK',
  '..KKK.......KKK...',
  '..KGK.......KGK...',
  '..KKK.......KKK...',
];
export const TPAL: Record<string, string> = { B: '#4f86f0', b: '#7fa8f5', O: '#ff6a2b', W: '#bfe6ff', K: '#2a2c31', G: '#9a958c' };

export const LIGHT = { bg: '#f3efe6', fg: '#1d1b18', muted: '#5f5a52', faint: '#8a857b', sub: '#3d3932', card: '#ffffff', card2: '#f7f4ee', sc1: '#fbf8f2', sc2: '#e6dfd1', ln: '29,27,24', ov: '255,255,255', nav: 'rgba(255,255,255,.82)', acc: '#a87800', dot: '#1d1b18', label: 'dark' };
export const DARK = { bg: '#0d0e10', fg: '#ecebe6', muted: '#a3a29c', faint: '#6f6e69', sub: '#c9c8c2', card: '#141518', card2: '#111215', sc1: '#191b1f', sc2: '#0f1013', ln: '255,255,255', ov: '13,14,16', nav: 'rgba(22,23,26,.78)', acc: '#f5c518', dot: '#f5c518', label: 'light' };
export type Theme = typeof DARK;
