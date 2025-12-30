import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def check_table_structure(table_name):
    with connection.cursor() as cursor:
        print(f"\n{'='*80}")
        print(f"Table: {table_name}")
        print('='*80)
        
        try:
            cursor.execute(f"DESCRIBE {table_name}")
            columns = cursor.fetchall()
            print(f"\n{'Column':<30} {'Type':<20} {'Null':<6} {'Key':<6}")
            print("-" * 80)
            for col in columns:
                print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6}")
            
            cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
            count = cursor.fetchone()[0]
            print(f"\nTotal records: {count}")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == '__main__':
    tables = [
        'dept_portal_newsletter',
        'dept_portal_newsletter_image',
        'dept_portal_success_stories',
        'dept_portal_success_story_image',
        'dept_portal_poll'
    ]
    
    for table in tables:
        check_table_structure(table)
