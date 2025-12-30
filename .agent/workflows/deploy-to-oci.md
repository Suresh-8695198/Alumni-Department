---
description: Deploy Alumni Department to Oracle Cloud Infrastructure
---

# Deploy Alumni Department Project to Oracle Cloud Infrastructure

This guide will help you deploy the Alumni Department project (Django backend + React frontend) to your existing OCI instance or a new free-tier instance.

## Option 1: Deploy on Existing Instance (alumni-backend-server-new)

Since you already have the Alumni Admin Portal running on `http://144.24.136.5/`, you can deploy the Department Portal on the same instance using different ports.

### Architecture:
- **Alumni Admin Portal**: Port 80 (existing)
- **Alumni Department Backend**: Port 8001
- **Alumni Department Frontend**: Port 3001
- **MySQL**: Shared database server

---

## Step 1: Connect to Your OCI Instance

```bash
# Use SSH to connect to your instance
ssh -i path/to/your/private-key.pem ubuntu@144.24.136.5
```

---

## Step 2: Prepare the Server Environment

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install required packages if not already installed
sudo apt install -y python3-pip python3-venv nginx mysql-server git curl

# Install Node.js 20.x (if not installed)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installations
python3 --version
node --version
npm --version
mysql --version
```

---

## Step 3: Create Project Directory

```bash
# Create directory for the department portal
sudo mkdir -p /var/www/alumni-department
sudo chown -R $USER:$USER /var/www/alumni-department
cd /var/www/alumni-department
```

---

## Step 4: Upload Project Files

### Option A: Using Git (Recommended)
```bash
# If you have a Git repository
git clone <your-repository-url> .
```

### Option B: Using SCP from Local Machine
```bash
# Run this from your local Windows machine (PowerShell)
# Navigate to your project directory first
cd "E:\Alumni Portal New\Alumni-Department\Alumni-Department"

# Upload backend
scp -i path/to/your/private-key.pem -r department_backend ubuntu@144.24.136.5:/var/www/alumni-department/

# Upload frontend
scp -i path/to/your/private-key.pem -r department_frontend ubuntu@144.24.136.5:/var/www/alumni-department/
```

### Option C: Using FileZilla or WinSCP
1. Connect to your server using SFTP
2. Upload both `department_backend` and `department_frontend` folders to `/var/www/alumni-department/`

---

## Step 5: Setup MySQL Database

```bash
# Login to MySQL
sudo mysql -u root -p

# Create database for department portal
CREATE DATABASE department_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Create a dedicated user (recommended for security)
CREATE USER 'dept_user'@'localhost' IDENTIFIED BY 'your_secure_password_here';
GRANT ALL PRIVILEGES ON department_db.* TO 'dept_user'@'localhost';
FLUSH PRIVILEGES;

# Exit MySQL
EXIT;
```

---

## Step 6: Configure Django Backend

```bash
cd /var/www/alumni-department/department_backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install -r requirements.txt

# If requirements.txt doesn't exist, install manually:
pip install django djangorestframework django-cors-headers pymysql python-decouple gunicorn pillow
```

### Create Production Settings

```bash
# Create .env file for production
nano .env
```

Add the following content:
```env
SECRET_KEY=your-new-secret-key-here-generate-a-strong-one
DEBUG=False
ALLOWED_HOSTS=144.24.136.5,localhost,127.0.0.1
DB_NAME=department_db
DB_USER=dept_user
DB_PASSWORD=your_secure_password_here
DB_HOST=localhost
DB_PORT=3306
EMAIL_HOST_USER=periyaruniversity08@gmail.com
EMAIL_HOST_PASSWORD=wafl azrs ldjv eeyt
```

### Update settings.py for Production

```bash
nano department_backend/settings.py
```

Make these changes:
1. Update `ALLOWED_HOSTS` to include your public IP
2. Set `DEBUG = False` for production
3. Update database configuration to use environment variables
4. Add static files configuration
5. Update CORS settings to include your domain

---

## Step 7: Run Django Migrations

```bash
# Make sure you're in the backend directory with venv activated
cd /var/www/alumni-department/department_backend
source venv/bin/activate

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Create superuser for admin access
python manage.py createsuperuser

# Collect static files
python manage.py collectstatic --noinput
```

---

## Step 8: Setup Gunicorn for Django

```bash
# Test Gunicorn
gunicorn --bind 0.0.0.0:8001 department_backend.wsgi:application

# If it works, press Ctrl+C and create a systemd service
sudo nano /etc/systemd/system/alumni-department-backend.service
```

Add this content:
```ini
[Unit]
Description=Alumni Department Backend Gunicorn daemon
After=network.target

