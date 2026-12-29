import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details;

  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed.';
    details = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Database validation failed.';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}.`;
  } else if (err && err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || {});
    message = keys.length
      ? `A record with this ${keys.join(', ')} already exists.`
      : 'Duplicate record conflict.';
  } else if (err && err.name === 'MulterError') {
    statusCode = 400;
    message = err.message;
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[FitFlow Server Error]', err);
  }

  res.status(statusCode).json({
    error: message,
    ...(details ? { details } : {}),
  });
}
