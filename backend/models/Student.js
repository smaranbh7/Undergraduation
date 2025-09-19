// Student data model for Firestore
class Student {
  constructor(data) {
    this.id = data.id || null;
    this.basicInfo = {
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      email: data.email || '',
      phone: data.phone || '',
      grade: data.grade || '',
      country: data.country || '',
      school: data.school || '',
      dateOfBirth: data.dateOfBirth || null
    };
    this.applicationStatus = data.applicationStatus || 'Exploring'; // Exploring, Shortlisting, Applying, Submitted
    this.lastActive = data.lastActive || new Date();
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    
    // Academic interests and goals
    this.academicProfile = {
      intendedMajor: data.intendedMajor || '',
      careerGoals: data.careerGoals || '',
      targetCountries: data.targetCountries || [],
      budgetRange: data.budgetRange || '',
      preferredUniversityType: data.preferredUniversityType || '' // Public, Private, Liberal Arts, etc.
    };
    
    // Engagement metrics
    this.engagement = {
      totalLogins: data.totalLogins || 0,
      totalTimeSpent: data.totalTimeSpent || 0, // in minutes
      aiQuestionsAsked: data.aiQuestionsAsked || 0,
      documentsSubmitted: data.documentsSubmitted || 0,
      profileCompleteness: data.profileCompleteness || 0, // percentage
      lastLoginDate: data.lastLoginDate || null
    };
    
    // Application progress
    this.applicationProgress = {
      essayStatus: data.essayStatus || 'Not Started', // Not Started, In Progress, Completed
      recommendationLetters: data.recommendationLetters || 0,
      transcriptsSubmitted: data.transcriptsSubmitted || false,
      testScores: {
        sat: data.satScore || null,
        act: data.actScore || null,
        toefl: data.toeflScore || null,
        ielts: data.ieltsScore || null
      },
      universitiesShortlisted: data.universitiesShortlisted || [],
      applicationsSubmitted: data.applicationsSubmitted || []
    };
    
    // Communication preferences
    this.preferences = {
      communicationChannel: data.communicationChannel || 'email', // email, sms, whatsapp
      timezone: data.timezone || 'UTC',
      bestContactTime: data.bestContactTime || '',
      language: data.language || 'English'
    };
    
    // Internal CRM fields
    this.internal = {
      assignedCounselor: data.assignedCounselor || null,
      priority: data.priority || 'Medium', // Low, Medium, High
      tags: data.tags || [], // ['needs_essay_help', 'high_intent', 'scholarship_candidate']
      leadSource: data.leadSource || 'Website',
      conversionProbability: data.conversionProbability || 0 // 0-100
    };
  }
  
  // Convert to Firestore document format
  toFirestore() {
    return {
      basicInfo: this.basicInfo,
      applicationStatus: this.applicationStatus,
      lastActive: this.lastActive,
      createdAt: this.createdAt,
      updatedAt: new Date(),
      academicProfile: this.academicProfile,
      engagement: this.engagement,
      applicationProgress: this.applicationProgress,
      preferences: this.preferences,
      internal: this.internal
    };
  }
  
  // Create from Firestore document
  static fromFirestore(doc) {
    const data = doc.data();
    return new Student({
      id: doc.id,
      ...data,
      ...data.basicInfo,
      ...data.academicProfile,
      ...data.engagement,
      ...data.applicationProgress,
      ...data.preferences,
      ...data.internal
    });
  }
  
  // Get full name
  getFullName() {
    return `${this.basicInfo.firstName} ${this.basicInfo.lastName}`.trim();
  }
  
  // Calculate engagement score
  getEngagementScore() {
    const weights = {
      logins: 0.3,
      timeSpent: 0.2,
      aiQuestions: 0.2,
      documents: 0.15,
      profileComplete: 0.15
    };
    
    const normalizedLogins = Math.min(this.engagement.totalLogins / 10, 1);
    const normalizedTime = Math.min(this.engagement.totalTimeSpent / 300, 1); // 5 hours max
    const normalizedQuestions = Math.min(this.engagement.aiQuestionsAsked / 20, 1);
    const normalizedDocs = Math.min(this.engagement.documentsSubmitted / 5, 1);
    const normalizedProfile = this.engagement.profileCompleteness / 100;
    
    return Math.round(
      (normalizedLogins * weights.logins +
       normalizedTime * weights.timeSpent +
       normalizedQuestions * weights.aiQuestions +
       normalizedDocs * weights.documents +
       normalizedProfile * weights.profileComplete) * 100
    );
  }
  
  // Get days since last contact
  getDaysSinceLastActive() {
    if (!this.lastActive) return null;
    const now = new Date();
    const lastActive = new Date(this.lastActive);
    return Math.floor((now - lastActive) / (1000 * 60 * 60 * 24));
  }
}

module.exports = Student;
