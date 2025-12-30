# Alumni Department Portal - Deployment Checklist

## Pre-Deployment (On Local Machine)

### 1. Environment Configuration
- [ ] Created `.env.production` in `department_backend/`
- [ ] Updated `SECRET_KEY` in `.env.production`
- [ ] Updated `DB_PASSWORD` in `.env.production`
- [ ] Updated `ALLOWED_HOSTS` with OCI public IP
- [ ] Created `.env.production` in `department_frontend/`
- [ ] Updated `VITE_API_URL` with OCI backend URL

### 2. Code Preparation
- [ ] All hardcoded `localhost` URLs replaced with environment variables
- [ ] Frontend uses `config/api.js` for API URLs
- [ ] Backend uses environment variables from `.env`
- [ ] All dependencies listed in `requirements.txt`
- [ ] All npm packages listed in `package.json`

### 3. Build & Test Locally
- [ ] Backend migrations run successfully
- [ ] Frontend builds without errors (`npm run build`)
- [ ] Tested backend API endpoints
- [ ] Tested frontend functionality

### 4. File Preparation
- [ ] Run `scripts/deploy-prep.ps1` (Windows) or `scripts/deploy-prep.sh` (Linux)
- [ ] Verify `department_frontend/dist/` folder exists
- [ ] Verify all configuration files are ready

---

## Deployment on OCI Instance

### 1. Server Access
- [ ] SSH access to OCI instance working
- [ ] Public IP: 144.24.136.5 accessible
- [ ] Sudo privileges available

### 2. Server Environment Setup
- [ ] System packages updated (`sudo apt update && sudo apt upgrade`)
- [ ] Python 3.8+ installed
- [ ] Node.js 18+ installed
- [ ] MySQL server installed and running
- [ ] Nginx installed
- [ ] Git installed (optional, for updates)

### 3. Project Upload
- [ ] Created directory: `/var/www/alumni-department/`
- [ ] Uploaded `department_backend/` folder
- [ ] Uploaded `department_frontend/dist/` folder
- [ ] Uploaded `deployment/` folder with config files
- [ ] Set correct ownership: `sudo chown -R ubuntu:www-data /var/www/alumni-department/`

### 4. Database Setup
- [ ] MySQL service running (`sudo systemctl status mysql`)
- [ ] Created database: `department_db`
- [ ] Created user: `dept_user`
- [ ] Granted privileges
- [ ] Tested connection: `mysql -u dept_user -p department_db`

### 5. Backend Configuration
- [ ] Created virtual environment in `department_backend/`
- [ ] Activated venv: `source venv/bin/activate`
- [ ] Installed dependencies: `pip install -r requirements.txt`
- [ ] Copied `.env.production` to `.env`
- [ ] Updated `.env` with production values
- [ ] Run migrations: `python manage.py migrate`
- [ ] Created superuser: `python manage.py createsuperuser`
- [ ] Collected static files: `python manage.py collectstatic`
- [ ] Tested Gunicorn: `gunicorn --bind 0.0.0.0:8001 department_backend.wsgi`

### 6. Gunicorn Service Setup
- [ ] Created log directory: `sudo mkdir -p /var/log/gunicorn`
- [ ] Copied service file: `sudo cp deployment/alumni-department-backend.service /etc/systemd/system/`
- [ ] Reloaded systemd: `sudo systemctl daemon-reload`
- [ ] Enabled service: `sudo systemctl enable alumni-department-backend`
- [ ] Started service: `sudo systemctl start alumni-department-backend`
- [ ] Checked status: `sudo systemctl status alumni-department-backend`
- [ ] Verified logs: `sudo journalctl -u alumni-department-backend -f`

### 7. Nginx Configuration
- [ ] Copied config: `sudo cp deployment/nginx-alumni-department.conf /etc/nginx/sites-available/alumni-department`
- [ ] Created symlink: `sudo ln -s /etc/nginx/sites-available/alumni-department /etc/nginx/sites-enabled/`
- [ ] Tested config: `sudo nginx -t`
- [ ] Reloaded Nginx: `sudo systemctl reload nginx`
- [ ] Checked Nginx status: `sudo systemctl status nginx`

### 8. Firewall Configuration

#### OCI Security Lists
- [ ] Added ingress rule for port 8001 (Backend API)
- [ ] Added ingress rule for port 3001 (Frontend)
- [ ] Source CIDR: 0.0.0.0/0 (or restrict as needed)

#### Server Firewall (UFW)
- [ ] Allowed port 8001: `sudo ufw allow 8001/tcp`
- [ ] Allowed port 3001: `sudo ufw allow 3001/tcp`
- [ ] Reloaded firewall: `sudo ufw reload`
- [ ] Checked status: `sudo ufw status`

### 9. Directory Permissions
- [ ] Set ownership: `sudo chown -R ubuntu:www-data /var/www/alumni-department/`
- [ ] Set permissions for media: `sudo chmod -R 755 /var/www/alumni-department/department_backend/media/`
- [ ] Set permissions for static: `sudo chmod -R 755 /var/www/alumni-department/department_backend/static/`
- [ ] Set permissions for logs: `sudo chmod -R 755 /var/www/alumni-department/department_backend/logs/`

