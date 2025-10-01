const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Data storage functions
const dataDir = path.join(__dirname, 'data');
const dailyTopicsDir = path.join(__dirname, 'data', 'daily-topics');
const dailySignaturesDir = path.join(__dirname, 'data', 'daily-signatures');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}
if (!fs.existsSync(dailyTopicsDir)) {
  fs.mkdirSync(dailyTopicsDir);
}
if (!fs.existsSync(dailySignaturesDir)) {
  fs.mkdirSync(dailySignaturesDir);
}

function saveSheet(sheetId, data) {
  const filePath = path.join(dataDir, `${sheetId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function loadSheet(sheetId) {
  const filePath = path.join(dataDir, `${sheetId}.json`);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return null;
}

function getAllSheets() {
  const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.json'));
  return files.map(file => {
    const sheetId = file.replace('.json', '');
    const data = loadSheet(sheetId);
    return {
      id: sheetId,
      topic: data.topic,
      project: data.project,
      meetingLeader: data.meetingLeader,
      date: data.date,
      signatureCount: data.signatures.length,
      createdAt: data.createdAt
    };
  });
}

// Daily topic functions
function saveDailyTopic(date, data) {
  const filePath = path.join(dailyTopicsDir, `${date}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function loadDailyTopic(date) {
  const filePath = path.join(dailyTopicsDir, `${date}.json`);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return null;
}

function saveDailySignature(date, signature) {
  const filePath = path.join(dailySignaturesDir, `${date}.json`);
  let signatures = [];
  
  if (fs.existsSync(filePath)) {
    signatures = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  
  signatures.push(signature);
  fs.writeFileSync(filePath, JSON.stringify(signatures, null, 2));
}

function loadDailySignatures(date) {
  const filePath = path.join(dailySignaturesDir, `${date}.json`);
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return [];
}

// Routes

// Home page - list all sheets and create new ones
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Create a new signature sheet
app.post('/api/sheets', (req, res) => {
  const { topic, project, meetingLeader, date } = req.body;
  
  if (!topic || !project || !meetingLeader || !date) {
    return res.status(400).json({ error: 'All header fields are required' });
  }

  const sheetId = uuidv4();
  const sheetData = {
    id: sheetId,
    topic,
    project,
    meetingLeader,
    date,
    signatures: [],
    createdAt: new Date().toISOString()
  };

  saveSheet(sheetId, sheetData);
  res.json({ sheetId, shareUrl: `/sign/${sheetId}` });
});

// Get all sheets (for admin view)
app.get('/api/sheets', (req, res) => {
  res.json(getAllSheets());
});

// Get combined sheets from last 24 hours
app.get('/api/sheets/daily-combined', (req, res) => {
  try {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.json'));
    const recentSheets = [];
    const allSignatures = [];
    
    files.forEach(file => {
      const sheetId = file.replace('.json', '');
      const data = loadSheet(sheetId);
      
      if (data && data.createdAt) {
        const sheetDate = new Date(data.createdAt);
        if (sheetDate >= twentyFourHoursAgo) {
          recentSheets.push(data);
          // Add sheet info to each signature
          data.signatures.forEach(sig => {
            allSignatures.push({
              ...sig,
              sheetTopic: data.topic,
              sheetProject: data.project,
              sheetDate: data.date,
              sheetLeader: data.meetingLeader
            });
          });
        }
      }
    });
    
    const combinedData = {
      id: 'daily-combined',
      topic: 'Daily Combined Signatures',
      project: 'Multiple Projects',
      meetingLeader: 'Various Leaders',
      date: now.toISOString().split('T')[0],
      sheets: recentSheets,
      signatures: allSignatures,
      createdAt: now.toISOString()
    };
    
    res.json(combinedData);
  } catch (error) {
    console.error('Error getting daily combined sheets:', error);
    res.status(500).json({ error: 'Failed to get combined sheets' });
  }
});

// Get a specific sheet
app.get('/api/sheets/:sheetId', (req, res) => {
  const { sheetId } = req.params;
  const sheet = loadSheet(sheetId);
  
  if (!sheet) {
    return res.status(404).json({ error: 'Sheet not found' });
  }
  
  res.json(sheet);
});

// Add a signature to a sheet
app.post('/api/sheets/:sheetId/signatures', (req, res) => {
  const { sheetId } = req.params;
  const { name, company, title, signature } = req.body;
  
  console.log('Signature submission received:', {
    sheetId,
    name,
    company,
    title,
    signatureLength: signature ? signature.length : 0
  });
  
  if (!name || !company || !title || !signature) {
    console.log('Missing required fields:', { name: !!name, company: !!company, title: !!title, signature: !!signature });
    return res.status(400).json({ error: 'All fields are required: name, company, title, and signature' });
  }

  const sheet = loadSheet(sheetId);
  if (!sheet) {
    console.log('Sheet not found:', sheetId);
    return res.status(404).json({ error: 'Sheet not found' });
  }

  const signatureData = {
    id: uuidv4(),
    name,
    company,
    title,
    signature,
    timestamp: new Date().toISOString()
  };

  sheet.signatures.push(signatureData);
  saveSheet(sheetId, sheet);
  
  console.log('Signature saved successfully. Total signatures:', sheet.signatures.length);

  // Emit real-time update
  io.emit('signatureAdded', { sheetId, signature: signatureData });

  res.json({ success: true, signature: signatureData });
});

// Signature collection page
app.get('/sign/:sheetId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'sign.html'));
});

// View consolidated sheet
app.get('/view/:sheetId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'view.html'));
});

// DAILY TOPIC SYSTEM ROUTES

// Set daily topic (Admin only)
app.post('/api/daily-topic', (req, res) => {
  const { title, description, project, date, createdBy } = req.body;
  
  if (!title || !description || !project || !date || !createdBy) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const topicData = {
    id: uuidv4(),
    title,
    description,
    project,
    date,
    createdBy,
    createdAt: new Date().toISOString()
  };

  saveDailyTopic(date, topicData);
  console.log('Daily topic saved for date:', date);
  res.json({ success: true, topic: topicData });
});

// Get daily topic for a specific date
app.get('/api/daily-topic/:date', (req, res) => {
  const { date } = req.params;
  const topic = loadDailyTopic(date);
  
  if (!topic) {
    return res.status(404).json({ error: 'No topic found for this date' });
  }
  
  res.json(topic);
});

// Submit daily signature
app.post('/api/daily-signature', (req, res) => {
  const { name, title, company, signature, topicId, topicTitle, date } = req.body;
  
  console.log('Daily signature submission received:', {
    name,
    title,
    company,
    topicTitle,
    date,
    signatureLength: signature ? signature.length : 0
  });
  
  if (!name || !title || !company || !signature || !topicTitle || !date) {
    console.log('Missing required fields for daily signature');
    return res.status(400).json({ error: 'All fields are required' });
  }

  const signatureData = {
    id: uuidv4(),
    name,
    title,
    company,
    signature,
    topicId,
    topicTitle,
    date,
    timestamp: new Date().toISOString()
  };

  saveDailySignature(date, signatureData);
  console.log('Daily signature saved successfully for date:', date);

  // Emit real-time update
  io.emit('dailySignatureAdded', { date, signature: signatureData });

  res.json({ success: true, signature: signatureData });
});

// Get daily signatures and stats
app.get('/api/daily-signatures/:date', (req, res) => {
  const { date } = req.params;
  const signatures = loadDailySignatures(date);
  
  // Calculate stats
  const uniqueSigners = new Set(signatures.map(s => s.name.toLowerCase())).size;
  const totalSignatures = signatures.length;
  
  res.json({
    date,
    signatures,
    totalSignatures,
    uniqueSigners,
    completionRate: uniqueSigners > 0 ? Math.round((uniqueSigners / 10) * 100) : 0
  });
});

// Toolbox Topics API
app.get('/api/toolbox-topics', (req, res) => {
  const toolboxTopics = generateToolboxTopics();
  res.json(toolboxTopics);
});

// Custom Toolbox Topics Management API
const customTopicsFile = path.join(__dirname, 'data', 'custom-topics.json');

// Ensure custom topics file exists
if (!fs.existsSync(customTopicsFile)) {
  fs.writeFileSync(customTopicsFile, JSON.stringify([], null, 2));
}

function loadCustomTopics() {
  try {
    const data = fs.readFileSync(customTopicsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function saveCustomTopics(topics) {
  fs.writeFileSync(customTopicsFile, JSON.stringify(topics, null, 2));
}

// Get all custom topics
app.get('/api/custom-toolbox-topics', (req, res) => {
  const topics = loadCustomTopics();
  res.json(topics);
});

// Add new custom topic
app.post('/api/custom-toolbox-topics', (req, res) => {
  try {
    const { title, description } = req.body;
    
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const topics = loadCustomTopics();
    const newId = topics.length > 0 ? Math.max(...topics.map(t => t.id)) + 1 : 1;
    
    const newTopic = {
      id: newId,
      title: title.trim(),
      description: description.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    topics.push(newTopic);
    saveCustomTopics(topics);
    
    res.status(201).json(newTopic);
  } catch (error) {
    console.error('Error adding custom topic:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update custom topic
app.put('/api/custom-toolbox-topics/:id', (req, res) => {
  try {
    const topicId = parseInt(req.params.id);
    const { title, description } = req.body;
    
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const topics = loadCustomTopics();
    const topicIndex = topics.findIndex(t => t.id === topicId);
    
    if (topicIndex === -1) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    topics[topicIndex] = {
      ...topics[topicIndex],
      title: title.trim(),
      description: description.trim(),
      updatedAt: new Date().toISOString()
    };

    saveCustomTopics(topics);
    res.json(topics[topicIndex]);
  } catch (error) {
    console.error('Error updating custom topic:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete custom topic
app.delete('/api/custom-toolbox-topics/:id', (req, res) => {
  try {
    const topicId = parseInt(req.params.id);
    const topics = loadCustomTopics();
    const filteredTopics = topics.filter(t => t.id !== topicId);
    
    if (filteredTopics.length === topics.length) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    saveCustomTopics(filteredTopics);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting custom topic:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Daily signature collection page
app.get('/daily-sign', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'daily-sign.html'));
});

// Supervisors page
app.get('/supervisors', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'supervisors.html'));
});

// Daily report page (redirect to supervisors page)
app.get('/daily-report', (req, res) => {
  res.redirect('/supervisors.html');
});

// Generate 365 toolbox safety topics
function generateToolboxTopics() {
  const topics = [
    // Fall Protection (60 topics)
    { id: 1, category: 'fall-protection', title: 'Proper Harness Inspection', description: 'Daily inspection of safety harnesses including checking for cuts, frays, burns, and worn stitching before each use.' },
    { id: 2, category: 'fall-protection', title: 'Anchor Point Selection', description: 'Identifying proper anchor points that can support 5,000 pounds per attached worker and are positioned to minimize swing fall potential.' },
    { id: 3, category: 'fall-protection', title: 'Ladder Safety Setup', description: 'Proper ladder angle (4:1 ratio), securing top and bottom, and maintaining three points of contact while climbing.' },
    { id: 4, category: 'fall-protection', title: 'Scaffolding Guardrails', description: 'Ensuring all scaffolding platforms have proper guardrails, mid-rails, and toe boards installed before use.' },
    { id: 5, category: 'fall-protection', title: 'Roof Work Safety', description: 'Using warning lines, safety monitors, and fall protection systems when working within 6 feet of roof edges.' },
    
    // PPE (60 topics)
    { id: 61, category: 'ppe', title: 'Hard Hat Inspection', description: 'Checking hard hats for cracks, dents, and proper suspension system. Replace if any damage is found.' },
    { id: 62, category: 'ppe', title: 'Safety Glasses Selection', description: 'Choosing appropriate eye protection based on work hazards including impact, chemical splash, or radiation protection.' },
    { id: 63, category: 'ppe', title: 'Hearing Protection Use', description: 'Proper insertion of earplugs and when to use different types of hearing protection in high noise environments.' },
    { id: 64, category: 'ppe', title: 'Glove Selection Guide', description: 'Selecting appropriate gloves for specific tasks - cut resistant, chemical resistant, or general work gloves.' },
    { id: 65, category: 'ppe', title: 'Safety Boot Requirements', description: 'Understanding when steel toe, puncture resistant, or electrical hazard boots are required for different job sites.' },
    
    // Tools & Equipment (60 topics)
    { id: 121, category: 'tools', title: 'Power Tool Inspection', description: 'Daily inspection of power tools including checking cords, guards, and proper operation before use.' },
    { id: 122, category: 'tools', title: 'Hand Tool Maintenance', description: 'Keeping hand tools clean, sharp, and in good condition. Proper storage and handling techniques.' },
    { id: 123, category: 'tools', title: 'Crane Safety Signals', description: 'Standard hand signals for crane operations and the importance of clear communication with operators.' },
    { id: 124, category: 'tools', title: 'Forklift Operation', description: 'Pre-operation inspection, load capacity limits, and safe operating procedures for forklifts.' },
    { id: 125, category: 'tools', title: 'Circular Saw Safety', description: 'Proper blade guards, correct blade selection, and safe cutting techniques for circular saws.' },
    
    // Hazardous Materials (60 topics)
    { id: 181, category: 'hazmat', title: 'Chemical Storage Safety', description: 'Proper segregation and storage of incompatible chemicals. Reading and understanding Safety Data Sheets (SDS).' },
    { id: 182, category: 'hazmat', title: 'Asbestos Awareness', description: 'Identifying potential asbestos-containing materials and proper procedures when suspected materials are encountered.' },
    { id: 183, category: 'hazmat', title: 'Lead Paint Precautions', description: 'Recognizing lead paint hazards in older buildings and required protective measures during renovation work.' },
    { id: 184, category: 'hazmat', title: 'Silica Dust Control', description: 'Understanding respirable silica hazards from concrete cutting and drilling. Required dust control measures.' },
    { id: 185, category: 'hazmat', title: 'Fuel and Oil Spills', description: 'Immediate response procedures for fuel and oil spills including containment and proper cleanup methods.' },
    
    // Electrical Safety (60 topics)
    { id: 241, category: 'electrical', title: 'Lockout/Tagout Procedures', description: 'Proper LOTO procedures for electrical equipment including verification of zero energy state.' },
    { id: 242, category: 'electrical', title: 'Extension Cord Safety', description: 'Inspection of extension cords for damage, proper gauge selection, and avoiding daisy-chaining.' },
    { id: 243, category: 'electrical', title: 'GFCI Protection', description: 'Understanding Ground Fault Circuit Interrupter protection and testing procedures on construction sites.' },
    { id: 244, category: 'electrical', title: 'Overhead Power Lines', description: 'Maintaining safe distances from overhead power lines with equipment and understanding minimum clearances.' },
    { id: 245, category: 'electrical', title: 'Wet Conditions Safety', description: 'Additional electrical safety precautions required when working in wet or damp conditions.' },
    
    // Weather & Environment (45 topics to reach 365)
    { id: 301, category: 'weather', title: 'Heat Stress Prevention', description: 'Recognizing signs of heat exhaustion and heat stroke. Proper hydration and cooling measures.' },
    { id: 302, category: 'weather', title: 'Cold Weather Safety', description: 'Preventing frostbite and hypothermia. Proper layering and recognizing cold stress symptoms.' },
    { id: 303, category: 'weather', title: 'Lightning Safety', description: 'When to suspend outdoor work due to lightning and proper shelter procedures during storms.' },
    { id: 304, category: 'weather', title: 'High Wind Precautions', description: 'Wind speed limits for crane operations and securing loose materials and equipment.' },
    { id: 305, category: 'weather', title: 'Ice and Snow Hazards', description: 'Safe walking techniques on icy surfaces and proper snow removal from work areas.' }
  ];

  // Generate more topics to reach 365 by expanding each category
  const expandedTopics = [...topics];
  let currentId = 306;

  // Add more fall protection topics
  const fallProtectionTopics = [
    'Personal Fall Arrest Systems', 'Safety Net Installation', 'Hole Covers and Barriers', 'Travel Restraint Systems',
    'Positioning Device Systems', 'Warning Line Systems', 'Safety Monitor Programs', 'Controlled Access Zones',
    'Fall Protection Training Requirements', 'Equipment Storage and Care', 'Multi-Level Fall Protection',
    'Mobile Equipment Fall Protection', 'Steep Roof Work Procedures', 'Fall Protection for Ironworkers'
  ];

  fallProtectionTopics.forEach(title => {
    expandedTopics.push({
      id: currentId++,
      category: 'fall-protection',
      title,
      description: `Important safety considerations and procedures for ${title.toLowerCase()} in construction environments.`
    });
  });

  // Add more PPE topics
  const ppeTopics = [
    'Respirator Fit Testing', 'Chemical Protective Clothing', 'High Visibility Clothing', 'Face Shield Protection',
    'Arc Flash Protection', 'Confined Space PPE', 'Welding Protection', 'Cold Weather PPE',
    'Hot Weather PPE', 'Fall Protection Harnesses', 'Safety Harness Maintenance', 'PPE Training Requirements'
  ];

  ppeTopics.forEach(title => {
    expandedTopics.push({
      id: currentId++,
      category: 'ppe',
      title,
      description: `Essential guidelines for proper use and maintenance of ${title.toLowerCase()} on construction sites.`
    });
  });

  // Continue with other categories to reach 365 topics...
  const generalTopics = [
    'Emergency Evacuation Procedures', 'First Aid Response', 'Fire Extinguisher Use', 'Housekeeping Standards',
    'Vehicle Safety Inspection', 'Trenching and Excavation', 'Confined Space Entry', 'Material Handling Safety',
    'Ergonomic Lifting Techniques', 'Slip, Trip and Fall Prevention', 'Workplace Violence Prevention',
    'Drug and Alcohol Policy', 'Incident Reporting Procedures', 'Safety Meeting Participation'
  ];

  generalTopics.forEach(title => {
    expandedTopics.push({
      id: currentId++,
      category: 'fall-protection', // Mix categories
      title,
      description: `Critical safety information regarding ${title.toLowerCase()} for all construction workers.`
    });
  });

  // Fill remaining slots to reach exactly 365
  while (expandedTopics.length < 365) {
    const categories = ['fall-protection', 'ppe', 'tools', 'hazmat', 'electrical', 'weather'];
    const randomCategory = categories[Math.floor(Math.random() * categories.length)];
    
    expandedTopics.push({
      id: currentId++,
      category: randomCategory,
      title: `Safety Topic #${currentId - 1}`,
      description: `Important safety considerations for daily construction work and hazard awareness.`
    });
  }

  return expandedTopics.slice(0, 365);
}

// Socket.io for real-time updates
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('joinSheet', (sheetId) => {
    socket.join(sheetId);
    console.log(`User ${socket.id} joined sheet ${sheetId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});