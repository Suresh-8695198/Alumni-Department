# Deployment Files for Alumni Department Portal

This folder contains all necessary configuration files for deploying the Alumni Department Portal to Oracle Cloud Infrastructure (OCI).

## Files in this Directory

### 1. `nginx-alumni-department.conf`
Nginx configuration file for both backend and frontend servers.

**Usage:**
```bash
sudo cp nginx-alumni-department.conf /etc/nginx/sites-available/alumni-department
sudo ln -s /etc/nginx/sites-available/alumni-department /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 2. `alumni-department-backend.service`
Systemd service file for running Django backend with Gunicorn.

**Usage:**
```bash
sudo cp alumni-department-backend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable alumni-department-backend
sudo systemctl start alumni-department-backend
sudo systemctl status alumni-department-backend
```

### 3. `setup-database.sql`
MySQL script to create database and user.

**Usage:**
```bash
sudo mysql -u root -p < setup-database.sql
# Or login to MySQL and run commands manually
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    OCI Instance (144.24.136.5)              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │  Alumni Admin    │         │  Alumni Dept     │        │
│  │  Portal          │         │  Portal          │        │
│  │  Port: 80        │         │  Port: 3001      │        │
│  └──────────────────┘         └──────────────────┘        │
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │  Admin Backend   │         │  Dept Backend    │        │
│  │  Port: 8000      │         │  Port: 8001      │        │
│  └──────────────────┘         └──────────────────┘        │
│                                                             │
│  ┌─────────────────────────────────────────────┐          │
│  │           MySQL Server (Port 3306)          │          │
│  │  - admin_db (existing)                      │          │
│  │  - department_db (new)                      │          │
│  └─────────────────────────────────────────────┘          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Port Configuration

| Service | Port | Purpose |
|---------|------|---------|
| Alumni Admin Frontend | 80 | Existing admin portal |
| Alumni Admin Backend | 8000 | Existing admin API |
| Alumni Dept Frontend | 3001 | New department portal |
| Alumni Dept Backend | 8001 | New department API |
| MySQL | 3306 | Database server |

## Quick Deployment Steps

1. **Prepare locally:**
   ```powershell
   # On Windows
   cd "E:\Alumni Portal New\Alumni-Department\Alumni-Department"
   .\scripts\deploy-prep.ps1
   ```

2. **Upload to OCI:**
   ```bash
   # From local machine
   scp -i your-key.pem -r department_backend ubuntu@144.24.136.5:/var/www/alumni-department/
   scp -i your-key.pem -r department_frontend/dist ubuntu@144.24.136.5:/var/www/alumni-department/department_frontend/
   scp -i your-key.pem -r deployment ubuntu@144.24.136.5:/var/www/alumni-department/
   ```

3. **Setup on server:**
   ```bash
   # SSH into server
   ssh -i your-key.pem ubuntu@144.24.136.5

   # Setup database
   sudo mysql -u root -p < /var/www/alumni-department/deployment/setup-database.sql

   # Setup backend
   cd /var/www/alumni-department/department_backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py collectstatic --noinput

   # Setup Gunicorn service
   sudo cp /var/www/alumni-department/deployment/alumni-department-backend.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable alumni-department-backend
   sudo systemctl start alumni-department-backend

   # Setup Nginx
   sudo cp /var/www/alumni-department/deployment/nginx-alumni-department.conf /etc/nginx/sites-available/alumni-department
   sudo ln -s /etc/nginx/sites-available/alumni-department /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. **Configure firewall:**
   - In OCI Console: Add ingress rules for ports 8001 and 3001
   - On server:
     ```bash
     sudo ufw allow 8001/tcp
     sudo ufw allow 3001/tcp
     sudo ufw reload
     ```

5. **Test deployment:**
   - Frontend: http://144.24.136.5:3001
   - Backend API: http://144.24.136.5:8001/api/

## Important Notes

1. **Security:**
   - Change the SECRET_KEY in `.env` file
   - Use strong database passwords
   - Keep .env files secure (never commit to Git)
   - Consider setting up SSL/HTTPS

2. **Database:**
   - Both portals can share the same MySQL server
   - Use separate databases: `admin_db` and `department_db`
   - Regular backups recommended

3. **Monitoring:**
   - Check logs regularly:
     - Backend: `sudo journalctl -u alumni-department-backend -f`
     - Nginx: `sudo tail -f /var/log/nginx/alumni-department-*-error.log`

4. **Updates:**
   - Always test updates locally first
   - Backup database before updates
   - Restart services after code changes

## Troubleshooting

### Service won't start
```bash
# Check service status
sudo systemctl status alumni-department-backend

# View detailed logs
sudo journalctl -u alumni-department-backend -n 100 --no-pager

# Check if port is in use
sudo lsof -i :8001
```

### Nginx errors
```bash
# Test configuration
sudo nginx -t

# View error logs
sudo tail -f /var/log/nginx/error.log

# Restart Nginx
sudo systemctl restart nginx
```

### Database connection issues
```bash
# Check MySQL is running
sudo systemctl status mysql

# Test connection
mysql -u dept_user -p department_db

# Check database exists
sudo mysql -u root -p -e "SHOW DATABASES;"
```

## Support

For detailed deployment instructions, see:
- Main deployment guide: `../.agent/workflows/deploy-to-oci.md`
- Deployment checklist: `../DEPLOYMENT_CHECKLIST.md`

## Version Information

- Django: 5.1.3
- React: 19.1.0
- Node.js: 20.x (recommended)
- Python: 3.8+ (required)
- MySQL: 8.0+ (recommended)
- Nginx: 1.18+ (recommended)
- Gunicorn: 23.0.0
