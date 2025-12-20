"""
Flask Application - Main API Server
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from database.db_manager import DatabaseManager
from services.encryption import EncryptionService
from services.json_sync import JsonSyncService
from services.auth import AuthService
from utils.validators import validate_email, validate_username, validate_password, validate_application_data
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

# Initialize services
db = DatabaseManager('data/scholarship.db')
encrypt_service = EncryptionService('data/master.key')
json_sync = JsonSyncService(db, encrypt_service)
auth_service = AuthService(db)

# Initialize database on first run
if not os.path.exists('data/scholarship.db'):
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
        json_sync.sync_to_encrypted_json()
    except:
        pass


# ========== AUTHENTICATION ENDPOINTS ==========

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login endpoint"""
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': 'Username and password required'}), 400
    
    result = auth_service.login(username, password)
    if result:
        return jsonify({'success': True, **result}), 200
    else:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401


@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """User logout endpoint"""
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    auth_service.logout(token)
    return jsonify({'success': True}), 200


# ========== USER ENDPOINTS ==========

@app.route('/api/users', methods=['POST'])
def create_user():
    """Create new user"""
    data = request.json
    
    # Validation
    if not validate_username(data.get('username', '')):
        return jsonify({'error': 'Invalid username format'}), 400
    if not validate_password(data.get('password', '')):
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    if data.get('email') and not validate_email(data['email']):
        return jsonify({'error': 'Invalid email format'}), 400
    
    try:
        user_id = db.create_user(
            username=data['username'],
            password=data['password'],
            first_name=data['first_name'],
            last_name=data['last_name'],
            email=data.get('email'),
            birthdate=data.get('birthdate'),
            role=data.get('role', 'student'),
            program=data.get('program')
        )
        json_sync.sync_to_encrypted_json()
        return jsonify({'user_id': user_id, 'message': 'User created successfully'}), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/users/<int:user_id>', methods=['GET'])
def get_user(user_id):
    """Get user by ID"""
    user = db.get_user(user_id=user_id)
    if user:
        # Remove sensitive data
        user.pop('password_hash', None)
        return jsonify(user), 200
    return jsonify({'error': 'User not found'}), 404


@app.route('/api/users', methods=['GET'])
def list_users():
    """List all users (with optional role filter)"""
    role = request.args.get('role')
    users = db.get_user(role=role) if role else db.get_user()
    
    # Remove sensitive data
    for user in users:
        user.pop('password_hash', None)
    
    return jsonify(users), 200


