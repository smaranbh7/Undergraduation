// Internal Notes data model for team collaboration
class Note {
  constructor(data) {
    this.id = data.id || null;
    this.studentId = data.studentId;
    this.content = data.content || '';
    this.type = data.type || 'general'; // general, follow_up, important, meeting_notes, call_summary
    this.createdBy = data.createdBy; // team member user ID
    this.createdByName = data.createdByName || ''; // team member name for display
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.isPrivate = data.isPrivate || false; // visible to all team members or just creator
    this.tags = data.tags || []; // ['urgent', 'essay_feedback', 'parent_concern']
    this.priority = data.priority || 'normal'; // low, normal, high
    
    // Attachments and references
    this.attachments = data.attachments || []; // file URLs or references
    this.relatedCommunicationId = data.relatedCommunicationId || null; // link to communication record
    this.relatedInteractionId = data.relatedInteractionId || null; // link to interaction record
    
    // Action items and follow-ups
    this.actionItems = data.actionItems || []; // array of action items
    this.followUpDate = data.followUpDate || null; // when to follow up
    this.followUpAssignee = data.followUpAssignee || null; // who should follow up
    this.isCompleted = data.isCompleted || false; // for action-type notes
    this.completedAt = data.completedAt || null;
    this.completedBy = data.completedBy || null;
    
    // Metadata
    this.metadata = data.metadata || {};
  }
  
  // Convert to Firestore document format
  toFirestore() {
    return {
      studentId: this.studentId,
      content: this.content,
      type: this.type,
      createdBy: this.createdBy,
      createdByName: this.createdByName,
      createdAt: this.createdAt,
      updatedAt: new Date(),
      isPrivate: this.isPrivate,
      tags: this.tags,
      priority: this.priority,
      attachments: this.attachments,
      relatedCommunicationId: this.relatedCommunicationId,
      relatedInteractionId: this.relatedInteractionId,
      actionItems: this.actionItems,
      followUpDate: this.followUpDate,
      followUpAssignee: this.followUpAssignee,
      isCompleted: this.isCompleted,
      completedAt: this.completedAt,
      completedBy: this.completedBy,
      metadata: this.metadata
    };
  }
  
  // Create from Firestore document
  static fromFirestore(doc) {
    const data = doc.data();
    return new Note({
      id: doc.id,
      ...data
    });
  }
  
  // Get note preview (first 100 characters)
  getPreview() {
    return this.content.length > 100 
      ? this.content.substring(0, 100) + '...' 
      : this.content;
  }
  
  // Check if note needs attention (has pending follow-up)
  needsAttention() {
    if (this.followUpDate && !this.isCompleted) {
      const now = new Date();
      const followUpDate = new Date(this.followUpDate);
      return followUpDate <= now;
    }
    return false;
  }
  
  // Get time since creation
  getTimeSinceCreation() {
    const now = new Date();
    const created = new Date(this.createdAt);
    const diffInHours = (now - created) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      const minutes = Math.floor(diffInHours * 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInHours / 24);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  }
  
  // Mark as completed
  markCompleted(completedBy, completedByName) {
    this.isCompleted = true;
    this.completedAt = new Date();
    this.completedBy = completedBy;
    this.updatedAt = new Date();
  }
  
  // Add action item
  addActionItem(description, assignee, dueDate) {
    this.actionItems.push({
      id: Date.now().toString(),
      description,
      assignee,
      dueDate,
      completed: false,
      createdAt: new Date()
    });
    this.updatedAt = new Date();
  }
  
  // Complete action item
  completeActionItem(actionItemId, completedBy) {
    const actionItem = this.actionItems.find(item => item.id === actionItemId);
    if (actionItem) {
      actionItem.completed = true;
      actionItem.completedAt = new Date();
      actionItem.completedBy = completedBy;
      this.updatedAt = new Date();
    }
  }
}

module.exports = Note;
