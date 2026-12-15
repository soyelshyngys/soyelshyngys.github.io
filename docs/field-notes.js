// The notes distinguish observed results from the experiments proposed next.
export const pages = {
  tumour: {
    heading: 'What fits in a crop?',
    drawing:
      'M15 30C18 3 67 3 73 29C82 58 56 77 31 68Q6 59 15 30M43 16Q33 29 46 39T41 66M24 25Q42 29 22 46M52 22Q69 24 59 36T55 55M47 30H68V51H47Z',
    route: ['Full MRI', 'Find region', 'Grade crop'],
    observation:
      'Every scan ends up in a fixed-size input. A small tumour can lose most of its detail before the classifier sees it. I tried three ways of spending those pixels.',
    decision:
      'I let the predicted mask choose the crop. On 199 external cases, the crop beat both the full scan and patches across the three-run average.',
    margin: 'What if the mask misses?',
    next: 'Group cases by mask quality and measure how often a bad crop changes the grade.',
  },
  snowfall: {
    heading: 'The second station',
    drawing:
      'M14 43C-2 30 17 17 23 23C26 0 61 1 62 25C84 17 90 46 68 46L17 45M24 53L23 70M15 61L31 65M16 67L29 56M54 52V70M47 56L61 66M46 65L61 56',
    route: ['Airport now', '+ 30 min', 'Snow?'],
    observation:
      'The airport files a report every half hour. I wondered whether a station in the city would give me an earlier warning when snow moved in.',
    decision:
      'I trained on earlier winters and kept the last winter aside. Adding the city station actually lowered average precision from 0.209 to 0.189 over 5,145 forecasts.',
    margin: 'A storm has a direction.',
    next: 'Split the errors by wind direction. A second station might help when the air is moving from the city toward the airport.',
  },
  whisper: {
    heading: 'Where a word goes wrong',
    drawing:
      'M5 40L15 39L19 25L24 55L30 12L35 69L42 5L48 64L53 22L58 49L64 14L69 57L73 34L79 43L88 41',
    route: ['Kazakh speech', 'Whisper', 'Transcript'],
    observation:
      'The training set includes news, lessons and even a few minutes of tongue twisters. That last detail is easy to remember. A single average hides how different those recordings sound.',
    decision:
      'I fine-tuned Whisper on 300 hours of Kazakh and tested on a separate 30 hours. Word error fell from 35.5% to 6.8%. Character error fell from 10.3% to 1.6%.',
    margin: 'Which words survived?',
    next: 'Break down substitutions, insertions and deletions by recording type. Then listen to the recurring mistakes before collecting more data.',
  },
  matcher: {
    heading: 'One hyphen, two scores',
    drawing:
      'M10 22L46 8L79 21L45 36ZM10 22L12 54L45 70L79 55V22M45 36V70M30 14L62 28V43L69 40V25L38 11M19 47L34 54M19 51L32 57',
    route: ['Shortlist', 'Rank SKU', 'Check offer'],
    observation:
      'Sony writes WH-1000XM6/B. B&H writes WH1000XM6/B. In my public ranker, that tiny change turns an exact match into a conflict. Even a perfect model number can’t tell me how many units I’m buying.',
    decision:
      'In the original research, the reranker got 96 of 100 known counterparts first in the part-number test. In a separate audit of 100 automatic purchase approvals, only 56 were confirmed, 6 differed and 38 stayed unresolved.',
    margin: 'Would I place that order?',
    next: 'Make missing evidence visible. I’d measure the cost of sending an offer to review alongside the cost of approving a wrong one.',
  },
  framebench: {
    heading: 'Three chances to switch',
    drawing:
      'M10 18L33 19L33 39L9 39ZM17 23V34L26 28ZM34 30L54 30L74 10M61 10H74V22M54 31L75 57M61 56H75V43M14 54L27 67M27 54L14 67',
    route: ['Prompt', 'MiniLM', '14 models'],
    observation:
      'After auditing 1,148,689 votes, I tried a simple challenge. Could picking a model for each prompt beat always choosing Seedance 2.5?',
    decision:
      'MiniLM predicted votes a little better by log loss. On 45 validation prompts it changed the model only three times. One switch helped and two hurt. The fixed choice kept the lead, 57.00% to 56.69%.',
    margin: 'Score the switches.',
    next: 'Try a minimum advantage before switching and validate it on fresh prompts. The interactive router uses an earlier TF-IDF model. Check its choices against recorded votes before you try a new prompt.',
  },
}

export function mount(root, { project }) {
  const page = pages[project.id]
  root.innerHTML = `<article class="field-page">
 <div class="folio">Shyngys Baizhan / Engineering journal <span>0${Object.keys(pages).indexOf(project.id) + 1}</span></div>
 <h2>${page.heading}</h2>
 <div class="note-grid">
 <div><p>${page.observation}</p>
 <div class="sketch"><svg viewBox="0 0 94 80" aria-hidden="true"><path d="${page.drawing}"/></svg>${page.route.map((label) => '<span>' + label + '</span>').join('')}</div>
 <p>${page.decision}</p></div>
 <div><div class="jot"><strong>${project.metric}</strong>${project.rows.map(([name, , value]) => `<div>${name} <b>${value}</b></div>`).join('')}</div>
 <h3>${page.margin}</h3><p>${page.next}</p></div>
 </div></article>`
}
