"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = authorize;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_json_1 = __importDefault(require("../config.json"));
const db_1 = __importDefault(require("../_helpers/db"));
const env = process.env.NODE_ENV || 'development';
const jwtSecret = config_json_1.default[env].jwt.secret;
function authorize(roles = []) {
    return async (req, res, next) => {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
            req.user = decoded;
            const account = await db_1.default.Account.findByPk(req.user.id);
            if (!account) {
                return res.status(401).json({ message: 'Account not found' });
            }
            req.user.role = account.role;
            req.user.ownsToken = (tokenId) => tokenId === req.user.id;
            if (roles.length && !roles.includes(req.user.role)) {
                return res.status(401).json({ message: 'Unauthorized' });
            }
            next();
        }
        catch (err) {
            return res.status(401).json({ message: 'Invalid token' });
        }
    };
}
