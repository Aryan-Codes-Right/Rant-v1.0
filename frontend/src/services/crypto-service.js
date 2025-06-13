import { XChaCha20Poly1305 } from '@stablelib/xchacha20poly1305';
import { Argon2id } from '@stablelib/argon2id';
import { randomBytes } from '@stablelib/random';

class EncryptionService {
  constructor() {
    this.cipher = null;
    this.isInitialized = false;
  }

  async initialize(masterPassword, salt = null) {
    try {
      const passwordSalt = salt || randomBytes(32);
      const key = await this.deriveKey(masterPassword, passwordSalt);
      this.cipher = new XChaCha20Poly1305(key);
      this.isInitialized = true;
      
      return {
        success: true,
        salt: passwordSalt
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deriveKey(password, salt) {
    const encoder = new TextEncoder();
    const passwordBytes = encoder.encode(password);
    
    const derived = await Argon2id.hash(passwordBytes, {
      salt: salt,
      iterations: 3,
      memorySize: 65536,
      outputLength: 32,
      parallelism: 1
    });
    
    return derived;
  }

  async encryptData(plaintext) {
    if (!this.isInitialized) {
      throw new Error('Encryption service not initialized');
    }

    try {
      const encoder = new TextEncoder();
      const plaintextBytes = encoder.encode(JSON.stringify(plaintext));
      const nonce = randomBytes(24);
      const encrypted = this.cipher.seal(plaintextBytes, nonce);
      
      return {
        encrypted: Array.from(encrypted),
        nonce: Array.from(nonce),
        timestamp: Date.now()
      };
    } catch (error) {
      throw new Error(`Encryption failed: ${error.message}`);
    }
  }

  async decryptData(encryptedData) {
    if (!this.isInitialized) {
      throw new Error('Encryption service not initialized');
    }

    try {
      const { encrypted, nonce } = encryptedData;
      const encryptedBytes = new Uint8Array(encrypted);
      const nonceBytes = new Uint8Array(nonce);
      const decrypted = this.cipher.open(encryptedBytes, nonceBytes);
      
      if (!decrypted) {
        throw new Error('Decryption failed - invalid data or key');
      }
      
      const decoder = new TextDecoder();
      const plaintextJson = decoder.decode(decrypted);
      return JSON.parse(plaintextJson);
    } catch (error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  generateEntryId() {
    return Array.from(randomBytes(16))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

export default EncryptionService;