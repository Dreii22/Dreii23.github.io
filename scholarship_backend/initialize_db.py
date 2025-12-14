"""
Initialize Database Script
Run this once to set up the database schema
"""
from database.db_manager import DatabaseManager

if __name__ == '__main__':
    print("Initializing database...")
    db = DatabaseManager('data/scholarship.db')
    db.initialize_database()
    
    # Create default admin user
    try:
        db.create_user(
            username='admin',
            password='123',
            first_name='Admin',
            last_name='User',
            role='admin'
        )
        print("✓ Database initialized successfully")
        print("✓ Default admin user created (username: admin, password: 123)")
    except Exception as e:
        print(f"Note: {e}")
    
    db.close()

