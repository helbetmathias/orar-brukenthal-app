import test from 'node:test'
import assert from 'node:assert/strict'
import { schoolWeek, readDay, lessonLabel, buildTimelineItems, getActiveLesson } from '../src/schedule.js'

const friday = new Date('2026-12-18T14:00:00Z')
const week = schoolWeek('liceu', friday)
test('Bucharest Friday cutoff and weekend rollover', () => {
  assert.equal(week.dates[0], '2026-12-21')
  assert.equal(schoolWeek('gimnaziu', friday).dates[0], '2026-12-14')
  assert.equal(schoolWeek('liceu', new Date('2026-12-20T23:00Z')).day, 'Luni')
  assert.equal(schoolWeek('liceu', new Date('2026-12-20T10:00Z')).dates[0], '2026-12-21')
  assert.equal(schoolWeek('liceu', new Date('2027-01-02T18:00Z')).dates[0], '2027-01-04')
})

test('missing dates never fall back to a different week', () => {
  const feed = { schedule: { '9A': { Joi: ['old'] } }, calendar: { '9A': {
    '2026-12-21': { lessons: ['demo'] }, '2026-12-22': { lessons: [] }
  } } }
  assert.deepEqual(readDay(feed, '9A', 'Luni', week).lessons, ['demo'])
  assert.equal(readDay(feed, '9A', 'Marti', week).known, true)
  assert.equal(readDay(feed, '9A', 'Joi', week).known, false)
  assert.deepEqual(readDay(feed, '9A', 'Joi', week).lessons, [])
  assert.deepEqual(readDay({ schedule: feed.schedule }, '9A', 'Joi', week).lessons, ['old'])
})

test('activities retain full labels and do not invent teacher codes', () => {
  assert.deepEqual(lessonLabel('InfLb1-DD'), { subjectName: 'InfLb1', teacher: 'DD' })
  const title = 'Evaluare națională - cls. 6'
  assert.deepEqual(lessonLabel(title), { subjectName: title, teacher: '' })
})

test('nonstandard hours are ordered without invented free periods', () => {
  const items = buildTimelineItems(['13:00-13:45 | A', '9:00-9:50 | B', '10:00-12:55 | C'], 'liceu')
  assert.deepEqual(items.map(i => i.lessonIndex), [1, 2, 0])
})

test('an adjacent lesson starts exactly when the previous lesson ends', () => {
  assert.equal(getActiveLesson(['7:20-8:00 | A', '8:00-8:50 | B'], 'Luni',
    new Date('2026-12-14T06:00Z')).lessonIndex, 1)
})
