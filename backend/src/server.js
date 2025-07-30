import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// trial db connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/rant')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(' MongoDB connection error:', err));

// Security Middleware 
app.use(helmet()); // need more strict CSP rules after frontend is done

// CORS Config 
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173', // Change to production domain
  credentials: true
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body Parsing & Compression
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// Logging 
app.use(morgan('dev')); // switched to dev

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'RANT is alive'
  });
});

// Temp In-Memory Notes API
let notes = [];

// Fetch all notes
app.get('/api/notes', (req, res) => {
  res.json(notes);
});

// Add a new note
app.post('/api/notes', (req, res) => {
  if (!req.body.text) {
    return res.status(400).json({ error: 'Note text is required' });
  }
  const note = { id: Date.now(), text: req.body.text };
  notes.push(note);
  res.status(201).json(note);
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
