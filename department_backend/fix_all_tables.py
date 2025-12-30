import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_all_tables():
    with connection.cursor() as cursor:
        # Get default department_id
        cursor.execute("SELECT department_id FROM department_credentials LIMIT 1")
        result = cursor.fetchone()
        if not result:
            print("✗ No departments found!")
            return
        default_dept_id = result[0]
        
        tables_to_fix = [
            'dept_portal_success_story',
            'dept_portal_poll'
        ]
        
        for table_name in tables_to_fix:
            print(f"\n{'='*80}")
            print(f"Checking {table_name}...")
            print('='*80)
            
            # Check if table exists
            cursor.execute(f"""
                SELECT COUNT(*)
                FROM information_schema.tables 
                WHERE table_schema = 'admin_db' 
                AND table_name = '{table_name}'
            """)
            exists = cursor.fetchone()[0]
            
            if not exists:
                print(f"⚠ Table '{table_name}' does not exist. Skipping...")
                continue
            
            # Get current columns
            cursor.execute(f"DESCRIBE {table_name}")
            columns = cursor.fetchall()
            column_names = [col[0] for col in columns]
            
            print(f"\nCurrent columns: {', '.join(column_names)}")
            
            # Check for missing columns
            missing_cols = []
            if 'created_by_id' not in column_names:
                missing_cols.append('created_by_id')
            if 'department_id' not in column_names:
                missing_cols.append('department_id')
            
            if not missing_cols:
                print(f"✓ All required columns exist in {table_name}")
                continue
            
            print(f"Missing columns: {', '.join(missing_cols)}")
            
            # Add missing columns
            for col in missing_cols:
                try:
                    cursor.execute(f"""
                        ALTER TABLE `{table_name}`
                        ADD COLUMN `{col}` varchar(50) NOT NULL DEFAULT '{default_dept_id}'
                    """)
                    print(f"✓ Added column '{col}' to {table_name}")
                except Exception as e:
                    print(f"✗ Error adding {col}: {e}")
            
            # Add foreign key constraints
            print(f"\nAdding foreign key constraints to {table_name}...")
            
            # Get existing constraints
            cursor.execute(f"""
                SELECT CONSTRAINT_NAME 
                FROM information_schema.TABLE_CONSTRAINTS 
                WHERE TABLE_SCHEMA = 'admin_db' 
                AND TABLE_NAME = '{table_name}' 
                AND CONSTRAINT_TYPE = 'FOREIGN KEY'
            """)
            existing = [c[0] for c in cursor.fetchall()]
            
            # Add constraints if needed
            for col in ['created_by_id', 'department_id']:
                if col in column_names or col in missing_cols:
                    constraint_name = f"{table_name}_{col}_fk"
                    if constraint_name not in existing:
                        try:
                            cursor.execute(f"""
                                ALTER TABLE `{table_name}`
                                ADD CONSTRAINT `{constraint_name}`
                                    FOREIGN KEY (`{col}`)
                                    REFERENCES `department_credentials` (`department_id`)
                                    ON DELETE CASCADE
                            """)
                            print(f"✓ Added foreign key for {col}")
                        except Exception as e:
                            print(f"⚠ Could not add foreign key for {col}: {e}")

if __name__ == '__main__':
    fix_all_tables()
