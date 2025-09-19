const admin = require('firebase-admin');

class FirebaseService {
  constructor() {
    this.db = null;
    this.initialized = false;
  }
  
  // Initialize Firebase Admin SDK
  initialize(config) {
    if (this.initialized) {
      return this.db;
    }
    
    try {
      // For development, we'll use mock data instead of actual Firebase
      // In production, you would uncomment the following lines and provide actual credentials:
      
      /*
      const serviceAccount = {
        type: "service_account",
        project_id: config.projectId,
        private_key_id: "",
        private_key: config.privateKey.replace(/\\n/g, '\n'),
        client_email: config.clientEmail,
        client_id: "",
        auth_uri: "https://accounts.google.com/o/oauth2/auth",
        token_uri: "https://oauth2.googleapis.com/token",
        auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
        client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${config.clientEmail}`
      };
      
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: `https://${config.projectId}-default-rtdb.firebaseio.com`
      });
      
      this.db = admin.firestore();
      */
      
      // Mock implementation for development
      console.log('Using mock Firebase service for development');
      this.db = new MockFirestore();
      this.initialized = true;
      
      return this.db;
    } catch (error) {
      console.error('Failed to initialize Firebase:', error);
      throw error;
    }
  }
  
  getDb() {
    if (!this.initialized) {
      throw new Error('Firebase not initialized. Call initialize() first.');
    }
    return this.db;
  }
}

// Mock Firestore implementation for development
class MockFirestore {
  constructor() {
    this.collections = new Map();
    this.generateMockData();
  }
  
  collection(name) {
    if (!this.collections.has(name)) {
      this.collections.set(name, new Map());
    }
    return new MockCollection(this.collections.get(name), name);
  }
  
  generateMockData() {
    // Generate mock students
    const students = new Map();
    const mockStudents = [
      {
        id: '1',
        basicInfo: {
          firstName: 'Emma',
          lastName: 'Johnson',
          email: 'emma.johnson@email.com',
          phone: '+1-555-0123',
          grade: '12',
          country: 'United States',
          school: 'Lincoln High School'
        },
        applicationStatus: 'Applying',
        lastActive: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        academicProfile: {
          intendedMajor: 'Computer Science',
          careerGoals: 'Software Engineer',
          targetCountries: ['United States', 'Canada'],
          budgetRange: '$40,000-60,000',
          preferredUniversityType: 'Public'
        },
        engagement: {
          totalLogins: 15,
          totalTimeSpent: 240,
          aiQuestionsAsked: 8,
          documentsSubmitted: 3,
          profileCompleteness: 85,
          lastLoginDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        },
        applicationProgress: {
          essayStatus: 'In Progress',
          recommendationLetters: 2,
          transcriptsSubmitted: true,
          testScores: { sat: 1450, act: null, toefl: null, ielts: null },
          universitiesShortlisted: ['MIT', 'Stanford', 'UC Berkeley'],
          applicationsSubmitted: []
        },
        internal: {
          assignedCounselor: 'Sarah Chen',
          priority: 'High',
          tags: ['high_intent', 'needs_essay_help'],
          leadSource: 'Website',
          conversionProbability: 85
        }
      },
      {
        id: '2',
        basicInfo: {
          firstName: 'Raj',
          lastName: 'Patel',
          email: 'raj.patel@email.com',
          phone: '+91-98765-43210',
          grade: '12',
          country: 'India',
          school: 'Delhi Public School'
        },
        applicationStatus: 'Shortlisting',
        lastActive: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        academicProfile: {
          intendedMajor: 'Engineering',
          careerGoals: 'Research and Development',
          targetCountries: ['United States', 'Germany', 'Canada'],
          budgetRange: '$30,000-50,000',
          preferredUniversityType: 'Research University'
        },
        engagement: {
          totalLogins: 8,
          totalTimeSpent: 120,
          aiQuestionsAsked: 12,
          documentsSubmitted: 1,
          profileCompleteness: 65,
          lastLoginDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        },
        applicationProgress: {
          essayStatus: 'Not Started',
          recommendationLetters: 1,
          transcriptsSubmitted: false,
          testScores: { sat: null, act: null, toefl: 105, ielts: null },
          universitiesShortlisted: ['Carnegie Mellon', 'Georgia Tech'],
          applicationsSubmitted: []
        },
        internal: {
          assignedCounselor: 'Michael Zhang',
          priority: 'Medium',
          tags: ['international_student', 'engineering_focus'],
          leadSource: 'Social Media',
          conversionProbability: 70
        }
      },
      {
        id: '3',
        basicInfo: {
          firstName: 'Sophie',
          lastName: 'Williams',
          email: 'sophie.williams@email.com',
          phone: '+44-7700-900123',
          grade: '13',
          country: 'United Kingdom',
          school: 'Oxford High School'
        },
        applicationStatus: 'Exploring',
        lastActive: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
        academicProfile: {
          intendedMajor: 'Liberal Arts',
          careerGoals: 'Journalism',
          targetCountries: ['United States'],
          budgetRange: '$50,000-70,000',
          preferredUniversityType: 'Liberal Arts College'
        },
        engagement: {
          totalLogins: 4,
          totalTimeSpent: 45,
          aiQuestionsAsked: 3,
          documentsSubmitted: 0,
          profileCompleteness: 30,
          lastLoginDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
        },
        applicationProgress: {
          essayStatus: 'Not Started',
          recommendationLetters: 0,
          transcriptsSubmitted: false,
          testScores: { sat: null, act: null, toefl: null, ielts: 7.5 },
          universitiesShortlisted: [],
          applicationsSubmitted: []
        },
        internal: {
          assignedCounselor: null,
          priority: 'Low',
          tags: ['new_user', 'needs_guidance'],
          leadSource: 'Referral',
          conversionProbability: 40
        }
      }
    ];
    
    mockStudents.forEach(student => {
      students.set(student.id, student);
    });
    
    this.collections.set('students', students);
    
    // Generate mock interactions
    const interactions = new Map();
    const mockInteractions = [
      {
        id: 'int1',
        studentId: '1',
        type: 'ai_question',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        details: {
          question: 'What are the requirements for computer science programs?',
          category: 'academic',
          response: 'Computer science programs typically require...'
        }
      },
      {
        id: 'int2',
        studentId: '1',
        type: 'document_upload',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        details: {
          documentType: 'transcript',
          fileName: 'transcript_2024.pdf',
          status: 'approved'
        }
      }
    ];
    
    mockInteractions.forEach(interaction => {
      interactions.set(interaction.id, interaction);
    });
    
    this.collections.set('interactions', interactions);
    
    // Generate mock communications
    const communications = new Map();
    const mockCommunications = [
      {
        id: 'comm1',
        studentId: '1',
        type: 'email',
        direction: 'outbound',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        subject: 'Essay Writing Workshop Invitation',
        content: 'Hi Emma, we have an essay writing workshop...',
        status: 'read',
        createdBy: 'sarah.chen@undergraduation.com'
      }
    ];
    
    mockCommunications.forEach(comm => {
      communications.set(comm.id, comm);
    });
    
    this.collections.set('communications', communications);
    
    // Generate mock notes
    const notes = new Map();
    const mockNotes = [
      {
        id: 'note1',
        studentId: '1',
        content: 'Student is very motivated and has strong academic background. Needs help with essay structure.',
        type: 'general',
        createdBy: 'sarah.chen@undergraduation.com',
        createdByName: 'Sarah Chen',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        tags: ['essay_help', 'motivated'],
        priority: 'high'
      }
    ];
    
    mockNotes.forEach(note => {
      notes.set(note.id, note);
    });
    
    this.collections.set('notes', notes);
  }
}

