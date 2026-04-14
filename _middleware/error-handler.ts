import { Request, Response, NextFunction } from 'express';

export default function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (typeof err === 'string') {
    const isNotFound = err.toLowerCase().endsWith('not found');
    const statusCode = isNotFound ? 404 : 400;
    return res.status(statusCode).json({ message: err });
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ message: 'Invalid Token' });
  }
  
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({ message: err.errors[0].message });
  }
  
  console.error(err);
  return res.status(500).json({ message: err.message });
}