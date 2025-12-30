import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def create_image_tables():
    with connection.cursor() as cursor:
        print("Creating missing image tables...")
        
        # Create dept_portal_newsletter_image table
        print("\n1. Creating dept_portal_newsletter_image table...")
        try:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `dept_portal_newsletter_image` (
                    `id` int(11) NOT NULL AUTO_INCREMENT,
                    `image` varchar(100) NOT NULL,
                    `newsletter_id` int(11) NOT NULL,
                    PRIMARY KEY (`id`),
                    KEY `dept_portal_newsletter_image_newsletter_id_idx` (`newsletter_id`),
                    CONSTRAINT `dept_portal_newsletter_image_newsletter_fk`
                        FOREIGN KEY (`newsletter_id`)
                        REFERENCES `dept_portal_newsletter` (`id`)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
            """)
            print("✓ Table 'dept_portal_newsletter_image' created successfully!")
        except Exception as e:
            print(f"✗ Error creating dept_portal_newsletter_image: {e}")
        
        # Create dept_portal_success_story_image table
        print("\n2. Creating dept_portal_success_story_image table...")
        try:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `dept_portal_success_story_image` (
                    `id` int(11) NOT NULL AUTO_INCREMENT,
                    `image` varchar(100) NOT NULL,
                    `success_story_id` int(11) NOT NULL,
                    PRIMARY KEY (`id`),
                    KEY `dept_portal_success_story_image_story_id_idx` (`success_story_id`),
                    CONSTRAINT `dept_portal_success_story_image_story_fk`
                        FOREIGN KEY (`success_story_id`)
                        REFERENCES `dept_portal_success_stories` (`id`)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
            """)
            print("✓ Table 'dept_portal_success_story_image' created successfully!")
        except Exception as e:
            print(f"✗ Error creating dept_portal_success_story_image: {e}")
        
        # Verify the tables were created
        print("\n3. Verifying tables...")
        cursor.execute("SHOW TABLES LIKE 'dept_portal_%_image'")
        tables = cursor.fetchall()
        print("\nImage tables found:")
        for table in tables:
            cursor.execute(f"DESCRIBE {table[0]}")
            columns = cursor.fetchall()
            print(f"\n{table[0]}:")
            print(f"  Columns: {', '.join([col[0] for col in columns])}")

if __name__ == '__main__':
    create_image_tables()
