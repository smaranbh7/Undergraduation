// Communication data model for tracking all interactions with students
class Communication {
  constructor(data) {
    this.id = data.id || null;
    this.studentId = data.studentId;
    this.type = data.type; // 'email', 'sms', 'call', 'whatsapp', 'in_person', 'system_notification'
    this.direction = data.direction; // 'inbound', 'outbound'
    this.timestamp = data.timestamp || new Date();
    this.subject = data.subject || '';
    this.content = data.content || '';
    this.status = data.status || 'sent'; // sent, delivered, read, replied, failed
    this.createdBy = data.createdBy || 'system'; // user ID of team member or 'system'
    this.metadata = data.metadata || {};
    
    // Communication-specific details
    switch (this.type) {
      case 'email':
        this.details = {
          fromEmail: data.fromEmail || '',
          toEmail: data.toEmail || '',
          ccEmails: data.ccEmails || [],
          bccEmails: data.bccEmails || [],
          attachments: data.attachments || [],
          emailProvider: data.emailProvider || 'customerio',
          campaignId: data.campaignId || null,
          templateId: data.templateId || null,
          ...data.details
        };
        break;
        
      case 'sms':
        this.details = {
          fromNumber: data.fromNumber || '',
          toNumber: data.toNumber || '',
          messageLength: data.messageLength || 0,
          cost: data.cost || 0,
          ...data.details
        };
        break;
        
      case 'call':
        this.details = {
          duration: data.duration || 0, // in minutes
          outcome: data.outcome || '', // connected, voicemail, no_answer, busy
          recording: data.recording || null,
          notes: data.notes || '',
          followUpRequired: data.followUpRequired || false,
          ...data.details
        };
        break;
        
      case 'whatsapp':
        this.details = {
          fromNumber: data.fromNumber || '',
          toNumber: data.toNumber || '',
          messageType: data.messageType || 'text', // text, image, document, audio
          mediaUrl: data.mediaUrl || null,
          ...data.details
        };
        break;
        
      case 'in_person':
        this.details = {
          location: data.location || '',
          duration: data.duration || 0,
          attendees: data.attendees || [],
          notes: data.notes || '',
          followUpActions: data.followUpActions || [],
          ...data.details
        };
        break;
        
      case 'system_notification':
        this.details = {
          notificationType: data.notificationType || '', // reminder, deadline, achievement
          triggerEvent: data.triggerEvent || '',
          automated: data.automated || true,
          ...data.details
        };
        break;
    }
    
    // Response and engagement tracking
    this.engagement = {
      opened: data.opened || false,
      clicked: data.clicked || false,
      replied: data.replied || false,
      openedAt: data.openedAt || null,
      clickedAt: data.clickedAt || null,
      repliedAt: data.repliedAt || null,
      responseTime: data.responseTime || null // in minutes
    };
    
    // Tags and categorization
    this.tags = data.tags || []; // ['follow_up', 'urgent', 'essay_help', 'scholarship_info']
    this.category = data.category || 'general'; // general, academic, financial, application, support
    this.priority = data.priority || 'normal'; // low, normal, high, urgent
  }
  
  // Convert to Firestore document format
  toFirestore() {
    return {
      studentId: this.studentId,
      type: this.type,
      direction: this.direction,
      timestamp: this.timestamp,
      subject: this.subject,
      content: this.content,
      status: this.status,
      createdBy: this.createdBy,
      details: this.details,
      engagement: this.engagement,
      tags: this.tags,
      category: this.category,
      priority: this.priority,
      metadata: this.metadata
    };
  }
  
  // Create from Firestore document
  static fromFirestore(doc) {
    const data = doc.data();
    return new Communication({
      id: doc.id,
      ...data
    });
  }
  
  // Get human-readable summary
  getSummary() {
    const direction = this.direction === 'outbound' ? 'Sent' : 'Received';
    const typeLabel = this.type.charAt(0).toUpperCase() + this.type.slice(1);
    
    if (this.subject) {
      return `${direction} ${typeLabel}: ${this.subject}`;
    } else {
      const preview = this.content.length > 50 
        ? this.content.substring(0, 50) + '...' 
        : this.content;
      return `${direction} ${typeLabel}: ${preview}`;
    }
  }
  
  // Calculate response time if applicable
  getResponseTime() {
    if (this.engagement.repliedAt && this.timestamp) {
      const sent = new Date(this.timestamp);
      const replied = new Date(this.engagement.repliedAt);
      return Math.round((replied - sent) / (1000 * 60)); // in minutes
    }
    return null;
  }
  
  // Check if communication needs follow-up
  needsFollowUp() {
    if (this.direction === 'inbound' && !this.engagement.replied) {
      return true;
    }
    
    if (this.type === 'call' && this.details.followUpRequired) {
      return true;
    }
    
    if (this.priority === 'urgent' && this.status === 'sent' && !this.engagement.replied) {
      const hoursSinceSent = (new Date() - new Date(this.timestamp)) / (1000 * 60 * 60);
      return hoursSinceSent > 2; // Follow up on urgent messages after 2 hours
    }
    
    return false;
  }
}

module.exports = Communication;