[Service]
User=ubuntu
Group=www-data
WorkingDirectory=/var/www/alumni-department/department_backend
Environment="PATH=/var/www/alumni-department/department_backend/venv/bin"
ExecStart=/var/www/alumni-department/department_backend/venv/bin/gunicorn \
          --workers 3 \
          --bind 0.0.0.0:8001 \
          --timeout 120 \
          department_backend.wsgi:application

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start the service
sudo systemctl daemon-reload
sudo systemctl enable alumni-department-backend
sudo systemctl start alumni-department-backend
sudo systemctl status alumni-department-backend
```

---

## Step 9: Build React Frontend

```bash
cd /var/www/alumni-department/department_frontend

# Install dependencies
npm install

# Build for production
npm run build
```

---

## Step 10: Configure Nginx

```bash
# Create Nginx configuration for Department Portal
sudo nano /etc/nginx/sites-available/alumni-department
```

Add this configuration:
```nginx
# Backend API
server {
    listen 8001;
    server_name 144.24.136.5;

    location / {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /media/ {
        alias /var/www/alumni-department/department_backend/media/;
    }

    location /static/ {
        alias /var/www/alumni-department/department_backend/static/;
    }
}

# Frontend
server {
    listen 3001;
    server_name 144.24.136.5;
    root /var/www/alumni-department/department_frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript application/json;
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/alumni-department /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## Step 11: Configure Firewall (OCI Security Lists)

### In OCI Console:
1. Go to **Networking** → **Virtual Cloud Networks**
2. Select your VCN
3. Click on **Security Lists**
4. Click on the Default Security List
5. Add **Ingress Rules**:
   - **Port 8001** (TCP) - Department Backend API
   - **Port 3001** (TCP) - Department Frontend

### On the Server:
```bash
# Allow ports through UFW if enabled
sudo ufw allow 8001/tcp
sudo ufw allow 3001/tcp
sudo ufw reload
```

---

## Step 12: Test the Deployment

```bash
# Check backend service
curl http://localhost:8001/api/

# Check frontend
curl http://localhost:3001
```

### Access from Browser:
- **Frontend**: `http://144.24.136.5:3001`
- **Backend API**: `http://144.24.136.5:8001/api/`

---

## Option 2: Deploy on New Free-Tier Instance

If you want to deploy on a separate instance:

### Step 1: Create New OCI Instance
1. Go to OCI Console → Compute → Instances
2. Click "Create Instance"
3. Choose:
   - **Name**: alumni-department-server
   - **Image**: Ubuntu 22.04
   - **Shape**: VM.Standard.E2.1.Micro (Always Free)
   - **Network**: Same VCN as your existing instance
4. Download the SSH key pair
5. Click "Create"

### Step 2: Configure Security Lists
Add ingress rules for ports: 22, 80, 443, 8000, 3000

### Step 3: Follow Steps 1-12 from Option 1
But use ports 80 and 8000 instead of 3001 and 8001.

---

## Post-Deployment Configuration

### Update Frontend API URLs

After deployment, you need to update all hardcoded `localhost` URLs in the frontend to use your public IP.

The frontend needs to be rebuilt after updating the API URLs. This will be handled in the next steps.

---

## Maintenance Commands

```bash
# Restart backend service
sudo systemctl restart alumni-department-backend

# View backend logs
sudo journalctl -u alumni-department-backend -f

# Restart Nginx
sudo systemctl restart nginx

# View Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# Update code (if using Git)
cd /var/www/alumni-department
git pull
sudo systemctl restart alumni-department-backend
```

---

## Security Recommendations

1. **Use HTTPS**: Install Let's Encrypt SSL certificate
2. **Strong Passwords**: Use strong database passwords
3. **Firewall**: Only open necessary ports
4. **Regular Updates**: Keep system packages updated
5. **Backup**: Regular database backups
6. **Environment Variables**: Never commit .env files to Git

---

## Troubleshooting

### Backend not starting:
```bash
sudo journalctl -u alumni-department-backend -n 50
```

### Database connection errors:
```bash
# Check MySQL is running
sudo systemctl status mysql

# Test database connection
mysql -u dept_user -p department_db
```

### Nginx errors:
```bash
sudo nginx -t
sudo tail -f /var/log/nginx/error.log
```

### Port already in use:
```bash
sudo lsof -i :8001
sudo kill -9 <PID>
```

---

## Next Steps

After deployment, you'll need to:
1. Update all frontend API URLs to use the production backend URL
2. Test all functionality
3. Setup SSL certificates (recommended)
4. Configure automated backups
5. Setup monitoring and logging
