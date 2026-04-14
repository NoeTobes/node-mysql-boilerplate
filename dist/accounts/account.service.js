"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const sequelize_1 = require("sequelize");
const db_1 = __importDefault(require("../_helpers/db"));
const role_1 = __importDefault(require("../_helpers/role"));
const send_email_1 = require("../_helpers/send-email");
const config_json_1 = __importDefault(require("../config.json"));
const env = process.env.NODE_ENV || 'development';
const appConfig = config_json_1.default[env];
async function getAccount(id) {
    const account = await db_1.default.Account.findByPk(id);
    if (!account)
        throw 'Account not found';
    return account;
}
async function getRefreshToken(token) {
    const refreshToken = await db_1.default.RefreshToken.findOne({ where: { token } });
    if (!refreshToken)
        throw 'Invalid token';
    if (refreshToken.revokedAt)
        throw 'Token revoked';
    const account = await db_1.default.Account.findByPk(refreshToken.accountId);
    if (!account)
        throw 'Account not found';
    if (refreshToken.expiresAt < new Date())
        throw 'Token expired';
    return refreshToken;
}
function randomTokenString() {
    return crypto_1.default.randomBytes(40).toString('hex');
}
function generateJwtToken(account) {
    return jsonwebtoken_1.default.sign({ id: account.id, role: account.role }, appConfig.jwt.secret, {
        expiresIn: appConfig.jwt.expiresIn,
    });
}
async function generateRefreshToken(account, ipAddress) {
    const refreshToken = new db_1.default.RefreshToken({
        accountId: account.id,
        token: randomTokenString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdByIp: ipAddress,
    });
    await refreshToken.save();
    return refreshToken;
}
function omitPassword(account) {
    const { passwordHash, ...accountWithoutPassword } = account;
    return accountWithoutPassword;
}
async function sendVerificationEmail(account, ipAddress) {
    const verifyUrl = `${appConfig.app.url}/accounts/verify-email?token=${account.verificationToken}`;
    const html = `
    <h1>Verify Your Email</h1>
    <p>Please click the link below to verify your email address:</p>
    <a href="${verifyUrl}">${verifyUrl}</a>
    <p>This link will expire in 24 hours.</p>
    <p>Registration from IP: ${ipAddress}</p>
  `;
    await (0, send_email_1.sendEmail)(account.email, 'Verify Your Email', html);
}
async function sendPasswordResetEmail(account, ipAddress) {
    const resetUrl = `${appConfig.app.url}/accounts/reset-password?token=${account.resetToken}`;
    const html = `
    <h1>Reset Your Password</h1>
    <p>Please click the link below to reset your password:</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>This link will expire in 24 hours.</p>
    <p>Request from IP: ${ipAddress}</p>
    <p>If you didn't request this, please ignore this email.</p>
  `;
    await (0, send_email_1.sendEmail)(account.email, 'Reset Your Password', html);
}
exports.default = {
    async authenticate({ email, password, ipAddress }) {
        const account = await db_1.default.Account.scope('withHash').findOne({ where: { email } });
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
    async refreshToken({ token, ipAddress }) {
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
    async revokeToken({ token, ipAddress }) {
        const refreshToken = await getRefreshToken(token);
        refreshToken.revokedAt = new Date();
        refreshToken.revokedByIp = ipAddress;
        await refreshToken.save();
    },
    async register(params, ipAddress) {
        if (await db_1.default.Account.findOne({ where: { email: params.email } })) {
            throw `Email ${params.email} is already registered`;
        }
        const account = new db_1.default.Account(params);
        account.passwordHash = bcryptjs_1.default.hashSync(params.password, 10);
        account.verificationToken = randomTokenString();
        const isFirstAccount = (await db_1.default.Account.count()) === 0;
        account.role = isFirstAccount ? role_1.default.Admin : role_1.default.User;
        await account.save();
        await sendVerificationEmail(account, ipAddress);
    },
    async verifyEmail({ token }) {
        const account = await db_1.default.Account.findOne({ where: { verificationToken: token } });
        if (!account)
            throw 'Verification failed';
        account.isVerified = true;
        account.verificationToken = null;
        account.verifiedAt = new Date();
        await account.save();
    },
    async forgotPassword({ email }, ipAddress) {
        const account = await db_1.default.Account.findOne({ where: { email } });
        if (!account)
            return;
        account.resetToken = randomTokenString();
        account.resetTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await account.save();
        await sendPasswordResetEmail(account, ipAddress);
    },
    async resetPassword({ token, password }) {
        const account = await db_1.default.Account.findOne({
            where: {
                resetToken: token,
                resetTokenExpires: { [sequelize_1.Op.gt]: new Date() },
            },
        });
        if (!account)
            throw 'Password reset failed';
        account.passwordHash = bcryptjs_1.default.hashSync(password, 10);
        account.resetToken = null;
        account.resetTokenExpires = null;
        await account.save();
    },
    async getAll() {
        const accounts = await db_1.default.Account.findAll();
        return accounts.map((x) => omitPassword(x.toJSON()));
    },
    async getById(id) {
        const account = await getAccount(id);
        return omitPassword(account.toJSON());
    },
    async update(id, params) {
        const account = await getAccount(id);
        if (params.email && params.email !== account.email) {
            if (await db_1.default.Account.findOne({ where: { email: params.email } })) {
                throw `Email ${params.email} is already taken`;
            }
        }
        if (params.password) {
            params.passwordHash = bcryptjs_1.default.hashSync(params.password, 10);
            delete params.password;
            delete params.confirmPassword;
        }
        Object.assign(account, params);
        await account.save();
        return omitPassword(account.toJSON());
    },
    async delete(id) {
        const account = await getAccount(id);
        await account.destroy();
    },
};
