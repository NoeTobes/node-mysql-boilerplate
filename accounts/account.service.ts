import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Op } from 'sequelize';
import db from '../_helpers/db';
import Role from '../_helpers/role';
import { sendEmail } from '../_helpers/send-email';
import config from '../config.json';

const env = process.env.NODE_ENV || 'development';
const appConfig = (config as any)[env];

async function getAccount(id: number) {
  const account = await db.Account.findByPk(id);
  if (!account) throw 'Account not found';
  return account;
}

async function getRefreshToken(token: string) {
  const refreshToken = await db.RefreshToken.findOne({ where: { token } });
  if (!refreshToken) throw 'Invalid token';
  if (refreshToken.revokedAt) throw 'Token revoked';
  
  const account = await db.Account.findByPk(refreshToken.accountId);
  if (!account) throw 'Account not found';
  
  if (refreshToken.expiresAt < new Date()) throw 'Token expired';
  
  return refreshToken;
}

function randomTokenString() {
  return crypto.randomBytes(40).toString('hex');
}

function generateJwtToken(account: any) {
  return jwt.sign({ id: account.id, role: account.role }, appConfig.jwt.secret, {
    expiresIn: appConfig.jwt.expiresIn,
  });
}

async function generateRefreshToken(account: any, ipAddress: string) {
  const refreshToken = new db.RefreshToken({
    accountId: account.id,
    token: randomTokenString(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    createdByIp: ipAddress,
  });
  await refreshToken.save();
  return refreshToken;
}

function omitPassword(account: any) {
  const { passwordHash, ...accountWithoutPassword } = account;
  return accountWithoutPassword;
}

async function sendVerificationEmail(account: any, ipAddress: string) {
  const verifyUrl = `${appConfig.app.url}/accounts/verify-email?token=${account.verificationToken}`;
  const html = `
    <h1>Verify Your Email</h1>
    <p>Please click the link below to verify your email address:</p>
    <a href="${verifyUrl}">${verifyUrl}</a>
    <p>This link will expire in 24 hours.</p>
    <p>Registration from IP: ${ipAddress}</p>
  `;
  await sendEmail(account.email, 'Verify Your Email', html);
}

async function sendPasswordResetEmail(account: any, ipAddress: string) {
  const resetUrl = `${appConfig.app.url}/accounts/reset-password?token=${account.resetToken}`;
  const html = `
    <h1>Reset Your Password</h1>
    <p>Please click the link below to reset your password:</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>This link will expire in 24 hours.</p>
    <p>Request from IP: ${ipAddress}</p>
    <p>If you didn't request this, please ignore this email.</p>
  `;
  await sendEmail(account.email, 'Reset Your Password', html);
}

export default {
  async authenticate({ email, password, ipAddress }: { email: string; password: string; ipAddress: string }) {
    const account = await db.Account.scope('withHash').findOne({ where: { email } });
    
    if (!account || !(await account.validatePassword(password))) {
      throw 'Email or password is incorrect';
    }
    
    if (!account.isVerified) {
      throw 'Email not verified';
    }
    
    const jwtToken = generateJwtToken(account);
    const refreshToken = await generateRefreshToken(account, ipAddress);
    
    return {
      ...omitPassword(account.toJSON()),
      jwtToken,
      refreshToken: refreshToken.token,
    };
  },
  
  async refreshToken({ token, ipAddress }: { token: string; ipAddress: string }) {
    const refreshToken = await getRefreshToken(token);
    const account = await getAccount(refreshToken.accountId);
    
    const newRefreshToken = await generateRefreshToken(account, ipAddress);
    refreshToken.revokedAt = new Date();
    refreshToken.revokedByIp = ipAddress;
    refreshToken.replacedByToken = newRefreshToken.token;
    await refreshToken.save();
    
    const jwtToken = generateJwtToken(account);
    
    return {
      ...omitPassword(account.toJSON()),
      jwtToken,
      refreshToken: newRefreshToken.token,
    };
  },
  
  async revokeToken({ token, ipAddress }: { token: string; ipAddress: string }) {
    const refreshToken = await getRefreshToken(token);
    refreshToken.revokedAt = new Date();
    refreshToken.revokedByIp = ipAddress;
    await refreshToken.save();
  },
  
  async register(params: any, ipAddress: string) {
    if (await db.Account.findOne({ where: { email: params.email } })) {
      throw `Email ${params.email} is already registered`;
    }
    
    const account = new db.Account(params);
    account.passwordHash = bcrypt.hashSync(params.password, 10);
    account.verificationToken = randomTokenString();
    
    const isFirstAccount = (await db.Account.count()) === 0;
    account.role = isFirstAccount ? Role.Admin : Role.User;
    
    await account.save();
    await sendVerificationEmail(account, ipAddress);
  },
  
  async verifyEmail({ token }: { token: string }) {
    const account = await db.Account.findOne({ where: { verificationToken: token } });
    if (!account) throw 'Verification failed';
    
    account.isVerified = true;
    account.verificationToken = null;
    account.verifiedAt = new Date();
    await account.save();
  },
  
  async forgotPassword({ email }: { email: string }, ipAddress: string) {
    const account = await db.Account.findOne({ where: { email } });
    if (!account) return;
    
    account.resetToken = randomTokenString();
    account.resetTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await account.save();
    
    await sendPasswordResetEmail(account, ipAddress);
  },
  
  async resetPassword({ token, password }: { token: string; password: string }) {
    const account = await db.Account.findOne({
      where: {
        resetToken: token,
        resetTokenExpires: { [Op.gt]: new Date() },
      },
    });
    
    if (!account) throw 'Password reset failed';
    
    account.passwordHash = bcrypt.hashSync(password, 10);
    account.resetToken = null;
    account.resetTokenExpires = null;
    await account.save();
  },
  
  async getAll() {
    const accounts = await db.Account.findAll();
    return accounts.map((x: any) => omitPassword(x.toJSON()));
  },
  
  async getById(id: number) {
    const account = await getAccount(id);
    return omitPassword(account.toJSON());
  },
  
  async update(id: number, params: any) {
    const account = await getAccount(id);
    
    if (params.email && params.email !== account.email) {
      if (await db.Account.findOne({ where: { email: params.email } })) {
        throw `Email ${params.email} is already taken`;
      }
    }
    
    if (params.password) {
      params.passwordHash = bcrypt.hashSync(params.password, 10);
      delete params.password;
      delete params.confirmPassword;
    }
    
    Object.assign(account, params);
    await account.save();
    
    return omitPassword(account.toJSON());
  },
  
  async delete(id: number) {
    const account = await getAccount(id);
    await account.destroy();
  },
};