const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param || 'unknown',
    message: err.msg
  }));

  return next(ApiError.validationError(details, 'Invalid input data'));
}

module.exports = { validate };
