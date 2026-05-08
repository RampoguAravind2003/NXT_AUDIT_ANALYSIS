require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const compression= require('compression');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

const universitiesRouter = require('./routes/universities');
const batchesRouter      = require('./routes/batches');
const semestersRouter    = require('./routes/semesters');
const subjectsRouter     = require('./routes/subjects');
const studentsRouter     = require('./routes/students');
const errorHandler       = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Security & utilities ─────────────────────────────────────────────────────
app.use(helmet());
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowed = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',').map(o => o.trim());

app.use(cors({
  origin: (origin, cb) => (!origin || allowed.includes(origin)) ? cb(null, true) : cb(new Error('CORS blocked')),
  methods: ['GET'],
}));

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000, max: 300,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: 'Too many requests.' },
}));

app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

app.use('/api/universities', universitiesRouter);
app.use('/api/batches',      batchesRouter);
app.use('/api/semesters',    semestersRouter);
app.use('/api/subjects',     subjectsRouter);
app.use('/api/students',     studentsRouter);

app.use((req, res) => res.status(404).json({ success: false, error: `${req.originalUrl} not found` }));
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`NxtWave Analytics API  →  http://localhost:${PORT}`);
  console.log(`BigQuery project       →  ${process.env.BQ_PROJECT_ID || '⚠ NOT SET'}`);
  console.log(`Dataset                →  ${process.env.BQ_DATASET    || 'nxtwave_analytics'}`);
});
