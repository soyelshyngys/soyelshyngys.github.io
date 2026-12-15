import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actionForHash,
  hashForAction,
  escapeAction,
  tapAction,
  trainingViews,
} from '../docs/navigation.js'
import { detailPanel, projectPanel, viewTitles } from '../docs/panels.js'
import { projects } from '../docs/projects.js'

test('Room and project bookmarks round trip through their actions', () => {
  for (const action of [...Object.keys(viewTitles), 'reader']) {
    const fragment = hashForAction(action)
    assert.ok(fragment.startsWith('#'), action)
    assert.equal(actionForHash(fragment), action)
  }
  for (const [index, project] of projects.entries()) {
    const action = 'disk-' + index
    assert.equal(hashForAction(action), '#' + project.id)
    assert.equal(actionForHash('#' + project.id), action)
    const markup = projectPanel(project)
    assert.ok(markup.includes(`href="#try-${project.id}"`))
    assert.ok(markup.includes(`href="#notes-${project.id}"`))
  }
  assert.equal(actionForHash('#missing'), 'home')
  assert.equal(hashForAction('home'), '')
})

test('The monitor opens the desktop at home and the displayed project at the drive', () => {
  assert.equal(tapAction('', 'work'), 'desktop')
  assert.equal(tapAction('work', 'work', 0, -1), undefined)
  assert.equal(tapAction('work', 'work', 1, 0), 'try-' + projects[0].id)
  assert.equal(tapAction('work', 'drive', 0, 0), 'eject')
  assert.equal(tapAction('work', 'disk-1', 0, 0), 'disk-1')
  assert.equal(tapAction('work', undefined, -1, -1), 'home')
  assert.equal(escapeAction('work', 0), 'eject')
  assert.equal(escapeAction('work', -1), 'home')
})

test('Training tabs, object taps and replay exits agree on the active view', () => {
  for (const view of Object.keys(trainingViews)) {
    const markup = detailPanel(view)
    assert.ok(markup.includes(`data-action="${view}" aria-pressed="true"`))
    for (const other of Object.keys(trainingViews)) {
      if (view !== other) assert.equal(tapAction(view, other), other)
    }
  }
  assert.equal(tapAction('race', 'race'), 'flip')
  assert.equal(tapAction('watch', 'watch'), 'timer-toggle')
  assert.equal(escapeAction('replay'), 'race')
  assert.equal(escapeAction('ultra'), 'run')
  assert.equal(tapAction('keys', 'note-A'), undefined)
  assert.equal(tapAction('keys', 'sound'), 'sound')
})
