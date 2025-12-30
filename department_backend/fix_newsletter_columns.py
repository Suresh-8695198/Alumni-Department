import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_newsletter_columns():
    with connection.cursor() as cursor:
        print("Fixing dept_portal_newsletter table...")
        
        # Check if there are existing records
        cursor.execute("SELECT COUNT(*) FROM dept_portal_newsletter")
        count = cursor.fetchone()[0]
        print(f"Found {count} existing records in the table.")
        
        # If there are records, we need to handle them
        if count > 0:
            print("\nWarning: Table has existing data. Options:")
            print("1. Delete all existing records and add proper columns")
            print("2. Set a default department_id for existing records")
            
            # For now, let's delete existing records and recreate properly
            response = input("\nDelete existing records? (yes/no): ").strip().lower()
            if response == 'yes':
                cursor.execute("DELETE FROM dept_portal_newsletter")
                print(f"✓ Deleted {count} records.")
            else:
                print("Aborted. Please handle existing data manually.")
                return
        
        # Check current columns
        cursor.execute("DESCRIBE dept_portal_newsletter")
        columns = cursor.fetchall()
        column_names = [col[0] for col in columns]
        
        # Add department_id column if missing
        if 'department_id' not in column_names:
            print("\nAdding department_id column...")
            cursor.execute("""
                ALTER TABLE `dept_portal_newsletter`
                ADD COLUMN `department_id` varchar(50) NOT NULL AFTER `created_by_id`
            """)
            print("✓ Column 'department_id' added successfully!")
        
        # Now add foreign key constraints
        print("\nAdding foreign key constraints...")
        
        # Drop existing constraints if any
        cursor.execute("""
            SELECT CONSTRAINT_NAME 
            FROM information_schema.TABLE_CONSTRAINTS 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'dept_portal_newsletter' 
            AND CONSTRAINT_TYPE = 'FOREIGN KEY'
        """)
        constraints = cursor.fetchall()
        for constraint in constraints:
            try:
                cursor.execute(f"ALTER TABLE `dept_portal_newsletter` DROP FOREIGN KEY `{constraint[0]}`")
                print(f"  Dropped existing constraint: {constraint[0]}")
            except Exception as e:
                print(f"  Could not drop constraint {constraint[0]}: {e}")
        
        # Add created_by_id foreign key
        try:
            cursor.execute("""
                ALTER TABLE `dept_portal_newsletter`
                ADD CONSTRAINT `dept_portal_newsletter_created_by_fk`
                    FOREIGN KEY (`created_by_id`)
                    REFERENCES `department_credentials` (`department_id`)
                    ON DELETE CASCADE
            """)
            print("✓ Foreign key constraint added for created_by_id!")
        except Exception as e:
            print(f"⚠ Could not add foreign key for created_by_id: {e}")
        
        # Add department_id foreign key
        try:
            cursor.execute("""
                ALTER TABLE `dept_portal_newsletter`
                ADD CONSTRAINT `dept_portal_newsletter_department_id_fk`
                    FOREIGN KEY (`department_id`)
                    REFERENCES `department_credentials` (`department_id`)
                    ON DELETE CASCADE
            """)
            print("✓ Foreign key constraint added for department_id!")
        except Exception as e:
            print(f"⚠ Could not add foreign key for department_id: {e}")
        
        # Show final structure
        print("\nFinal Table Structure:")
        print("-" * 80)
        cursor.execute("DESCRIBE dept_portal_newsletter")
        columns = cursor.fetchall()
        for col in columns:
            print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")

if __name__ == '__main__':
    fix_newsletter_columns()
