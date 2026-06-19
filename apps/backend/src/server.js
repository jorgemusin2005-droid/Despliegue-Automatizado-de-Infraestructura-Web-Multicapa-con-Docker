import cors from 'cors';
import express from 'express';
import pool from './db/index.js';
import cache, { connectCache } from './services/cache.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const tasksCacheKey = 'tasks:all';
const cacheTtlSeconds = 60;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/tasks', async (_req, res) => {
  try {
    const cachedTasks = await cache.get(tasksCacheKey);

    if (cachedTasks) {
      return res.status(200).json({
        source: 'redis',
        data: JSON.parse(cachedTasks)
      });
    }

    const query = `
      SELECT
        tasks.id,
        tasks.title,
        tasks.status,
        tasks.created_at,
        tasks.updated_at,
        users.id AS user_id,
        users.username,
        users.email
      FROM tasks
      INNER JOIN users ON users.id = tasks.user_id
      ORDER BY tasks.id ASC;
    `;

    const { rows } = await pool.query(query);

    await cache.setEx(tasksCacheKey, cacheTtlSeconds, JSON.stringify(rows));

    return res.status(200).json({
      source: 'postgres',
      data: rows
    });
  } catch (error) {
    console.error('Failed to fetch tasks', error);

    return res.status(500).json({
      error: 'Failed to fetch tasks'
    });
  }
});

async function startServer() {
  try {
    await connectCache();

    app.listen(port, '0.0.0.0', () => {
      console.log(`Backend API listening on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start backend API', error);
    process.exit(1);
  }
}

startServer();

