/*
 * Language-neutral content: structure, colors, logos, links, order.
 * All the prose lives in the dictionaries (src/i18n/en.ts, fr.ts), keyed by the ids used here.
 */
export type Tool = [name: string, slug: string];

export type StageKey = 'CODE' | 'BUILD' | 'INFRA' | 'DEPLOY' | 'OBSERVE';
export interface Stage {
  id: string;
  k: StageKey;
  c: string;
  /** tool groups, in the order of the dictionary's group labels */
  groups: Tool[][];
  talkUrl?: string;
}

export const STAGES: Stage[] = [
  { id: '01', k: 'CODE', c: '#ff7a3d', groups: [[['Java', 'openjdk'], ['Go', 'go'], ['Rust', 'rust'], ['TypeScript', 'typescript'], ['JavaScript', 'javascript'], ['Python', 'python']], [['Spring Boot', 'springboot'], ['React', 'react'], ['Django', 'django'], ['FastAPI', 'fastapi']]] },
  { id: '02', k: 'BUILD', c: '#f5c518', groups: [[['GitLab CI/CD', 'gitlab'], ['GitHub Actions', 'githubactions'], ['Jenkins', 'jenkins']], [['Docker', 'docker']]] },
  { id: '03', k: 'INFRA', c: '#a78bfa', groups: [[['Terraform', 'terraform'], ['OpenTofu', 'opentofu'], ['Heat', 'openstack']], [['Ansible', 'ansible']]] },
  { id: '04', k: 'DEPLOY', c: '#4f86f0', groups: [[['FluxCD', 'flux'], ['Helm', 'helm'], ['Kustomize', 'kubernetes']], [['Talos', 'kubernetes'], ['k3s', 'k3s'], ['RKE2', 'rancher']], [['Envoy Gateway', 'envoyproxy'], ['Cloudflared', 'cloudflare']]] },
  { id: '05', k: 'OBSERVE', c: '#2bc4b1', groups: [[['Prometheus', 'prometheus'], ['Grafana', 'grafana'], ['Alertmanager', 'prometheus']], [['OpenTelemetry', 'opentelemetry']]], talkUrl: 'https://www.youtube.com/watch?v=-_txtcO375E' },
];

/** Used in INVENTORY project lists for "school projects" (translated at display time). */
export const STUDIES = '@studies';

/** [abbr, name, projects]; the context sentence is in the dictionary (stack.ctx[abbr]) */
export type InvItem = [ab: string, name: string, proj: string[]];
export interface InvCat { name: string; k: string; color: string; items: InvItem[] }

export const INVENTORY: InvCat[] = [
  { name: 'Code', k: 'code', color: '#ff7a3d', items: [
    ['JV', 'Java', ['Agysoft', 'Meowsik']], ['SB', 'Spring Boot', ['Agysoft', 'Meowsik']], ['RE', 'React', ['Agysoft']],
    ['TS', 'TypeScript', []], ['GO', 'Go', ['Paper']], ['RS', 'Rust', []],
    ['PY', 'Python', []], ['FA', 'FastAPI', []], ['DJ', 'Django', []]] },
  { name: 'Build', k: 'build', color: '#f5c518', items: [
    ['DK', 'Docker', ['Questify', 'Meowsik', 'Homelab']], ['GL', 'GitLab CI/CD', ['Meowsik']], ['GH', 'GitHub Actions', ['Questify', 'Homelab']]] },
  { name: 'Infra', k: 'infra', color: '#a78bfa', items: [
    ['TF', 'Terraform', ['Homelab', STUDIES]], ['OT2', 'OpenTofu', ['Homelab']], ['AN', 'Ansible', ['Homelab']]] },
  { name: 'Deploy', k: 'deploy', color: '#4f86f0', items: [
    ['K8', 'Kubernetes', ['Homelab', 'Questify', 'MuViCo']], ['FX', 'FluxCD', ['Questify', 'Meowsik', 'MuViCo', 'Homelab']], ['HM', 'Helm', []],
    ['K3', 'k3s', []], ['EG', 'Envoy Gateway', ['Homelab']], ['CF', 'Cloudflared', ['Homelab']]] },
  { name: 'Observe', k: 'observe', color: '#2bc4b1', items: [
    ['PR', 'Prometheus', ['Agysoft', 'Homelab']], ['GF', 'Grafana', ['Agysoft', 'Homelab']], ['OT', 'OpenTelemetry', ['Questify']]] },
];

