const express = require('express');
const router = express.Router();
const Communication = require('../models/Communication');
const firebaseService = require('../services/firebase');

// Get communications for a student
router.get('/student/:studentId', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { studentId } = req.params;
    const { limit = 50, type, direction } = req.query;

    let query = db.collection('communications').where('studentId', '==', studentId);

    if (type) {
      query = query.where('type', '==', type);
    }

    if (direction) {
      query = query.where('direction', '==', direction);
    }

    query = query.orderBy('timestamp', 'desc');

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const snapshot = await query.get();
    const communications = snapshot.docs.map(doc => {
      const comm = Communication.fromFirestore(doc);
      return {
        id: comm.id,
        type: comm.type,
        direction: comm.direction,
        timestamp: comm.timestamp,
        subject: comm.subject,
        content: comm.content,
        status: comm.status,
        createdBy: comm.createdBy,
        summary: comm.getSummary(),
        responseTime: comm.getResponseTime(),
        needsFollowUp: comm.needsFollowUp(),
        tags: comm.tags,
        category: comm.category,
        priority: comm.priority
      };
    });

    res.json({ communications });

  } catch (error) {
    console.error('Error fetching communications:', error);
    res.status(500).json({ error: 'Failed to fetch communications' });
  }
});

// Create new communication
router.post('/', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const communicationData = req.body;

    const communication = new Communication(communicationData);
    const docRef = await db.collection('communications').add(communication.toFirestore());

    res.status(201).json({ 
      message: 'Communication logged successfully', 
      id: docRef.id 
    });

  } catch (error) {
    console.error('Error creating communication:', error);
    res.status(500).json({ error: 'Failed to log communication' });
  }
});

// Update communication (e.g., mark as read, replied)
router.put('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;
    const updateData = req.body;

    delete updateData.id;
    updateData.updatedAt = new Date();

    await db.collection('communications').doc(id).update(updateData);

    res.json({ message: 'Communication updated successfully', id });

  } catch (error) {
    console.error('Error updating communication:', error);
    res.status(500).json({ error: 'Failed to update communication' });
  }
});

// Get communication by ID
router.get('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;

    const doc = await db.collection('communications').doc(id).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'Communication not found' });
    }

    const communication = Communication.fromFirestore(doc);

    res.json({
      id: communication.id,
      studentId: communication.studentId,
      type: communication.type,
      direction: communication.direction,
      timestamp: communication.timestamp,
      subject: communication.subject,
      content: communication.content,
      status: communication.status,
      createdBy: communication.createdBy,
      details: communication.details,
      engagement: communication.engagement,
      tags: communication.tags,
      category: communication.category,
      priority: communication.priority,
      summary: communication.getSummary(),
      responseTime: communication.getResponseTime(),
      needsFollowUp: communication.needsFollowUp()
    });

  } catch (error) {
    console.error('Error fetching communication:', error);
    res.status(500).json({ error: 'Failed to fetch communication' });
  }
});

// Send follow-up email (mock implementation)
router.post('/followup', async (req, res) => {
  try {
    const { studentId, type, subject, content, templateId } = req.body;

    // Mock email sending - in production, integrate with Customer.io
    const mockEmailResponse = {
      success: true,
      messageId: `mock_${Date.now()}`,
      status: 'queued'
    };

    // Log the communication
    const communication = new Communication({
      studentId,
      type: type || 'email',
      direction: 'outbound',
      subject,
      content,
      status: 'sent',
      createdBy: req.user?.id || 'system',
      details: {
        templateId,
        emailProvider: 'customerio',
        automated: false
      },
      tags: ['follow_up'],
      category: 'follow_up'
    });

    const db = firebaseService.getDb();
    const docRef = await db.collection('communications').add(communication.toFirestore());

    res.json({ 
      message: 'Follow-up sent successfully',
      communicationId: docRef.id,
      emailResponse: mockEmailResponse
    });

  } catch (error) {
    console.error('Error sending follow-up:', error);
    res.status(500).json({ error: 'Failed to send follow-up' });
  }
});

// Get communications that need follow-up
router.get('/followup/needed', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { limit = 20 } = req.query;

    const snapshot = await db.collection('communications')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit) * 2) // Get more to filter client-side
      .get();

    const communications = snapshot.docs
      .map(doc => Communication.fromFirestore(doc))
      .filter(comm => comm.needsFollowUp())
      .slice(0, parseInt(limit))
      .map(comm => ({
        id: comm.id,
        studentId: comm.studentId,
        type: comm.type,
        direction: comm.direction,
        timestamp: comm.timestamp,
        subject: comm.subject,
        status: comm.status,
        summary: comm.getSummary(),
        priority: comm.priority,
        daysSince: Math.floor((new Date() - new Date(comm.timestamp)) / (1000 * 60 * 60 * 24))
      }));

    res.json({ communications });

  } catch (error) {
    console.error('Error fetching follow-up needed:', error);
    res.status(500).json({ error: 'Failed to fetch follow-up communications' });
  }
});

// Get communication statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const snapshot = await db.collection('communications')
      .where('timestamp', '>=', startDate)
      .get();

    const communications = snapshot.docs.map(doc => Communication.fromFirestore(doc));

    const stats = {
      totalCommunications: communications.length,
      byType: {
        email: communications.filter(c => c.type === 'email').length,
        sms: communications.filter(c => c.type === 'sms').length,
        call: communications.filter(c => c.type === 'call').length,
        whatsapp: communications.filter(c => c.type === 'whatsapp').length,
        in_person: communications.filter(c => c.type === 'in_person').length
      },
      byDirection: {
        inbound: communications.filter(c => c.direction === 'inbound').length,
        outbound: communications.filter(c => c.direction === 'outbound').length
      },
      engagement: {
        opened: communications.filter(c => c.engagement.opened).length,
        clicked: communications.filter(c => c.engagement.clicked).length,
        replied: communications.filter(c => c.engagement.replied).length
      },
      needsFollowUp: communications.filter(c => c.needsFollowUp()).length,
      averageResponseTime: calculateAverageResponseTime(communications)
    };

    res.json(stats);

  } catch (error) {
    console.error('Error fetching communication stats:', error);
    res.status(500).json({ error: 'Failed to fetch communication statistics' });
  }
});

// Helper function to calculate average response time
function calculateAverageResponseTime(communications) {
  const responseTimes = communications
    .map(c => c.getResponseTime())
    .filter(time => time !== null);

  if (responseTimes.length === 0) return null;

  const average = responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
  return Math.round(average); // in minutes
}

module.exports = router;
