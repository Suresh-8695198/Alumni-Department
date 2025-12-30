#!/bin/bash

# Deployment script for Alumni Department Portal on OCI
# This script prepares the project for production deployment

echo "=========================================="
echo "Alumni Department Portal - Deployment Prep"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo -e "${YELLOW}Project Root: $PROJECT_ROOT${NC}"
echo ""

# Step 1: Check if .env.production exists in backend
echo -e "${YELLOW}Step 1: Checking backend environment configuration...${NC}"
if [ ! -f "$PROJECT_ROOT/department_backend/.env" ]; then
    if [ -f "$PROJECT_ROOT/department_backend/.env.production" ]; then
        echo -e "${GREEN}Copying .env.production to .env${NC}"
        cp "$PROJECT_ROOT/department_backend/.env.production" "$PROJECT_ROOT/department_backend/.env"
    else
        echo -e "${RED}ERROR: .env.production not found in department_backend/${NC}"
        echo "Please create .env.production with your production settings"
        exit 1
    fi
else
    echo -e "${GREEN}.env file already exists${NC}"
fi
echo ""

# Step 2: Check if .env.production exists in frontend
echo -e "${YELLOW}Step 2: Checking frontend environment configuration...${NC}"
if [ -f "$PROJECT_ROOT/department_frontend/.env.production" ]; then
    echo -e "${GREEN}.env.production found in frontend${NC}"
else
    echo -e "${RED}ERROR: .env.production not found in department_frontend/${NC}"
    echo "Please create .env.production with your production API URL"
    exit 1
fi
echo ""

# Step 3: Install backend dependencies
echo -e "${YELLOW}Step 3: Installing backend dependencies...${NC}"
cd "$PROJECT_ROOT/department_backend"
if [ -d "venv" ]; then
    echo -e "${GREEN}Virtual environment already exists${NC}"
else
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

echo "Activating virtual environment..."
source venv/bin/activate

echo "Installing Python packages..."
pip install --upgrade pip
pip install -r requirements.txt

if [ $? -eq 0 ]; then
    echo -e "${GREEN}Backend dependencies installed successfully${NC}"
else
    echo -e "${RED}ERROR: Failed to install backend dependencies${NC}"
    exit 1
fi
echo ""

# Step 4: Run Django migrations
echo -e "${YELLOW}Step 4: Running database migrations...${NC}"
python manage.py makemigrations
python manage.py migrate

if [ $? -eq 0 ]; then
    echo -e "${GREEN}Database migrations completed successfully${NC}"
else
    echo -e "${RED}ERROR: Database migrations failed${NC}"
    exit 1
fi
echo ""

# Step 5: Collect static files
echo -e "${YELLOW}Step 5: Collecting static files...${NC}"
python manage.py collectstatic --noinput

if [ $? -eq 0 ]; then
    echo -e "${GREEN}Static files collected successfully${NC}"
else
    echo -e "${RED}ERROR: Failed to collect static files${NC}"
    exit 1
fi
echo ""

# Step 6: Build frontend
echo -e "${YELLOW}Step 6: Building frontend for production...${NC}"
cd "$PROJECT_ROOT/department_frontend"

if [ ! -d "node_modules" ]; then
    echo "Installing npm packages..."
    npm install
fi

echo "Building production bundle..."
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}Frontend built successfully${NC}"
else
    echo -e "${RED}ERROR: Frontend build failed${NC}"
    exit 1
fi
echo ""

# Step 7: Create necessary directories
echo -e "${YELLOW}Step 7: Creating necessary directories...${NC}"
mkdir -p "$PROJECT_ROOT/department_backend/logs"
mkdir -p "$PROJECT_ROOT/department_backend/media"
mkdir -p "$PROJECT_ROOT/department_backend/static"
echo -e "${GREEN}Directories created${NC}"
echo ""

# Summary
echo "=========================================="
echo -e "${GREEN}Deployment preparation completed!${NC}"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Upload the project to your OCI instance"
echo "2. Configure Nginx"
echo "3. Setup Gunicorn service"
echo "4. Configure firewall rules"
echo ""
echo "For detailed instructions, see: .agent/workflows/deploy-to-oci.md"
echo ""
