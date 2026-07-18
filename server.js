const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const initSqlJs = require('sql.js');

const app = express();
const DB_PATH = path.join(__dirname, 'todo.db');

let db;

async function initializeDatabase() {
  const SQL = await initSqlJs({
    locateFile: file => path.join(__dirname, 'node_modules', 'sql.js', 'dist', file)
  });

  if (fs.existsSync(DB_PATH)) {
    const filebuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(filebuffer);
  } else {
    db = new SQL.Database();
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );`);
    saveDatabase();
  }
}

function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function queryAllTasks() {
  const result = db.exec('SELECT id, text, completed, created_at FROM tasks ORDER BY id;');
  if (!result || result.length === 0) return [];
  const { columns, values } = result[0];
  return values.map(row => columns.reduce((obj, col, idx) => {
    obj[col] = row[idx];
    return obj;
  }, {}));
}

function createTask(text) {
  const createdAt = new Date().toISOString();
  db.run('INSERT INTO tasks (text, completed, created_at) VALUES (?, ?, ?);', [text, 0, createdAt]);
  const idResult = db.exec('SELECT last_insert_rowid() AS id;');
  const id = idResult[0].values[0][0];
  saveDatabase();
  return { id, text, completed: false, createdAt };
}

function updateTask(id, completed) {
  db.run('UPDATE tasks SET completed = ? WHERE id = ?;', [completed ? 1 : 0, id]);
  const changed = db.getRowsModified();
  saveDatabase();
  return changed;
}

function deleteTaskById(id) {
  db.run('DELETE FROM tasks WHERE id = ?;', [id]);
  const changed = db.getRowsModified();
  saveDatabase();
  return changed;
}

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/tasks', (req, res) => {
  try {
    const tasks = queryAllTasks();
    res.json(tasks.map(task => ({
      id: task.id,
      text: task.text,
      completed: Boolean(task.completed),
      createdAt: task.created_at
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/api/tasks', (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Task text is required' });
  }

  try {
    const task = createTask(text.trim());
    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

app.patch('/api/tasks/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const { completed } = req.body;
  if (typeof completed !== 'boolean') {
    return res.status(400).json({ error: 'Completed state must be a boolean' });
  }

  try {
    const changed = updateTask(taskId, completed);
    if (changed === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({ id: taskId, completed });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

app.delete('/api/tasks/:id', (req, res) => {
  const taskId = Number(req.params.id);
  try {
    const changed = deleteTaskById(taskId);
    if (changed === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

initializeDatabase().then(() => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}).catch(error => {
  console.error('Database initialization failed:', error);
  process.exit(1);
});
