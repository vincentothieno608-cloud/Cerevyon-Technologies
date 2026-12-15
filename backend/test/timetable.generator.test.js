import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { generate } = require('../src/services/timetable.generator.service.js');

const subject = { id: 'subject-1', code: 'ENG', lessons_per_week: 1, double_lessons: 0 };
const cls = { id: 'class-1', stream_name: 'Grade 10 STEM A', pathway: 'STEM', subject_ids: [] };
const teacher = { id: 'teacher-1', full_name: 'Teacher One' };
const allocation = { class_id: cls.id, teacher_id: teacher.id, subject_code: subject.code };

test('generates lessons from class teacher allocations when subject_ids is empty', () => {
  const result = generate({
    classes: [cls],
    subjects: [subject],
    teachers: [teacher],
    allocations: [allocation],
  });

  assert.equal(result.entries.length, 1);
  assert.equal(result.entries[0].class_id, cls.id);
  assert.equal(result.entries[0].teacher_id, teacher.id);
  assert.equal(result.entries[0].subject_code, subject.code);
});

test('reports a configured class subject with no teacher allocation', () => {
  const result = generate({
    classes: [{ ...cls, subject_ids: [subject.id] }],
    subjects: [subject],
    teachers: [teacher],
    allocations: [],
  });

  assert.equal(result.entries.length, 0);
  assert.equal(result.unplaced[0].reason, 'No teacher is allocated to this subject.');
});
