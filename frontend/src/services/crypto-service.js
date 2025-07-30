class EncryptionService {
  constructor() {
    this.key = null;
    this.isInitialized = false;
  }

  async initialize(masterPassword, savedSalt = null) {
    try {
      const salt = savedSalt || crypto.getRandomValues(new Uint8Array(16));
      const derivedKey = await this.deriveKey(masterPassword, salt);

      this.key = derivedKey;
      this.isInitialized = true;

      return {
        success: true,
        salt: Array.from(salt)  // to re-derive the key later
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

    const baseKey = await crypto.subtle.importKey(
      'raw',
      passwordBytes,
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: new Uint8Array(salt),
        iterations: 100000,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async encryptData(plaintext) {
    if (!this.isInitialized || !this.key) {
      throw new Error('service not initialized');
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify(plaintext));
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit nonce for AES-GCM

    const encryptedBuffer = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      this.key,
      data
    );

    return {
      encrypted: Array.from(new Uint8Array(encryptedBuffer)),
      nonce: Array.from(iv),
      timestamp: Date.now()
    };
  }

  async decryptData(encryptedData) {
    if (!this.isInitialized || !this.key) {
      throw new Error('service not initialized');
    }

    const { encrypted, nonce } = encryptedData;

    const encryptedBytes = new Uint8Array(encrypted);
    const iv = new Uint8Array(nonce);

    try {
      const decryptedBuffer = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv
        },
        this.key,
        encryptedBytes
      );

      const decoder = new TextDecoder();
      return JSON.parse(decoder.decode(decryptedBuffer));
    } catch (error) {
      throw new Error('Decryption failed. Possibly wrong password or data.');
    }
  }

  generateEntryId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

export default EncryptionService;
