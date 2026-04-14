import { Sequelize, DataTypes, Model, Optional } from 'sequelize';

export interface RefreshTokenAttributes {
  id: number;
  token: string;
  expiresAt: Date;
  createdByIp: string;
  revokedAt: Date | null;
  revokedByIp: string | null;
  replacedByToken: string | null;
  accountId: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface RefreshTokenCreationAttributes extends Optional<RefreshTokenAttributes, 'id'> {}

export default function (sequelize: Sequelize, DataTypes: typeof import('sequelize').DataTypes) {
  class RefreshToken extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes> {
    public id!: number;
    public token!: string;
    public expiresAt!: Date;
    public createdByIp!: string;
    public revokedAt!: Date | null;
    public revokedByIp!: string | null;
    public replacedByToken!: string | null;
    public accountId!: number;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
    
    get isExpired(): boolean {
      return new Date() > this.expiresAt;
    }
    
    get isActive(): boolean {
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