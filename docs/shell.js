import { projects, measures } from './projects.js'
import { person } from './profile.js'

// A small command vocabulary for the portfolio, with no host shell or evaluator.
export function command(line, weather) {
  const [name, arg] = line.trim().toLowerCase().split(/\s+/)
  switch (name) {
    case 'help':
      return {
        text: [
          'ls              List project disks',
          'cat snowfall    Read a result',
          'open 2          Load a disk by name or number',
          'try matcher     Launch a demo',
          'notes 3         Read my engineering journal',
          'whoami          Meet Shyngys',
          'weather         Astana now',
          'ride / watch    Visit the trainer or stopwatch',
          'race            Replay IRONMAN 70.3 Egypt',
          'ultra           Explore the 100 km run',
          'tape            Open the tape deck',
          'keys            Play along on my keyboard',
          'clear / exit    Clear or close this window',
          'Try running a lap with “run”.',
        ].join('\n'),
      }
    case 'whoami':
      return {
        text:
          person.name +
          ' · ' +
          person.location +
          '\nI build machine learning systems. When the laptop closes, it’s time for a swim, a ride or a run.',
      }
    case 'ls':
      return { text: projects.map((p, i) => i + 1 + '  ' + p.id.padEnd(12) + p.topic).join('\n') }
    case 'try':
    case 'notes':
    case 'cat':
    case 'open': {
      const index = projects.findIndex((p, i) => p.id === arg || String(i + 1) === arg)
      if (index < 0) return { text: 'Pick a disk from “ls”. Try ' + name + ' snowfall.' }
      const project = projects[index]
      if (name === 'try' || name === 'notes') return { action: name + '-' + project.id }
      return name === 'open'
        ? { action: 'disk-' + index }
        : {
            text:
              project.name +
              '\n' +
              project.question +
              '\n' +
              measures(project) +
              '\n' +
              project.sample,
          }
    }
    case 'sudo':
      return { text: 'Permission denied. Try earning it with seven turns on the trainer.' }
    case '70.3':
    case 'ironman':
      return {
        text: 'SHARM EL-SHEIKH / 2026\nSwim   47:57     Bike   3:42:13     Run   2:45:53\nFrom my GPS recordings. Type “race” to follow the route.',
      }
    case 'aurora':
      return { text: 'Play A S D F G H J K on the keyboard. Then look out the window.' }
    case 'weather':
      return { text: 'Astana · ' + weather }
    case 'ride':
      return { action: 'bike' }
    case 'watch':
      return { action: 'watch' }
    case 'race':
      return { action: 'replay' }
    case 'ultra':
      return { action: 'ultra' }
    case 'keys':
      return { action: 'keys' }
    case 'exit':
      return { app: '' }
    case 'tape':
      return { app: 'tape' }
    case 'clear':
      return { clear: true }
    case 'run':
      return { run: true, text: 'One lap along the Ishim.' }
    default:
      return { text: 'Unknown command. Type “help” for the list.' }
  }
}
