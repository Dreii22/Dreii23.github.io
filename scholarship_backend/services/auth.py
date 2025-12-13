"""
Authentication Service - Handles user authentication
"""
import secrets
import hashlib
from datetime import datetime, timedelta


class AuthService:
    def __init__(self, db_manager):
        """Initialize authentication service"""
        self.db = db_manager
        self.session_tokens = {}  # In production, use Redis or database
    
    def login(self, username, password):
        """Authenticate user and return session token"""
        user = self.db.verify_user(username, password)
        if not user:
            return None
        
        # Generate session token
        token = secrets.token_urlsafe(32)
        self.session_tokens[token] = {
            'user_id': user['user_id'],
            'username': user['username'],
            'role': user['role'],
            'expires_at': datetime.now() + timedelta(hours=24)
        }
        
        return {
            'token': token,
            'user': {
                'user_id': user['user_id'],
                'username': user['username'],
                'first_name': user['first_name'],
                'last_name': user['last_name'],
                'role': user['role'],
                'program': user.get('program')
            }
        }
    
    def verify_token(self, token):
        """Verify session token"""
        if token not in self.session_tokens:
            return None
        
        session = self.session_tokens[token]
        if datetime.now() > session['expires_at']:
            del self.session_tokens[token]
            return None
        
        return session
    
    def logout(self, token):
        """Invalidate session token"""
        if token in self.session_tokens:
            del self.session_tokens[token]
        return True
    
    def require_auth(self, token, required_role=None):
        """Check if user is authenticated and optionally has required role"""
        session = self.verify_token(token)
        if not session:
            return None
        
        if required_role and session['role'] != required_role:
            return None
        
        return session

