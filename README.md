# Daily Safety System - Thalle Construction Company

A comprehensive digital safety documentation system for construction sites, enabling daily safety topic distribution and signature collection.

## Overview

This system replaces paper-based safety documentation with a digital solution that:
- Allows safety managers to set daily safety topics
- Generates QR codes for easy employee access
- Collects digital signatures on mobile devices
- Provides calendar-based report viewing and printing
- Maintains comprehensive signature records

## Features

### 🏠 **Landing Page (index.html)**
- Professional Thalle Construction branding
- Navigation to all system components
- Clean, mobile-friendly interface

### 👤 **Admin Dashboard (admin.html)**
- **Ronald Becker** - Safety Manager interface
- Set daily safety topics with descriptions and project details
- Generate QR codes for employee access
- Calendar-based report viewing for any date
- Print professional safety reports
- Manage custom toolbox topics library

### 📋 **Supervisors View (supervisors.html)**
- Interface for 10 foremen and superintendents
- View current day's safety topic
- Access signature reports with inline data display
- Print-friendly formatting

### ✍️ **Employee Signature Page (daily-sign.html)**
- Mobile-optimized signature collection
- HTML5 Canvas for signature capture
- Topic acknowledgment and employee details
- Real-time submission to central database

### 📚 **Toolbox Topics Library (toolbox-topics.html)**
- Manage custom safety topics database
- Random topic selection for daily use
- Add, edit, and organize safety topics
- Direct integration with daily topic setting

## Technology Stack

- **Backend**: Node.js with Express.js
- **Real-time Communication**: Socket.io
- **Frontend**: HTML5, CSS3, JavaScript
- **Signature Capture**: HTML5 Canvas
- **QR Code Generation**: QRCode.js library
- **Data Storage**: JSON file system
- **Styling**: Custom CSS with construction industry branding

## Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/daily-safety-system.git
   cd daily-safety-system
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Access the application:**
   - Open your browser to `http://localhost:3000`

## Usage Workflow

### Daily Safety Topic Setup
1. **Safety Manager (Ronald Becker)**:
   - Access admin dashboard
   - Set daily safety topic with description and project details
   - Generate QR code for field distribution
   - Print and post QR code in common areas

### Topic Distribution
2. **Foremen/Superintendents**:
   - Access supervisors view to read daily topic
   - Understand and prepare to communicate topic to teams

### Signature Collection
3. **Field Employees**:
   - Scan QR code or visit link
   - Read safety topic
   - Provide name, title, and company
   - Sign on digital canvas
   - Submit signature

### Report Management
4. **Report Viewing**:
   - Use calendar interface to view any day's report
   - See topic details and signature summary
   - Print professional reports for documentation
   - Track completion rates and compliance

## File Structure

```
daily-safety-system/
├── server.js                 # Main server application
├── package.json              # Project dependencies
├── public/                   # Frontend files
│   ├── index.html           # Landing page
│   ├── admin.html           # Safety manager dashboard
│   ├── supervisors.html     # Foremen/superintendents view
│   ├── daily-sign.html      # Employee signature page
│   ├── toolbox-topics.html  # Topics library management
│   └── styles.css           # Shared styling
├── data/                    # Data storage (not in repo)
│   ├── daily-topics/       # Daily safety topics
│   ├── daily-signatures/   # Collected signatures
│   └── custom-topics.json  # Toolbox topics library
└── README.md               # This file
```

## API Endpoints

### Topics
- `POST /api/daily-topic` - Set daily safety topic
- `GET /api/daily-topic/:date` - Get topic for specific date

### Signatures
- `POST /api/daily-signatures` - Submit employee signature
- `GET /api/daily-signatures/:date` - Get signatures for specific date

### Toolbox Topics
- `GET /api/custom-topics` - Get all custom topics
- `POST /api/custom-topics` - Add new topic
- `DELETE /api/custom-topics/:id` - Delete topic
- `POST /api/random-topic` - Get random topic for daily use

## Data Storage

The system uses JSON file storage for:
- **Daily Topics**: Safety topics with descriptions and metadata
- **Signatures**: Employee acknowledgments with digital signatures
- **Custom Topics**: Library of reusable safety topics

## Security Considerations

- Data files are excluded from repository (`.gitignore`)
- No sensitive information stored in code
- Digital signatures stored as base64 encoded images
- Local file system storage for data persistence

## Browser Compatibility

- Modern browsers with HTML5 Canvas support
- Mobile-optimized for field use on tablets/smartphones
- Responsive design for various screen sizes

## Customization

The system is designed for **Thalle Construction Company** but can be customized:
- Update branding in `styles.css`
- Modify company name and logo references
- Adjust project field requirements
- Customize signature capture requirements

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is proprietary software for Thalle Construction Company.

## Support

For technical support or feature requests, contact the development team.

---

**Thalle Construction Company** - "A Tully Group Company"  
Digital Safety Documentation System v1.0