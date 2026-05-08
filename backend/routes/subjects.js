const express = require('express');
const router  = express.Router();
const bq      = require('../services/bigquery');

// GET /api/subjects/:subjectKey/week-delivery
router.get('/:subjectKey/week-delivery', async (req, res, next) => {
  try {
    const data = await bq.getWeekDelivery(req.params.subjectKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/subjects/:subjectKey/units
router.get('/:subjectKey/units', async (req, res, next) => {
  try {
    const data = await bq.getUnitsForSubject(req.params.subjectKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/subjects/:subjectKey/quizzes
router.get('/:subjectKey/quizzes', async (req, res, next) => {
  try {
    const data = await bq.getQuizzesForSubject(req.params.subjectKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
