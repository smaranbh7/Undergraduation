const express = require('express');
const router = express.Router();
const Interaction = require('../models/Interaction');
const firebaseService = require('../services/firebase');

// Get interactions for a student (timeline)
router.get('/student/:studentId', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { studentId } = req.params;
    const { limit = 100, type, startDate, endDate } = req.query;

    let query = db.collection('interactions').where('studentId', '==', studentId);

    if (type) {
      query = query.where('type', '==', type);
    }

    if (startDate) {
      query = query.where('timestamp', '>=', new Date(startDate));
    }

    if (endDate) {
      query = query.where('timestamp', '<=', new Date(endDate));
    }

    query = query.orderBy('timestamp', 'desc');

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const snapshot = await query.get();
    const interactions = snapshot.docs.map(doc => {
      const interaction = Interaction.fromFirestore(doc);
      return {
        id: interaction.id,
        type: interaction.type,
        timestamp: interaction.timestamp,
        description: interaction.getDescription(),
        details: interaction.details,
        score: interaction.getScore(),
        metadata: interaction.metadata
      };
    });

    res.json({ interactions });

  } catch (error) {
    console.error('Error fetching interactions:', error);
    res.status(500).json({ error: 'Failed to fetch interactions' });
  }
});

// Create new interaction
router.post('/', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const interactionData = req.body;

    const interaction = new Interaction(interactionData);
    const docRef = await db.collection('interactions').add(interaction.toFirestore());

    res.status(201).json({ 
      message: 'Interaction logged successfully', 
      id: docRef.id 
    });

  } catch (error) {
    console.error('Error creating interaction:', error);
    res.status(500).json({ error: 'Failed to log interaction' });
  }
});

// Get interaction by ID
router.get('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;

    const doc = await db.collection('interactions').doc(id).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'Interaction not found' });
    }

    const interaction = Interaction.fromFirestore(doc);

    res.json({
      id: interaction.id,
      studentId: interaction.studentId,
      type: interaction.type,
      timestamp: interaction.timestamp,
      details: interaction.details,
      metadata: interaction.metadata,
      description: interaction.getDescription(),
      score: interaction.getScore()
    });

  } catch (error) {
    console.error('Error fetching interaction:', error);
    res.status(500).json({ error: 'Failed to fetch interaction' });
  }
});

// Get interaction statistics for a student
router.get('/student/:studentId/stats', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { studentId } = req.params;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const snapshot = await db.collection('interactions')
      .where('studentId', '==', studentId)
      .where('timestamp', '>=', startDate)
      .get();

    const interactions = snapshot.docs.map(doc => Interaction.fromFirestore(doc));

    const stats = {
      totalInteractions: interactions.length,
      byType: {
        login: interactions.filter(i => i.type === 'login').length,
        ai_question: interactions.filter(i => i.type === 'ai_question').length,
        document_upload: interactions.filter(i => i.type === 'document_upload').length,
        profile_update: interactions.filter(i => i.type === 'profile_update').length,
        university_view: interactions.filter(i => i.type === 'university_view').length,
        essay_work: interactions.filter(i => i.type === 'essay_work').length
      },
      totalScore: interactions.reduce((sum, i) => sum + i.getScore(), 0),
      averageScore: interactions.length > 0 ? 
        Math.round(interactions.reduce((sum, i) => sum + i.getScore(), 0) / interactions.length * 10) / 10 : 0,
      mostRecentActivity: interactions.length > 0 ? 
        Math.max(...interactions.map(i => new Date(i.timestamp).getTime())) : null,
      activityByDay: getActivityByDay(interactions, parseInt(days))
    };

    res.json(stats);

  } catch (error) {
    console.error('Error fetching interaction stats:', error);
    res.status(500).json({ error: 'Failed to fetch interaction statistics' });
  }
});

