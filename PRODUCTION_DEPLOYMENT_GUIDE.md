# Alumni Department Portal - Production Deployment Guide

## 🎯 Overview

This guide will help you deploy the **Alumni Department Portal** to your existing Oracle Cloud Infrastructure (OCI) instance alongside your Alumni Admin Portal.

### Current Setup
- **OCI Instance IP:** 144.24.136.5
- **Existing Portal:** Alumni Admin Portal (Port 80)
- **Instance Name:** alumni-backend-server-new

### New Deployment
- **Department Frontend:** Port 3001
- **Department Backend:** Port 8001
- **Database:** department_db (new database on same MySQL server)

---

## 📋 Prerequisites

### On Your Local Machine (Windows)
- ✅ Python 3.8+ installed
- ✅ Node.js 18+ installed
- ✅ Project files ready
- ✅ SSH client (PuTTY or Windows Terminal)
- ✅ SCP client (WinSCP, FileZilla, or built-in SCP)

### On OCI Instance
- ✅ Ubuntu 22.04 (or similar)
- ✅ MySQL server running
- ✅ Nginx installed
- ✅ Python 3.8+ installed
- ✅ Node.js 18+ installed
- ✅ Sudo access

---

## 🚀 Deployment Process

### Phase 1: Local Preparation (Windows)

#### Step 1: Update Environment Files

1. **Backend Environment** - Update `.env.production`:
   ```env
   SECRET_KEY=your-new-secret-key-here
   DEBUG=False
   ALLOWED_HOSTS=144.24.136.5,localhost,127.0.0.1
   DB_NAME=department_db
   DB_USER=dept_user
   DB_PASSWORD=your_secure_password_here
   DB_HOST=localhost
   DB_PORT=3306
   ```

2. **Frontend Environment** - Already created at `.env.production`:
   ```env
   VITE_API_URL=http://144.24.136.5:8001/api
   VITE_BACKEND_URL=http://144.24.136.5:8001
   ```

#### Step 2: Run Deployment Preparation Script

Open PowerShell and run:
```powershell
cd "E:\Alumni Portal New\Alumni-Department\Alumni-Department"
.\scripts\deploy-prep.ps1
```

This script will:
- ✅ Check environment configuration
- ✅ Install frontend dependencies
- ✅ Build frontend for production
- ✅ Create necessary directories
- ✅ Generate deployment info

---

### Phase 2: Upload to OCI

#### Option A: Using SCP (Command Line)

```powershell
# Set your key path
$KEY = "path\to\your\private-key.pem"
$SERVER = "ubuntu@144.24.136.5"

# Upload backend
scp -i $KEY -r "department_backend" "${SERVER}:/tmp/"

# Upload frontend dist
scp -i $KEY -r "department_frontend/dist" "${SERVER}:/tmp/"

# Upload deployment files
scp -i $KEY -r "deployment" "${SERVER}:/tmp/"
```

#### Option B: Using FileZilla or WinSCP

1. Connect to: `144.24.136.5`
2. Protocol: SFTP
3. User: ubuntu
4. Key file: your-private-key.pem
5. Upload folders:
   - `department_backend/` → `/tmp/department_backend/`
   - `department_frontend/dist/` → `/tmp/department_frontend_dist/`
   - `deployment/` → `/tmp/deployment/`

---

### Phase 3: Server Setup

#### Step 1: Connect to OCI Instance

```bash
ssh -i path/to/your-key.pem ubuntu@144.24.136.5
```

#### Step 2: Create Project Directory

```bash
# Create directory
sudo mkdir -p /var/www/alumni-department
sudo chown -R ubuntu:www-data /var/www/alumni-department

# Move uploaded files
mv /tmp/department_backend /var/www/alumni-department/
mv /tmp/department_frontend_dist /var/www/alumni-department/department_frontend/dist
mv /tmp/deployment /var/www/alumni-department/
```

#### Step 3: Setup MySQL Database

```bash
# Login to MySQL
sudo mysql -u root -p

# Run these commands in MySQL:
```
```sql
CREATE DATABASE department_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dept_user'@'localhost' IDENTIFIED BY 'your_secure_password_here';
GRANT ALL PRIVILEGES ON department_db.* TO 'dept_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

Test the connection:
```bash
mysql -u dept_user -p department_db
```

#### Step 4: Setup Django Backend

```bash
cd /var/www/alumni-department/department_backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Copy environment file
cp .env.production .env

