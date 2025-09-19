const express = require('express');
const cors = require('cors');
require('dotenv').config();

const firebaseService = require('./services/firebase');

// Import routes
const studentsRouter = require('./routes/students');
const communicationsRouter = require('./routes/communications');
const notesRouter = require('./routes/notes');
const interactionsRouter = require('./routes/interactions');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Initialize Firebase
try {
  const firebaseConfig = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL
  };
  
  firebaseService.initialize(firebaseConfig);
  console.log('Firebase service initialized');
} catch (error) {
  console.error('Failed to initialize Firebase:', error);
  console.log('Running with mock data for development');
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/students', studentsRouter);
app.use('/api/communications', communicationsRouter);
app.use('/api/notes', notesRouter);
app.use('/api/interactions', interactionsRouter);

// Dashboard summary endpoint
app.get('/api/dashboard/summary', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    
    // Get basic counts
    const [studentsSnapshot, communicationsSnapshot, notesSnapshot, interactionsSnapshot] = await Promise.all([
      db.collection('students').get(),
      db.collection('communications').get(),
      db.collection('notes').get(),
      db.collection('interactions').get()
    ]);

    const students = studentsSnapshot.docs.map(doc => {
      const Student = require('./models/Student');
      return Student.fromFirestore(doc);
    });

    const communications = communicationsSnapshot.docs.map(doc => {
      const Communication = require('./models/Communication');
      return Communication.fromFirestore(doc);
    });

    const notes = notesSnapshot.docs.map(doc => {
      const Note = require('./models/Note');
      return Note.fromFirestore(doc);
    });

    const interactions = interactionsSnapshot.docs.map(doc => {
      const Interaction = require('./models/Interaction');
      return Interaction.fromFirestore(doc);
    });

    // Calculate summary statistics
    const summary = {
      overview: {
        totalStudents: students.length,
        totalCommunications: communications.length,
        totalNotes: notes.length,
        totalInteractions: interactions.length
      },
      students: {
        byStatus: {
          exploring: students.filter(s => s.applicationStatus === 'Exploring').length,
          shortlisting: students.filter(s => s.applicationStatus === 'Shortlisting').length,
          applying: students.filter(s => s.applicationStatus === 'Applying').length,
          submitted: students.filter(s => s.applicationStatus === 'Submitted').length
        },
        byPriority: {
          high: students.filter(s => s.internal.priority === 'High').length,
          medium: students.filter(s => s.internal.priority === 'Medium').length,
          low: students.filter(s => s.internal.priority === 'Low').length
        },
        engagement: {
          high: students.filter(s => s.getEngagementScore() >= 70).length,
          medium: students.filter(s => s.getEngagementScore() >= 40 && s.getEngagementScore() < 70).length,
          low: students.filter(s => s.getEngagementScore() < 40).length
        }
      },
      recentActivity: {
        activeToday: students.filter(s => s.getDaysSinceLastActive() === 0).length,
        activeThisWeek: students.filter(s => s.getDaysSinceLastActive() <= 7).length,
        needsFollowUp: communications.filter(c => c.needsFollowUp && c.needsFollowUp()).length,
        pendingNotes: notes.filter(n => !n.isCompleted).length
      },
      quickStats: {
        averageEngagementScore: students.length > 0 ? 
          Math.round(students.reduce((sum, s) => sum + s.getEngagementScore(), 0) / students.length) : 0,
        newStudentsThisWeek: students.filter(s => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return new Date(s.createdAt) >= weekAgo;
        }).length,
        communicationsThisWeek: communications.filter(c => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return new Date(c.timestamp) >= weekAgo;
        }).length
      }
    };

    res.json(summary);

  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard summary' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler - removed due to path-to-regexp issue

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Dashboard API available at http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  
  if (process.env.NODE_ENV === 'development') {
    console.log('\n📋 Available endpoints:');
    console.log('  GET  /api/students - List all students');
    console.log('  GET  /api/students/:id - Get student details');
    console.log('  GET  /api/students/stats/summary - Student statistics');
    console.log('  GET  /api/communications/student/:id - Student communications');
    console.log('  GET  /api/notes/student/:id - Student notes');
    console.log('  GET  /api/interactions/student/:id - Student interactions');
    console.log('  GET  /api/dashboard/summary - Dashboard overview');
  }
});

module.exports = app;
