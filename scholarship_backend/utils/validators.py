"""
Input Validation Utilities
"""
import re
from datetime import datetime


def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def validate_username(username):
    """Validate username (4-20 chars, alphanumeric and underscore)"""
    pattern = r'^[a-zA-Z0-9_]{4,20}$'
    return bool(re.match(pattern, username))


def validate_password(password):
    """Validate password (min 6 characters)"""
    return len(password) >= 6


def validate_date(date_string):
    """Validate date string format"""
    try:
        datetime.strptime(date_string, '%Y-%m-%d')
        return True
    except:
        return False


def sanitize_input(text):
    """Basic input sanitization"""
    if not isinstance(text, str):
        return text
    return text.strip()


def validate_application_data(data):
    """Validate application submission data"""
    required = ['student_id', 'scholarship_id', 'program']
    for field in required:
        if field not in data:
            return False, f"Missing required field: {field}"
    
    if not isinstance(data['student_id'], int) or data['student_id'] <= 0:
        return False, "Invalid student_id"
    
    if not isinstance(data['scholarship_id'], int) or data['scholarship_id'] <= 0:
        return False, "Invalid scholarship_id"
    
    if not data['program'] or len(data['program'].strip()) == 0:
        return False, "Program cannot be empty"
    
    return True, None

