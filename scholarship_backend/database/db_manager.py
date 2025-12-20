"""
Database Manager - Handles all SQLite database operations
"""
import sqlite3
import os
from datetime import datetime
import bcrypt


class DatabaseManager:
    def __init__(self, db_path='data/scholarship.db'):
        """Initialize database connection"""
        self.db_path = db_path
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        self.conn = None
        self.cursor = None
    
    def connect(self):
        """Establish database connection"""
        self.conn = sqlite3.connect(self.db_path)
        self.conn.row_factory = sqlite3.Row
        self.cursor = self.conn.cursor()
        return self.conn
    
    def close(self):
        """Close database connection"""
        if self.conn:
            self.conn.close()
            self.conn = None
            self.cursor = None
    
    def initialize_database(self):
        """Create database schema from schema.sql"""
        self.connect()
        schema_path = os.path.join(os.path.dirname(__file__), 'schema.sql')
        with open(schema_path, 'r') as f:
            schema = f.read()
        self.cursor.executescript(schema)
        self.conn.commit()
        self.close()
    
    def __enter__(self):
        """Context manager entry"""
        self.connect()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        if exc_type:
            self.conn.rollback()
        else:
            self.conn.commit()
        self.close()
    
    # ========== USER CRUD OPERATIONS ==========
    
    def create_user(self, username, password, first_name, last_name, email=None,
                   birthdate=None, role='student', program=None):
        """Create a new user"""
        self.connect()
        password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        try:
            self.cursor.execute("""
                INSERT INTO users (username, password_hash, first_name, last_name,
                                 email, birthdate, role, program)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (username, password_hash, first_name, last_name,
                  email, birthdate, role, program))
            user_id = self.cursor.lastrowid
            self.conn.commit()
            return user_id
        except sqlite3.IntegrityError as e:
            self.conn.rollback()
            raise ValueError(f"Username already exists: {username}")
        finally:
            self.close()
    
    def get_user(self, user_id=None, username=None, role=None):
        """Retrieve user(s)"""
        try:
            self.connect()
            if user_id:
                self.cursor.execute("SELECT * FROM users WHERE user_id = ?", (user_id,))
                row = self.cursor.fetchone()
                return dict(row) if row else None
            elif username:
                self.cursor.execute("SELECT * FROM users WHERE username = ?", (username,))
                row = self.cursor.fetchone()
                return dict(row) if row else None
            elif role:
                self.cursor.execute("SELECT * FROM users WHERE role = ?", (role,))
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
            else:
                self.cursor.execute("SELECT * FROM users")
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
        finally:
            self.close()
    
    def verify_user(self, username, password):
        """Verify user credentials"""
        user = self.get_user(username=username)
        if not user:
            return None
        if bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            return user
        return None
    
    def update_user(self, user_id, **kwargs):
        """Update user information"""
        allowed_fields = ['username', 'password', 'first_name', 'last_name',
                        'email', 'birthdate', 'program']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                if field == 'password':
                    value = bcrypt.hashpw(value.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
                    updates.append("password_hash = ?")
                else:
                    updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(user_id)
        updates.append("updated_at = CURRENT_TIMESTAMP")
        query = f"UPDATE users SET {', '.join(updates)} WHERE user_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_user(self, user_id):
        """Delete user (cascade delete will handle related records)"""
        self.connect()
        self.cursor.execute("DELETE FROM users WHERE user_id = ?", (user_id,))
        self.conn.commit()
        self.close()
        return True
    
    # ========== SCHOLARSHIP CRUD OPERATIONS ==========
    
    def create_scholarship(self, name, description=None, deadline=None, status='active'):
        """Create a new scholarship"""
        self.connect()
        self.cursor.execute("""
            INSERT INTO scholarships (name, description, deadline, status)
            VALUES (?, ?, ?, ?)
        """, (name, description, deadline, status))
        scholarship_id = self.cursor.lastrowid
        self.conn.commit()
        self.close()
        return scholarship_id
    
    def get_scholarship(self, scholarship_id=None, status=None):
        """Retrieve scholarship(s)"""
        try:
            self.connect()
            if scholarship_id:
                self.cursor.execute("SELECT * FROM scholarships WHERE scholarship_id = ?",
                                  (scholarship_id,))
                row = self.cursor.fetchone()
                return dict(row) if row else None
            elif status:
                self.cursor.execute("SELECT * FROM scholarships WHERE status = ?", (status,))
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
            else:
                self.cursor.execute("SELECT * FROM scholarships")
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
        finally:
            self.close()
    
    def update_scholarship(self, scholarship_id, **kwargs):
        """Update scholarship"""
        allowed_fields = ['name', 'description', 'deadline', 'status']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(scholarship_id)
        updates.append("updated_at = CURRENT_TIMESTAMP")
        query = f"UPDATE scholarships SET {', '.join(updates)} WHERE scholarship_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_scholarship(self, scholarship_id):
        """Delete scholarship"""
        self.connect()
        self.cursor.execute("DELETE FROM scholarships WHERE scholarship_id = ?",
                          (scholarship_id,))
        self.conn.commit()
        self.close()
        return True
    
    # ========== APPLICATION CRUD OPERATIONS ==========
    
    def create_application(self, student_id, scholarship_id, program):
        """Create a new application"""
        self.connect()
        # Check for duplicate
        self.cursor.execute("""
            SELECT COUNT(*) FROM applications
            WHERE student_id = ? AND scholarship_id = ?
        """, (student_id, scholarship_id))
        
        if self.cursor.fetchone()[0] > 0:
            self.close()
            raise ValueError("Application already exists")
        
        self.cursor.execute("""
            INSERT INTO applications (student_id, scholarship_id, program, status)
            VALUES (?, ?, ?, 'pending')
        """, (student_id, scholarship_id, program))
        application_id = self.cursor.lastrowid
        self.conn.commit()
        self.close()
        return application_id
    
    def get_application(self, application_id=None, student_id=None,
                       scholarship_id=None, status=None):
        """Retrieve application(s) with joins"""
        try:
            self.connect()
            base_query = """
                SELECT a.*, u.first_name, u.last_name, s.name as scholarship_name
                FROM applications a
                LEFT JOIN users u ON a.student_id = u.user_id
                LEFT JOIN scholarships s ON a.scholarship_id = s.scholarship_id
                WHERE 1=1
            """
            
            conditions = []
            params = []
            
            if application_id:
                conditions.append("a.application_id = ?")
                params.append(application_id)
            if student_id:
                conditions.append("a.student_id = ?")
                params.append(student_id)
            if scholarship_id:
                conditions.append("a.scholarship_id = ?")
                params.append(scholarship_id)
            if status:
                conditions.append("a.status = ?")
                params.append(status)
            
            if conditions:
                query = base_query + " AND " + " AND ".join(conditions)
            else:
                query = base_query
            
            self.cursor.execute(query, params)
            rows = self.cursor.fetchall()
            result = []
            for row in rows:
                r = dict(row)
                if r.get('first_name') and r.get('last_name'):
                    r['student_name'] = f"{r['first_name']} {r['last_name']}"
                result.append(r)
            
            if application_id and result:
                return result[0]
            return result
        finally:
            self.close()
    
    def update_application(self, application_id, **kwargs):
        """Update application"""
        allowed_fields = ['status', 'notes']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(application_id)
        updates.append("updated_at = CURRENT_TIMESTAMP")
        query = f"UPDATE applications SET {', '.join(updates)} WHERE application_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_application(self, application_id):
        """Delete application"""
        self.connect()
        self.cursor.execute("DELETE FROM applications WHERE application_id = ?",
                          (application_id,))
        self.conn.commit()
        self.close()
        return True
    
    # ========== DOCUMENT CRUD OPERATIONS ==========
    
    def create_document(self, student_id, document_type, file_name, file_path=None,
                       file_size=None):
        """Create document record"""
        self.connect()
        self.cursor.execute("""
            INSERT INTO documents (student_id, document_type, file_name,
                                 file_path, file_size, status)
            VALUES (?, ?, ?, ?, ?, 'pending')
        """, (student_id, document_type, file_name, file_path, file_size))
        document_id = self.cursor.lastrowid
        self.conn.commit()
        self.close()
        return document_id
    
    def get_document(self, document_id=None, student_id=None, status=None):
        """Retrieve document(s)"""
        try:
            self.connect()
            base_query = "SELECT * FROM documents WHERE 1=1"
            conditions = []
            params = []
            
            if document_id:
                conditions.append("document_id = ?")
                params.append(document_id)
            if student_id:
                conditions.append("student_id = ?")
                params.append(student_id)
            if status:
                conditions.append("status = ?")
                params.append(status)
            
            if conditions:
                query = base_query + " AND " + " AND ".join(conditions)
            else:
                query = base_query
            
            self.cursor.execute(query, params)
            rows = self.cursor.fetchall()
            result = [dict(row) for row in rows]
            
            if document_id and result:
                return result[0]
            return result
        finally:
            self.close()
    
    def update_document(self, document_id, **kwargs):
        """Update document"""
        allowed_fields = ['status', 'file_name', 'file_path']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(document_id)
        query = f"UPDATE documents SET {', '.join(updates)} WHERE document_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_document(self, document_id):
        """Delete document"""
        self.connect()
        # Get file path before deletion
        self.cursor.execute("SELECT file_path FROM documents WHERE document_id = ?",
                          (document_id,))
        row = self.cursor.fetchone()
        file_path = row['file_path'] if row else None
        
        self.cursor.execute("DELETE FROM documents WHERE document_id = ?", (document_id,))
        self.conn.commit()
        self.close()
        
        # Optionally delete physical file
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except:
                pass
        
        return True
    
    # ========== REQUIREMENT CRUD OPERATIONS ==========
    
    def create_requirement(self, scholarship_id, name, description=None, required=True):
        """Create a new requirement for a scholarship"""
        self.connect()
        self.cursor.execute("""
            INSERT INTO requirements (scholarship_id, name, description, required)
            VALUES (?, ?, ?, ?)
        """, (scholarship_id, name, description, required))
        requirement_id = self.cursor.lastrowid
        self.conn.commit()
        self.close()
        return requirement_id
    
    def get_requirement(self, requirement_id=None, scholarship_id=None):
        """Retrieve requirement(s)"""
        try:
            self.connect()
            if requirement_id:
                self.cursor.execute("SELECT * FROM requirements WHERE requirement_id = ?", 
                                  (requirement_id,))
                row = self.cursor.fetchone()
                return dict(row) if row else None
            elif scholarship_id:
                self.cursor.execute("SELECT * FROM requirements WHERE scholarship_id = ?",
                                  (scholarship_id,))
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
            else:
                self.cursor.execute("SELECT * FROM requirements")
                rows = self.cursor.fetchall()
                return [dict(row) for row in rows]
        finally:
            self.close()
    
    def update_requirement(self, requirement_id, **kwargs):
        """Update requirement"""
        allowed_fields = ['name', 'description', 'required']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(requirement_id)
        updates.append("updated_at = CURRENT_TIMESTAMP")
        query = f"UPDATE requirements SET {', '.join(updates)} WHERE requirement_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_requirement(self, requirement_id):
        """Delete requirement"""
        self.connect()
        self.cursor.execute("DELETE FROM requirements WHERE requirement_id = ?",
                          (requirement_id,))
        self.conn.commit()
        self.close()
        return True
    
    def create_application_requirement(self, application_id, requirement_id, 
                                     submitted=False, document_id=None, notes=None):
        """Create application requirement record"""
        self.connect()
        self.cursor.execute("""
            INSERT INTO application_requirements (application_id, requirement_id, 
                                                submitted, document_id, notes)
            VALUES (?, ?, ?, ?, ?)
        """, (application_id, requirement_id, submitted, document_id, notes))
        app_req_id = self.cursor.lastrowid
        self.conn.commit()
        self.close()
        return app_req_id
    
    def get_application_requirements(self, application_id=None, requirement_id=None, 
                                    submitted=None):
        """Retrieve application requirement(s) with joins"""
        try:
            self.connect()
            base_query = """
                SELECT ar.*, r.name as requirement_name, r.description as requirement_description,
                       r.required, d.file_name, d.status as document_status
                FROM application_requirements ar
                LEFT JOIN requirements r ON ar.requirement_id = r.requirement_id
                LEFT JOIN documents d ON ar.document_id = d.document_id
                WHERE 1=1
            """
            
            conditions = []
            params = []
            
            if application_id:
                conditions.append("ar.application_id = ?")
                params.append(application_id)
            if requirement_id:
                conditions.append("ar.requirement_id = ?")
                params.append(requirement_id)
            if submitted is not None:
                conditions.append("ar.submitted = ?")
                params.append(submitted)
            
            if conditions:
                query = base_query + " AND " + " AND ".join(conditions)
            else:
                query = base_query
            
            self.cursor.execute(query, params)
            rows = self.cursor.fetchall()
            return [dict(row) for row in rows]
        finally:
            self.close()
    
    def update_application_requirement(self, app_requirement_id, **kwargs):
        """Update application requirement"""
        allowed_fields = ['submitted', 'document_id', 'notes']
        updates = []
        values = []
        
        for field, value in kwargs.items():
            if field in allowed_fields:
                updates.append(f"{field} = ?")
                values.append(value)
        
        if not updates:
            return False
        
        self.connect()
        values.append(app_requirement_id)
        updates.append("updated_at = CURRENT_TIMESTAMP")
        query = f"UPDATE application_requirements SET {', '.join(updates)} WHERE app_requirement_id = ?"
        self.cursor.execute(query, values)
        self.conn.commit()
        self.close()
        return True
    
    def delete_application_requirement(self, app_requirement_id):
        """Delete application requirement"""
        self.connect()
        self.cursor.execute("DELETE FROM application_requirements WHERE app_requirement_id = ?",
                          (app_requirement_id,))
        self.conn.commit()
        self.close()
        return True
    
    # ========== HELPER METHODS FOR JSON SYNC ==========
    
    def fetch_all_for_json(self):
        """Fetch all data for JSON export"""
        self.connect()
        data = {
            'users': [dict(row) for row in self.cursor.execute("SELECT * FROM users").fetchall()],
            'scholarships': [dict(row) for row in self.cursor.execute("SELECT * FROM scholarships").fetchall()],
            'applications': [dict(row) for row in self.cursor.execute("SELECT * FROM applications").fetchall()],
            'documents': [dict(row) for row in self.cursor.execute("SELECT * FROM documents").fetchall()],
            'requirements': [dict(row) for row in self.cursor.execute("SELECT * FROM requirements").fetchall()],
            'application_requirements': [dict(row) for row in self.cursor.execute("SELECT * FROM application_requirements").fetchall()]
        }
        self.close()
        return data

