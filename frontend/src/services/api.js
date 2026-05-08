const BASE = '/api';

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  const json = await res.json();
  return json.data;
}

const enc = encodeURIComponent;

export const api = {
  // Universities
  getUniversities:          ()                        => get('/universities'),
  getBatches:               (uniCode)                 => get(`/universities/${enc(uniCode)}/batches`),

  // Batches
  getSemesters:             (batchKey)                => get(`/batches/${enc(batchKey)}/semesters`),
  getSections:              (batchKey)                => get(`/batches/${enc(batchKey)}/sections`),
  getSectionStudents:       (batchKey, sectionId)     => get(`/batches/${enc(batchKey)}/sections/${enc(sectionId)}/students`),
  getAllBatchStudents:       (batchKey)                => get(`/batches/${enc(batchKey)}/students`),
  getBatchAssessments:      (batchKey)                => get(`/batches/${enc(batchKey)}/assessments`),

  // Semesters
  getSubjects:              (semKey)                  => get(`/semesters/${enc(semKey)}/subjects`),

  // Subjects
  getWeekDelivery:          (subjectKey)              => get(`/subjects/${enc(subjectKey)}/week-delivery`),
  getUnits:                 (subjectKey)              => get(`/subjects/${enc(subjectKey)}/units`),
  getQuizzes:               (subjectKey)              => get(`/subjects/${enc(subjectKey)}/quizzes`),

  // Students
  getStudentTimeline:       (studentId)               => get(`/students/${enc(studentId)}/timeline`),
  getStudentCourseProgress: (studentId)               => get(`/students/${enc(studentId)}/course-progress`),
  getStudentAssessments:    (studentId)               => get(`/students/${enc(studentId)}/assessments`),
};
