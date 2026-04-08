/**
 * AWS 3-Tier Architecture Lab - Application Tier (Node.js / Express)
 * * This API serves as the backend for the Travel Journal application.
 * It connects to the Amazon RDS MySQL database and provides endpoints
 * for the React frontend to consume.
 */

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config(); // Loads environment variables from a .env file

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors()); // Allows the frontend to make requests to this API
app.use(express.json()); // Parses incoming JSON requests

// =======================================================================
// DATABASE CONNECTION POOL
// Connects to the Amazon RDS instance using environment variables.
// Best Practice: NEVER hardcode database credentials in your code!
// =======================================================================
const dbPool = mysql.createPool({
    host: process.env.DB_HOST,           // e.g., your-rds-endpoint.us-east-1.rds.amazonaws.com
    user: process.env.DB_USER,           // e.g., admin
    password: process.env.DB_PASSWORD,   // e.g., YourSecurePassword!
    database: process.env.DB_NAME || 'travel_journal_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// =======================================================================
// ROUTES
// =======================================================================

/**
 * 1. HEALTH CHECK ENDPOINT (Crucial for AWS)
 * The Application Load Balancer (ALB) will constantly ping this endpoint.
 * If it returns 200 OK, the ALB knows the EC2 instance is healthy.
 */
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'Healthy', message: 'EC2 App Tier is running flawlessly.' });
});

/**
 * 2. GET ALL TRIPS FOR A USER
 * Fetches trips and their associated journal entries, formatted for the React UI.
 */
app.get('/api/users/:userId/trips', async (req, res) => {
    const { userId } = req.params;

    try {
        // Step 1: Fetch all trips for this user
        const [trips] = await dbPool.execute(
            'SELECT * FROM trips WHERE user_id = ?', 
            [userId]
        );

        if (trips.length === 0) {
            return res.status(200).json([]);
        }

        // Step 2: Fetch all entries for these trips
        const tripIds = trips.map(t => t.trip_id);
        // Create placeholders for the IN clause (?, ?, ?)
        const placeholders = tripIds.map(() => '?').join(','); 
        
        const [entries] = await dbPool.execute(
            `SELECT * FROM entries WHERE trip_id IN (${placeholders}) ORDER BY entry_date ASC`,
            tripIds
        );

        // Step 3: Format the data to match what the React frontend expects
        const formattedTrips = trips.map(trip => {
            // Find entries belonging to this specific trip
            const tripEntries = entries.filter(e => e.trip_id === trip.trip_id);
            
            return {
                id: trip.trip_id,
                title: trip.title,
                destination: trip.destination_country,
                // Format dates to YYYY-MM-DD
                startDate: trip.start_date.toISOString().split('T')[0],
                endDate: trip.end_date.toISOString().split('T')[0],
                // Fallback cover photo if we don't have one in DB yet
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
        res.status(500).json({ error: 'Failed to retrieve travel data from the Data Tier.' });
    }
});

/**
 * 3. CREATE A NEW TRIP
 */
app.post('/api/trips', async (req, res) => {
    const { user_id, title, destination_country, start_date, end_date } = req.body;

    try {
        const [result] = await dbPool.execute(
            'INSERT INTO trips (user_id, title, destination_country, start_date, end_date) VALUES (?, ?, ?, ?, ?)',
            [user_id, title, destination_country, start_date, end_date]
        );
        
        res.status(201).json({ 
            message: 'Trip created successfully!', 
            tripId: result.insertId 
        });
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to save new trip.' });
    }
});

// =======================================================================
// START THE SERVER
// =======================================================================
app.listen(PORT, () => {
    console.log(`🚀 Travel Journal API is running on port ${PORT}`);
    console.log(`Waiting for Application Load Balancer traffic...`);
});
