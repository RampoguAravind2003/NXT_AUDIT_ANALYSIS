const express = require('express');
const router  = express.Router();
const bq      = require('../services/bigquery');

// GET /api/students/:studentId/timeline
router.get('/:studentId/timeline', async (req, res, next) => {
  try {
    const data = await bq.getStudentTimeline(req.params.studentId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/students/:studentId/course-progress
router.get('/:studentId/course-progress', async (req, res, next) => {
  try {
    const data = await bq.getStudentCourseProgress(req.params.studentId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/students/:studentId/assessments
router.get('/:studentId/assessments', async (req, res, next) => {
  try {
    const data = await bq.getStudentAssessments(req.params.studentId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
