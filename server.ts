import express, { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { initDb } from './db';
import accountRouter from './accounts/account.routes';

const app = express();
const port = 4000;

app.use(express.json());
app.use(cookieParser());
app.use('/accounts', accountRouter);

app.get('/', (_req: Request, res: Response) => {
  res.json({ message: 'Node MySQL API is running' });
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

async function main() {
  console.log('Starting Node MySQL API...');
  console.log('Database initialization is running from the db module.');

  await initDb;
  console.log('Database module loaded successfully.');

  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});
