const express = require('express');
const router = express.Router();
const bq = require('../services/bigquery');

// ─── Summary / KPIs ──────────────────────────────────────────────────────────

/**
 * GET /api/analytics/summary
 * Returns top-level KPIs for the dashboard header cards.
 */
router.get('/summary', async (req, res, next) => {
  try {
    const [totalStudents, totalCourses, passRate] = await Promise.all([
      bq.getTotalStudents(),
      bq.getTotalCourses(),
      bq.getOverallPassRate(),
    ]);

    res.json({
      success: true,
      data: { totalStudents, totalCourses, passRate },
    });
  } catch (err) {
    next(err);
  }
});

// ─── Enrollment Endpoints ─────────────────────────────────────────────────────

/**
 * GET /api/analytics/enrollment/by-department
 */
router.get('/enrollment/by-department', async (req, res, next) => {
  try {
    const data = await bq.getEnrollmentByDepartment();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/analytics/enrollment/trend
 */
router.get('/enrollment/trend', async (req, res, next) => {
  try {
    const data = await bq.getEnrollmentTrend();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/analytics/enrollment/by-semester
 */
router.get('/enrollment/by-semester', async (req, res, next) => {
  try {
    const data = await bq.getEnrollmentBySemester();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// ─── Course Performance Endpoints ─────────────────────────────────────────────

/**
 * GET /api/analytics/courses/performance
 */
router.get('/courses/performance', async (req, res, next) => {
  try {
    const data = await bq.getCoursePerformance();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/analytics/courses/grade-distribution
 */
router.get('/courses/grade-distribution', async (req, res, next) => {
  try {
    const data = await bq.getGradeDistribution();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/analytics/courses/top?limit=5
 */
router.get('/courses/top', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);
    const data = await bq.getTopPerformingCourses(limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
