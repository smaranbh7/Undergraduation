// Interaction/Activity data model for tracking student engagement
class Interaction {
  constructor(data) {
    this.id = data.id || null;
    this.studentId = data.studentId;
    this.type = data.type; // 'login', 'ai_question', 'document_upload', 'profile_update', 'university_view', 'essay_work'
    this.timestamp = data.timestamp || new Date();
    this.details = data.details || {};
    this.metadata = data.metadata || {};
    
    // Specific interaction data based on type
    switch (this.type) {
      case 'login':
        this.details = {
          duration: data.duration || 0, // session duration in minutes
          device: data.device || 'web',
          location: data.location || null,
          ...this.details
        };
        break;
        
      case 'ai_question':
        this.details = {
          question: data.question || '',
          category: data.category || 'general', // academic, financial, application, career
          response: data.response || '',
          helpful: data.helpful || null, // user feedback
          ...this.details
        };
        break;
        
      case 'document_upload':
        this.details = {
          documentType: data.documentType || '', // transcript, essay, recommendation, test_scores
          fileName: data.fileName || '',
          fileSize: data.fileSize || 0,
          status: data.status || 'uploaded', // uploaded, processing, approved, rejected
          ...this.details
        };
        break;
        
      case 'profile_update':
        this.details = {
          section: data.section || '', // basic_info, academic_profile, preferences
          fieldsUpdated: data.fieldsUpdated || [],
          completionPercentage: data.completionPercentage || 0,
          ...this.details
        };
        break;
        
      case 'university_view':
        this.details = {
          universityId: data.universityId || '',
          universityName: data.universityName || '',
          timeSpent: data.timeSpent || 0, // in seconds
          actionsPerformed: data.actionsPerformed || [], // ['viewed_programs', 'saved', 'shared']
          ...this.details
        };
        break;
        
      case 'essay_work':
        this.details = {
          essayType: data.essayType || '', // personal_statement, supplemental, scholarship
          action: data.action || '', // started, saved_draft, completed, submitted
          wordCount: data.wordCount || 0,
          timeSpent: data.timeSpent || 0,
          ...this.details
        };
        break;
    }
  }
  
  // Convert to Firestore document format
  toFirestore() {
    return {
      studentId: this.studentId,
      type: this.type,
      timestamp: this.timestamp,
      details: this.details,
      metadata: this.metadata
    };
  }
  
  // Create from Firestore document
  static fromFirestore(doc) {
    const data = doc.data();
    return new Interaction({
      id: doc.id,
      ...data
    });
  }
  
  // Get human-readable description
  getDescription() {
    switch (this.type) {
      case 'login':
        return `Logged in for ${this.details.duration} minutes`;
      case 'ai_question':
        return `Asked AI: "${this.details.question.substring(0, 50)}..."`;
      case 'document_upload':
        return `Uploaded ${this.details.documentType}: ${this.details.fileName}`;
      case 'profile_update':
        return `Updated ${this.details.section} section`;
      case 'university_view':
        return `Viewed ${this.details.universityName} for ${this.details.timeSpent}s`;
      case 'essay_work':
        return `${this.details.action} ${this.details.essayType} essay`;
      default:
        return `${this.type} activity`;
    }
  }
  
  // Get interaction score (for engagement calculation)
  getScore() {
    const scores = {
      'login': 1,
      'ai_question': 2,
      'document_upload': 5,
      'profile_update': 3,
      'university_view': 2,
      'essay_work': 4
    };
    
    return scores[this.type] || 1;
  }
}

module.exports = Interaction;
