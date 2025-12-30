# 🎓 Alumni Department Portal

A comprehensive web application for managing alumni department operations, including student management, degree programs, job postings, newsletters, and success stories.

## 🌟 Features

### 👨‍🎓 Student Management
- Add, edit, and delete student records
- Bulk upload via Excel
- Export student data
- Search and filter capabilities
- Student verification system

### 📚 Degree Management
- Manage degree programs
- Add/edit/delete degrees
- Associate students with degrees

### 💼 Job Portal
- Post job opportunities
- Job verification system
- Past jobs management
- Alumni job search

### 📰 Newsletter System
- Create and manage newsletters
- Rich text editor
- Email distribution
- Newsletter archive

### 🏆 Success Stories
- Share alumni success stories
- Image uploads
- Story management
- Inspiration showcase

### 📊 Dashboard
- Real-time statistics
- Active alumni count
- Jobs posted metrics
- Degree program overview
- Visual analytics

## 🛠️ Technology Stack

### Backend
- **Framework:** Django 5.1.3
- **Database:** MySQL 8.0+
- **API:** Django REST Framework
- **Server:** Gunicorn
- **Authentication:** Session-based with OTP verification

### Frontend
- **Framework:** React 19.1.0
- **Build Tool:** Vite 6.3.5
- **Styling:** Tailwind CSS 4.1.8
- **UI Components:** Headless UI, Framer Motion
- **Icons:** Lucide React, React Icons
- **Rich Text Editor:** TipTap
- **Charts:** Chart.js

## 📋 Prerequisites

### Development
- Python 3.8 or higher
- Node.js 18 or higher
- MySQL 8.0 or higher
- Git

### Production (OCI)
- Ubuntu 22.04 or similar
- Nginx
- Gunicorn
- MySQL Server

## 🚀 Quick Start (Development)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd Alumni-Department
```

### 2. Backend Setup
```bash
cd department_backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.production .env
# Edit .env with your local settings

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

### 3. Frontend Setup
```bash
cd department_frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

### 4. Access the Application
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000/api/
- **Admin Panel:** http://localhost:8000/admin/

## 🌐 Production Deployment

### Quick Deployment (45 minutes)
See [QUICK_START.md](QUICK_START.md) for rapid deployment to OCI.

### Detailed Deployment
See [PRODUCTION_DEPLOYMENT_GUIDE.md](PRODUCTION_DEPLOYMENT_GUIDE.md) for comprehensive deployment instructions.

### Deployment Checklist
Use [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) to ensure nothing is missed.

## 📁 Project Structure

```
Alumni-Department/
├── department_backend/          # Django backend
│   ├── department_backend/      # Project settings
│   ├── dept_portal/            # Main application
│   ├── media/                  # User uploads
│   ├── static/                 # Static files
│   ├── requirements.txt        # Python dependencies
│   └── manage.py
│
├── department_frontend/         # React frontend
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── config/            # Configuration files
│   │   ├── services/          # API services
│   │   ├── utils/             # Utility functions
│   │   └── pages/             # Page components
│   ├── public/                # Public assets
│   └── package.json           # Node dependencies
│
├── deployment/                 # Deployment configs
│   ├── nginx-alumni-department.conf
│   ├── alumni-department-backend.service
│   └── setup-database.sql
│
├── scripts/                    # Deployment scripts
│   ├── deploy-prep.ps1        # Windows preparation
│   └── deploy-prep.sh         # Linux preparation
│
└── .agent/workflows/          # Deployment workflows
    └── deploy-to-oci.md
```

## 🔧 Configuration

### Backend Environment Variables (.env)
```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
DB_NAME=department_db
DB_USER=root
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=3306
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
```

### Frontend Environment Variables
```env
VITE_API_URL=http://localhost:8000/api
VITE_BACKEND_URL=http://localhost:8000
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/login/` - User login
- `POST /api/logout/` - User logout
- `POST /api/send-otp/` - Send OTP for verification
- `POST /api/verify-otp/` - Verify OTP
- `POST /api/set-password/` - Set new password

### Student Management
- `POST /api/get-students/` - Get all students
- `POST /api/add-student/` - Add new student
- `POST /api/update-student/` - Update student
- `POST /api/delete-student/` - Delete student
- `POST /api/upload-students-excel/` - Bulk upload
- `POST /api/download-students-excel/` - Download Excel

### Degree Management
- `POST /api/get-degrees/` - Get all degrees
- `POST /api/add-degree/` - Add new degree
- `POST /api/edit-degree/` - Edit degree
- `POST /api/delete-degree/` - Delete degree

### Job Management
- `POST /api/get-pending-jobs/` - Get pending jobs
- `POST /api/get-past-jobs/` - Get past jobs
- `POST /api/verify-job/` - Verify job posting
- `POST /api/delete-job/` - Delete job

### Newsletter Management
- `GET /api/newsletters/` - Get all newsletters
- `POST /api/newsletters/` - Create newsletter
- `PUT /api/newsletters/:id/` - Update newsletter
- `DELETE /api/newsletters/:id/` - Delete newsletter

## 🔐 Security Features

- Session-based authentication
- CSRF protection
- OTP verification for sensitive operations
- Password hashing with Django's built-in system
- CORS configuration
- SQL injection protection via ORM
- XSS protection

## 🧪 Testing

### Backend Tests
```bash
cd department_backend
python manage.py test
```

### Frontend Tests
```bash
cd department_frontend
npm run test
```

## 📊 Database Schema

### Main Tables
- **departments** - Department information
- **students** - Student records
- **degrees** - Degree programs
- **jobs** - Job postings
- **newsletters** - Newsletter content
- **success_stories** - Alumni success stories

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is proprietary software for Periyar University Alumni Department.

## 👥 Authors

- **Development Team** - Initial work

## 🙏 Acknowledgments

- Periyar University
- Alumni Department
- All contributors and testers

## 📞 Support

For support, email: periyaruniversity08@gmail.com

## 🔄 Version History

- **1.0.0** (2025-12-30)
  - Initial release
  - Student management system
  - Degree management
  - Job portal
  - Newsletter system
  - Success stories
  - Dashboard analytics

## 🚀 Deployment Status

- **Development:** ✅ Complete
- **Testing:** ✅ Complete
- **Production:** 🚀 Ready for deployment

## 📖 Additional Documentation

- [Production Deployment Guide](PRODUCTION_DEPLOYMENT_GUIDE.md)
- [Quick Start Guide](QUICK_START.md)
- [Deployment Checklist](DEPLOYMENT_CHECKLIST.md)
- [Deployment Status Tracker](DEPLOYMENT_STATUS.md)
- [Deployment Package Overview](README_DEPLOYMENT.md)

## 🌐 Live Demo

- **Production URL:** http://144.24.136.5:3001 (After deployment)
- **API URL:** http://144.24.136.5:8001/api/ (After deployment)

---

**Made with ❤️ for Periyar University Alumni Department**
