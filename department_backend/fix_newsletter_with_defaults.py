import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_newsletter_with_defaults():
    with connection.cursor() as cursor:
        print("Fixing dept_portal_newsletter table with default values...")
        
        # Check existing data
        cursor.execute("SELECT COUNT(*) FROM dept_portal_newsletter")
        count = cursor.fetchone()[0]
        print(f"Found {count} existing records.")
        
        # Get first department_id to use as default
        cursor.execute("SELECT department_id FROM department_credentials LIMIT 1")
        result = cursor.fetchone()
        if not result:
            print("✗ No departments found in department_credentials table!")
            return
        
        default_dept_id = result[0]
        print(f"Using '{default_dept_id}' as default department_id for existing records.")
        
        # Check current columns
        cursor.execute("DESCRIBE dept_portal_newsletter")
        columns = cursor.fetchall()
        column_names = [col[0] for col in columns]
        
        # Update created_by_id for existing records if it's empty
        if 'created_by_id' in column_names:
            try:
                cursor.execute(f"""
                    UPDATE dept_portal_newsletter 
                    SET created_by_id = '{default_dept_id}' 
                    WHERE created_by_id = '' OR created_by_id IS NULL
                """)
                updated = cursor.rowcount
                print(f"✓ Updated {updated} records with default created_by_id.")
            except Exception as e:
                print(f"Error updating created_by_id: {e}")
        
        # Add department_id column if missing (with default value)
        if 'department_id' not in column_names:
            print("\nAdding department_id column with default value...")
            try:
                cursor.execute(f"""
                    ALTER TABLE `dept_portal_newsletter`
                    ADD COLUMN `department_id` varchar(50) NOT NULL DEFAULT '{default_dept_id}' AFTER `created_by_id`
                """)
                print("✓ Column 'department_id' added successfully!")
            except Exception as e:
                print(f"✗ Error adding department_id column: {e}")
        
        # Add foreign key constraints
        print("\nAdding foreign key constraints...")
        
        # Check existing constraints
        cursor.execute("""
            SELECT CONSTRAINT_NAME 
            FROM information_schema.TABLE_CONSTRAINTS 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'dept_portal_newsletter' 
            AND CONSTRAINT_TYPE = 'FOREIGN KEY'
        """)
        existing_constraints = [c[0] for c in cursor.fetchall()]
        
        # Add created_by_id foreign key if not exists
        if 'dept_portal_newsletter_created_by_fk' not in existing_constraints:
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
        
        # Add department_id foreign key if not exists
        if 'dept_portal_newsletter_department_id_fk' not in existing_constraints:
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
        print(f"{'Column':<30} {'Type':<20} {'Null':<6} {'Key':<6}")
        print("-" * 80)
        for col in columns:
            print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")
        
        # Show existing records
        print(f"\nExisting records: {count}")
        if count > 0:
            cursor.execute("SELECT id, title, created_by_id, department_id FROM dept_portal_newsletter LIMIT 5")
            records = cursor.fetchall()
            print("\nSample records:")
            for rec in records:
                print(f"  ID: {rec[0]}, Title: {rec[1][:50]}, Created By: {rec[2]}, Dept: {rec[3]}")

if __name__ == '__main__':
    fix_newsletter_with_defaults()
