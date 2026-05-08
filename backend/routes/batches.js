const express = require('express');
const router  = express.Router();
const bq      = require('../services/bigquery');

// GET /api/batches/:batchKey/semesters
router.get('/:batchKey/semesters', async (req, res, next) => {
  try {
    const data = await bq.getSemestersForBatch(req.params.batchKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/batches/:batchKey/sections
router.get('/:batchKey/sections', async (req, res, next) => {
  try {
    const data = await bq.getSectionsForBatch(req.params.batchKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/batches/:batchKey/sections/:sectionId/students
router.get('/:batchKey/sections/:sectionId/students', async (req, res, next) => {
  try {
    const { batchKey, sectionId } = req.params;
    const data = await bq.getStudentsForSection(batchKey, sectionId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/batches/:batchKey/students  (all students, for QuizPanel)
router.get('/:batchKey/students', async (req, res, next) => {
  try {
    const data = await bq.getAllStudentsForBatch(req.params.batchKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/batches/:batchKey/assessments
router.get('/:batchKey/assessments', async (req, res, next) => {
  try {
    const data = await bq.getBatchAssessments(req.params.batchKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
