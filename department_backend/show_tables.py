import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'department_backend.settings')
django.setup()

from django.db import connection

cursor = connection.cursor()
cursor.execute("SHOW TABLES LIKE 'dept_portal_%'")
tables = cursor.fetchall()
print("\nTables starting with 'dept_portal_':")
print("-" * 50)
for t in tables:
    print(t[0])
