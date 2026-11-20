export const validateBody = (schema) => (req, res, next) => {
  try {
    const strictSchema = schema && typeof schema.strict === 'function' ? schema.strict() : schema;
    req.body = strictSchema.parse(req.body);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateQuery = (schema) => (req, res, next) => {
  try {
    req.query = schema.parse(req.query);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateParams = (schema) => (req, res, next) => {
  try {
    req.params = schema.parse(req.params);
    next();
  } catch (err) {
    next(err);
  }
};
