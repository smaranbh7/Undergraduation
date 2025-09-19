const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const firebaseService = require('../services/firebase');

// Get all students with filtering and search
router.get('/', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const {
      search,
      status,
      country,
      priority,
      assignedCounselor,
      lastActiveDays,
      sortBy = 'lastActive',
      sortOrder = 'desc',
      limit = 50,
      offset = 0
    } = req.query;

    let query = db.collection('students');

    // Apply filters
    if (status) {
      query = query.where('applicationStatus', '==', status);
    }
    
    if (country) {
      query = query.where('basicInfo.country', '==', country);
    }
    
    if (priority) {
      query = query.where('internal.priority', '==', priority);
    }
    
    if (assignedCounselor) {
      query = query.where('internal.assignedCounselor', '==', assignedCounselor);
    }

    // Apply sorting
    if (sortBy) {
      const direction = sortOrder === 'desc' ? 'desc' : 'asc';
      query = query.orderBy(sortBy, direction);
    }

    // Apply pagination
    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const snapshot = await query.get();
    let students = snapshot.docs.map(doc => Student.fromFirestore(doc));

    // Apply search filter (client-side for mock data)
    if (search) {
      const searchLower = search.toLowerCase();
      students = students.filter(student => 
        student.getFullName().toLowerCase().includes(searchLower) ||
        student.basicInfo.email.toLowerCase().includes(searchLower) ||
        student.basicInfo.country.toLowerCase().includes(searchLower)
      );
    }

    // Apply lastActiveDays filter
    if (lastActiveDays) {
      const daysThreshold = parseInt(lastActiveDays);
      students = students.filter(student => {
        const daysSince = student.getDaysSinceLastActive();
        return daysSince !== null && daysSince >= daysThreshold;
      });
    }

    // Apply offset for pagination
    if (offset) {
      students = students.slice(parseInt(offset));
    }

    // Transform for response
    const responseStudents = students.map(student => ({
      id: student.id,
      name: student.getFullName(),
      email: student.basicInfo.email,
      country: student.basicInfo.country,
      applicationStatus: student.applicationStatus,
      lastActive: student.lastActive,
      engagementScore: student.getEngagementScore(),
      daysSinceLastActive: student.getDaysSinceLastActive(),
      priority: student.internal.priority,
      assignedCounselor: student.internal.assignedCounselor,
      tags: student.internal.tags,
      profileCompleteness: student.engagement.profileCompleteness
    }));

    res.json({
      students: responseStudents,
      total: responseStudents.length,
      hasMore: responseStudents.length === parseInt(limit)
    });

  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Get student by ID
router.get('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;

    const doc = await db.collection('students').doc(id).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = Student.fromFirestore(doc);

    res.json({
      id: student.id,
      basicInfo: student.basicInfo,
      applicationStatus: student.applicationStatus,
      lastActive: student.lastActive,
      academicProfile: student.academicProfile,
      engagement: {
        ...student.engagement,
        engagementScore: student.getEngagementScore()
      },
      applicationProgress: student.applicationProgress,
      preferences: student.preferences,
      internal: student.internal,
      daysSinceLastActive: student.getDaysSinceLastActive()
    });

  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: 'Failed to fetch student' });
  }
});

// Update student
router.put('/:id', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const { id } = req.params;
    const updateData = req.body;

    // Remove id from update data if present
    delete updateData.id;
    
    // Add updatedAt timestamp
    updateData.updatedAt = new Date();

    await db.collection('students').doc(id).update(updateData);

    res.json({ message: 'Student updated successfully', id });

  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ error: 'Failed to update student' });
  }
});

// Get student statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const snapshot = await db.collection('students').get();
    const students = snapshot.docs.map(doc => Student.fromFirestore(doc));

    const stats = {
      totalStudents: students.length,
      statusBreakdown: {
        exploring: students.filter(s => s.applicationStatus === 'Exploring').length,
        shortlisting: students.filter(s => s.applicationStatus === 'Shortlisting').length,
        applying: students.filter(s => s.applicationStatus === 'Applying').length,
        submitted: students.filter(s => s.applicationStatus === 'Submitted').length
      },
      priorityBreakdown: {
        high: students.filter(s => s.internal.priority === 'High').length,
        medium: students.filter(s => s.internal.priority === 'Medium').length,
        low: students.filter(s => s.internal.priority === 'Low').length
      },
      engagementStats: {
        highEngagement: students.filter(s => s.getEngagementScore() >= 70).length,
        mediumEngagement: students.filter(s => s.getEngagementScore() >= 40 && s.getEngagementScore() < 70).length,
        lowEngagement: students.filter(s => s.getEngagementScore() < 40).length
      },
      recentActivity: {
        activeToday: students.filter(s => s.getDaysSinceLastActive() === 0).length,
        activeThisWeek: students.filter(s => s.getDaysSinceLastActive() <= 7).length,
        inactiveWeek: students.filter(s => s.getDaysSinceLastActive() > 7).length
      },
      averageEngagementScore: Math.round(
        students.reduce((sum, s) => sum + s.getEngagementScore(), 0) / students.length
      ),
      topCountries: getTopCountries(students)
    };

    res.json(stats);

  } catch (error) {
    console.error('Error fetching student stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get filtered student lists for quick filters
router.get('/filters/quick', async (req, res) => {
  try {
    const db = firebaseService.getDb();
    const snapshot = await db.collection('students').get();
    const students = snapshot.docs.map(doc => Student.fromFirestore(doc));

    const filters = {
      notContactedIn7Days: students.filter(s => s.getDaysSinceLastActive() > 7)
        .map(s => ({ id: s.id, name: s.getFullName(), daysSince: s.getDaysSinceLastActive() })),
      
      highIntent: students.filter(s => s.internal.conversionProbability >= 80)
        .map(s => ({ id: s.id, name: s.getFullName(), probability: s.internal.conversionProbability })),
      
      needsEssayHelp: students.filter(s => 
        s.internal.tags.includes('needs_essay_help') || 
        s.applicationProgress.essayStatus === 'Not Started' ||
        s.applicationProgress.essayStatus === 'In Progress'
      ).map(s => ({ id: s.id, name: s.getFullName(), essayStatus: s.applicationProgress.essayStatus })),
      
      lowEngagement: students.filter(s => s.getEngagementScore() < 40)
        .map(s => ({ id: s.id, name: s.getFullName(), engagementScore: s.getEngagementScore() })),
      
      incompleteProfiles: students.filter(s => s.engagement.profileCompleteness < 70)
        .map(s => ({ id: s.id, name: s.getFullName(), completeness: s.engagement.profileCompleteness }))
    };

    res.json(filters);

  } catch (error) {
    console.error('Error fetching quick filters:', error);
    res.status(500).json({ error: 'Failed to fetch quick filters' });
  }
});

// Helper function to get top countries
function getTopCountries(students) {
  const countryCount = {};
  students.forEach(student => {
    const country = student.basicInfo.country;
    countryCount[country] = (countryCount[country] || 0) + 1;
  });
  
  return Object.entries(countryCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([country, count]) => ({ country, count }));
}

module.exports = router;
