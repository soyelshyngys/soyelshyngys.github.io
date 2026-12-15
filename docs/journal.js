import { projects } from './projects.js'

const bilim = 'Bilim Media Group'
const nu = 'Nazarbayev University'
const capstone = 'https://nur.nu.edu.kz/bitstreams/53f4a0ea-8c71-4790-be82-ee6c6b384b2f/download'

export const headings = [
  [1, bilim],
  [6, nu],
  [11, 'Internships'],
  [15, 'Projects'],
]

export const cv = {
  name: 'Download CV',
  url: './shyngys-baizhan-cv.pdf',
  file: 'Shyngys-Baizhan-CV.pdf',
  line: 21,
}

// Line numbers are physical ruled lines shared by the paper texture and accessible links.
export const history = [
  {
    line: 2,
    label: 'ASR data engineer',
    when: '2026–now',
    where: bilim,
    dates: 'Jun 2026 – present',
    kind: 'speech',
    lines: [
      'I fine-tuned Whisper on 300 hours',
      'of Kazakh speech. On 30 hours of',
      'unseen audio, the word error rate',
      'fell from 35.5% to 6.8%.',
    ],
    more: ['I built the audio pipeline for a corpus', 'of 11,428 hours across 30 domains.'],
    link: 'Qazaq Whisper',
    url: projects.find((p) => p.id === 'whisper').url,
  },
  {
    line: 3,
    label: 'Data & evaluation engineer',
    when: 'Jan–Jun ’26',
    where: bilim,
    dates: 'Jan – Jun 2026',
    kind: 'data',
    lines: [
      'I helped build eight benchmarks for',
      'Kazakh language and culture. They',
      'included 16,907 items for testing',
      'how well models understood Kazakh.',
    ],
    more: ['I also worked on a Kazakh text corpus', 'with over 14 billion tokens.'],
  },
  {
    line: 4,
    label: 'Analytics & tech support',
    when: '2025–2026',
    where: 'Bilim UpSkill',
    dates: 'Aug 2025 – Jan 2026',
    kind: 'data',
    title: 'Data analyst & technical support specialist',
    org: bilim + ' · Bilim UpSkill, Coursera Qazaqstan',
    lines: [
      'I automated reporting for 95',
      'universities in Coursera Qazaqstan,',
      'checking enrolments, completions',
      'and certificates against API data.',
    ],
    more: ['I worked with Coursera to fix sign-in', 'and learner progress issues.'],
  },
  {
    line: 7,
    label: 'RF research assistant',
    when: '2024–2025',
    where: nu,
    dates: 'Sep 2024 – Jan 2025',
    kind: 'rf',
    title: 'Research assistant · Radio frequencies',
    lines: [
      'I trained regression models to predict',
      'four radio-frequency parameters in',
      'the high-frequency measurement lab',
      'at Nazarbayev University.',
    ],
    more: ['I tuned them with Bayesian optimization', 'and compared their prediction errors.'],
  },
  {
    line: 8,
    label: 'ML research assistant',
    when: '2024',
    where: nu,
    dates: 'Jun – Nov 2024',
    kind: 'mri',
    lines: [
      'At DataScience Lab I compared',
      'U-Net models for outlining brain',
      'tumours on MRI scans from the',
      'BraTS 2020 dataset.',
    ],
    more: ['The ResNet-50 encoder gave the best', 'mean intersection over union at 0.64.'],
    link: 'Capstone · university sign-in',
    url: capstone,
  },
  {
    line: 9,
    label: 'B.Eng. in ECE',
    when: '2025',
    where: nu,
    dates: 'Class of 2025',
    kind: 'rf',
    title: 'B.Eng. in electrical and computer engineering',
    lines: [
      'I studied electrical and computer',
      'engineering in Astana. My courses',
      'included machine learning, algorithms,',
      'probability and statistics.',
    ],
    more: ['For my capstone I compared models', 'for brain tumour segmentation.'],
    link: 'Capstone · university sign-in',
    url: capstone,
  },
  {
    line: 12,
    label: 'Ghalam · Software intern',
    when: '2024',
    where: 'Ghalam LLP',
    dates: 'Jun – Jul 2024',
    kind: 'satellite',
    title: 'Software engineering intern',
    note: 'Software engineering',
    lines: [
      'I built a tool to monitor satellite',
      'subsystems. It saved telemetry to a',
      'database and plotted measurements',
      'on Grafana dashboards.',
    ],
    more: ['Plots made it easier to spot changes', 'and unusual readings over time.'],
  },
  {
    line: 13,
    label: 'AFSA · Data analyst',
    when: '2022',
    where: 'AFSA',
    dates: 'Jul – Aug 2022',
    kind: 'data',
    org: 'Astana Financial Services Authority',
    title: 'Data analyst intern',
    note: 'Data analysis',
    lines: [
      'At the Astana Financial Services',
      'Authority, I automated data',
      'transformations across more than',
      '60 tables for Power BI reports.',
    ],
    more: ['The reports tracked profitability, assets,', 'liabilities, capital and liquidity.'],
  },
]
const studies = {
  tumour: {
    kind: 'mri',
    when: 'Vision',
    lines: [
      'How much of a scan do we need',
      'to grade a glioma? I tried full scans,',
      'patches and a tighter crop around',
      'the predicted tumour.',
    ],
    more: ['The crop scored highest on 199 cases.', 'Mean AUROC rose from .627 to .868.'],
  },
  snowfall: {
    kind: 'snow',
    when: 'Forecasting',
    lines: [
      'I used eight winters of reports',
      'to predict whether Astana Airport',
      'would report snow at its next',
      'half-hour observation.',
    ],
    more: ['Average precision was .209 with just', 'the airport and .189 with both stations.'],
  },
  whisper: {
    kind: 'speech',
    when: 'Speech',
    lines: [
      'I fine-tuned Whisper on 300 hours',
      'of Kazakh, including a few tongue',
      'twisters. Then I tested it on a',
      'separate 30 hours of speech.',
    ],
    more: ['Word error rate fell from 35.5%', 'to 6.8% after fine-tuning.'],
  },
  matcher: {
    kind: 'search',
    when: 'Search',
    lines: [
      'Two shops, two listings, one model',
      'number. Is it the same product?',
      'I built a ranker and a separate check',
      'for differences in pack size.',
    ],
    more: ['It ranked 96 of 100 matches first.', 'Keyword search got 88 right.'],
  },
  framebench: {
    kind: 'film',
    when: 'Video',
    lines: [
      'Can I use a prompt to pick the right',
      'video model? I audited 1,148,689',
      'human votes, then tested my router',
      'on 45 validation prompts.',
    ],
    more: ['It switched models three times.', 'Only one switch helped.'],
  },
}

export const entries = [
  ...history,
  ...projects.map((p, i) => ({
    line: 16 + i,
    id: p.id,
    label: p.name,
    where: p.topic,
    dates: 'Project',
    ...studies[p.id],
    url: p.url,
    link: p.source,
  })),
]

export const page = {
  width: 160,
  depth: 225,
  step: 56,
  first: 152,
  convertX: 160 / 1000,
  convertY: 225 / 1400,
}

export const rule = (n) => page.first + page.step * n

export function heightAt(u) {
  return 9.5 * (1 - Math.exp(-u * 17)) + 4.3 * Math.sin(Math.PI * u * 0.99)
}
