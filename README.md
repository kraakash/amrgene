# AMR Genes Database UI

A simple Node.js web interface for managing AMR (Antimicrobial Resistance) genes database.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Update database configuration in `server.js`:
```javascript
const db = mysql.createConnection({
    host: 'localhost',
    user: 'your_username',
    password: 'your_password',
    database: 'your_database_name'
});
```

3. Start the server:
```bash
npm start
```

4. Open browser and go to: `http://localhost:3000`

## Features

- Add new AMR gene records
- View all gene records in a table
- Delete existing records
- Responsive design

## Database Schema

The application expects an `AMR_Genes` table with the provided schema.