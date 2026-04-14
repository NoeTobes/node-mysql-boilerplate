"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const joi_1 = __importDefault(require("joi"));
const account_service_1 = __importDefault(require("./account.service"));
const authorize_1 = __importDefault(require("../_middleware/authorize"));
const validate_request_1 = __importDefault(require("../_middleware/validate-request"));
const role_1 = __importDefault(require("../_helpers/role"));
const express_1 = __importDefault(require("express"));
const router = express_1.default.Router();
// Helper functions
function setTokenCookie(res, token) {
    const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
    };
    res.cookie('refreshToken', token, cookieOptions);
}
function getTokenFromRequest(req) {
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
router.post('/register', (req, res, next) => {
    const schema = joi_1.default.object({
        title: joi_1.default.string().valid('Mr', 'Mrs', 'Miss', 'Ms', 'Dr').required(),
        firstName: joi_1.default.string().required(),
        lastName: joi_1.default.string().required(),
        email: joi_1.default.string().email().required(),
        password: joi_1.default.string().min(6).required(),
        confirmPassword: joi_1.default.string().valid(joi_1.default.ref('password')).required(),
        acceptTerms: joi_1.default.boolean().valid(true).required(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        const ipAddress = req.ip || req.socket.remoteAddress || '';
        await account_service_1.default.register(req.body, ipAddress);
        res.json({ message: 'Registration successful, please check your email for verification instructions' });
    }
    catch (err) {
        next(err);
    }
});
// ==================== VERIFY EMAIL ====================
router.post('/verify-email', (req, res, next) => {
    const schema = joi_1.default.object({
        token: joi_1.default.string().required(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        await account_service_1.default.verifyEmail(req.body);
        res.json({ message: 'Verification successful, you can now login' });
    }
    catch (err) {
        next(err);
    }
});
// ==================== AUTHENTICATE ====================
router.post('/authenticate', (req, res, next) => {
    const schema = joi_1.default.object({
        email: joi_1.default.string().email().required(),
        password: joi_1.default.string().required(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        const ipAddress = req.ip || req.socket.remoteAddress || '';
        const result = await account_service_1.default.authenticate({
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
    }
    catch (err) {
        next(err);
    }
});
// ==================== REFRESH TOKEN ====================
router.post('/refresh-token', async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);
        const ipAddress = req.ip || req.socket.remoteAddress || '';
        if (!token) {
            throw 'Refresh token is required';
        }
        const result = await account_service_1.default.refreshToken({ token, ipAddress });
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
    }
    catch (err) {
        next(err);
    }
});
// ==================== REVOKE TOKEN ====================
router.post('/revoke-token', (0, authorize_1.default)(), (req, res, next) => {
    const schema = joi_1.default.object({
        token: joi_1.default.string(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        const token = req.body.token || getTokenFromRequest(req);
        const ipAddress = req.ip || req.socket.remoteAddress || '';
        if (!token) {
            throw 'Token is required';
        }
        if (!req.user.ownsToken(token) && req.user.role !== role_1.default.Admin) {
            throw 'Unauthorized';
        }
        await account_service_1.default.revokeToken({ token, ipAddress });
        res.json({ message: 'Token revoked' });
    }
    catch (err) {
        next(err);
    }
});
// ==================== FORGOT PASSWORD ====================
router.post('/forgot-password', (req, res, next) => {
    const schema = joi_1.default.object({
        email: joi_1.default.string().email().required(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        const ipAddress = req.ip || req.socket.remoteAddress || '';
        await account_service_1.default.forgotPassword(req.body, ipAddress);
        res.json({ message: 'Please check your email for password reset instructions' });
    }
    catch (err) {
        next(err);
    }
});
// ==================== RESET PASSWORD ====================
router.post('/reset-password', (req, res, next) => {
    const schema = joi_1.default.object({
        token: joi_1.default.string().required(),
        password: joi_1.default.string().min(6).required(),
        confirmPassword: joi_1.default.string().valid(joi_1.default.ref('password')).required(),
    });
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        await account_service_1.default.resetPassword(req.body);
        res.json({ message: 'Password reset successful, you can now login' });
    }
    catch (err) {
        next(err);
    }
});
// ==================== GET ALL ACCOUNTS (Admin only) ====================
router.get('/', (0, authorize_1.default)([role_1.default.Admin]), async (req, res, next) => {
    try {
        const accounts = await account_service_1.default.getAll();
        res.json(accounts);
    }
    catch (err) {
        next(err);
    }
});
// ==================== GET BY ID ====================
router.get('/:id', (0, authorize_1.default)(), async (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        if (id !== req.user.id && req.user.role !== role_1.default.Admin) {
            throw 'Unauthorized';
        }
        const account = await account_service_1.default.getById(id);
        res.json(account);
    }
    catch (err) {
        next(err);
    }
});
// ==================== UPDATE ACCOUNT ====================
router.put('/:id', (0, authorize_1.default)(), (req, res, next) => {
    const schema = joi_1.default.object({
        title: joi_1.default.string().valid('Mr', 'Mrs', 'Miss', 'Ms', 'Dr'),
        firstName: joi_1.default.string(),
        lastName: joi_1.default.string(),
        email: joi_1.default.string().email(),
        password: joi_1.default.string().min(6),
        confirmPassword: joi_1.default.string().valid(joi_1.default.ref('password')),
        role: joi_1.default.string().valid('Admin', 'User'),
    }).min(1);
    (0, validate_request_1.default)(req, res, next, schema);
}, async (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        if (id !== req.user.id && req.user.role !== role_1.default.Admin) {
            throw 'Unauthorized';
        }
        if (req.body.role && req.user.role !== role_1.default.Admin) {
            delete req.body.role;
        }
        const account = await account_service_1.default.update(id, req.body);
        res.json(account);
    }
    catch (err) {
        next(err);
    }
});
// ==================== DELETE ACCOUNT ====================
router.delete('/:id', (0, authorize_1.default)(), async (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        if (id !== req.user.id && req.user.role !== role_1.default.Admin) {
            throw 'Unauthorized';
        }
        await account_service_1.default.delete(id);
        res.json({ message: 'Account deleted successfully' });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
