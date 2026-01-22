/**
 * Error Classes for Foundry API
 * Per Architecture ADR-005 (Response Envelope Design)
 * All errors extend AppError and are handled by global error handler
 */

/**
 * Base error class for all application errors.
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 400 Bad Request - Client sent invalid data
 */
export class BadRequestError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'BAD_REQUEST', message, details);
  }
}

/**
 * 400 Validation Error - Input validation failed
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

/**
 * 401 Unauthorized - Authentication required or failed
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required', details?: unknown) {
    super(401, 'UNAUTHORIZED', message, details);
  }
}

/**
 * 401 Invalid Credentials - Email or password incorrect
 */
export class InvalidCredentialsError extends AppError {
  constructor(message: string = 'Invalid email or password', details?: unknown) {
    super(401, 'INVALID_CREDENTIALS', message, details);
  }
}

/**
 * 403 Forbidden - User lacks permission
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied', details?: unknown) {
    super(403, 'FORBIDDEN', message, details);
  }
}

/**
 * 403 Email Not Verified - Email verification required
 */
export class EmailNotVerifiedError extends AppError {
  constructor(message: string = 'Email verification required', details?: unknown) {
    super(403, 'EMAIL_NOT_VERIFIED', message, details);
  }
}

/**
 * 404 Not Found - Resource does not exist
 */
export class NotFoundError extends AppError {
  constructor(resource: string, details?: unknown) {
    super(404, 'NOT_FOUND', `${resource} not found`, details);
  }
}

/**
 * 409 Conflict - Resource already exists or state conflict
 */
export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(409, 'CONFLICT', message, details);
  }
}

/**
 * 409 Email Already Exists
 */
export class EmailAlreadyExistsError extends AppError {
  constructor(message: string = 'Email already registered', details?: unknown) {
    super(409, 'EMAIL_ALREADY_EXISTS', message, details);
  }
}

/**
 * 409 Project Name Exists
 */
export class ProjectNameExistsError extends AppError {
  constructor(message: string = 'Project name already exists', details?: unknown) {
    super(409, 'PROJECT_NAME_EXISTS', message, details);
  }
}

/**
 * 409 Invitation Already Exists
 */
export class InvitationAlreadyExistsError extends AppError {
  constructor(message: string = 'An invitation for this email already exists', details?: unknown) {
    super(409, 'INVITATION_ALREADY_EXISTS', message, details);
  }
}

/**
 * 409 User Already Member
 */
export class UserAlreadyMemberError extends AppError {
  constructor(message: string = 'User is already a member of this organization', details?: unknown) {
    super(409, 'USER_ALREADY_MEMBER', message, details);
  }
}

/**
 * 400 Invalid Token - Token not found, expired, or invalid
 */
export class InvalidTokenError extends AppError {
  constructor(message: string = 'Invalid or expired token', details?: unknown) {
    super(400, 'INVALID_TOKEN', message, details);
  }
}

/**
 * 400 Invalid Operation - Operation not allowed in current state
 */
export class InvalidOperationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'INVALID_OPERATION', message, details);
  }
}

/**
 * 413 Payload Too Large - File or request too large
 */
export class PayloadTooLargeError extends AppError {
  constructor(message: string = 'File too large', details?: unknown) {
    super(413, 'PAYLOAD_TOO_LARGE', message, details);
  }
}

/**
 * 415 Unsupported Media Type - File type not supported
 */
export class UnsupportedMediaTypeError extends AppError {
  constructor(message: string = 'Unsupported file type', details?: unknown) {
    super(415, 'UNSUPPORTED_MEDIA_TYPE', message, details);
  }
}

/**
 * 422 Unprocessable Entity - Semantic validation failed
 */
export class UnprocessableEntityError extends AppError {
  constructor(message: string, details?: unknown) {
    super(422, 'UNPROCESSABLE_ENTITY', message, details);
  }
}

/**
 * 500 Internal Server Error - Unexpected server error
 */
export class InternalServerError extends AppError {
  constructor(message: string = 'Internal server error', details?: unknown) {
    super(500, 'INTERNAL_SERVER_ERROR', message, details);
  }
}
