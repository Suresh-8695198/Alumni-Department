import pymysql
import os
from decouple import config

# Database configuration
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'admin_db',
    'charset': 'utf8mb4',
    'cursorclass': pymysql.cursors.DictCursor
}

def repair_session_table():
    try:
        connection = pymysql.connect(**DB_CONFIG)
        with connection.cursor() as cursor:
            print("Repairing django_session table...")
            cursor.execute("REPAIR TABLE django_session")
            result = cursor.fetchone()
            print(f"Repair result: {result}")
        connection.commit()
        print("Table repaired successfully.")
    except Exception as e:
        print(f"Error repairing table: {e}")
    finally:
        if connection:
            connection.close()

if __name__ == "__main__":
    repair_session_table()