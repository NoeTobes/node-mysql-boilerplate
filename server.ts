import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import db from './_helpers/db';
import errorHandler from './_middleware/error-handler';
import swaggerRouter from './_helpers/swagger';
import accountsRouter from './accounts/accounts.controller';

dotenv.config();

const app = express();
const port = process.env.PORT || 4001;

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api-docs', swaggerRouter);
app.use('/accounts', accountsRouter);
app.use(errorHandler);

async function startServer() {
  try {
    await db.initialize();
    console.log('Database connected successfully');
    
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
      console.log(`Swagger documentation available at http://localhost:${port}/api-docs`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();