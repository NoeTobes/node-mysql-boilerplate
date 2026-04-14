"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = default_1;
const sequelize_1 = require("sequelize");
function default_1(sequelize, DataTypes) {
    class RefreshToken extends sequelize_1.Model {
        get isExpired() {
            return new Date() > this.expiresAt;
        }
        get isActive() {
            return !this.revokedAt && !this.isExpired;
        }
    }
    RefreshToken.init({
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        token: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        createdByIp: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        revokedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        revokedByIp: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        replacedByToken: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        accountId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    }, {
        sequelize,
        tableName: 'refreshTokens',
    });
    return RefreshToken;
}