@app.route('/api/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    """Update user"""
    data = request.json
    if db.update_user(user_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'User updated successfully'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Delete user"""
    if db.delete_user(user_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'User deleted successfully'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== SCHOLARSHIP ENDPOINTS ==========

@app.route('/api/scholarships', methods=['POST'])
def create_scholarship():
    """Create new scholarship"""
    data = request.json
    scholarship_id = db.create_scholarship(
        name=data['name'],
        description=data.get('description'),
        deadline=data.get('deadline'),
        status=data.get('status', 'active')
    )
    json_sync.sync_to_encrypted_json()
    return jsonify({'scholarship_id': scholarship_id, 'message': 'Scholarship created'}), 201


@app.route('/api/scholarships', methods=['GET'])
def list_scholarships():
    """List scholarships"""
    status = request.args.get('status')
    scholarships = db.get_scholarship(status=status) if status else db.get_scholarship()
    return jsonify(scholarships), 200


@app.route('/api/scholarships/<int:scholarship_id>', methods=['GET'])
def get_scholarship(scholarship_id):
    """Get scholarship by ID"""
    scholarship = db.get_scholarship(scholarship_id=scholarship_id)
    if scholarship:
        return jsonify(scholarship), 200
    return jsonify({'error': 'Scholarship not found'}), 404


@app.route('/api/scholarships/<int:scholarship_id>', methods=['PUT'])
def update_scholarship(scholarship_id):
    """Update scholarship"""
    data = request.json
    if db.update_scholarship(scholarship_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Scholarship updated'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/scholarships/<int:scholarship_id>', methods=['DELETE'])
def delete_scholarship(scholarship_id):
    """Delete scholarship"""
    if db.delete_scholarship(scholarship_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Scholarship deleted'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== APPLICATION ENDPOINTS ==========

@app.route('/api/applications', methods=['POST'])
def create_application():
    """Create new application"""
    data = request.json
    
    # Validate
    valid, error = validate_application_data(data)
    if not valid:
        return jsonify({'error': error}), 400
    
    try:
        application_id = db.create_application(
            student_id=data['student_id'],
            scholarship_id=data['scholarship_id'],
            program=data['program']
        )
        json_sync.sync_to_encrypted_json()
        return jsonify({'application_id': application_id, 'message': 'Application created'}), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/applications', methods=['GET'])
def list_applications():
    """List applications with filters"""
    student_id = request.args.get('student_id', type=int)
    scholarship_id = request.args.get('scholarship_id', type=int)
    status = request.args.get('status')
    
    applications = db.get_application(
        student_id=student_id,
        scholarship_id=scholarship_id,
        status=status
    )
    return jsonify(applications), 200


@app.route('/api/applications/<int:application_id>', methods=['GET'])
def get_application(application_id):
    """Get application by ID"""
    application = db.get_application(application_id=application_id)
    if application:
        return jsonify(application), 200
    return jsonify({'error': 'Application not found'}), 404


@app.route('/api/applications/<int:application_id>', methods=['PUT'])
def update_application(application_id):
    """Update application (typically status)"""
    data = request.json
    if db.update_application(application_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Application updated'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/applications/<int:application_id>', methods=['DELETE'])
def delete_application(application_id):
    """Delete application"""
    if db.delete_application(application_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Application deleted'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== DOCUMENT ENDPOINTS ==========

@app.route('/api/documents', methods=['POST'])
def create_document():
    """Create document record"""
    data = request.json
    document_id = db.create_document(
        student_id=data['student_id'],
        document_type=data['document_type'],
        file_name=data['file_name'],
        file_path=data.get('file_path'),
        file_size=data.get('file_size')
    )
    json_sync.sync_to_encrypted_json()
    return jsonify({'document_id': document_id, 'message': 'Document created'}), 201


@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List documents with filters"""
    student_id = request.args.get('student_id', type=int)
    status = request.args.get('status')
    
    documents = db.get_document(student_id=student_id, status=status)
    return jsonify(documents), 200


@app.route('/api/documents/<int:document_id>', methods=['GET'])
def get_document(document_id):
    """Get document by ID"""
    document = db.get_document(document_id=document_id)
    if document:
        return jsonify(document), 200
    return jsonify({'error': 'Document not found'}), 404


@app.route('/api/documents/<int:document_id>', methods=['PUT'])
def update_document(document_id):
    """Update document"""
    data = request.json
    if db.update_document(document_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Document updated'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/documents/<int:document_id>', methods=['DELETE'])
def delete_document(document_id):
    """Delete document"""
    if db.delete_document(document_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Document deleted'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== REQUIREMENT ENDPOINTS ==========

@app.route('/api/requirements', methods=['POST'])
def create_requirement():
    """Create new requirement for a scholarship"""
    data = request.json
    requirement_id = db.create_requirement(
        scholarship_id=data['scholarship_id'],
        name=data['name'],
        description=data.get('description'),
        required=data.get('required', True)
    )
    json_sync.sync_to_encrypted_json()
    return jsonify({'requirement_id': requirement_id, 'message': 'Requirement created'}), 201


@app.route('/api/requirements', methods=['GET'])
def list_requirements():
    """List requirements with optional scholarship filter"""
    scholarship_id = request.args.get('scholarship_id', type=int)
    requirements = db.get_requirement(scholarship_id=scholarship_id) if scholarship_id else db.get_requirement()
    return jsonify(requirements), 200


@app.route('/api/requirements/<int:requirement_id>', methods=['GET'])
def get_requirement(requirement_id):
    """Get requirement by ID"""
    requirement = db.get_requirement(requirement_id=requirement_id)
    if requirement:
        return jsonify(requirement), 200
    return jsonify({'error': 'Requirement not found'}), 404


@app.route('/api/requirements/<int:requirement_id>', methods=['PUT'])
def update_requirement(requirement_id):
    """Update requirement"""
    data = request.json
    if db.update_requirement(requirement_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Requirement updated'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/requirements/<int:requirement_id>', methods=['DELETE'])
def delete_requirement(requirement_id):
    """Delete requirement"""
    if db.delete_requirement(requirement_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Requirement deleted'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== APPLICATION REQUIREMENT ENDPOINTS ==========

@app.route('/api/application-requirements', methods=['POST'])
def create_application_requirement():
    """Create application requirement record"""
    data = request.json
    app_req_id = db.create_application_requirement(
        application_id=data['application_id'],
        requirement_id=data['requirement_id'],
        submitted=data.get('submitted', False),
        document_id=data.get('document_id'),
        notes=data.get('notes')
    )
    json_sync.sync_to_encrypted_json()
    return jsonify({'app_requirement_id': app_req_id, 'message': 'Application requirement created'}), 201


@app.route('/api/application-requirements', methods=['GET'])
def list_application_requirements():
    """List application requirements with filters"""
    application_id = request.args.get('application_id', type=int)
    requirement_id = request.args.get('requirement_id', type=int)
    submitted = request.args.get('submitted')
    
    # Convert string to boolean if provided
    if submitted is not None:
        submitted = submitted.lower() == 'true'
    
    app_requirements = db.get_application_requirements(
        application_id=application_id,
        requirement_id=requirement_id,
        submitted=submitted
    )
    return jsonify(app_requirements), 200


@app.route('/api/application-requirements/<int:app_requirement_id>', methods=['PUT'])
def update_application_requirement(app_requirement_id):
    """Update application requirement"""
    data = request.json
    if db.update_application_requirement(app_requirement_id, **data):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Application requirement updated'}), 200
    return jsonify({'error': 'Update failed'}), 400


@app.route('/api/application-requirements/<int:app_requirement_id>', methods=['DELETE'])
def delete_application_requirement(app_requirement_id):
    """Delete application requirement"""
    if db.delete_application_requirement(app_requirement_id):
        json_sync.sync_to_encrypted_json()
        return jsonify({'message': 'Application requirement deleted'}), 200
    return jsonify({'error': 'Delete failed'}), 400


# ========== UTILITY ENDPOINTS ==========

@app.route('/api/sync', methods=['POST'])
def sync_to_json():
    """Manually trigger JSON sync"""
    json_sync.sync_to_encrypted_json()
    return jsonify({'message': 'Data synced to encrypted JSON'}), 200


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'Scholarship Management API'}), 200


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

