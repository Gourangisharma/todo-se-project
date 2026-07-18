const API_BASE = 'tasks.php';

function getAuthHeaders(additional = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...additional };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

document.addEventListener('DOMContentLoaded', async () => {
  const isAuth = await checkAuth();
  if (!isAuth) return;

  loadTasks();
  document.getElementById('add-task').addEventListener('click', addTask);
  document.getElementById('toggle-theme').addEventListener('click', toggleTheme);
  document.getElementById('filter-all').addEventListener('click', (e) => { filterTasks('all'); updateFilterActive(e.target); });
  document.getElementById('filter-active').addEventListener('click', (e) => { filterTasks('active'); updateFilterActive(e.target); });
  document.getElementById('filter-completed').addEventListener('click', (e) => { filterTasks('completed'); updateFilterActive(e.target); });

  const logoutBtn = document.querySelector('.logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      localStorage.removeItem('token');
      window.location.href = 'login.html';
    });
  }
});

async function checkAuth() {
  try {
    const res = await fetch('auth.php?action=check', { headers: getAuthHeaders() });
    if (!res.ok) {
        window.location.href = 'login.html';
        return false;
    }
    const data = await res.json();
    const greeting = document.querySelector('.greeting');
    if (greeting) greeting.textContent = `HELLO, ${data.username.toUpperCase()}!`;
    
    const userNameDisplay = document.querySelector('.user-name');
    if (userNameDisplay) userNameDisplay.textContent = data.username;
    return true;
  } catch (e) {
    window.location.href = 'login.html';
    return false;
  }
}

function updateFilterActive(btn) {
  document.querySelectorAll('.filter-row button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function addTask() {
  const taskInput = document.getElementById('task-input');
  const taskText = taskInput.value.trim();
  if (taskText === '') return;

  try {
    console.log('Adding task:', taskText);
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text: taskText })
    });

    console.log('Add response:', response.status, response.statusText);
    const responseText = await response.text();
    console.log('Response body:', responseText);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${responseText}`);
    }

    const task = JSON.parse(responseText);
    console.log('Added task:', task);
    document.getElementById('task-list').appendChild(createTaskListItem(task));
    taskInput.value = '';
    updateTaskCounter();
  } catch (error) {
    console.error('Add task error:', error);
    alert('Could not add task. Please try again. Check console for details.');
  }
}

function createTaskListItem(task) {
  const li = document.createElement('li');
  li.dataset.id = task.id;
  if (task.completed) {
    li.classList.add('completed');
  }

  const span = document.createElement('span');
  span.textContent = task.text;

  const date = document.createElement('small');
  date.className = 'task-date';
  date.textContent = new Date(task.createdAt || Date.now()).toLocaleString();
  span.appendChild(document.createTextNode(' '));
  span.appendChild(date);

  const button = document.createElement('button');
  button.innerHTML = '<i class="fas fa-trash"></i>';
  button.addEventListener('click', event => {
    event.stopPropagation();
    deleteTask(li);
  });

  li.appendChild(span);
  li.appendChild(button);
  li.addEventListener('click', () => toggleComplete(li));
  return li;
}

async function deleteTask(li) {
  const taskId = li.dataset.id;
  try {
    const response = await fetch(`${API_BASE}?id=${taskId}`, { 
        method: 'DELETE',
        headers: getAuthHeaders()
    });
    if (!response.ok && response.status !== 204) {
      throw new Error('Unable to delete task');
    }
    li.remove();
    updateTaskCounter();
  } catch (error) {
    console.error(error);
    alert('Could not delete task. Please try again.');
  }
}

async function toggleComplete(li) {
  const taskId = li.dataset.id;
  const completed = !li.classList.contains('completed');

  try {
    const response = await fetch(`${API_BASE}?id=${taskId}`, {
      method: 'PATCH',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ completed })
    });

    if (!response.ok) {
      throw new Error('Unable to update task');
    }
    li.classList.toggle('completed', completed);
    updateTaskCounter();
  } catch (error) {
    console.error(error);
    alert('Could not update task. Please try again.');
  }
}

async function loadTasks() {
  try {
    console.log('Loading tasks...');
    const response = await fetch(API_BASE, { headers: getAuthHeaders() });
    console.log('Load response:', response.status, response.statusText);
    if (!response.ok) {
      throw new Error('Unable to load tasks');
    }

    const tasks = await response.json();
    console.log('Loaded tasks:', tasks);
    tasks.forEach(task => document.getElementById('task-list').appendChild(createTaskListItem(task)));
    updateTaskCounter();
  } catch (error) {
    console.error('Load tasks error:', error);
    alert('Could not load tasks from the database.');
  }
}

function filterTasks(filter) {
  document.querySelectorAll('#task-list li').forEach(li => {
    const isCompleted = li.classList.contains('completed');
    if (
      filter === 'all' ||
      (filter === 'completed' && isCompleted) ||
      (filter === 'active' && !isCompleted)
    ) {
      li.style.display = 'flex';
    } else {
      li.style.display = 'none';
    }
  });
}

function updateTaskCounter() {
  const totalTasks = document.querySelectorAll('#task-list li').length;
  const completedTasks = document.querySelectorAll('#task-list li.completed').length;
  document.getElementById('task-counter').textContent = `${totalTasks - completedTasks} tasks remaining`;

  // Update ring
  const circle = document.getElementById('progress-circle');
  const percentageText = document.getElementById('progress-percentage');
  if (circle && percentageText) {
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    const percentage = totalTasks === 0 ? 0 : (completedTasks / totalTasks) * 100;
    const offset = circumference - (percentage / 100) * circumference;
    
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = offset;
    percentageText.textContent = `${Math.round(percentage)}%`;
  }
}

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  const icon = document.querySelector('#toggle-theme i');
  if (document.body.classList.contains('dark-mode')) {
    icon.className = 'fas fa-sun';
  } else {
    icon.className = 'fas fa-moon';
  }
}

