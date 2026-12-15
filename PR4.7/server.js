import express from 'express';
import fs from 'node:fs';

const app = express();
const file = 'data/tasks.json';

app.use(express.json());
app.use(express.static('public'));

function getTasks() {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function saveTasks(tasks) {
  fs.writeFileSync(file, JSON.stringify(tasks, null, 2));
}

app.get('/api/tasks', (req, res) => res.json(getTasks()));

app.post('/api/tasks', (req, res) => {
  const { id, title, priority, done, updatedAt } = req.body;
  if (!id || !title) return res.status(400).json({ error: 'Не указан id или заголовок' });

  const tasks = getTasks();
  const existing = tasks.find(task => task.id === id);
  if (existing) return res.json(existing);

  const task = { id, title, priority, done, updatedAt };
  tasks.push(task);
  saveTasks(tasks);
  res.status(201).json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const tasks = getTasks();
  const task = tasks.find(item => item.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Задача не найдена' });

  for (const key of ['title', 'priority', 'done', 'updatedAt']) {
    if (key in req.body) task[key] = req.body[key];
  }
  saveTasks(tasks);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const tasks = getTasks();
  saveTasks(tasks.filter(task => task.id !== req.params.id));
  res.sendStatus(204);
});

app.listen(3000, () => console.log('http://localhost:3000'));
