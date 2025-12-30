import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def fix_vote_table():
    with connection.cursor() as cursor:
        print("Checking dept_portal_poll_option table...")
        
        # Check the poll_option table structure
        cursor.execute("DESCRIBE dept_portal_poll_option")
        columns = cursor.fetchall()
        print("\ndept_portal_poll_option structure:")
        for col in columns:
            print(f"  {col[0]:<20} {col[1]:<20} {col[2]:<6} {col[3]:<6}")
        
        # Create dept_portal_vote table without foreign keys first
        print("\nCreating dept_portal_vote table (without foreign keys)...")
        try:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `dept_portal_vote` (
                    `id` int(11) NOT NULL AUTO_INCREMENT,
                    `poll_option_id` int(11) NOT NULL,
                    `department_id` varchar(50) NOT NULL,
                    `voted_at` datetime(6) NOT NULL,
                    PRIMARY KEY (`id`),
                    UNIQUE KEY `dept_portal_vote_option_dept_unique` (`poll_option_id`, `department_id`),
                    KEY `dept_portal_vote_poll_option_id_idx` (`poll_option_id`),
                    KEY `dept_portal_vote_department_id_idx` (`department_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
            """)
            print("✓ Table 'dept_portal_vote' created successfully!")
        except Exception as e:
            print(f"✗ Error: {e}")
            return
        
        # Try to add foreign key constraints
        print("\nAdding foreign key constraints...")
        
        # Add poll_option foreign key
        try:
            cursor.execute("""
                ALTER TABLE `dept_portal_vote`
                ADD CONSTRAINT `dept_portal_vote_poll_option_fk`
                    FOREIGN KEY (`poll_option_id`)
                    REFERENCES `dept_portal_poll_option` (`id`)
                    ON DELETE CASCADE
            """)
            print("✓ Foreign key for poll_option_id added!")
        except Exception as e:
            print(f"⚠ Could not add foreign key for poll_option_id: {e}")
        
        # Add department foreign key
        try:
            cursor.execute("""
                ALTER TABLE `dept_portal_vote`
                ADD CONSTRAINT `dept_portal_vote_department_fk`
                    FOREIGN KEY (`department_id`)
                    REFERENCES `department_credentials` (`department_id`)
                    ON DELETE CASCADE
            """)
            print("✓ Foreign key for department_id added!")
        except Exception as e:
            print(f"⚠ Could not add foreign key for department_id: {e}")
        
        # Verify final structure
        print("\nFinal structure:")
        cursor.execute("DESCRIBE dept_portal_vote")
        columns = cursor.fetchall()
        for col in columns:
            print(f"  {col[0]:<20} {col[1]:<20} {col[2]:<6} {col[3]:<6}")
        
        cursor.execute("SELECT COUNT(*) FROM dept_portal_vote")
        count = cursor.fetchone()[0]
        print(f"\nTotal records: {count}")

if __name__ == '__main__':
    fix_vote_table()
