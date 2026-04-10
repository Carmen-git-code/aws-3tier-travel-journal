#!/bin/bash
# -------------------------------------------------------------------------
# AWS EC2 User Data Script (Tier 2 - Application Layer)
# Purpose: Installs Node.js, sets up the Travel Journal Express API,
#          and creates a systemd service to keep the API running.
# OS: Amazon Linux 2023 / Amazon Linux 2
# -------------------------------------------------------------------------

# 1. Update system packages
yum update -y

# 2. Install Node.js (Version 18.x)
curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
yum install -y nodejs

# 3. Create the application directory
APP_DIR="/var/www/travel-api"
mkdir -p $APP_DIR
cd $APP_DIR

# 4. Create package.json
cat << 'EOF' > package.json
{
  "name": "travel-journal-api",
  "version": "1.0.0",
  "description": "API for the Travel Journal 3-Tier Architecture",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "mysql2": "^3.9.7"
  }
}
EOF

# 5. Create the server.js file (Injecting the Node.js API code)
cat << 'EOF' > server.js
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

const dbPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'travel_journal_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'Healthy', message: 'EC2 App Tier is running flawlessly.' });
});

app.get('/api/users/:userId/trips', async (req, res) => {
    const { userId } = req.params;
    try {
        const [trips] = await dbPool.execute('SELECT * FROM trips WHERE user_id = ?', [userId]);
        if (trips.length === 0) return res.status(200).json([]);

        const tripIds = trips.map(t => t.trip_id);
        const placeholders = tripIds.map(() => '?').join(',');
        const [entries] = await dbPool.execute(`SELECT * FROM entries WHERE trip_id IN (${placeholders}) ORDER BY entry_date ASC`, tripIds);

        const formattedTrips = trips.map(trip => {
            const tripEntries = entries.filter(e => e.trip_id === trip.trip_id);
            return {
                id: trip.trip_id,
                title: trip.title,
                destination: trip.destination_country,
                startDate: trip.start_date.toISOString().split('T')[0],
                endDate: trip.end_date.toISOString().split('T')[0],
                coverPhoto: "https://images.unsplash.com/photo-1488085061387-422e29b40080?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
                entries: tripEntries.map(entry => ({
                    id: entry.entry_id,
                    location: entry.location_visited,
                    date: entry.entry_date.toISOString().split('T')[0],
                    text: entry.journal_text,
                    photo: entry.s3_photo_url
                }))
            };
        });
        res.status(200).json(formattedTrips);
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to retrieve travel data.' });
    }
});

app.post('/api/trips', async (req, res) => {
    const { user_id, title, destination_country, start_date, end_date } = req.body;
    try {
        const [result] = await dbPool.execute(
            'INSERT INTO trips (user_id, title, destination_country, start_date, end_date) VALUES (?, ?, ?, ?, ?)',
            [user_id, title, destination_country, start_date, end_date]
        );
        res.status(201).json({ message: 'Trip created successfully!', tripId: result.insertId });
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to save new trip.' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Travel Journal API is running on port ${PORT}`);
});
EOF

# 6. Create the environment variables file (.env)
cat << EOF > .env
PORT=8080
DB_HOST=travel-journal-db.cj9e967y9leq.us-west-2.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=This!sAFakePassword2026!
DB_NAME=travel_journal_db
EOF

# 7. Install Node Modules
npm install

# 8. Create a Systemd Service to run the Node App in the background
cat << EOF > /etc/systemd/system/travel-api.service
[Unit]
Description=Travel Journal Node.js API
After=network.target

[Service]
Environment=NODE_PORT=8080
Type=simple
User=root
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/node $APP_DIR/server.js
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# 9. Reload systemd, enable, and start the API service
systemctl daemon-reload
systemctl enable travel-api
systemctl start travel-api
