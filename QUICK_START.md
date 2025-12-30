# 🚀 Quick Start - Deploy Alumni Department Portal to OCI

This is a simplified guide to get you started quickly. For detailed instructions, see `PRODUCTION_DEPLOYMENT_GUIDE.md`.

## ⚡ Quick Steps

### 1️⃣ Prepare Locally (5 minutes)

```powershell
# Open PowerShell in project directory
cd "E:\Alumni Portal New\Alumni-Department\Alumni-Department"

# Run preparation script
.\scripts\deploy-prep.ps1
```

### 2️⃣ Upload to OCI (10 minutes)

**Using FileZilla/WinSCP:**
1. Connect to `144.24.136.5` with your SSH key
2. Upload these folders to `/tmp/`:
   - `department_backend/`
   - `department_frontend/dist/` (rename to `department_frontend_dist`)
   - `deployment/`

### 3️⃣ Setup on Server (20 minutes)

```bash
# SSH into server
ssh -i your-key.pem ubuntu@144.24.136.5

# Move files
sudo mkdir -p /var/www/alumni-department
sudo chown -R ubuntu:www-data /var/www/alumni-department
mv /tmp/department_backend /var/www/alumni-department/
mkdir -p /var/www/alumni-department/department_frontend
mv /tmp/department_frontend_dist /var/www/alumni-department/department_frontend/dist
mv /tmp/deployment /var/www/alumni-department/

# Setup database
sudo mysql -u root -p
```

In MySQL, run:
```sql
CREATE DATABASE department_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dept_user'@'localhost' IDENTIFIED BY 'YourSecurePassword123!';
GRANT ALL PRIVILEGES ON department_db.* TO 'dept_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

```bash
# Setup backend
cd /var/www/alumni-department/department_backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env file
cp .env.production .env
nano .env  # Update SECRET_KEY and DB_PASSWORD

# Run migrations
python manage.py migrate
python manage.py createsuperuser
python manage.py collectstatic --noinput

# Setup Gunicorn service
sudo mkdir -p /var/log/gunicorn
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

### 4️⃣ Configure Firewall (5 minutes)

**In OCI Console:**
- Networking → VCN → Security Lists → Default Security List
- Add Ingress Rules:
  - Port 8001 (TCP) - Source: 0.0.0.0/0
  - Port 3001 (TCP) - Source: 0.0.0.0/0

**On Server:**
```bash
sudo ufw allow 8001/tcp
sudo ufw allow 3001/tcp
sudo ufw reload
```

### 5️⃣ Test (2 minutes)

Open in browser:
- Frontend: http://144.24.136.5:3001
- Backend API: http://144.24.136.5:8001/api/

---

## ✅ Success!

If both URLs work, you're done! 🎉

**Both portals now running:**
- Admin Portal: http://144.24.136.5/
- Department Portal: http://144.24.136.5:3001/

---

## 🆘 Quick Troubleshooting

**Backend not working?**
```bash
sudo journalctl -u alumni-department-backend -n 50
sudo systemctl restart alumni-department-backend
```

**Frontend not loading?**
```bash
sudo tail -f /var/log/nginx/alumni-department-frontend-error.log
sudo nginx -t
sudo systemctl reload nginx
```

**Database errors?**
```bash
mysql -u dept_user -p department_db
# Check .env file has correct password
```

---

## 📚 Full Documentation

- **Detailed Guide:** `PRODUCTION_DEPLOYMENT_GUIDE.md`
- **Checklist:** `DEPLOYMENT_CHECKLIST.md`
- **Workflow:** `.agent/workflows/deploy-to-oci.md`
- **Deployment Files:** `deployment/README.md`

---

**Total Time:** ~45 minutes
**Difficulty:** Medium
**Prerequisites:** SSH access to OCI instance, basic Linux knowledge
