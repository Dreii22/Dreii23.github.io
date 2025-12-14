"""
Configuration Settings
"""
import os

# Database Configuration
DATABASE_PATH = os.getenv('DATABASE_PATH', 'data/scholarship.db')

# Encryption Configuration
ENCRYPTION_KEY_FILE = os.getenv('ENCRYPTION_KEY_FILE', 'data/master.key')
ENCRYPTED_JSON_FILE = os.getenv('ENCRYPTED_JSON_FILE', 'data/data.json.encrypted')

# API Configuration
API_HOST = os.getenv('API_HOST', '0.0.0.0')
API_PORT = int(os.getenv('API_PORT', 5000))
DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'

# Security Configuration
SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-change-in-production')
SESSION_TIMEOUT_HOURS = int(os.getenv('SESSION_TIMEOUT_HOURS', 24))

# File Upload Configuration
UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', 'data/uploads')
MAX_FILE_SIZE = int(os.getenv('MAX_FILE_SIZE', 10 * 1024 * 1024))  # 10MB
ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx'}

