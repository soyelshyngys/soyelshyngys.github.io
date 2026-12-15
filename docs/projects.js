const gh = 'https://github.com/soyelshyngys/'
const hf = 'https://huggingface.co/'

export const projects = [
  {
    id: 'tumour',
    cta: 'Compare models',
    name: 'MRI tumour grading',
    disk: 'Tumour MRI',
    color: '#d84e31',
    accent: '#ff906d',
    topic: 'Medical imaging',
    question: 'How much of a brain scan do you need?',
    story:
      'I tried grading gliomas using a full MRI, small patches and a crop around the predicted tumour.',
    result: 'The crop worked best across three runs on 199 cases from a separate dataset.',
    metric: 'Mean AUROC',
    sample: '199 external cases',
    ceiling: 1,
    rows: [
      ['Full scan', 0.627, '0.627'],
      ['Patches', 0.707, '0.707'],
      ['Tumour crop', 0.868, '0.868'],
    ],
    source: 'Read the study',
    url: hf + 'soyelshyngys7/brats-small-tumor-segmentation/blob/main/paper/manuscript.pdf',
  },
  {
    id: 'snowfall',
    cta: 'Predict snow',
    name: 'Astana snowfall',
    disk: 'Snowfall',
    color: '#287ec4',
    accent: '#83d8ff',
    topic: 'Forecasting',
    question: 'Will the airport report snow in 30 minutes?',
    story:
      'I collected eight winters of weather reports from Astana Airport. I thought a second station in the city would help.',
    result:
      'I saved the last winter for testing. Across 5,145 forecasts, the airport alone did better.',
    metric: 'Average precision',
    sample: '5,145 forecasts',
    ceiling: 0.25,
    rows: [
      ['Monthly', 0.029, '0.029'],
      ['Airport + city', 0.189, '0.189'],
      ['Airport only', 0.209, '0.209'],
    ],
    source: 'See the experiment',
    url: gh + 'astana-snowfall-nowcast',
  },
  {
    id: 'whisper',
    cta: 'Listen & compare',
    name: 'Qazaq Whisper',
    disk: 'Whisper',
    color: '#e6a626',
    accent: '#f5cc60',
    topic: 'Speech recognition',
    question: 'How does Whisper learn Kazakh?',
    story:
      'I fine-tuned Whisper on 300 hours of Kazakh. The recordings included news, language lessons and even a few minutes of tongue twisters.',
    result: 'On 30 hours of unseen speech, the word error rate fell from 35.5% to 6.8%.',
    metric: 'Word error rate',
    sample: '30 hours of audio',
    ceiling: 40,
    rows: [
      ['Base model', 35.5, '35.5%'],
      ['Fine-tuned', 6.8, '6.8%'],
    ],
    source: 'Get the model',
    url: hf + 'InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR',
  },
  {
    id: 'matcher',
    cta: 'Rank listings',
    name: 'Product Matcher',
    disk: 'Matcher',
    color: '#15946f',
    accent: '#62deaf',
    topic: 'Search & ranking',
    question: 'What’s in a part number?',
    story:
      'Two listings can share an exact model number and still sell you different things. I built a matcher that ranks listings across shops, then checks the pack size.',
    result:
      'For 100 part-number searches with a known match, I got the right item first 96 times. Keyword search got 88.',
    metric: 'First-place matches',
    sample: '100 searches',
    ceiling: 100,
    rows: [
      ['Keywords', 88, '88'],
      ['Reranker', 96, '96'],
    ],
    source: 'Look inside the matcher',
    url: gh + 'marketplace-product-matcher',
  },
  {
    id: 'framebench',
    cta: 'Rank video models',
    name: 'FrameBench',
    disk: 'FrameBench',
    color: '#8759c8',
    accent: '#c9a5ff',
    topic: 'Video model routing',
    question: 'Which video model gets the job?',
    story:
      'I audited 1,148,689 human votes and built a router that picks a video model from a prompt.',
    result:
      'On 45 validation prompts it switched away from Seedance 2.5 three times. One switch helped. Two hurt.',
    metric: 'Preference share',
    sample: '45 prompts',
    ceiling: 100,
    rows: [
      ['Seedance 2.5', 57, '57.00%'],
      ['MiniLM router', 56.69, '56.69%'],
    ],
    source: 'Open the playground',
    url: 'https://soyelshyngys.github.io/FrameBench/#playground',
  },
]

export const projectText = (p) => p.story + ' ' + p.result

export const measures = (p) =>
  p.metric + ' · ' + p.rows.map(([name, , value]) => name + ' ' + value).join(', ') + '.'
