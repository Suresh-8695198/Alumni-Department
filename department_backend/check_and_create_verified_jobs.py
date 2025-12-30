import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def check_and_create_table():
    with connection.cursor() as cursor:
        # Check if table exists
        cursor.execute("""
            SELECT COUNT(*)
            FROM information_schema.tables 
            WHERE table_schema = 'admin_db' 
            AND table_name = 'verified_jobs'
        """)
        exists = cursor.fetchone()[0]
        
        if exists:
            print("✓ Table 'verified_jobs' already exists.")
        else:
            print("✗ Table 'verified_jobs' does not exist. Creating it now...")
            
            # First check the structure of department_credentials table
            cursor.execute("""
                SHOW CREATE TABLE department_credentials
            """)
            result = cursor.fetchone()
            print("\nDepartment Credentials Table Structure:")
            print(result[1])
            print("\n")
            
            # Create the table without foreign key constraint first
            cursor.execute("""
                CREATE TABLE `verified_jobs` (
                    `id` int(11) NOT NULL AUTO_INCREMENT,
                    `job_id` varchar(50) NOT NULL,
                    `verified_at` datetime(6) NOT NULL,
                    `verified_by_department_id` varchar(50) NOT NULL,
                    PRIMARY KEY (`id`),
                    KEY `verified_jobs_verified_by_dept_id_idx` (`verified_by_department_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            """)
            print("✓ Table 'verified_jobs' created successfully!")
            
            # Try to add foreign key constraint separately
            try:
                cursor.execute("""
                    ALTER TABLE `verified_jobs`
                    ADD CONSTRAINT `verified_jobs_dept_id_fk` 
                        FOREIGN KEY (`verified_by_department_id`) 
                        REFERENCES `department_credentials` (`department_id`)
                        ON DELETE CASCADE;
                """)
                print("✓ Foreign key constraint added successfully!")
            except Exception as e:
                print(f"⚠ Warning: Could not add foreign key constraint: {str(e)}")
                print("  The table will work without it, but referential integrity won't be enforced.")

if __name__ == '__main__':
    check_and_create_table()
