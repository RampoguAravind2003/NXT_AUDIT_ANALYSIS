const express = require('express');
const router  = express.Router();
const bq      = require('../services/bigquery');

// GET /api/universities
router.get('/', async (req, res, next) => {
  try {
    const data = await bq.getUniversities();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /api/universities/:code/batches
router.get('/:code/batches', async (req, res, next) => {
  try {
    const data = await bq.getBatchesForUniversity(req.params.code);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;
