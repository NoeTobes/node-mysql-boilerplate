import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config.json';
import db from '../_helpers/db';

const env = process.env.NODE_ENV || 'development';
const jwtSecret = (config as any)[env].jwt.secret;

export default function authorize(roles: string[] = []) {
  return async (req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }
    
    try {
      const decoded: any = jwt.verify(token, jwtSecret);
      req.user = decoded;
      
      const account = await db.Account.findByPk(req.user.id);
      
      if (!account) {
        return res.status(401).json({ message: 'Account not found' });
      }
      
      req.user.role = account.role;
      req.user.ownsToken = (tokenId: number) => tokenId === req.user.id;
      
      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      
      next();
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
  };
}