// Get recent interactions across all students
router.get('/recent/all', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { limit = 50, type } = req.query;

    let query = db.collection('interactions');

    if (type) {
      query = query.where('type', '==', type);
    }

    query = query.orderBy('timestamp', 'desc').limit(parseInt(limit));

    const snapshot = await query.get();
    const interactions = snapshot.docs.map(doc => {
      const interaction = Interaction.fromFirestore(doc);
      return {
        id: interaction.id,
        studentId: interaction.studentId,
        type: interaction.type,
        timestamp: interaction.timestamp,
        description: interaction.getDescription(),
        score: interaction.getScore()
      };
    });

    res.json({ interactions });

  } catch (error) {
    console.error('Error fetching recent interactions:', error);
    res.status(500).json({ error: 'Failed to fetch recent interactions' });
  }
});

// Get interaction analytics
router.get('/analytics/summary', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const snapshot = await db.collection('interactions')
      .where('timestamp', '>=', startDate)
      .get();

    const interactions = snapshot.docs.map(doc => Interaction.fromFirestore(doc));

    // Group by student to get unique active students
    const studentInteractions = {};
    interactions.forEach(interaction => {
      if (!studentInteractions[interaction.studentId]) {
        studentInteractions[interaction.studentId] = [];
      }
      studentInteractions[interaction.studentId].push(interaction);
    });

    const stats = {
      totalInteractions: interactions.length,
      activeStudents: Object.keys(studentInteractions).length,
      byType: {
        login: interactions.filter(i => i.type === 'login').length,
        ai_question: interactions.filter(i => i.type === 'ai_question').length,
        document_upload: interactions.filter(i => i.type === 'document_upload').length,
        profile_update: interactions.filter(i => i.type === 'profile_update').length,
        university_view: interactions.filter(i => i.type === 'university_view').length,
        essay_work: interactions.filter(i => i.type === 'essay_work').length
      },
      averageInteractionsPerStudent: Object.keys(studentInteractions).length > 0 ?
        Math.round(interactions.length / Object.keys(studentInteractions).length * 10) / 10 : 0,
      topCategories: getTopInteractionCategories(interactions),
      dailyActivity: getDailyActivity(interactions, parseInt(days)),
      peakHours: getPeakHours(interactions)
    };

    res.json(stats);

  } catch (error) {
    console.error('Error fetching interaction analytics:', error);
    res.status(500).json({ error: 'Failed to fetch interaction analytics' });
  }
});

// Helper function to get activity by day for a student
function getActivityByDay(interactions, days) {
  const activityByDay = {};
  
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    activityByDay[dateString] = 0;
  }
  
  interactions.forEach(interaction => {
    const dateString = new Date(interaction.timestamp).toISOString().split('T')[0];
    if (activityByDay.hasOwnProperty(dateString)) {
      activityByDay[dateString]++;
    }
  });
  
  return activityByDay;
}

// Helper function to get top interaction categories
function getTopInteractionCategories(interactions) {
  const categories = {};
  
  interactions.forEach(interaction => {
    if (interaction.type === 'ai_question' && interaction.details.category) {
      const category = interaction.details.category;
      categories[category] = (categories[category] || 0) + 1;
    }
  });
  
  return Object.entries(categories)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([category, count]) => ({ category, count }));
}

// Helper function to get daily activity
function getDailyActivity(interactions, days) {
  const dailyActivity = {};
  
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    dailyActivity[dateString] = 0;
  }
  
  interactions.forEach(interaction => {
    const dateString = new Date(interaction.timestamp).toISOString().split('T')[0];
    if (dailyActivity.hasOwnProperty(dateString)) {
      dailyActivity[dateString]++;
    }
  });
  
  return Object.entries(dailyActivity)
    .sort(([a], [b]) => new Date(a) - new Date(b))
    .map(([date, count]) => ({ date, count }));
}

// Helper function to get peak hours
function getPeakHours(interactions) {
  const hourCounts = {};
  
  for (let i = 0; i < 24; i++) {
    hourCounts[i] = 0;
  }
  
  interactions.forEach(interaction => {
    const hour = new Date(interaction.timestamp).getHours();
    hourCounts[hour]++;
  });
  
  return Object.entries(hourCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([hour, count]) => ({ 
      hour: parseInt(hour), 
      count,
      timeRange: `${hour.padStart(2, '0')}:00-${(parseInt(hour) + 1).toString().padStart(2, '0')}:00`
    }));
}

module.exports = router;