class MockCollection {
  constructor(data, collectionName) {
    this.data = data;
    this.collectionName = collectionName;
  }
  
  async get() {
    const docs = Array.from(this.data.entries()).map(([id, data]) => ({
      id,
      data: () => data,
      exists: true
    }));
    
    return {
      docs,
      empty: docs.length === 0,
      size: docs.length
    };
  }
  
  doc(id) {
    return new MockDocument(this.data, id);
  }
  
  where(field, operator, value) {
    const filteredData = new Map();
    
    for (const [id, doc] of this.data.entries()) {
      const fieldValue = this.getNestedValue(doc, field);
      
      let matches = false;
      switch (operator) {
        case '==':
          matches = fieldValue === value;
          break;
        case '!=':
          matches = fieldValue !== value;
          break;
        case '>':
          matches = fieldValue > value;
          break;
        case '>=':
          matches = fieldValue >= value;
          break;
        case '<':
          matches = fieldValue < value;
          break;
        case '<=':
          matches = fieldValue <= value;
          break;
        case 'in':
          matches = Array.isArray(value) && value.includes(fieldValue);
          break;
        case 'array-contains':
          matches = Array.isArray(fieldValue) && fieldValue.includes(value);
          break;
      }
      
      if (matches) {
        filteredData.set(id, doc);
      }
    }
    
    return new MockCollection(filteredData, this.collectionName);
  }
  
  orderBy(field, direction = 'asc') {
    const sortedEntries = Array.from(this.data.entries()).sort(([, a], [, b]) => {
      const aValue = this.getNestedValue(a, field);
      const bValue = this.getNestedValue(b, field);
      
      if (direction === 'desc') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });
    
    const sortedData = new Map(sortedEntries);
    return new MockCollection(sortedData, this.collectionName);
  }
  
  limit(count) {
    const limitedData = new Map();
    let i = 0;
    for (const [id, data] of this.data.entries()) {
      if (i >= count) break;
      limitedData.set(id, data);
      i++;
    }
    return new MockCollection(limitedData, this.collectionName);
  }
  
  async add(data) {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const docWithTimestamp = {
      ...data,
      createdAt: data.createdAt || new Date(),
      updatedAt: new Date()
    };
    this.data.set(id, docWithTimestamp);
    return { id };
  }
  
  getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => current && current[key], obj);
  }
}

class MockDocument {
  constructor(collectionData, id) {
    this.collectionData = collectionData;
    this.id = id;
  }
  
  async get() {
    const data = this.collectionData.get(this.id);
    return {
      id: this.id,
      exists: !!data,
      data: () => data || null
    };
  }
  
  async set(data, options = {}) {
    const existingData = this.collectionData.get(this.id) || {};
    const newData = options.merge 
      ? { ...existingData, ...data, updatedAt: new Date() }
      : { ...data, updatedAt: new Date() };
    
    this.collectionData.set(this.id, newData);
    return { writeTime: new Date() };
  }
  
  async update(data) {
    const existingData = this.collectionData.get(this.id);
    if (!existingData) {
      throw new Error('Document does not exist');
    }
    
    const updatedData = { ...existingData, ...data, updatedAt: new Date() };
    this.collectionData.set(this.id, updatedData);
    return { writeTime: new Date() };
  }
  
  async delete() {
    this.collectionData.delete(this.id);
    return { writeTime: new Date() };
  }
}

module.exports = new FirebaseService();