# Edit .env and update values
nano .env
# Update: SECRET_KEY, DB_PASSWORD, etc.

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Collect static files
python manage.py collectstatic --noinput

# Test Gunicorn
gunicorn --bind 0.0.0.0:8001 department_backend.wsgi:application
# Press Ctrl+C after verifying it works
```

#### Step 5: Setup Gunicorn Service

```bash
# Create log directory
sudo mkdir -p /var/log/gunicorn
sudo chown -R ubuntu:www-data /var/log/gunicorn

# Copy service file
sudo cp /var/www/alumni-department/deployment/alumni-department-backend.service /etc/systemd/system/

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable alumni-department-backend
sudo systemctl start alumni-department-backend

# Check status
sudo systemctl status alumni-department-backend

# View logs
sudo journalctl -u alumni-department-backend -f
```

#### Step 6: Configure Nginx

```bash
# Copy Nginx configuration
sudo cp /var/www/alumni-department/deployment/nginx-alumni-department.conf /etc/nginx/sites-available/alumni-department

# Create symlink
sudo ln -s /etc/nginx/sites-available/alumni-department /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Check status
sudo systemctl status nginx
```

#### Step 7: Configure Firewall

**In OCI Console:**
1. Go to: Networking → Virtual Cloud Networks
2. Select your VCN
3. Click: Security Lists → Default Security List
4. Add Ingress Rules:
   - **Rule 1:**
     - Source CIDR: `0.0.0.0/0`
     - IP Protocol: TCP
     - Destination Port: `8001`
   - **Rule 2:**
     - Source CIDR: `0.0.0.0/0`
     - IP Protocol: TCP
     - Destination Port: `3001`

**On Server:**
```bash
# Allow ports through UFW
sudo ufw allow 8001/tcp
sudo ufw allow 3001/tcp
sudo ufw reload
sudo ufw status
```

---

### Phase 4: Testing

#### Test Backend API

```bash
# From server
curl http://localhost:8001/api/

# From your browser
http://144.24.136.5:8001/api/
```

#### Test Frontend

```bash
# From server
curl http://localhost:3001

# From your browser
http://144.24.136.5:3001
```

#### Test Full Functionality

1. **Login Page:** http://144.24.136.5:3001
2. **Login** with department credentials
3. **Test Features:**
   - Dashboard loads
   - Student management works
   - Degree management works
   - Job posting works
   - Newsletter creation works
   - File uploads work

---

## 🔧 Post-Deployment Configuration

### 1. Setup Log Rotation

Create `/etc/logrotate.d/alumni-department`:
```bash
sudo nano /etc/logrotate.d/alumni-department
```

Add:
```
/var/log/gunicorn/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 ubuntu www-data
    sharedscripts
    postrotate
        systemctl reload alumni-department-backend > /dev/null 2>&1 || true
    endscript
}

/var/www/alumni-department/department_backend/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 ubuntu www-data
}
```

### 2. Setup Database Backups

Create backup script `/usr/local/bin/backup-department-db.sh`:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mysql"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR
mysqldump -u dept_user -p'your_password' department_db > $BACKUP_DIR/department_db_$DATE.sql
find $BACKUP_DIR -name "department_db_*.sql" -mtime +7 -delete
```

Make executable and add to crontab:
```bash
sudo chmod +x /usr/local/bin/backup-department-db.sh
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-department-db.sh
```

### 3. Setup Monitoring

Install monitoring tools:
```bash
sudo apt install htop iotop nethogs
```

Monitor services:
```bash
# CPU and memory
htop

# Disk usage
df -h

# Service status
sudo systemctl status alumni-department-backend nginx mysql
```

---

## 📊 Architecture Overview

```
Internet
    ↓
OCI Instance (144.24.136.5)
    ↓
┌─────────────────────────────────────┐
│           Nginx (Reverse Proxy)     │
├─────────────────┬───────────────────┤
│ Port 80         │ Port 3001         │
│ Admin Portal    │ Dept Portal       │
│ (existing)      │ (new)             │
└────────┬────────┴────────┬──────────┘
         │                 │
    ┌────▼─────┐     ┌────▼─────┐
    │ Backend  │     │ Backend  │
    │ Port 8000│     │ Port 8001│
    │ (existing)│     │ (new)    │
    └────┬─────┘     └────┬─────┘
         │                │
         └────────┬───────┘
                  │
            ┌─────▼──────┐
            │   MySQL    │
            │  Port 3306 │
            │            │
            │ admin_db   │
            │ department_db │
            └────────────┘
```

