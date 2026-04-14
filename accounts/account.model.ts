import { Sequelize, DataTypes, Model, Optional } from 'sequelize';
import bcrypt from 'bcryptjs';

export interface AccountAttributes {
  id: number;
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: string;
  isVerified: boolean;
  verificationToken: string | null;
  verifiedAt: Date | null;
  resetToken: string | null;
  resetTokenExpires: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AccountCreationAttributes extends Optional<AccountAttributes, 'id'> {}

export default function (sequelize: Sequelize, DataTypes: typeof import('sequelize').DataTypes) {
  class Account extends Model<AccountAttributes, AccountCreationAttributes> {
    public id!: number;
    public title!: string;
    public firstName!: string;
    public lastName!: string;
    public email!: string;
    public passwordHash!: string;
    public role!: string;
    public isVerified!: boolean;
    public verificationToken!: string | null;
    public verifiedAt!: Date | null;
    public resetToken!: string | null;
    public resetTokenExpires!: Date | null;
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
    
    async validatePassword(password: string): Promise<boolean> {
      return bcrypt.compare(password, this.passwordHash);
    }
  }
  
  Account.init({
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.ENUM('Mr', 'Mrs', 'Miss', 'Ms', 'Dr'),
      allowNull: false,
    },
    firstName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('Admin', 'User'),
      allowNull: false,
      defaultValue: 'User',
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    verificationToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    verifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resetToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resetTokenExpires: {
      type: DataTypes.DATE,
      allowNull: true,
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
    tableName: 'accounts',
    defaultScope: {
      attributes: { exclude: ['passwordHash'] },
    },
    scopes: {
      withHash: {
        attributes: { include: ['passwordHash'] },
      },
    },
  });
  
  return Account;
}