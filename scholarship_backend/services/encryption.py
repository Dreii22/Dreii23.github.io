"""
Encryption Service - Handles encryption/decryption of JSON data
"""
from cryptography.fernet import Fernet
import os
import base64


class EncryptionService:
    def __init__(self, key_file='data/master.key'):
        """Initialize encryption service"""
        self.key_file = key_file
        self.key = self._load_or_generate_key()
        self.cipher = Fernet(self.key)
    
    def _load_or_generate_key(self):
        """Load existing key or generate new one"""
        if os.path.exists(self.key_file):
            with open(self.key_file, 'rb') as f:
                return f.read()
        else:
            key = Fernet.generate_key()
            os.makedirs(os.path.dirname(self.key_file), exist_ok=True)
            with open(self.key_file, 'wb') as f:
                f.write(key)
            return key
    
    def encrypt_data(self, data):
        """Encrypt JSON string or dict"""
        if isinstance(data, dict):
            import json
            data = json.dumps(data, indent=2, default=str)
        elif not isinstance(data, str):
            data = str(data)
        
        encrypted = self.cipher.encrypt(data.encode('utf-8'))
        return encrypted
    
    def decrypt_data(self, encrypted_data):
        """Decrypt to JSON string"""
        if isinstance(encrypted_data, str):
            encrypted_data = encrypted_data.encode('utf-8')
        decrypted = self.cipher.decrypt(encrypted_data)
        return decrypted.decode('utf-8')
    
    def encrypt_file(self, input_file, output_file):
        """Encrypt a file"""
        with open(input_file, 'rb') as f:
            data = f.read()
        encrypted = self.cipher.encrypt(data)
        with open(output_file, 'wb') as f:
            f.write(encrypted)
    
    def decrypt_file(self, input_file, output_file):
        """Decrypt a file"""
        with open(input_file, 'rb') as f:
            encrypted = f.read()
        decrypted = self.cipher.decrypt(encrypted)
        with open(output_file, 'wb') as f:
            f.write(decrypted)

