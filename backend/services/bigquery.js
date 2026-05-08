const { BigQuery } = require('@google-cloud/bigquery');
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: parseInt(process.env.CACHE_TTL) || 300 });
const D     = process.env.BQ_DATASET || 'nxtwave_analytics';
const bq    = new BigQuery({
  projectId:   process.env.BQ_PROJECT_ID,
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

/* ─── Real BigQuery tables ────────────────────────────────────────────────────
 *
 *  T_USERS   niat_and_intensive_offline_users_details
 *    Expected columns:
 *      user_id STRING, user_name STRING,
 *      institute_code STRING, institute_name STRING, city STRING,
 *      batch_id STRING, batch_number INT64, delivery_mode STRING,
 *      program STRING, section_id STRING
 *
 *  T_CONTENT content_all_products_unit_wise_content_hierarchy_details
 *    Expected columns:
 *      unit_id STRING, unit_name STRING, unit_type STRING,
 *      course_id STRING, sort_order INT64
 *
 *  T_ASSESS  curriculum_ops_niat_2025_users_batch_wise_skill_and_graded_assessment_scores
 *    Expected columns:
 *      user_id STRING, batch_id STRING, course_id STRING,
 *      assessment_type STRING, assessment_title STRING,
 *      score FLOAT64, max_score FLOAT64, assessment_date DATE,
 *      section_label STRING
 *
 *  T_UNITS   curriculum_ops_niat_2025_users_batch_wise_unlocked_units_completion_details
 *    Expected columns:
 *      user_id STRING, batch_id STRING, course_id STRING,
 *      unit_id STRING, unit_name STRING, unit_type STRING,
 *      is_unlocked BOOL, is_completed BOOL
 *    NOTE: if is_unlocked/is_completed are INT64 (0/1), replace CAST(x AS BOOL) with x = 1
 *
 *  T_QUIZZES curriculum_ops_niat_2025_users_batch_wise_quiz_best_attempts_and_completion_details
 *    Expected columns:
 *      user_id STRING, batch_id STRING, course_id STRING,
 *      quiz_id STRING, quiz_title STRING, quiz_type STRING,
 *      best_score FLOAT64, max_score FLOAT64,
 *      is_passed BOOL, attempt_count INT64
 *
 *  T_WEEKS   curriculum_ops_niat_2025_users_week_wise_session_completion_adherence_details
 *    Expected columns:
 *      user_id STRING, batch_id STRING, course_id STRING,
 *      week_number INT64, week_label STRING,
 *      planned_sessions INT64, completed_sessions INT64,
 *      on_time_sessions INT64, adherence_percentage FLOAT64
 *
 *  T_COURSES curriculum_ops_semester_subject_wise_portal_course_details
 *    Expected columns:
 *      batch_id STRING, semester_number INT64, status STRING,
 *      course_id STRING, course_name STRING, course_code STRING,
 *      course_category STRING, start_month STRING, end_month STRING,
 *      planned_sessions INT64, delivered_sessions INT64,
 *      adherence_percentage FLOAT64, completion_percentage FLOAT64,
 *      quiz_pass_rate FLOAT64,
 *      lecture_units INT64, practice_units INT64, exam_units INT64
 *
 * ─────────────────────────────────────────────────────────────────────────── */

/* ── low-level runner ─────────────────────────────────────────────────────── */
async function query(sql, params = [], cacheKey = null) {
  if (cacheKey) {
    const hit = cache.get(cacheKey);
    if (hit !== undefined) return hit;
  }
  const [rows] = await bq.query({
    query: sql, location: 'US',
    ...(params.length ? { params } : {}),
  });
  const result = rows.map(row => {
    const out = {};
    for (const k of Object.keys(row)) {
      const v = row[k];
      out[k] = (v !== null && typeof v === 'object' && v.value !== undefined)
        ? (isNaN(Number(v.value)) ? v.value : Number(v.value))
        : v;
    }
    return out;
  });
  if (cacheKey) cache.set(cacheKey, result);
  return result;
}

const scoreToHealth = (n) => n >= 75 ? 'good' : n >= 55 ? 'warn' : 'bad';

/* ═══════════════════════════════════════════════════════════════════════════════
   UNIVERSITIES  (derived from niat_and_intensive_offline_users_details)
   University-level aggregations joined with course stats from T_COURSES.
   Returns: code, name, city, students, planned, delivered, adherence, completion,
            deviation, health, batchNums[], batches{}
   ═══════════════════════════════════════════════════════════════════════════ */
async function getUniversities() {
  const rows = await query(`
    WITH batch_stats AS (
      SELECT
        u.institute_code,
        u.batch_id,
        COALESCE(u.delivery_mode, 'N/A') AS delivery_mode,
        COALESCE(u.batch_number,
          SAFE_CAST(REGEXP_EXTRACT(u.batch_id, r'(\\d+)$') AS INT64),
          0) AS batch_num,
        COUNT(DISTINCT u.user_id) AS students
      FROM \`${D}.niat_and_intensive_offline_users_details\` u
      WHERE u.institute_code IS NOT NULL
      GROUP BY u.institute_code, u.batch_id, u.delivery_mode, u.batch_number
    ),
    course_agg AS (
      SELECT
        batch_id,
        SUM(COALESCE(planned_sessions, 0))    AS planned,
        SUM(COALESCE(delivered_sessions, 0))  AS delivered,
        AVG(COALESCE(adherence_percentage, 0))   AS adherence,
        AVG(COALESCE(completion_percentage, 0))  AS completion
      FROM \`${D}.curriculum_ops_semester_subject_wise_portal_course_details\`
      GROUP BY batch_id
    ),
    merged AS (
      SELECT
        bs.institute_code,
        bs.batch_id,
        bs.delivery_mode,
        bs.batch_num,
        bs.students,
        COALESCE(ca.planned, 0)    AS planned,
        COALESCE(ca.delivered, 0)  AS delivered,
        COALESCE(ca.adherence, 0)  AS adherence,
        COALESCE(ca.completion, 0) AS completion
      FROM batch_stats bs
      LEFT JOIN course_agg ca ON bs.batch_id = ca.batch_id
    )
    SELECT
      m.institute_code AS code,
      u.institute_name AS name,
      u.city,
      SUM(m.students)                        AS students,
      SUM(m.planned)                         AS planned,
      SUM(m.delivered)                       AS delivered,
      ROUND(AVG(m.adherence), 1)             AS adherence,
      ROUND(AVG(m.completion), 1)            AS completion,
      ROUND(STDDEV(m.adherence), 1)          AS deviation,
      ARRAY_AGG(STRUCT(
        m.batch_num   AS num,
        m.batch_id    AS id,
        m.delivery_mode AS delivery
      ) ORDER BY m.batch_num) AS batch_list
    FROM merged m
    JOIN (
      SELECT DISTINCT institute_code, institute_name, city
      FROM \`${D}.niat_and_intensive_offline_users_details\`
    ) u ON m.institute_code = u.institute_code
    GROUP BY m.institute_code, u.institute_name, u.city
    ORDER BY u.institute_name
  `, [], 'universities');

  return rows.map(r => {
    const seen   = new Set();
    const batchNums = [];
    const batches   = {};
    (r.batch_list || []).forEach(b => {
      if (!seen.has(b.num)) { seen.add(b.num); batchNums.push(b.num); }
      batches[b.num] = b.delivery;
    });
    const adherence = r.adherence ?? 0;
    return {
      ...r,
      batchNums,
      batches,
      health: scoreToHealth(adherence),
      batch_list: undefined,
    };
  });
}

/* ═══════════════════════════════════════════════════════════════════════════════
   BATCHES  (per university, from T_USERS joined with T_COURSES)
   Returns: id (=batch_id), num, name, program, stage, delivery,
            sections, students, currentSem, totalSems, adherence, completion, isNew
   ═══════════════════════════════════════════════════════════════════════════ */
async function getBatchesForUniversity(uniCode) {
  const rows = await query(`
    WITH batch_users AS (
      SELECT
        batch_id,
        COALESCE(batch_number,
          SAFE_CAST(REGEXP_EXTRACT(batch_id, r'(\\d+)$') AS INT64),
          0) AS batch_num,
        COALESCE(delivery_mode, 'N/A') AS delivery_mode,
        COALESCE(program, 'NIAT')      AS program,
        COUNT(DISTINCT user_id)        AS students,
        COUNT(DISTINCT section_id)     AS sections
      FROM \`${D}.niat_and_intensive_offline_users_details\`
      WHERE institute_code = @uniCode
      GROUP BY batch_id, batch_number, delivery_mode, program
    ),
    batch_courses AS (
      SELECT
        batch_id,
        MAX(semester_number)                              AS current_sem,
        COUNT(DISTINCT CAST(semester_number AS STRING))  AS total_sems,
        ROUND(AVG(COALESCE(adherence_percentage, 0)), 1) AS adherence,
        ROUND(AVG(COALESCE(completion_percentage, 0)), 1)AS completion,
        STRING_AGG(DISTINCT COALESCE(status, 'active'), ',' ORDER BY status) AS stages
      FROM \`${D}.curriculum_ops_semester_subject_wise_portal_course_details\`
      WHERE batch_id IN (
        SELECT DISTINCT batch_id
        FROM \`${D}.niat_and_intensive_offline_users_details\`
        WHERE institute_code = @uniCode
      )
      GROUP BY batch_id
    )
    SELECT
      bu.batch_id                      AS id,
      bu.batch_num                     AS num,
      CONCAT('Batch ', CAST(bu.batch_num AS STRING)) AS name,
      bu.program,
      COALESCE(bc.stages, 'active')   AS stage,
      bu.delivery_mode                 AS delivery,
      bu.sections,
      bu.students,
      COALESCE(bc.current_sem, 1)     AS currentSem,
      COALESCE(bc.total_sems, 8)      AS totalSems,
      COALESCE(bc.adherence, 0)       AS adherence,
      COALESCE(bc.completion, 0)      AS completion,
      FALSE                           AS isNew
    FROM batch_users bu
    LEFT JOIN batch_courses bc ON bu.batch_id = bc.batch_id
    ORDER BY bu.batch_num ASC
  `, [{ name: 'uniCode', value: uniCode, parameterType: { type: 'STRING' } }],
  `batches_${uniCode}`);
  return rows;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SEMESTERS  (from T_COURSES, grouped by semester_number for a given batch)
   semKey format: <batchKey>||SEM||<semesterNumber>
   Returns: id, num, name, start, end, status, courses, adherence, completion
   ═══════════════════════════════════════════════════════════════════════════ */
async function getSemestersForBatch(batchKey) {
  const rows = await query(`
    SELECT
      CONCAT(@batchKey, '||SEM||', CAST(semester_number AS STRING)) AS id,
      semester_number                          AS num,
      CONCAT('Semester ', CAST(semester_number AS STRING)) AS name,
      COALESCE(MIN(start_month), '')           AS start,
      COALESCE(MAX(end_month), '')             AS end,
      CASE
        WHEN COUNTIF(status = 'active') > 0     THEN 'active'
        WHEN COUNTIF(status = 'completed') > 0  THEN 'completed'
        ELSE 'upcoming'
      END                                      AS status,
      COUNT(DISTINCT course_id)                AS courses,
      ROUND(AVG(COALESCE(adherence_percentage, 0)), 1)  AS adherence,
      ROUND(AVG(COALESCE(completion_percentage, 0)), 1) AS completion
    FROM \`${D}.curriculum_ops_semester_subject_wise_portal_course_details\`
    WHERE batch_id = @batchKey
    GROUP BY semester_number
    ORDER BY semester_number ASC
  `, [{ name: 'batchKey', value: batchKey, parameterType: { type: 'STRING' } }],
  `semesters_${batchKey}`);
  return rows;
}

/* ── helpers to parse composite keys ───────────────────────────────────────── */
// semKey  = "<batchId>||SEM||<semNum>"
function parseSemKey(semKey) {
  const parts = semKey.split('||SEM||');
  return { batchId: parts[0], semNum: parseInt(parts[1] || '1', 10) };
}

// subjectKey = "<batchId>||SEM||<semNum>||COURSE||<courseId>"
function parseSubjectKey(subjectKey) {
  const semPart = subjectKey.split('||COURSE||')[0];
  const courseId = subjectKey.split('||COURSE||')[1] || '';
  const { batchId, semNum } = parseSemKey(semPart);
  return { batchId, semNum, courseId };
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SUBJECTS  (from T_COURSES, filtered by batch + semester)
   subjectKey format: <batchId>||SEM||<semNum>||COURSE||<courseId>
   Returns: id, code, title, category, planned, delivered, adherence,
            deviation, completion, quizPass, lecture, practice, exam
   ═══════════════════════════════════════════════════════════════════════════ */
async function getSubjectsForSemester(semKey) {
  const { batchId, semNum } = parseSemKey(semKey);
  const rows = await query(`
    SELECT
      CONCAT(@semKey, '||COURSE||', course_id)        AS id,
      COALESCE(course_code, course_id)                AS code,
      COALESCE(course_name, course_id)                AS title,
      COALESCE(course_category, 'General')            AS category,
      COALESCE(planned_sessions, 0)                   AS planned,
      COALESCE(delivered_sessions, 0)                 AS delivered,
      ROUND(COALESCE(adherence_percentage, 0), 1)     AS adherence,
      ROUND(COALESCE(
        CASE WHEN planned_sessions > 0
          THEN ABS(delivered_sessions - planned_sessions) * 100.0 / planned_sessions
          ELSE 0 END, 0), 1)                          AS deviation,
      ROUND(COALESCE(completion_percentage, 0), 1)    AS completion,
      ROUND(COALESCE(quiz_pass_rate, 0), 1)           AS quizPass,
      COALESCE(lecture_units, 0)                      AS lecture,
      COALESCE(practice_units, 0)                     AS practice,
      COALESCE(exam_units, 0)                         AS exam
    FROM \`${D}.curriculum_ops_semester_subject_wise_portal_course_details\`
    WHERE batch_id = @batchId
      AND semester_number = @semNum
    ORDER BY FARM_FINGERPRINT(course_id)
  `, [
    { name: 'semKey',  value: semKey,          parameterType: { type: 'STRING' } },
    { name: 'batchId', value: batchId,         parameterType: { type: 'STRING' } },
    { name: 'semNum',  value: semNum,          parameterType: { type: 'INT64'  } },
  ], `subjects_${semKey}`);
  return rows;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   WEEK DELIVERY  (from T_WEEKS aggregated across all users in a batch+course)
   Returns: week, planned, delivered, ontime, score
   ═══════════════════════════════════════════════════════════════════════════ */
async function getWeekDelivery(subjectKey) {
  const { batchId, courseId } = parseSubjectKey(subjectKey);
  const rows = await query(`
    SELECT
      COALESCE(week_label, CONCAT('Week ', CAST(week_number AS STRING))) AS week,
      SUM(COALESCE(planned_sessions, 0))                               AS planned,
      SUM(COALESCE(completed_sessions, 0))                             AS delivered,
      SUM(COALESCE(on_time_sessions, 0))                               AS ontime,
      ROUND(AVG(COALESCE(adherence_percentage, 0)), 1)                 AS score
    FROM \`${D}.curriculum_ops_niat_2025_users_week_wise_session_completion_adherence_details\`
    WHERE batch_id = @batchId
      AND course_id = @courseId
    GROUP BY week_number, week_label
    ORDER BY week_number ASC
  `, [
    { name: 'batchId',  value: batchId,  parameterType: { type: 'STRING' } },
    { name: 'courseId', value: courseId, parameterType: { type: 'STRING' } },
  ], `weekdelivery_${subjectKey}`);
  return rows;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   UNITS  (from T_UNITS + T_CONTENT, aggregated completion rate per unit in a course)
   Returns: unit, type, rate
   ═══════════════════════════════════════════════════════════════════════════ */
async function getUnitsForSubject(subjectKey) {
  const { batchId, courseId } = parseSubjectKey(subjectKey);
  const rows = await query(`
    WITH unit_agg AS (
      SELECT
        u.unit_id,
        COALESCE(u.unit_name, c.unit_name, u.unit_id) AS unit_name,
        COALESCE(u.unit_type, c.unit_type, 'LECTURE')  AS unit_type,
        COUNTIF(CAST(u.is_unlocked  AS BOOL))           AS total_unlocked,
        COUNTIF(CAST(u.is_completed AS BOOL))           AS total_completed,
        MIN(COALESCE(c.sort_order, 9999))              AS sort_order
      FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_unlocked_units_completion_details\` u
      LEFT JOIN \`${D}.content_all_products_unit_wise_content_hierarchy_details\` c
        ON u.unit_id = c.unit_id
      WHERE u.batch_id = @batchId
        AND u.course_id = @courseId
      GROUP BY u.unit_id, u.unit_name, c.unit_name, u.unit_type, c.unit_type
    )
    SELECT
      unit_name                          AS unit,
      unit_type                          AS type,
      ROUND(
        SAFE_DIVIDE(total_completed, NULLIF(total_unlocked, 0)) * 100,
        1
      )                                  AS rate
    FROM unit_agg
    ORDER BY sort_order ASC, unit_name ASC
  `, [
    { name: 'batchId',  value: batchId,  parameterType: { type: 'STRING' } },
    { name: 'courseId', value: courseId, parameterType: { type: 'STRING' } },
  ], `units_${subjectKey}`);
  return rows;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   QUIZZES  (from T_QUIZZES, aggregated per quiz_id for a batch+course)
   Returns: id, title, type, unlocked, attempted, passed, avgScore
   ═══════════════════════════════════════════════════════════════════════════ */
async function getQuizzesForSubject(subjectKey) {
  const { batchId, courseId } = parseSubjectKey(subjectKey);
  const rows = await query(`
    SELECT
      quiz_id                                                          AS id,
      COALESCE(quiz_title, quiz_id)                                   AS title,
      COALESCE(quiz_type, 'PRACTICE_QUIZ')                            AS type,
      COUNT(DISTINCT user_id)                                         AS unlocked,
      COUNTIF(COALESCE(attempt_count, 0) > 0)                        AS attempted,
      COUNTIF(CAST(is_passed AS BOOL))                               AS passed,
      ROUND(
        AVG(
          SAFE_DIVIDE(COALESCE(best_score, 0), NULLIF(max_score, 0)) * 100
        ), 1
      )                                                               AS avgScore
    FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_quiz_best_attempts_and_completion_details\`
    WHERE batch_id = @batchId
      AND course_id = @courseId
    GROUP BY quiz_id, quiz_title, quiz_type
    ORDER BY quiz_id
  `, [
    { name: 'batchId',  value: batchId,  parameterType: { type: 'STRING' } },
    { name: 'courseId', value: courseId, parameterType: { type: 'STRING' } },
  ], `quizzes_${subjectKey}`);
  return rows;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SECTIONS  (from T_USERS grouped by section_id within a batch)
   Completion and quiz scores joined from T_UNITS / T_QUIZZES.
   Returns: section_key, id, name, students, adherence, completion, quizPass, avgScore
   ═══════════════════════════════════════════════════════════════════════════ */
async function getSectionsForBatch(batchKey) {
  const rows = await query(`
    WITH section_base AS (
      SELECT
        section_id,
        CONCAT(@batchKey, '||SEC||', section_id) AS section_key,
        COUNT(DISTINCT user_id)                  AS students
      FROM \`${D}.niat_and_intensive_offline_users_details\`
      WHERE batch_id = @batchKey AND section_id IS NOT NULL
      GROUP BY section_id
    ),
    user_sections AS (
      SELECT user_id, section_id
      FROM \`${D}.niat_and_intensive_offline_users_details\`
      WHERE batch_id = @batchKey AND section_id IS NOT NULL
    ),
    unit_by_section AS (
      SELECT
        us.section_id,
        ROUND(
          SAFE_DIVIDE(
            COUNTIF(CAST(un.is_completed AS BOOL)),
            NULLIF(COUNTIF(CAST(un.is_unlocked AS BOOL)), 0)
          ) * 100, 1
        ) AS completion
      FROM user_sections us
      JOIN \`${D}.curriculum_ops_niat_2025_users_batch_wise_unlocked_units_completion_details\` un
        ON us.user_id = un.user_id AND un.batch_id = @batchKey
      GROUP BY us.section_id
    ),
    week_by_section AS (
      SELECT
        us.section_id,
        ROUND(AVG(COALESCE(w.adherence_percentage, 0)), 1) AS adherence
      FROM user_sections us
      JOIN \`${D}.curriculum_ops_niat_2025_users_week_wise_session_completion_adherence_details\` w
        ON us.user_id = w.user_id AND w.batch_id = @batchKey
      GROUP BY us.section_id
    ),
    quiz_by_section AS (
      SELECT
        us.section_id,
        ROUND(
          SAFE_DIVIDE(
            COUNTIF(CAST(q.is_passed AS BOOL)),
            NULLIF(COUNT(q.quiz_id), 0)
          ) * 100, 1
        ) AS quiz_pass,
        ROUND(
          AVG(SAFE_DIVIDE(COALESCE(q.best_score, 0), NULLIF(q.max_score, 0)) * 100),
          1
        ) AS avg_score
      FROM user_sections us
      JOIN \`${D}.curriculum_ops_niat_2025_users_batch_wise_quiz_best_attempts_and_completion_details\` q
        ON us.user_id = q.user_id AND q.batch_id = @batchKey
      GROUP BY us.section_id
    )
    SELECT
      sb.section_key,
      sb.section_id           AS id,
      sb.section_id           AS name,
      sb.students,
      COALESCE(ws.adherence, 0)  AS adherence,
      COALESCE(us.completion, 0) AS completion,
      COALESCE(qs.quiz_pass, 0)  AS quizPass,
      COALESCE(qs.avg_score, 0)  AS avgScore
    FROM section_base sb
    LEFT JOIN unit_by_section  us ON sb.section_id = us.section_id
    LEFT JOIN week_by_section  ws ON sb.section_id = ws.section_id
    LEFT JOIN quiz_by_section  qs ON sb.section_id = qs.section_id
    ORDER BY sb.section_id ASC
  `, [{ name: 'batchKey', value: batchKey, parameterType: { type: 'STRING' } }],
  `sections_${batchKey}`);
  return rows;
}

/* ─── shared CTE for per-student aggregates in a batch ─────────────────────── */
// Requires @batchKey to be included in the outer query's params array.
function studentStatsCTEs() {
  return `
    unit_stats AS (
      SELECT
        user_id,
        COUNTIF(CAST(is_unlocked  AS BOOL)) AS unlocked,
        COUNTIF(CAST(is_completed AS BOOL)) AS completed,
        ROUND(
          SAFE_DIVIDE(
            COUNTIF(CAST(is_completed AS BOOL)),
            NULLIF(COUNTIF(CAST(is_unlocked AS BOOL)), 0)
          ) * 100, 1
        ) AS pct
      FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_unlocked_units_completion_details\`
      WHERE batch_id = @batchKey
      GROUP BY user_id
    ),
    quiz_stats AS (
      SELECT
        user_id,
        ROUND(
          AVG(SAFE_DIVIDE(COALESCE(best_score, 0), NULLIF(max_score, 0)) * 100), 1
        ) AS quiz_score
      FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_quiz_best_attempts_and_completion_details\`
      WHERE batch_id = @batchKey
      GROUP BY user_id
    ),
    assess_stats AS (
      SELECT
        user_id,
        ROUND(
          AVG(SAFE_DIVIDE(COALESCE(score, 0), NULLIF(max_score, 0)) * 100), 1
        ) AS assess_score
      FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_skill_and_graded_assessment_scores\`
      WHERE batch_id = @batchKey
      GROUP BY user_id
    )
  `;
}

/* ═══════════════════════════════════════════════════════════════════════════════
   STUDENTS FOR SECTION
   Returns: id, name, unlocked, completed, percent, quizScore, assessScore, status
   ═══════════════════════════════════════════════════════════════════════════ */
async function getStudentsForSection(batchKey, sectionId) {
  return query(`
    WITH base AS (
      SELECT user_id, user_name AS name
      FROM \`${D}.niat_and_intensive_offline_users_details\`
      WHERE batch_id = @batchKey AND section_id = @sectionId
    ),
    ${studentStatsCTEs()}
    SELECT
      b.user_id                       AS id,
      b.name,
      COALESCE(us.unlocked, 0)        AS unlocked,
      COALESCE(us.completed, 0)       AS completed,
      COALESCE(us.pct, 0)             AS percent,
      COALESCE(qs.quiz_score, 0)      AS quizScore,
      COALESCE(ass.assess_score, 0)   AS assessScore,
      CASE
        WHEN COALESCE(us.pct, 0) >= 80 AND COALESCE(qs.quiz_score, 0) >= 75 THEN 'excellent'
        WHEN COALESCE(us.pct, 0) >= 50 OR  COALESCE(qs.quiz_score, 0) >= 50 THEN 'on-track'
        ELSE 'at-risk'
      END                             AS status
    FROM base b
    LEFT JOIN unit_stats   us  ON b.user_id = us.user_id
    LEFT JOIN quiz_stats   qs  ON b.user_id = qs.user_id
    LEFT JOIN assess_stats ass ON b.user_id = ass.user_id
    ORDER BY us.pct DESC NULLS LAST
  `, [
    { name: 'batchKey',  value: batchKey,  parameterType: { type: 'STRING' } },
    { name: 'sectionId', value: sectionId, parameterType: { type: 'STRING' } },
  ], `students_${batchKey}_${sectionId}`);
}

/* ═══════════════════════════════════════════════════════════════════════════════
   ALL STUDENTS IN A BATCH  (used by QuizPanel)
   Returns: id, name, sectionId, unlocked, completed, percent, quizScore, assessScore, status
   ═══════════════════════════════════════════════════════════════════════════ */
async function getAllStudentsForBatch(batchKey) {
  return query(`
    WITH base AS (
      SELECT user_id, user_name AS name, COALESCE(section_id, 'default') AS section_id
      FROM \`${D}.niat_and_intensive_offline_users_details\`
      WHERE batch_id = @batchKey
    ),
    ${studentStatsCTEs()}
    SELECT
      b.user_id                       AS id,
      b.name,
      b.section_id                    AS sectionId,
      COALESCE(us.unlocked, 0)        AS unlocked,
      COALESCE(us.completed, 0)       AS completed,
      COALESCE(us.pct, 0)             AS percent,
      COALESCE(qs.quiz_score, 0)      AS quizScore,
      COALESCE(ass.assess_score, 0)   AS assessScore,
      CASE
        WHEN COALESCE(us.pct, 0) >= 80 AND COALESCE(qs.quiz_score, 0) >= 75 THEN 'excellent'
        WHEN COALESCE(us.pct, 0) >= 50 OR  COALESCE(qs.quiz_score, 0) >= 50 THEN 'on-track'
        ELSE 'at-risk'
      END                             AS status
    FROM base b
    LEFT JOIN unit_stats   us  ON b.user_id = us.user_id
    LEFT JOIN quiz_stats   qs  ON b.user_id = qs.user_id
    LEFT JOIN assess_stats ass ON b.user_id = ass.user_id
    ORDER BY us.pct DESC NULLS LAST
  `, [{ name: 'batchKey', value: batchKey, parameterType: { type: 'STRING' } }],
  `allstudents_${batchKey}`);
}

/* ═══════════════════════════════════════════════════════════════════════════════
   STUDENT TIMELINE  (from T_WEEKS per user, week-by-week activity)
   Returns: week, units, quizzes
   ═══════════════════════════════════════════════════════════════════════════ */
async function getStudentTimeline(studentId) {
  return query(`
    SELECT
      COALESCE(week_label, CONCAT('Wk ', CAST(week_number AS STRING))) AS week,
      SUM(COALESCE(completed_sessions, 0)) AS units,
      0                                    AS quizzes
    FROM \`${D}.curriculum_ops_niat_2025_users_week_wise_session_completion_adherence_details\`
    WHERE user_id = @studentId
    GROUP BY week_number, week_label
    ORDER BY week_number ASC
    LIMIT 20
  `, [{ name: 'studentId', value: studentId, parameterType: { type: 'STRING' } }],
  `timeline_${studentId}`);
}

/* ═══════════════════════════════════════════════════════════════════════════════
   STUDENT COURSE PROGRESS  (from T_UNITS joined with T_COURSES for name)
   Returns: c (course name), p (progress %)
   ═══════════════════════════════════════════════════════════════════════════ */
async function getStudentCourseProgress(studentId) {
  return query(`
    WITH unit_progress AS (
      SELECT
        u.course_id,
        ROUND(
          SAFE_DIVIDE(
            COUNTIF(CAST(u.is_completed AS BOOL)),
            NULLIF(COUNTIF(CAST(u.is_unlocked AS BOOL)), 0)
          ) * 100, 1
        ) AS progress
      FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_unlocked_units_completion_details\` u
      WHERE u.user_id = @studentId
      GROUP BY u.course_id
    )
    SELECT
      COALESCE(c.course_name, p.course_id) AS c,
      COALESCE(p.progress, 0)              AS p
    FROM unit_progress p
    LEFT JOIN (
      SELECT DISTINCT course_id, course_name
      FROM \`${D}.curriculum_ops_semester_subject_wise_portal_course_details\`
    ) c ON p.course_id = c.course_id
    ORDER BY p.progress DESC
    LIMIT 10
  `, [{ name: 'studentId', value: studentId, parameterType: { type: 'STRING' } }],
  `courseprog_${studentId}`);
}

/* ═══════════════════════════════════════════════════════════════════════════════
   STUDENT ASSESSMENTS  (from T_ASSESS per user)
   Returns: d (date), t (title), type, score
   ═══════════════════════════════════════════════════════════════════════════ */
async function getStudentAssessments(studentId) {
  return query(`
    SELECT
      CAST(assessment_date AS STRING)                                        AS d,
      COALESCE(assessment_title, 'Assessment')                               AS t,
      COALESCE(assessment_type, 'SKILL')                                     AS type,
      ROUND(
        SAFE_DIVIDE(COALESCE(score, 0), NULLIF(max_score, 0)) * 100, 1
      )                                                                      AS score
    FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_skill_and_graded_assessment_scores\`
    WHERE user_id = @studentId
    ORDER BY assessment_date DESC
    LIMIT 10
  `, [{ name: 'studentId', value: studentId, parameterType: { type: 'STRING' } }],
  `assessments_${studentId}`);
}

/* ═══════════════════════════════════════════════════════════════════════════════
   BATCH ASSESSMENTS  (from T_ASSESS aggregated at batch level)
   Returns: d, t, ty, s (section label), n (attempt count), sc (avg score)
   ═══════════════════════════════════════════════════════════════════════════ */
async function getBatchAssessments(batchKey) {
  return query(`
    SELECT
      CAST(MAX(assessment_date) AS STRING)                          AS d,
      COALESCE(assessment_title, 'Assessment')                      AS t,
      COALESCE(assessment_type, 'SKILL')                            AS ty,
      COALESCE(section_label, 'All')                                AS s,
      COUNT(DISTINCT user_id)                                       AS n,
      ROUND(
        AVG(SAFE_DIVIDE(COALESCE(score, 0), NULLIF(max_score, 0)) * 100), 1
      )                                                             AS sc
    FROM \`${D}.curriculum_ops_niat_2025_users_batch_wise_skill_and_graded_assessment_scores\`
    WHERE batch_id = @batchKey
    GROUP BY assessment_title, assessment_type, section_label
    ORDER BY MAX(assessment_date) DESC
    LIMIT 10
  `, [{ name: 'batchKey', value: batchKey, parameterType: { type: 'STRING' } }],
  `batchassess_${batchKey}`);
}

module.exports = {
  getUniversities,
  getBatchesForUniversity,
  getSemestersForBatch,
  getSubjectsForSemester,
  getWeekDelivery,
  getUnitsForSubject,
  getQuizzesForSubject,
  getSectionsForBatch,
  getStudentsForSection,
  getAllStudentsForBatch,
  getStudentTimeline,
  getStudentCourseProgress,
  getStudentAssessments,
  getBatchAssessments,
};
