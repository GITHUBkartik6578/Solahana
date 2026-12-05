import ApiError from '../utils/ApiError.js';

/**
 * True on any server the public can reach. Render sets RENDER on its services, so a hosted server counts as public even
 * when its NODE_ENV says "development"; there the client never gets a stack trace or the text of an internal error.
 */
export const isPublicServer = () => process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);

/** A stack trace goes back in the response only when developing on your own machine. */
export const showStack = () => process.env.NODE_ENV === 'development' && !isPublicServer();

/**
 * Handle 404 Not Found Routes
 */
export const notFound = (req, res, next) => {
  const error = new ApiError(404, `API Route Not Found - ${req.originalUrl}`);
  next(error);
};

/**
 * Global Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
  let error = err;

  // Handle Mongoose Validation Errors
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message).join(', ');
    error = new ApiError(400, message || 'Validation Error');
  }

  // Handle Mongoose Cast Errors (invalid ObjectIds)
  if (err.name === 'CastError') {
    error = new ApiError(400, `Invalid ID format: ${err.value}`);
  }

  // Handle Mongo duplicate-key errors (e.g. two simultaneous sign-ups / subscriptions with the same email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'value';
    error = new ApiError(409, `That ${field} is already registered.`);
  }

  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode && error.statusCode !== 200 ? error.statusCode : 500;
    // Never leak internal error text (DB driver messages, stack details) to clients in production.
    const message =
      statusCode >= 500 && isPublicServer()
        ? 'Internal Server Error'
        : error.message || 'Internal Server Error';
    if (statusCode >= 500) console.error('[Server Error]', err);
    error = new ApiError(statusCode, message, [], err.stack);
  }

  const response = {
    statusCode: error.statusCode || 500,
    success: false,
    message: error.message || 'An error occurred',
    errors: error.errors || [],
    ...(showStack() && { stack: error.stack }),
  };

  res.status(error.statusCode || 500).json(response);
};
