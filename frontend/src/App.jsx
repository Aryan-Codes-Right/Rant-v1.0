import React, { useState, useEffect } from 'react';
import EncryptionService from './services/crypto-service';
import OfflineStorageService from './services/offline-storage';
import JournalEditor from './components/JournalEditor';

function App() {
  const [encryptionService] = useState(new EncryptionService());
  const [offlineStorage] = useState(new OfflineStorageService(encryptionService));
  const [isInitialized, setIsInitialized] = useState(false);
  const [entries, setEntries] = useState([]);
  const [showLogin, setShowLogin] = useState(true);
  const [password, setPassword] = useState('');

  useEffect(() => {
    initializeOfflineStorage();
  }, []);

  const initializeOfflineStorage = async () => {
    try {
      await offlineStorage.initialize();
    } catch (error) {
      console.error('Failed to initialize offline storage:', error);
    }
  };

  const handleLogin = async (e) => {
  e.preventDefault();
  const savedSalt = localStorage.getItem('encryptionSalt');
  const saltBytes = savedSalt ? JSON.parse(savedSalt) : null;

  const result = await encryptionService.initialize(password, saltBytes);

  if (result.success) {
    if (!savedSalt) {
      localStorage.setItem('encryptionSalt', JSON.stringify(result.salt));
    }
    setIsInitialized(true);
    setShowLogin(false);
    loadEntries();
  } else {
    alert('Failed to initialize encryption: ' + result.error);
  }
  };

  const loadEntries = async () => {
    try {
      const offlineEntries = await offlineStorage.getAllEntriesOffline();
      setEntries(offlineEntries);
    } catch (error) {
      console.error('Failed to load entries:', error);
    }
  };

  const handleSaveEntry = async (encryptedEntry) => {
    try {
      await offlineStorage.saveEntryOffline(encryptedEntry);
      await loadEntries();
      
      if (!offlineStorage.isOffline()) {
        console.log('Online - would sync with server');
      }
    } catch (error) {
      console.error('Failed to save entry:', error);
    }
  };

  if (showLogin) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        fontFamily: 'Arial, sans-serif'
      }}>
        <form onSubmit={handleLogin} style={{
          padding: '40px',
          border: '1px solid #ddd',
          borderRadius: '8px',
          backgroundColor: 'white',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          width: '100%',
          maxWidth: '400px'
        }}>
          <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>Mental Health Journal</h2>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Master Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your master password"
              required
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '16px'
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Login
          </button>
          <p style={{ 
            marginTop: '20px', 
            fontSize: '14px', 
            color: '#666',
            textAlign: 'center'
          }}>
            Your password encrypts all data locally. Keep it safe!
          </p>
        </form>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        fontFamily: 'Arial, sans-serif'
      }}>
        Initializing secure environment...
      </div>
    );
  }

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      <header style={{
        backgroundColor: '#007bff',
        color: 'white',
        padding: '20px 0',
        textAlign: 'center',
        marginBottom: '30px'
      }}>
        <h1>Mental Health Journal</h1>
        <p>Your private, encrypted space for thoughts and feelings</p>
      </header>
      
      <JournalEditor
        encryptionService={encryptionService}
        onSave={handleSaveEntry}
      />
      
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '20px' }}>
        <h2>Your Entries ({entries.length})</h2>
        {entries.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>
            No entries yet. Start writing your first journal entry above!
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '20px' }}>
            {entries.map(entry => (
              <div key={entry.id} style={{
                backgroundColor: 'white',
                padding: '20px', 
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                border: '1px solid #ddd'
              }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  marginBottom: '10px'
                }}>
                  <div style={{ fontSize: '14px', color: '#666' }}>
                    {new Date(entry.createdAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>
                  <div style={{ 
                    fontSize: '14px', 
                    color: entry.mood <= 3 ? '#dc3545' : entry.mood <= 6 ? '#ffc107' : '#28a745',
                    fontWeight: 'bold'
                  }}>
                    Mood: {entry.mood}/10
                  </div>
                </div>
                <div style={{ 
                  fontSize: '16px', 
                  lineHeight: '1.5',
                  marginBottom: '10px'
                }}>
                  {entry.content.length > 200 
                    ? entry.content.substring(0, 200) + '...' 
                    : entry.content
                  }
                </div>
                {entry.tags && entry.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {entry.tags.map(tag => (
                      <span key={tag} style={{
                        fontSize: '12px',
                        padding: '2px 8px',
                        backgroundColor: '#e9ecef',
                        borderRadius: '12px',
                        color: '#495057'
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ 
                  fontSize: '12px', 
                  color: '#666',
                  marginTop: '10px',
                  textAlign: 'right'
                }}>
                  {entry.syncStatus === 'pending' ? '📤 Pending sync' : '✅ Saved'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;