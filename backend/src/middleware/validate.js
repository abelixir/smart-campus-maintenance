const { validationResult } = require('express-validator');

// validate([rules]) returns the rules plus a handler that rejects bad input with a 400
const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();

    res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  },
];

module.exports = validate;