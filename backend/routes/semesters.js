const express = require('express');
const router  = express.Router();
const bq      = require('../services/bigquery');

// GET /api/semesters/:semKey/subjects
router.get('/:semKey/subjects', async (req, res, next) => {
  try {
    const data = await bq.getSubjectsForSemester(req.params.semKey);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
