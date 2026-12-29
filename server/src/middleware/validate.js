export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(parsed.error);
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function sanitizeString(str = '') {
  return String(str).trim();
}
