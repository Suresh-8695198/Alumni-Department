import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_success_stories_table():
    with connection.cursor() as cursor:
        # Get default department_id
        cursor.execute("SELECT department_id FROM department_credentials LIMIT 1")
        result = cursor.fetchone()
        if not result:
            print("✗ No departments found!")
            return
        default_dept_id = result[0]
        
        print("Fixing dept_portal_success_stories table...")
        print(f"Using '{default_dept_id}' as default department_id")
        
        # Get current columns
        cursor.execute("DESCRIBE dept_portal_success_stories")
        columns = cursor.fetchall()
        column_names = [col[0] for col in columns]
        
        print(f"\nCurrent columns: {', '.join(column_names)}")
        
        # Add created_by_id if missing
        if 'created_by_id' not in column_names:
            print("\nAdding created_by_id column...")
            try:
                cursor.execute(f"""
                    ALTER TABLE `dept_portal_success_stories`
                    ADD COLUMN `created_by_id` varchar(50) NOT NULL DEFAULT '{default_dept_id}' AFTER `url`
                """)
                print("✓ Column 'created_by_id' added successfully!")
            except Exception as e:
                print(f"✗ Error adding created_by_id: {e}")
        
        # Add department_id if missing
        if 'department_id' not in column_names:
            print("\nAdding department_id column...")
            try:
                cursor.execute(f"""
                    ALTER TABLE `dept_portal_success_stories`
                    ADD COLUMN `department_id` varchar(50) NOT NULL DEFAULT '{default_dept_id}' AFTER `created_by_id`
                """)
                print("✓ Column 'department_id' added successfully!")
            except Exception as e:
                print(f"✗ Error adding department_id: {e}")
        
        # Add foreign key constraints
        print("\nAdding foreign key constraints...")
        
        # Get existing constraints
        cursor.execute("""
            SELECT CONSTRAINT_NAME 
            FROM information_schema.TABLE_CONSTRAINTS 
            WHERE TABLE_SCHEMA = 'admin_db' 
            AND TABLE_NAME = 'dept_portal_success_stories' 
            AND CONSTRAINT_TYPE = 'FOREIGN KEY'
        """)
        existing = [c[0] for c in cursor.fetchall()]
        
        # Add created_by_id foreign key
        if 'dept_portal_success_stories_created_by_id_fk' not in existing:
            try:
                cursor.execute("""
                    ALTER TABLE `dept_portal_success_stories`
                    ADD CONSTRAINT `dept_portal_success_stories_created_by_id_fk`
                        FOREIGN KEY (`created_by_id`)
                        REFERENCES `department_credentials` (`department_id`)
                        ON DELETE CASCADE
                """)
                print("✓ Foreign key constraint added for created_by_id!")
            except Exception as e:
                print(f"⚠ Could not add foreign key for created_by_id: {e}")
        
        # Add department_id foreign key
        if 'dept_portal_success_stories_department_id_fk' not in existing:
            try:
                cursor.execute("""
                    ALTER TABLE `dept_portal_success_stories`
                    ADD CONSTRAINT `dept_portal_success_stories_department_id_fk`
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
        cursor.execute("DESCRIBE dept_portal_success_stories")
        columns = cursor.fetchall()
        print(f"{'Column':<30} {'Type':<20} {'Null':<6} {'Key':<6}")
        print("-" * 80)
        for col in columns:
            print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")

if __name__ == '__main__':
    fix_success_stories_table()
