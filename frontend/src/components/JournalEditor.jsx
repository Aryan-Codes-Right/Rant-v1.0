import React, { useState, useEffect, useRef } from 'react';

const JournalEditor = ({ encryptionService, onSave, initialEntry = null }) => {
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState([]);
  const [isPrivate, setIsPrivate] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const editorRef = useRef(null);

  const moodLabels = {
    1: 'Very Low', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Great',
    6: 'Anxious', 7: 'Stressed', 8: 'Calm', 9: 'Hopeful', 10: 'Energetic'
  };

  const commonTags = [
    'therapy', 'medication', 'sleep', 'anxiety', 'depression',
    'trigger', 'breakthrough', 'gratitude', 'goal', 'reflection'
  ];

  useEffect(() => {
    if (initialEntry) {
      setContent(initialEntry.content || '');
      setMood(initialEntry.mood || 5);
      setTags(initialEntry.tags || []);
      setIsPrivate(initialEntry.isPrivate !== false);
    }
  }, [initialEntry]);

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      const entryData = {
        id: initialEntry?.id || encryptionService.generateEntryId(),
        content: content.trim(),
        mood: mood,
        tags: tags,
        isPrivate: isPrivate,
        createdAt: initialEntry?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        type: 'journal_entry'
      };

      const encryptedEntry = await encryptionService.encryptData(entryData);
      
      await onSave({
        ...encryptedEntry,
        id: entryData.id,
        preview: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
        createdAt: entryData.createdAt,
        updatedAt: entryData.updatedAt
      });

      console.log('Entry saved successfully');
    } catch (error) {
      console.error('Failed to save entry:', error);
      alert('Failed to save entry. Please try again.');
    }
    
    setIsSaving(false);
  };

  const addTag = (tag) => {
    if (!tags.includes(tag)) {
      setTags([...tags, tag]);
    }
  };

  const removeTag = (tag) => {
    setTags(tags.filter(t => t !== tag));
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Journal Entry</h2>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
          />
          Private Entry
        </label>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>
          How are you feeling? (1-10)
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {Object.entries(moodLabels).map(([value, label]) => (
            <button
              key={value}
              style={{
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: mood == value ? '#007bff' : 'white',
                color: mood == value ? 'white' : 'black',
                cursor: 'pointer'
              }}
              onClick={() => setMood(parseInt(value))}
            >
              {value}: {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <textarea
          ref={editorRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write about your thoughts, feelings, experiences, or anything on your mind..."
          rows={15}
          style={{
            width: '100%',
            padding: '12px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '16px',
            lineHeight: '1.5',
            resize: 'vertical',
            fontFamily: 'Arial, sans-serif'
          }}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Tags</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          {commonTags.map(tag => (
            <button
              key={tag}
              style={{
                padding: '6px 12px',
                border: '1px solid #ddd',
                borderRadius: '16px',
                backgroundColor: tags.includes(tag) ? '#28a745' : 'white',
                color: tags.includes(tag) ? 'white' : 'black',
                cursor: 'pointer',
                fontSize: '14px'
              }}
              onClick={() => tags.includes(tag) ? removeTag(tag) : addTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {tags.map(tag => (
            <span 
              key={tag} 
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 8px',
                backgroundColor: '#007bff',
                color: 'white',
                borderRadius: '12px',
                fontSize: '12px'
              }}
            >
              {tag}
              <button 
                onClick={() => removeTag(tag)}
                style={{
                  marginLeft: '6px',
                  background: 'none',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      <div>
        <button 
          onClick={handleSave} 
          disabled={isSaving || !content.trim()}
          style={{
            padding: '12px 24px',
            backgroundColor: isSaving || !content.trim() ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isSaving || !content.trim() ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: 'bold'
          }}
        >
          {isSaving ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </div>
  );
};

export default JournalEditor;