import { Sequelize, DataTypes } from 'sequelize';
import config from '../config.json';
import path from 'path';

const env = process.env.NODE_ENV || 'development';
const dbConfig = (config as any)[env];

let sequelize: Sequelize;
let Account: any;
let RefreshToken: any;

async function createDatabaseIfNotExists() {
  const { host, port, user, password, database } = dbConfig.db;
  
  const tempSequelize = new Sequelize({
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

export async function initialize() {
  await createDatabaseIfNotExists();
  
  const { host, port, user, password, database } = dbConfig.db;
  
  sequelize = new Sequelize(database, user, password, {
    host,
    port,
    dialect: 'mysql',
    logging: false,
  });
  
  // Dynamic imports to avoid circular dependencies
  const accountModelModule = await import('../accounts/account.model');
  const refreshTokenModelModule = await import('../accounts/refresh-token.model');
  
  Account = accountModelModule.default(sequelize, DataTypes);
  RefreshToken = refreshTokenModelModule.default(sequelize, DataTypes);
  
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

export default dbObject;