import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTimelineItems, getLevelFromClass, getOfficialUrlsForLevel } from '../src/schedule.js'

test('grades 8 and 9 use different timetables', () => {
  assert.equal(getLevelFromClass('8A'), 'gimnaziu')
  assert.equal(getLevelFromClass('9A'), 'liceu')
  assert.equal(getLevelFromClass('12D'), 'liceu')
})

test('only interior gaps become free hours, even for unordered lessons', () => {
  const items = buildTimelineItems(['10:00-10:50 | B', '8:00 – 8:50 | A'], 'liceu')
  assert.deepEqual(items.map(i => i.type), ['lesson', 'free', 'lesson'])
  assert.equal(items[1].time, '9:00-9:50')
  assert.equal(items[0].lessonIndex, 1)
})

test('parallel groups and nonstandard slots survive', () => {
  const lessons = ['13:00-13:45 | A', '13:00-13:45 | B', '13:52-14:00 | C']
  assert.deepEqual(buildTimelineItems(lessons, 'gimnaziu').map(i => i.lessonStr), lessons)
  assert.deepEqual(buildTimelineItems([], 'liceu'), [])
})

test('single PDF and split week links stay with the selected level', () => {
  const sources = { liceu: { source_pdf: 'a.pdf' }, gimnaziu: { source_pdfs: ['b.pdf', 'c.pdf'] } }
  assert.deepEqual(getOfficialUrlsForLevel(sources, 'liceu'), ['a.pdf'])
  assert.deepEqual(getOfficialUrlsForLevel(sources, 'gimnaziu'), ['b.pdf', 'c.pdf'])
  assert.deepEqual(getOfficialUrlsForLevel(undefined, 'liceu'), [])
})
