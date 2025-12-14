"""
JSON Sync Service - Handles synchronization between SQLite and encrypted JSON
"""
import json
import os
from datetime import datetime
from .encryption import EncryptionService


class JsonSyncService:
    def __init__(self, db_manager, encryption_service):
        """Initialize JSON sync service"""
        self.db = db_manager
        self.encrypt = encryption_service
        self.json_file = 'data/data.json.encrypted'
        os.makedirs(os.path.dirname(self.json_file), exist_ok=True)
    
    def sync_to_encrypted_json(self):
        """
        Export all SQLite data to encrypted JSON
        """
        # Fetch all data from SQLite
        data = self.db.fetch_all_for_json()
        
        # Add metadata
        data['metadata'] = {
            'last_sync': datetime.now().isoformat(),
            'version': '1.0',
            'total_records': {
                'users': len(data['users']),
                'scholarships': len(data['scholarships']),
                'applications': len(data['applications']),
                'documents': len(data['documents'])
            }
        }
        
        # Convert to JSON string
        json_str = json.dumps(data, indent=2, default=str)
        
        # Encrypt
        encrypted = self.encrypt.encrypt_data(json_str)
        
        # Write to file
        with open(self.json_file, 'wb') as f:
            f.write(encrypted)
        
        return True
    
    def restore_from_encrypted_json(self):
        """
        Restore SQLite database from encrypted JSON
        WARNING: This will overwrite existing data
        """
        if not os.path.exists(self.json_file):
            raise FileNotFoundError("Encrypted JSON file not found")
        
        # Read and decrypt
        with open(self.json_file, 'rb') as f:
            encrypted = f.read()
        
        json_str = self.encrypt.decrypt_data(encrypted)
        data = json.loads(json_str)
        
        # Clear existing tables (in reverse order due to foreign keys)
        self.db.connect()
        self.db.cursor.execute("DELETE FROM documents")
        self.db.cursor.execute("DELETE FROM applications")
        self.db.cursor.execute("DELETE FROM scholarships")
        self.db.cursor.execute("DELETE FROM users")
        self.db.conn.commit()
        self.db.close()
        
        # Restore data (in order: users first, then others)
        for user in data.get('users', []):
            # Extract password_hash, skip user_id
            user_id = user.pop('user_id', None)
            user.pop('created_at', None)
            user.pop('updated_at', None)
            # Note: password_hash is already hashed, so we need to insert directly
            self.db.connect()
            self.db.cursor.execute("""
                INSERT INTO users (username, password_hash, first_name, last_name,
                                 email, birthdate, role, program)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (user['username'], user['password_hash'], user['first_name'],
                  user['last_name'], user.get('email'), user.get('birthdate'),
                  user['role'], user.get('program')))
            self.db.conn.commit()
            self.db.close()
        
        for scholarship in data.get('scholarships', []):
            scholarship.pop('scholarship_id', None)
            scholarship.pop('created_at', None)
            scholarship.pop('updated_at', None)
            self.db.create_scholarship(**scholarship)
        
        for application in data.get('applications', []):
            application.pop('application_id', None)
            application.pop('created_at', None)
            application.pop('updated_at', None)
            self.db.create_application(
                student_id=application['student_id'],
                scholarship_id=application['scholarship_id'],
                program=application['program']
            )
            # Update status if not pending
            if application.get('status') != 'pending':
                app_id = self.db.cursor.lastrowid
                self.db.update_application(app_id, status=application['status'])
        
        for document in data.get('documents', []):
            document.pop('document_id', None)
            document.pop('uploaded_at', None)
            self.db.create_document(
                student_id=document['student_id'],
                document_type=document['document_type'],
                file_name=document['file_name'],
                file_path=document.get('file_path'),
                file_size=document.get('file_size')
            )
            # Update status if not pending
            if document.get('status') != 'pending':
                doc_id = self.db.cursor.lastrowid
                self.db.update_document(doc_id, status=document['status'])
        
        return True
    
    def export_json_readable(self, output_file='data/data_backup.json'):
        """
        Export decrypted JSON for backup (unencrypted - use with caution)
        """
        if not os.path.exists(self.json_file):
            return False
        
        with open(self.json_file, 'rb') as f:
            encrypted = f.read()
        
        json_str = self.encrypt.decrypt_data(encrypted)
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(json_str)
        
        return True

