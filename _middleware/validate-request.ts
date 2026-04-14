import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

export default function validateRequest(req: Request, res: Response, next: NextFunction, schema: Joi.ObjectSchema) {
  const options = {
    abortEarly: false,
    allowUnknown: true,
    stripUnknown: true,
  };
  
  const { error, value } = schema.validate(req.body, options);
  
  if (error) {
    const errorMessage = error.details.map(x => x.message).join(', ');
    next(errorMessage);
  } else {
    req.body = value;
    next();
  }
}