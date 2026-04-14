import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import accountService from './account.service';
import authorize from '../_middleware/authorize';
import validateRequest from '../_middleware/validate-request';
import Role from '../_helpers/role';
import express from 'express';

const router = express.Router();

// Helper functions
function setTokenCookie(res: Response, token: string) {
  const cookieOptions = {
    httpOnly: true,
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
  };
  res.cookie('refreshToken', token, cookieOptions);
}

function getTokenFromRequest(req: any): string | null {
  if (req.cookies && req.cookies.refreshToken) {
    return req.cookies.refreshToken;
  }
  
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  return null;
}

// ==================== REGISTER ====================
router.post('/register', (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    title: Joi.string().valid('Mr', 'Mrs', 'Miss', 'Ms', 'Dr').required(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
    acceptTerms: Joi.boolean().valid(true).required(),
  });
  validateRequest(req, res, next, schema);
}, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    await accountService.register(req.body, ipAddress);
    res.json({ message: 'Registration successful, please check your email for verification instructions' });
  } catch (err) {
    next(err);
  }
});

// ==================== VERIFY EMAIL ====================
router.post('/verify-email', (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    token: Joi.string().required(),
  });
  validateRequest(req, res, next, schema);
}, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await accountService.verifyEmail(req.body);
    res.json({ message: 'Verification successful, you can now login' });
  } catch (err) {
    next(err);
  }
});

// ==================== AUTHENTICATE ====================
router.post('/authenticate', (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  });
  validateRequest(req, res, next, schema);
}, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    const result = await accountService.authenticate({
      email: req.body.email,
      password: req.body.password,
      ipAddress,
    });
    
    setTokenCookie(res, result.refreshToken);
    res.json({
      id: result.id,
      title: result.title,
      firstName: result.firstName,
      lastName: result.lastName,
      email: result.email,
      role: result.role,
      isVerified: result.isVerified,
      jwtToken: result.jwtToken,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== REFRESH TOKEN ====================
router.post('/refresh-token', async (req: any, res: Response, next: NextFunction) => {
  try {
    const token = getTokenFromRequest(req);
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    
    if (!token) {
      throw 'Refresh token is required';
    }
    
    const result = await accountService.refreshToken({ token, ipAddress });
    setTokenCookie(res, result.refreshToken);
    res.json({
      id: result.id,
      title: result.title,
      firstName: result.firstName,
      lastName: result.lastName,
      email: result.email,
      role: result.role,
      jwtToken: result.jwtToken,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== REVOKE TOKEN ====================
router.post('/revoke-token', authorize(), (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    token: Joi.string(),
  });
  validateRequest(req, res, next, schema);
}, async (req: any, res: Response, next: NextFunction) => {
  try {
    const token = req.body.token || getTokenFromRequest(req);
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    
    if (!token) {
      throw 'Token is required';
    }
    
    if (!req.user.ownsToken(token) && req.user.role !== Role.Admin) {
      throw 'Unauthorized';
    }
    
    await accountService.revokeToken({ token, ipAddress });
    res.json({ message: 'Token revoked' });
  } catch (err) {
    next(err);
  }
});

// ==================== FORGOT PASSWORD ====================
router.post('/forgot-password', (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
  });
  validateRequest(req, res, next, schema);
}, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    await accountService.forgotPassword(req.body, ipAddress);
    res.json({ message: 'Please check your email for password reset instructions' });
  } catch (err) {
    next(err);
  }
});

// ==================== RESET PASSWORD ====================
router.post('/reset-password', (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    token: Joi.string().required(),
    password: Joi.string().min(6).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
  });
  validateRequest(req, res, next, schema);
}, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await accountService.resetPassword(req.body);
    res.json({ message: 'Password reset successful, you can now login' });
  } catch (err) {
    next(err);
  }
});

// ==================== GET ALL ACCOUNTS (Admin only) ====================
router.get('/', authorize([Role.Admin]), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const accounts = await accountService.getAll();
    res.json(accounts);
  } catch (err) {
    next(err);
  }
});

// ==================== GET BY ID ====================
router.get('/:id', authorize(), async (req: any, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    
    if (id !== req.user.id && req.user.role !== Role.Admin) {
      throw 'Unauthorized';
    }
    
    const account = await accountService.getById(id);
    res.json(account);
  } catch (err) {
    next(err);
  }
});

// ==================== UPDATE ACCOUNT ====================
router.put('/:id', authorize(), (req: Request, res: Response, next: NextFunction) => {
  const schema = Joi.object({
    title: Joi.string().valid('Mr', 'Mrs', 'Miss', 'Ms', 'Dr'),
    firstName: Joi.string(),
    lastName: Joi.string(),
    email: Joi.string().email(),
    password: Joi.string().min(6),
    confirmPassword: Joi.string().valid(Joi.ref('password')),
    role: Joi.string().valid('Admin', 'User'),
  }).min(1);
  validateRequest(req, res, next, schema);
}, async (req: any, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    
    if (id !== req.user.id && req.user.role !== Role.Admin) {
      throw 'Unauthorized';
    }
    
    if (req.body.role && req.user.role !== Role.Admin) {
      delete req.body.role;
    }
    
    const account = await accountService.update(id, req.body);
    res.json(account);
  } catch (err) {
    next(err);
  }
});

// ==================== DELETE ACCOUNT ====================
router.delete('/:id', authorize(), async (req: any, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    
    if (id !== req.user.id && req.user.role !== Role.Admin) {
      throw 'Unauthorized';
    }
    
    await accountService.delete(id);
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;