import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def create_vote_tables():
    with connection.cursor() as cursor:
        print("Creating missing vote-related tables...")
        
        # First check what poll tables exist
        cursor.execute("SHOW TABLES LIKE 'dept_portal_poll%'")
        existing_tables = [t[0] for t in cursor.fetchall()]
        print(f"\nExisting poll tables: {', '.join(existing_tables)}")
        
        # Create dept_portal_vote table
        print("\n1. Creating dept_portal_vote table...")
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
                    KEY `dept_portal_vote_department_id_idx` (`department_id`),
                    CONSTRAINT `dept_portal_vote_poll_option_fk`
                        FOREIGN KEY (`poll_option_id`)
                        REFERENCES `dept_portal_poll_option` (`id`)
                        ON DELETE CASCADE,
                    CONSTRAINT `dept_portal_vote_department_fk`
                        FOREIGN KEY (`department_id`)
                        REFERENCES `department_credentials` (`department_id`)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
            """)
            print("✓ Table 'dept_portal_vote' created successfully!")
        except Exception as e:
            print(f"✗ Error creating dept_portal_vote: {e}")
        
        # Create student_vote table if needed
        print("\n2. Creating student_vote table...")
        try:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `student_vote` (
                    `id` int(11) NOT NULL AUTO_INCREMENT,
                    `question` text NOT NULL,
                    `poll_option_id` int(11) NOT NULL,
                    `user_id` varchar(50) NOT NULL,
                    `source` varchar(10) NOT NULL,
                    `poll_id` bigint(20) NOT NULL,
                    `voted_at` datetime(6) NOT NULL,
                    PRIMARY KEY (`id`),
                    KEY `student_vote_poll_option_id_idx` (`poll_option_id`),
                    KEY `student_vote_user_id_idx` (`user_id`),
                    KEY `student_vote_poll_id_idx` (`poll_id`),
                    CONSTRAINT `student_vote_poll_option_fk`
                        FOREIGN KEY (`poll_option_id`)
                        REFERENCES `dept_portal_poll_option` (`id`)
                        ON DELETE CASCADE,
                    CONSTRAINT `student_vote_user_fk`
                        FOREIGN KEY (`user_id`)
                        REFERENCES `department_credentials` (`department_id`)
                        ON DELETE CASCADE,
                    CONSTRAINT `student_vote_poll_fk`
                        FOREIGN KEY (`poll_id`)
                        REFERENCES `dept_portal_poll` (`id`)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
            """)
            print("✓ Table 'student_vote' created successfully!")
        except Exception as e:
            print(f"✗ Error creating student_vote: {e}")
        
        # Verify the tables
        print("\n3. Verifying tables...")
        for table_name in ['dept_portal_vote', 'student_vote']:
            try:
                cursor.execute(f"DESCRIBE {table_name}")
                columns = cursor.fetchall()
                print(f"\n{table_name}:")
                print(f"  Columns: {', '.join([col[0] for col in columns])}")
                
                cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
                count = cursor.fetchone()[0]
                print(f"  Records: {count}")
            except Exception as e:
                print(f"\n{table_name}: Error - {e}")

if __name__ == '__main__':
    create_vote_tables()
