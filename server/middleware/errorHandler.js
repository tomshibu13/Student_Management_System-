function errorHandler(err, req, res, next) {
  console.error("SERVER ERROR:", err.message);

  let statusCode = err.statusCode || 500;
  let message =
    err.message ||
    "An unexpected server error occurred";

  if (err.name === "ValidationError") {
    statusCode = 400;

    const errors = Object.values(err.errors).map(
      (el) => el.message
    );

    message = `Validation Error: ${errors.join(", ")}`;
  }

  if (err.code === 11000) {
    statusCode = 400;

    const duplicateField =
      Object.keys(err.keyValue)[0];

    message = `Duplicate Error: A record with that ${duplicateField} already exists.`;
  }

  if (err.name === "CastError") {
    statusCode = 404;

    message = `Resource not found. Invalid identifier: ${err.value}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;