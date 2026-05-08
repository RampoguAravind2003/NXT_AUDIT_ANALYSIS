function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV !== 'production';
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} →`, err.message);
  if (isDev) console.error(err.stack);

  if (err.code === 403) return res.status(403).json({ success: false, error: 'BigQuery access denied.' });
  if (err.code === 404) return res.status(404).json({ success: false, error: 'BigQuery table not found.' });

  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    success: false,
    error: isDev ? err.message : 'Internal server error.',
    ...(isDev && { stack: err.stack }),
  });
}
module.exports = errorHandler;
