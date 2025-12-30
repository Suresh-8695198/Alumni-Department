import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_collation():
    with connection.cursor() as cursor:
        print("Fixing collation mismatch for verified_jobs table...")
        
        # Check current collation
        cursor.execute("""
            SELECT TABLE_COLLATION 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'verified_jobs'
        """)
        current_collation = cursor.fetchone()[0]
        print(f"Current collation: {current_collation}")
        
        # Alter the table to use utf8mb4_general_ci to match other tables
        cursor.execute("""
            ALTER TABLE `verified_jobs` 
            CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci
        """)
        print("✓ Table collation updated to utf8mb4_general_ci")
        
        # Verify the change
        cursor.execute("""
            SELECT TABLE_COLLATION 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'verified_jobs'
        """)
        new_collation = cursor.fetchone()[0]
        print(f"New collation: {new_collation}")
        
        # Show column collations
        cursor.execute("""
            SELECT COLUMN_NAME, COLLATION_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'verified_jobs'
            AND COLLATION_NAME IS NOT NULL
        """)
        columns = cursor.fetchall()
        print("\nColumn collations:")
        for col in columns:
            print(f"  {col[0]}: {col[1]}")

if __name__ == '__main__':
    fix_collation()
