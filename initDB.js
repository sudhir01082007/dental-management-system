const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initDB() {
    // Connect without database to create it if it doesn't exist
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        // Allow multiple statements to execute schema.sql
        multipleStatements: true
    });

    try {
        console.log("Reading schema.sql...");
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, { encoding: 'utf-8' });
        
        console.log("Executing schema...");
        await connection.query(schema);

        // Check if admin user exists
        connection.changeUser({ database: process.env.DB_NAME });
        const [users] = await connection.query('SELECT * FROM users WHERE username = ?', ['admin']);
        
        if (users.length === 0) {
            console.log("No admin user found. Creating default 'admin' with password 'admin123'...");
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await connection.query('INSERT INTO users (username, password) VALUES (?, ?)', ['admin', hashedPassword]);
            console.log("Default admin created successfully.");
        } else {
            console.log("Admin user already exists.");
        }
        
    } catch (error) {
        console.error("Database initialization failed:", error);
        throw error;
    } finally {
        await connection.end();
    }
}

module.exports = initDB;
