const express = require('express');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
const db = require('../db');

const router = express.Router();

// Middleware to verify JWT
function authenticate(req, res, next) {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
}

router.use(authenticate);

// Add Patient
router.post('/', async (req, res) => {
    const { name, age, gender, diagnosis, visit_date, payment_amount, appointment_date } = req.body;
    try {
        const valAppointment = appointment_date ? appointment_date : null;
        await db.query(
            'INSERT INTO patients (name, age, gender, diagnosis, visit_date, payment_amount, appointment_date) VALUES (?, ?, ?, ?, ?, ?, ?)', 
            [name, age, gender, diagnosis, visit_date, payment_amount, valAppointment]
        );
        res.status(201).json({ message: 'Patient added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error adding patient' });
    }
});

// List Patients
router.get('/', async (req, res) => {
    try {
        const { date } = req.query;
        let query = 'SELECT * FROM patients ORDER BY id DESC';
        let params = [];
        if (date) {
            query = 'SELECT * FROM patients WHERE visit_date = ? ORDER BY id DESC';
            params = [date];
        }
        const [patients] = await db.query(query, params);
        res.json(patients);
    } catch (err) {
        res.status(500).json({ error: 'Error fetching patients' });
    }
});

// List Appointments
router.get('/appointments', async (req, res) => {
    try {
        const { date } = req.query;
        let query = 'SELECT * FROM patients WHERE appointment_date IS NOT NULL ORDER BY appointment_date ASC';
        let params = [];
        if (date) {
            query = 'SELECT * FROM patients WHERE appointment_date = ? ORDER BY appointment_date ASC';
            params = [date];
        }
        const [appointments] = await db.query(query, params);
        res.json(appointments);
    } catch (err) {
        res.status(500).json({ error: 'Error fetching appointments' });
    }
});

// Dashboard Summary
router.get('/dashboard-summary', async (req, res) => {
    try {
        const [[totalRes]] = await db.query('SELECT COUNT(*) as cnt, SUM(payment_amount) as totalIncome FROM patients');
        const [[monthlyRes]] = await db.query(`SELECT COUNT(*) as cnt, SUM(payment_amount) as totalIncome FROM patients WHERE MONTH(visit_date) = MONTH(CURRENT_DATE()) AND YEAR(visit_date) = YEAR(CURRENT_DATE())`);
        const [[todayApptRes]] = await db.query('SELECT COUNT(*) as cnt FROM patients WHERE appointment_date = CURRENT_DATE()');
        
        const [recent] = await db.query('SELECT name, diagnosis, visit_date FROM patients ORDER BY id DESC LIMIT 5');

        res.json({
            totalPatients: totalRes.cnt || 0,
            totalIncome: totalRes.totalIncome || 0,
            monthlyPatients: monthlyRes.cnt || 0,
            monthlyIncome: monthlyRes.totalIncome || 0,
            todayAppointments: todayApptRes.cnt || 0,
            recentPatients: recent
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error fetching summary' });
    }
});

// Export PDF and Reset
router.get('/export-reset', async (req, res) => {
    try {
        const [patients] = await db.query('SELECT * FROM patients ORDER BY id ASC');
        
        const doc = new PDFDocument({ margin: 30, size: 'A4' });
        
        res.setHeader('Content-disposition', 'attachment; filename="patients_export.pdf"');
        res.setHeader('Content-type', 'application/pdf');
        
        doc.pipe(res);
        doc.fontSize(20).text('Dental Clinic - Patient Records Export', { align: 'center' });
        doc.moveDown();
        
        patients.forEach(p => {
            // Very simple export format
            doc.fontSize(10).text(`ID: ${p.id} | Name: ${p.name} | Age/Sex: ${p.age}/${p.gender} | Date: ${new Date(p.visit_date).toLocaleDateString()} | Dx: ${p.diagnosis} | Paid: $${p.payment_amount}`);
            doc.moveDown(0.5);
        });
        
        doc.end();
        
        // Finally truncate the table
        await db.query('TRUNCATE TABLE patients');
        
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error during export/reset' });
    }
});

module.exports = router;
