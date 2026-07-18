# To-Do List App (SE Project)

A modern to-do list application with database connectivity using PHP/MySQL and XAMPP.

## Features
- Add, delete, and toggle task completion
- Persistent storage in MySQL database
- Dark/Light mode toggle
- Responsive design with modern UI
- Task filtering (All, Active, Completed)

## Prerequisites
- Windows OS
- XAMPP (Apache + MySQL + PHP)
- Modern web browser with JavaScript enabled

## Installation & Setup

### 1. Install XAMPP
- Download from [apachefriends.org](https://www.apachefriends.org/)
- Install to default location (`C:\xampp\`)

### 2. Prepare Project Folder
- Close VS Code if the project is open
- In File Explorer, rename the folder from `to-do list (SE Project)` to `todo-se-project` (remove spaces and parentheses)
- Move `todo-se-project` to `C:\xampp\htdocs\`

### 3. Start XAMPP Services
- Open XAMPP Control Panel
- Start **Apache** (for PHP)
- Start **MySQL** (for database)
- Both should show green status

### 4. Access the App
- Open browser and go to: `http://localhost/todo-se-project/index.html`
- The app should load with the modern UI

## Troubleshooting "Could Not Add Task" Error

### Step 1: Verify PHP is Working
- Visit: `http://localhost/todo-se-project/test.php`
- Should show: `{"status":"PHP is working","time":"..."}`
- If not: Apache not started or folder not in htdocs

### Step 2: Check Database Connection
- Visit: `http://localhost/todo-se-project/db_test.php`
- Should show: `{"status":"Database connected","db":"todo_xamp"}`
- If error like "Access denied":
  - MySQL not started, or wrong password
  - Edit `db.php`: Change `DB_PASS = ''` to your MySQL root password
- If "Connection refused": MySQL not running

### Step 3: Test Task Addition
- Open app: `http://localhost/todo-se-project/index.html`
- Try adding a task
- Open browser dev tools (F12) → Console tab
- Look for logs like:
  ```
  Adding task: Buy groceries
  Add response: 201 Created
  Response body: {"id":1,"text":"Buy groceries","completed":false,"createdAt":"2026-04-21 12:00:00"}
  Added task: {id: 1, text: "Buy groceries", ...}
  ```
- If "Failed to fetch": App opened as `file://` instead of `http://`
- If "HTTP 500": Database error (check db_test.php)
- If "HTTP 400": Task text empty (bug in code)

### Step 4: Check phpMyAdmin
- Visit: `http://localhost/phpmyadmin/`
- Login with root/no password (or your password)
- Check if `todo_xamp` database exists
- Browse `tasks` table for saved data

### Common Issues & Fixes

#### Issue: "Failed to fetch" in console
**Cause**: App opened as local file instead of via server
**Fix**: Use `http://localhost/todo-se-project/index.html`, not `file:///C:/xampp/htdocs/...`

#### Issue: "Database connection failed"
**Cause**: MySQL not running or wrong credentials
**Fix**:
- Start MySQL in XAMPP
- Update `DB_PASS` in `db.php` if MySQL has password

#### Issue: Blank page or PHP errors
**Cause**: Apache not running
**Fix**: Start Apache in XAMPP Control Panel

#### Issue: Tasks don't persist after refresh
**Cause**: Database not saving
**Fix**: Check db_test.php and console logs

#### Issue: Dark mode not working
**Cause**: JavaScript error or CSS issue
**Fix**: Check console for errors; ensure `script.js` loads

### File Structure
```
todo-se-project/
├── index.html      # Main UI
├── script.js       # Frontend logic
├── style.css       # Styles (inline in index.html)
├── db.php          # Database connection
├── tasks.php       # API endpoints
├── test.php        # PHP test
├── db_test.php     # DB test
├── setup.sql       # Manual DB setup
└── images/         # Static assets
```

### API Endpoints
- `GET /tasks.php` - Get all tasks
- `POST /tasks.php` - Add new task (body: `{"text":"..."}`)
- `PATCH /tasks.php?id=1` - Toggle completion (body: `{"completed":true}`)
- `DELETE /tasks.php?id=1` - Delete task

### Development
- Edit files in VS Code
- Reload browser to see changes
- For backend changes, restart Apache if needed

### Support
If issues persist:
1. Check all steps above
2. Share console errors and test page outputs
3. Ensure XAMPP is latest version
4. Try different browser

## License
MIT License - Free to use and modify.