---

## Testing & Verification

### 1. Backend API Testing
- [ ] Test from server: `curl http://localhost:8001/api/`
- [ ] Test from browser: `http://144.24.136.5:8001/api/`
- [ ] Test CSRF token endpoint: `http://144.24.136.5:8001/api/get-csrf-token/`
- [ ] Check backend logs: `sudo journalctl -u alumni-department-backend -n 50`

### 2. Frontend Testing
- [ ] Test from server: `curl http://localhost:3001`
- [ ] Test from browser: `http://144.24.136.5:3001`
- [ ] Verify page loads correctly
- [ ] Check browser console for errors
- [ ] Verify API calls are going to correct backend URL

### 3. Functionality Testing
- [ ] Login page loads
- [ ] Login functionality works
- [ ] OTP verification works
- [ ] Dashboard loads with data
- [ ] Student management works
- [ ] Degree management works
- [ ] Job posting works
- [ ] Newsletter creation works
- [ ] Success stories work
- [ ] File uploads work (check media folder)
- [ ] Logout works

### 4. Performance Testing
- [ ] Page load times acceptable
- [ ] API response times acceptable
- [ ] No memory leaks
- [ ] No excessive CPU usage

---

## Post-Deployment

### 1. Monitoring Setup
- [ ] Setup log rotation for Nginx
- [ ] Setup log rotation for Gunicorn
- [ ] Monitor disk space usage
- [ ] Monitor memory usage
- [ ] Monitor CPU usage

### 2. Backup Strategy
- [ ] Database backup script created
- [ ] Automated daily backups scheduled
- [ ] Media files backup strategy
- [ ] Tested backup restoration

### 3. Security Hardening
- [ ] Changed default MySQL root password
- [ ] Disabled root SSH login (optional)
- [ ] Setup fail2ban (optional)
- [ ] Regular security updates scheduled
- [ ] SSL certificate installed (recommended)

### 4. Documentation
- [ ] Documented server credentials (securely)
- [ ] Documented database credentials (securely)
- [ ] Created runbook for common issues
- [ ] Documented update procedure

---

## Maintenance Commands

### Backend Service
```bash
# Restart backend
sudo systemctl restart alumni-department-backend

# View logs
sudo journalctl -u alumni-department-backend -f

# Stop backend
sudo systemctl stop alumni-department-backend

# Start backend
sudo systemctl start alumni-department-backend
```

### Nginx
```bash
# Restart Nginx
sudo systemctl restart nginx

# Reload Nginx (no downtime)
sudo systemctl reload nginx

# Test configuration
sudo nginx -t

# View error logs
sudo tail -f /var/log/nginx/alumni-department-backend-error.log
sudo tail -f /var/log/nginx/alumni-department-frontend-error.log
```

### Database
```bash
# Backup database
mysqldump -u dept_user -p department_db > backup_$(date +%Y%m%d).sql

# Restore database
mysql -u dept_user -p department_db < backup_file.sql

# Login to database
mysql -u dept_user -p department_db
```

### Updates
```bash
# Pull latest code (if using Git)
cd /var/www/alumni-department
git pull

# Update backend
cd department_backend
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
sudo systemctl restart alumni-department-backend

# Update frontend
cd ../department_frontend
npm install
npm run build
sudo systemctl reload nginx
```

---

## Troubleshooting

### Backend not starting
1. Check logs: `sudo journalctl -u alumni-department-backend -n 50`
2. Check if port is in use: `sudo lsof -i :8001`
3. Check database connection: `mysql -u dept_user -p department_db`
4. Check .env file exists and has correct values
5. Check virtual environment is activated

### Frontend not loading
1. Check Nginx logs: `sudo tail -f /var/log/nginx/alumni-department-frontend-error.log`
2. Verify dist folder exists: `ls -la /var/www/alumni-department/department_frontend/dist/`
3. Check Nginx config: `sudo nginx -t`
4. Check file permissions

### Database connection errors
1. Check MySQL is running: `sudo systemctl status mysql`
2. Test connection: `mysql -u dept_user -p department_db`
3. Check .env file has correct credentials
4. Check database exists: `SHOW DATABASES;`

### CORS errors
1. Check ALLOWED_HOSTS in Django settings
2. Check CORS_ALLOWED_ORIGINS in Django settings
3. Check CSRF_TRUSTED_ORIGINS in Django settings
4. Restart backend after changes

---

## Success Criteria

- [ ] Frontend accessible at `http://144.24.136.5:3001`
- [ ] Backend API accessible at `http://144.24.136.5:8001/api/`
- [ ] All features working correctly
- [ ] No errors in browser console
- [ ] No errors in backend logs
- [ ] Database connections stable
- [ ] File uploads working
- [ ] Email notifications working
- [ ] Performance acceptable
- [ ] Both portals (Admin & Department) running simultaneously

---

## Contact & Support

If you encounter issues:
1. Check the deployment guide: `.agent/workflows/deploy-to-oci.md`
2. Review error logs
3. Check OCI console for instance status
4. Verify security list rules
5. Test network connectivity

---

**Deployment Date:** _________________

**Deployed By:** _________________

**Notes:** _________________
