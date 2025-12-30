import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

def verify_table():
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
            print("✓ Table 'verified_jobs' exists in the database.")
            
            # Show table structure
            cursor.execute("DESCRIBE verified_jobs")
            columns = cursor.fetchall()
            
            print("\nTable Structure:")
            print("-" * 80)
            print(f"{'Field':<30} {'Type':<20} {'Null':<6} {'Key':<6} {'Default':<10} {'Extra':<15}")
            print("-" * 80)
            for col in columns:
                print(f"{col[0]:<30} {col[1]:<20} {col[2]:<6} {col[3]:<6} {str(col[4]):<10} {col[5]:<15}")
            
            # Count records
            cursor.execute("SELECT COUNT(*) FROM verified_jobs")
            count = cursor.fetchone()[0]
            print(f"\nTotal records in verified_jobs: {count}")
        else:
            print("✗ Table 'verified_jobs' does not exist.")

if __name__ == '__main__':
    verify_table()