---

## 🛠️ Maintenance Commands

### Backend Service
```bash
# Restart
sudo systemctl restart alumni-department-backend

# Stop
sudo systemctl stop alumni-department-backend

# Start
sudo systemctl start alumni-department-backend

# View logs
sudo journalctl -u alumni-department-backend -f

# View last 100 lines
sudo journalctl -u alumni-department-backend -n 100 --no-pager
```

### Nginx
```bash
# Restart
sudo systemctl restart nginx

# Reload (no downtime)
sudo systemctl reload nginx

# Test config
sudo nginx -t

# View error logs
sudo tail -f /var/log/nginx/alumni-department-backend-error.log
sudo tail -f /var/log/nginx/alumni-department-frontend-error.log
```

### Database
```bash
# Backup
mysqldump -u dept_user -p department_db > backup_$(date +%Y%m%d).sql

# Restore
mysql -u dept_user -p department_db < backup_file.sql

# Login
mysql -u dept_user -p department_db
```

### Update Code
```bash
# If using Git
cd /var/www/alumni-department
git pull

# Update backend
cd department_backend
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
sudo systemctl restart alumni-department-backend

# Update frontend (build locally, then upload new dist folder)
```

---

## 🔍 Troubleshooting

### Issue: Backend won't start

**Check logs:**
```bash
sudo journalctl -u alumni-department-backend -n 50
```

**Common causes:**
1. Database connection failed → Check .env credentials
2. Port already in use → `sudo lsof -i :8001`
3. Permission issues → `sudo chown -R ubuntu:www-data /var/www/alumni-department`

### Issue: Frontend shows blank page

**Check:**
1. Browser console for errors (F12)
2. Nginx error logs: `sudo tail -f /var/log/nginx/alumni-department-frontend-error.log`
3. Verify dist folder exists: `ls -la /var/www/alumni-department/department_frontend/dist/`

### Issue: CORS errors

**Update Django settings:**
```python
ALLOWED_HOSTS = ['144.24.136.5', 'localhost', '127.0.0.1']
CORS_ALLOWED_ORIGINS = [
    'http://144.24.136.5:3001',
    'http://144.24.136.5',
]
CSRF_TRUSTED_ORIGINS = [
    'http://144.24.136.5:3001',
    'http://144.24.136.5:8001',
]
```

Restart backend:
```bash
sudo systemctl restart alumni-department-backend
```

### Issue: Database connection errors

**Test connection:**
```bash
mysql -u dept_user -p department_db
```

**Check MySQL is running:**
```bash
sudo systemctl status mysql
```

**Verify database exists:**
```bash
sudo mysql -u root -p -e "SHOW DATABASES;"
```

---

## ✅ Success Checklist

- [ ] Frontend accessible at http://144.24.136.5:3001
- [ ] Backend API accessible at http://144.24.136.5:8001/api/
- [ ] Login works correctly
- [ ] Dashboard displays data
- [ ] Student management functional
- [ ] Degree management functional
- [ ] Job posting functional
- [ ] Newsletter creation functional
- [ ] File uploads working
- [ ] No errors in browser console
- [ ] No errors in backend logs
- [ ] Both portals (Admin & Department) running simultaneously

---

## 📞 Support

If you encounter issues:

1. **Check logs first:**
   - Backend: `sudo journalctl -u alumni-department-backend -f`
   - Nginx: `sudo tail -f /var/log/nginx/error.log`

2. **Review documentation:**
   - Deployment checklist: `DEPLOYMENT_CHECKLIST.md`
   - Deployment folder README: `deployment/README.md`

3. **Common commands:**
   - Restart all: `sudo systemctl restart alumni-department-backend nginx`
   - Check status: `sudo systemctl status alumni-department-backend nginx mysql`

---

## 🎉 Congratulations!

Once all checks pass, your Alumni Department Portal is successfully deployed and running alongside your Alumni Admin Portal on the same OCI instance!

**Access URLs:**
- **Admin Portal:** http://144.24.136.5/
- **Department Portal:** http://144.24.136.5:3001/

---

**Last Updated:** 2025-12-30
**Version:** 1.0.0
