class OfflineStorageService {
    constructor(encryptionService) {
      this.encryptionService = encryptionService;
      this.dbName = 'MentalHealthApp';
      this.version = 1;
      this.db = null;
    }
  
    async initialize() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(this.dbName, this.version);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          this.db = request.result;
          resolve();
        };
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          
          if (!db.objectStoreNames.contains('journal_entries')) {
            const journalStore = db.createObjectStore('journal_entries', { keyPath: 'id' });
            journalStore.createIndex('createdAt', 'createdAt');
            journalStore.createIndex('updatedAt', 'updatedAt');
            journalStore.createIndex('syncStatus', 'syncStatus');
          }
          
          if (!db.objectStoreNames.contains('sync_queue')) {
            const syncStore = db.createObjectStore('sync_queue', { 
              keyPath: 'id', 
              autoIncrement: true 
            });
            syncStore.createIndex('timestamp', 'timestamp');
            syncStore.createIndex('action', 'action');
          }
        };
      });
    }
  
    async saveEntryOffline(encryptedEntry) {
      const transaction = this.db.transaction(['journal_entries', 'sync_queue'], 'readwrite');
      
      try {
        const entryStore = transaction.objectStore('journal_entries');
        await this.promisifyRequest(entryStore.put({
          ...encryptedEntry,
          syncStatus: 'pending'
        }));
        
        const syncStore = transaction.objectStore('sync_queue');
        await this.promisifyRequest(syncStore.add({
          action: 'save_entry',
          entryId: encryptedEntry.id,
          timestamp: Date.now(),
          data: encryptedEntry
        }));
        
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
  
    async getAllEntriesOffline() {
      const transaction = this.db.transaction(['journal_entries'], 'readonly');
      const store = transaction.objectStore('journal_entries');
      const request = store.getAll();
      
      const entries = await this.promisifyRequest(request);
      
      const decryptedEntries = [];
      for (const entry of entries) {
        try {
          const decrypted = await this.encryptionService.decryptData(entry);
          decryptedEntries.push({
            ...decrypted,
            syncStatus: entry.syncStatus
          });
        } catch (error) {
          console.error('Failed tHE decryption of entry:', error);
        }
      }
      
      return decryptedEntries.sort((a, b) => 
        new Date(b.updatedAt) - new Date(a.updatedAt)
      );
    }
  
    isOffline() {
      return !navigator.onLine;
    }
  
    promisifyRequest(request) {
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
  }
  
  export default OfflineStorageService;