export type LabId = 'cluster' | 'gitops' | 'virt' | 'obs';
export const LAB: { id: LabId; color: string }[] = [
  { id: 'cluster', color: '#9b6cf0' },
  { id: 'gitops', color: '#ecebe6' },
  { id: 'virt', color: '#4f86f0' },
  { id: 'obs', color: '#f5c518' },
];

const LOGO: Record<string, string> = { JV: 'openjdk', SB: 'springboot', RE: 'react', TS: 'typescript', GO: 'go', RS: 'rust', PY: 'python', FA: 'fastapi', DJ: 'django', DK: 'docker', GL: 'gitlab', GH: 'githubactions', JK: 'jenkins', TF: 'terraform', OT2: 'opentofu', AN: 'ansible', K8: 'kubernetes', FX: 'flux', HM: 'helm', K3: 'k3s', EG: 'envoyproxy', CF: 'cloudflare', PR: 'prometheus', GF: 'grafana', AM: 'prometheus', OT: 'opentelemetry' };
export const iconUrl = (slug: string, col: string) => 'https://cdn.simpleicons.org/' + slug + '/' + col;
export const logoUrl = (ab: string, col = '0d0e10') => iconUrl(LOGO[ab] || 'docker', col);

export const GH = 'https://github.com/axelfrache';

export type ProjectType = 'oss' | 'personal' | 'school';
/** role and description are in the dictionary (projects.items[name]) */
export interface Project {
  name: string;
  type: ProjectType;
  color: string;
  url: string;
  live?: string;
  liveLabel?: string;
  tags: string[];
}

export const PROJECTS: Project[] = [
  { name: 'Meowsik', type: 'oss', color: '#ff6a2b', url: 'https://github.com/DO-2K24-27/meowsik', tags: ['Microservices', 'Kubernetes', 'FluxCD'] },
  { name: 'Questify', type: 'personal', color: '#9b6cf0', url: 'https://github.com/axelfrache/questify', live: 'https://getquestify.com', liveLabel: 'getquestify.com', tags: ['Microservices', 'OpenTelemetry', 'FluxCD'] },
  { name: 'Paper', type: 'personal', color: '#4f86f0', url: 'https://github.com/axelfrache/paper', live: 'https://paper.getquestify.com', liveLabel: 'paper.getquestify.com', tags: ['Go', 'React', 'Postgres', 'S3'] },
  { name: 'MuViCo', type: 'oss', color: '#2bc4b1', url: 'https://github.com/MuViCo/MuViCo', live: 'https://muvico.live', liveLabel: 'muvico.live', tags: ['Kubernetes', 'FluxCD'] },
  { name: 'db9s', type: 'oss', color: '#8a93a6', url: 'https://github.com/axelfrache/db9s', tags: ['Rust', 'TUI'] },
  { name: 'ratatui-snake', type: 'oss', color: '#5fd068', url: 'https://github.com/axelfrache/ratatui-snake', live: 'https://blog.axelfrache.com/learning-ratatui-by-building-and-publishing-a-snake-in-rust/', liveLabel: 'blog.axelfrache.com', tags: ['Rust', 'Ratatui'] },
  { name: 'SaveSync', type: 'school', color: '#f5c518', url: GH, tags: ['Java', 'Client/Server'] },
];
export const PTYPES: ('all' | ProjectType)[] = ['all', 'oss', 'personal', 'school'];
export const PTECH = ['Kubernetes', 'Microservices', 'Go', 'Rust', 'Java', 'React'];
export const PMAX = 6;

export type TrackKey = 'experience' | 'education';
/** dates and tags here; title, organisation and description in the dictionary (parcours.tracks[key].items[i]) */
export interface TrackItem { from: number; to?: number | 'now'; now?: boolean; tags?: string[] }
export const TRACKS: { key: TrackKey; color: string; items: TrackItem[] }[] = [
  { key: 'experience', color: '#f5c518', items: [
    { from: 2023, to: 'now', now: true, tags: ['Java', 'Spring', 'React', 'CI/CD'] },
    { from: 2023 },
    { from: 2023 },
    { from: 2026, tags: ['OpenTelemetry', 'Kubernetes'] },
  ] },
  { key: 'education', color: '#2bc4b1', items: [
    { from: 2024, to: 2027, now: true },
    { from: 2021, to: 2024 },
    { from: 2018, to: 2021 },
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
