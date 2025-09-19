const express = require('express');
const router = express.Router();
const Note = require('../models/Note');
const firebaseService = require('../services/firebase');

// Get notes for a student
router.get('/student/:studentId', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { studentId } = req.params;
    const { limit = 50, type, priority } = req.query;

    let query = db.collection('notes').where('studentId', '==', studentId);

    if (type) {
      query = query.where('type', '==', type);
    }

    if (priority) {
      query = query.where('priority', '==', priority);
    }

    query = query.orderBy('createdAt', 'desc');

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const snapshot = await query.get();
    const notes = snapshot.docs.map(doc => {
      const note = Note.fromFirestore(doc);
      return {
        id: note.id,
        content: note.content,
        type: note.type,
        createdBy: note.createdBy,
        createdByName: note.createdByName,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        isPrivate: note.isPrivate,
        tags: note.tags,
        priority: note.priority,
        preview: note.getPreview(),
        timeSinceCreation: note.getTimeSinceCreation(),
        needsAttention: note.needsAttention(),
        actionItems: note.actionItems,
        followUpDate: note.followUpDate,
        followUpAssignee: note.followUpAssignee,
        isCompleted: note.isCompleted
      };
    });

    res.json({ notes });

  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// Create new note
router.post('/', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const noteData = req.body;

    // Add created by information from authenticated user
    // In production, get this from JWT token or session
    noteData.createdBy = req.user?.id || 'demo-user';
    noteData.createdByName = req.user?.name || 'Demo User';

    const note = new Note(noteData);
    const docRef = await db.collection('notes').add(note.toFirestore());

    res.status(201).json({ 
      message: 'Note created successfully', 
      id: docRef.id 
    });

  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// Update note
router.put('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;
    const updateData = req.body;

    delete updateData.id;
    updateData.updatedAt = new Date();

    await db.collection('notes').doc(id).update(updateData);

    res.json({ message: 'Note updated successfully', id });

  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// Delete note
router.delete('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;

    await db.collection('notes').doc(id).delete();

    res.json({ message: 'Note deleted successfully', id });

  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// Get note by ID
router.get('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;

    const doc = await db.collection('notes').doc(id).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const note = Note.fromFirestore(doc);

    res.json({
      id: note.id,
      studentId: note.studentId,
      content: note.content,
      type: note.type,
      createdBy: note.createdBy,
      createdByName: note.createdByName,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      isPrivate: note.isPrivate,
      tags: note.tags,
      priority: note.priority,
      attachments: note.attachments,
      relatedCommunicationId: note.relatedCommunicationId,
      relatedInteractionId: note.relatedInteractionId,
      actionItems: note.actionItems,
      followUpDate: note.followUpDate,
      followUpAssignee: note.followUpAssignee,
      isCompleted: note.isCompleted,
      completedAt: note.completedAt,
      completedBy: note.completedBy,
      timeSinceCreation: note.getTimeSinceCreation(),
      needsAttention: note.needsAttention()
    });

  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// Mark note as completed
router.post('/:id/complete', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;
    const { completedBy = 'demo-user', completedByName = 'Demo User' } = req.body;

    const updateData = {
      isCompleted: true,
      completedAt: new Date(),
      completedBy,
      updatedAt: new Date()
    };

    await db.collection('notes').doc(id).update(updateData);

    res.json({ message: 'Note marked as completed', id });

  } catch (error) {
    console.error('Error completing note:', error);
    res.status(500).json({ error: 'Failed to complete note' });
  }
});

// Add action item to note
router.post('/:id/action-items', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;
    const { description, assignee, dueDate } = req.body;

    // Get current note
    const doc = await db.collection('notes').doc(id).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const note = Note.fromFirestore(doc);
    note.addActionItem(description, assignee, dueDate);

    await db.collection('notes').doc(id).update({
      actionItems: note.actionItems,
      updatedAt: new Date()
    });

    res.json({ message: 'Action item added successfully', id });

  } catch (error) {
    console.error('Error adding action item:', error);
    res.status(500).json({ error: 'Failed to add action item' });
  }
});

// Complete action item
router.post('/:id/action-items/:actionItemId/complete', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id, actionItemId } = req.params;
    const { completedBy = 'demo-user' } = req.body;

    // Get current note
    const doc = await db.collection('notes').doc(id).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const note = Note.fromFirestore(doc);
    note.completeActionItem(actionItemId, completedBy);

    await db.collection('notes').doc(id).update({
      actionItems: note.actionItems,
      updatedAt: new Date()
    });

    res.json({ message: 'Action item completed successfully', id });

  } catch (error) {
    console.error('Error completing action item:', error);
    res.status(500).json({ error: 'Failed to complete action item' });
  }
});

// Get notes that need attention (follow-ups due)
router.get('/attention/needed', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { limit = 20 } = req.query;

    const snapshot = await db.collection('notes')
      .where('isCompleted', '==', false)
      .orderBy('followUpDate', 'asc')
      .limit(parseInt(limit) * 2) // Get more to filter client-side
      .get();

    const notes = snapshot.docs
      .map(doc => Note.fromFirestore(doc))
      .filter(note => note.needsAttention())
      .slice(0, parseInt(limit))
      .map(note => ({
        id: note.id,
        studentId: note.studentId,
        content: note.getPreview(),
        type: note.type,
        priority: note.priority,
        createdByName: note.createdByName,
        followUpDate: note.followUpDate,
        followUpAssignee: note.followUpAssignee,
        tags: note.tags,
        daysPastDue: note.followUpDate ? 
          Math.floor((new Date() - new Date(note.followUpDate)) / (1000 * 60 * 60 * 24)) : 0
      }));

    res.json({ notes });

  } catch (error) {
    console.error('Error fetching notes needing attention:', error);
    res.status(500).json({ error: 'Failed to fetch notes needing attention' });
  }
});

// Get notes statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const snapshot = await db.collection('notes')
      .where('createdAt', '>=', startDate)
      .get();

    const notes = snapshot.docs.map(doc => Note.fromFirestore(doc));

    const stats = {
      totalNotes: notes.length,
      byType: {
        general: notes.filter(n => n.type === 'general').length,
        follow_up: notes.filter(n => n.type === 'follow_up').length,
        important: notes.filter(n => n.type === 'important').length,
        meeting_notes: notes.filter(n => n.type === 'meeting_notes').length,
        call_summary: notes.filter(n => n.type === 'call_summary').length
      },
      byPriority: {
        high: notes.filter(n => n.priority === 'high').length,
        normal: notes.filter(n => n.priority === 'normal').length,
        low: notes.filter(n => n.priority === 'low').length
      },
      completion: {
        completed: notes.filter(n => n.isCompleted).length,
        pending: notes.filter(n => !n.isCompleted).length,
        needsAttention: notes.filter(n => n.needsAttention()).length
      },
      actionItems: {
        total: notes.reduce((sum, n) => sum + n.actionItems.length, 0),
        completed: notes.reduce((sum, n) => 
          sum + n.actionItems.filter(item => item.completed).length, 0
        )
      }
    };

    res.json(stats);

  } catch (error) {
    console.error('Error fetching notes stats:', error);
    res.status(500).json({ error: 'Failed to fetch notes statistics' });
  }
});

module.exports = router;
