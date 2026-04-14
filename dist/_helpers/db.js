"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initialize = initialize;
const sequelize_1 = require("sequelize");
const config_json_1 = __importDefault(require("../config.json"));
const env = process.env.NODE_ENV || 'development';
const dbConfig = config_json_1.default[env];
let sequelize;
let Account;
let RefreshToken;
async function createDatabaseIfNotExists() {
    const { host, port, user, password, database } = dbConfig.db;
    const tempSequelize = new sequelize_1.Sequelize({
        dialect: 'mysql',
        host,
        port,
        username: user,
        password,
        logging: false,
    });
    await tempSequelize.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
    await tempSequelize.close();
}
async function initialize() {
    await createDatabaseIfNotExists();
    const { host, port, user, password, database } = dbConfig.db;
    sequelize = new sequelize_1.Sequelize(database, user, password, {
        host,
        port,
        dialect: 'mysql',
        logging: false,
    });
    // Dynamic imports to avoid circular dependencies
    const accountModelModule = await Promise.resolve().then(() => __importStar(require('../accounts/account.model')));
    const refreshTokenModelModule = await Promise.resolve().then(() => __importStar(require('../accounts/refresh-token.model')));
    Account = accountModelModule.default(sequelize, sequelize_1.DataTypes);
    RefreshToken = refreshTokenModelModule.default(sequelize, sequelize_1.DataTypes);
    Account.hasMany(RefreshToken, { foreignKey: 'accountId', onDelete: 'CASCADE' });
    RefreshToken.belongsTo(Account, { foreignKey: 'accountId' });
    await sequelize.sync({ alter: true });
    console.log('Database synchronized');
    return { sequelize, Account, RefreshToken };
}
const dbObject = {
    initialize,
    getSequelize: () => sequelize,
    get Account() { return Account; },
    get RefreshToken() { return RefreshToken; },
};
exports.default = dbObject;
