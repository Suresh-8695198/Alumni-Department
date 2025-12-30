import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def check_and_fix_newsletter_table():
    with connection.cursor() as cursor:
        print("Checking dept_portal_newsletter table structure...")
        
        # Check if table exists
        cursor.execute("""
            SELECT COUNT(*)
            FROM information_schema.tables 
            WHERE table_schema = 'admin_db' 
            AND table_name = 'dept_portal_newsletter'
        """)
        exists = cursor.fetchone()[0]
        
        if not exists:
            print("✗ Table 'dept_portal_newsletter' does not exist!")
            return
        
        # Show current structure
        cursor.execute("DESCRIBE dept_portal_newsletter")
        columns = cursor.fetchall()
        
        print("\nCurrent Table Structure:")
        print("-" * 80)
        column_names = [col[0] for col in columns]
        for col in columns:
            print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")
        
        # Check if created_by_id column exists
        if 'created_by_id' not in column_names:
            print("\n✗ Column 'created_by_id' is missing. Adding it now...")
            
            # Add the missing column
            cursor.execute("""
                ALTER TABLE `dept_portal_newsletter`
                ADD COLUMN `created_by_id` varchar(50) NOT NULL AFTER `status`
            """)
            print("✓ Column 'created_by_id' added successfully!")
            
            # Add foreign key constraint
            try:
                cursor.execute("""
                    ALTER TABLE `dept_portal_newsletter`
                    ADD CONSTRAINT `dept_portal_newsletter_created_by_id_fk`
                        FOREIGN KEY (`created_by_id`)
                        REFERENCES `department_credentials` (`department_id`)
                        ON DELETE CASCADE
                """)
                print("✓ Foreign key constraint added successfully!")
            except Exception as e:
                print(f"⚠ Warning: Could not add foreign key constraint: {str(e)}")
        else:
            print("\n✓ Column 'created_by_id' already exists.")
        
        # Verify the change
        print("\nUpdated Table Structure:")
        print("-" * 80)
        cursor.execute("DESCRIBE dept_portal_newsletter")
        columns = cursor.fetchall()
        for col in columns:
            print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")

if __name__ == '__main__':
    check_and_fix_newsletter_table()
