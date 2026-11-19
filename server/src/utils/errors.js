export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL', details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHENTICATED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict occurred', code = 'CONFLICT', details = null) {
    super(message, 409, code, details);
  }
}

export class IllegalTransitionError extends ConflictError {
  constructor(message = 'Illegal status transition') {
    super(message, 'ILLEGAL_TRANSITION');
  }
}

export class CapacityExceededError extends ConflictError {
  constructor(message = 'Recipient capacity exceeded') {
    super(message, 'CAPACITY_EXCEEDED');
  }
}

export class QuantityExceededError extends ConflictError {
  constructor(message = 'Listing quantity exceeded') {
    super(message, 'QUANTITY_EXCEEDED');
  }
}

export class RateLimitedError extends AppError {
  constructor(message = 'Too many requests, please try again later') {
    super(message, 429, 'RATE_LIMITED');
  }
}
