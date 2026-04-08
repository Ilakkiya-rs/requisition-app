import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { query } from './db.js';
import { hashPassword, comparePassword } from './auth.js';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '24h';
const AUTH_COOKIE_NAME = 'auth_token';
const revokedTokens = new Set();

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    console.error('Missing/weak JWT_SECRET. Set JWT_SECRET (min 32 chars) in server/.env');
    process.exit(1);
}

console.log('Server starting with:');
console.log(`  PORT: ${PORT}`);
console.log(`  JWT_EXPIRY: ${JWT_EXPIRY}`);
console.log(`  Database: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'requisition'}`);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

app.use(cookieParser());
app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    } else if (!origin && process.env.NODE_ENV !== 'production') {
        res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json());

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req, res) => {
        const ip = req.ip || req.connection?.remoteAddress || 'unknown';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        return email ? `email:${email}` : `ip:${ip}`;
    }
});

const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false
});

const healthLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false
});

// --- Health Check ---
app.get('/api/health', healthLimiter, async (req, res) => {
    try {
        const result = await query('SELECT NOW()');
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            database: 'connected',
            dbTime: result.rows[0].now
        });
    } catch (err) {
        res.status(503).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            database: 'disconnected',
            error: safeError(err)
        });
    }
});

app.use('/api', apiLimiter);

// Auth Middleware: Verify JWT from cookie or Authorization header; enforce revocation
const verifyToken = (req, res, next) => {
    let token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
    }
    if (!token) {
        return res.status(401).json({ error: 'Missing or invalid authorization' });
    }
    if (revokedTokens.has(token)) {
        return res.status(401).json({ error: 'Token revoked', code: 'TOKEN_EXPIRED' });
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
        }
        return res.status(401).json({ error: 'Invalid token' });
    }
};

// Optional auth: set req.user if valid token present, else leave undefined (no 401)
const optionalAuth = (req, res, next) => {
    let token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
    }
    if (!token || revokedTokens.has(token)) return next();
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
    } catch (_) {}
    next();
};

const setAuthCookie = (res, token) => {
    const isProd = process.env.NODE_ENV === 'production';
    const maxAge = 24 * 60 * 60 * 1000;
    res.cookie(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge
    });
};

const clearAuthCookie = (res) => {
    res.clearCookie(AUTH_COOKIE_NAME, { httpOnly: true, sameSite: 'lax' });
};

const requireAdmin = (req, res, next) => {
    const role = req.user?.role;
    if (role && String(role).toUpperCase() === 'ADMIN') return next();
    return res.status(403).json({ error: 'Admin access required.' });
};

const parsePositiveInt = (value, paramName, max = 10 ** 9) => {
    const n = parseInt(value, 10);
    if (Number.isNaN(n) || n < 1) return null;
    if (n > max) return null;
    return n;
};

const safeError = (err) => (process.env.NODE_ENV === 'development' ? err.message : 'An error occurred.');

const parseValidDate = (value) => {
    if (value == null) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

const MAX = { name: 200, email: 254, venue: 500, conceptNote: 5000, rejection_reason: 1000, subject: 200, description: 5000 };

async function getFirstAdminId() {
    const adminResult = await query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    return adminResult.rows.length > 0 ? adminResult.rows[0].id : null;
}

async function createNotification({ userId, title, message, type = 'info', relatedId = null, relatedType = null }) {
    if (!userId) return;
    await query(
        'INSERT INTO notifications (user_id, title, message, type, related_id, related_type) VALUES ($1, $2, $3, $4, $5, $6)',
        [userId, title, message, type, relatedId, relatedType]
    );
}

const buildStartDateTime = (date, time) => {
    if (!date || !time) return null;
    const datePart = date instanceof Date ? date.toISOString().split('T')[0] : date;
    const combined = `${datePart}T${time}`;
    const parsed = new Date(combined);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// Normalize role from DB (team/admin) to uppercase for frontend
function toApiRole(role) {
    if (!role) return 'TEAM';
    const r = String(role).toLowerCase();
    return r === 'admin' ? 'ADMIN' : 'TEAM';
}

const INTERNAL_EXTERNAL_LIST = {
    INTERNAL: [
        'Vehicle Parking',
        'Lift assistance',
        'Bouquet',
        'Shawl/Angavastram',
        'Momentos',
        'Water bottles',
        'Stationery',
        'Snacks (am)',
        'Snacks (pm)',
        'Lunch',
        'Gift Items',
    ],
    EXTERNAL: [
        'Vehicle Parking',
        'Bouquet',
        'Shawl/Angavastram',
        'Momentos',
        'Water bottles',
        'Stationery',
        'Man power',
    ],
};

const formatListText = (items) => (Array.isArray(items) && items.length ? items.join(', ') : 'N/A');

const generateRequisitionPdfBuffer = async ({ event, stepData, status, rejectionReason = null }) => {
    const eventType = stepData?.eventType ? String(stepData.eventType).toUpperCase() : '';
    const submission = stepData?.submissionDetails || {};

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));

    const done = new Promise((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
    });

    doc.fontSize(18).text('Event Logistics Requisition', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(12).text(`Status: ${status}${rejectionReason ? ` (Reason: ${rejectionReason})` : ''}`);
    doc.moveDown(1);

    // --- Page 1: Event Overview ---
    doc.fontSize(14).text('1) Event Overview');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Event Name: ${event?.name || 'N/A'}`);
    doc.text(`Event Type: ${eventType || 'N/A'}`);
    doc.text(`Date: ${event?.date ? String(event.date) : 'N/A'}`);
    doc.text(`Start Time: ${event?.start_time || 'N/A'}`);
    doc.text(`End Time: ${event?.end_time || 'N/A'}`);
    doc.text(`Venue(s): ${
        Array.isArray(event?.venues) ? event.venues.join(', ') : event?.venue || 'N/A'
    }`);
    if (event?.food_court_venue) doc.text(`Food Court Venue: ${event.food_court_venue}`);
    doc.moveDown(0.8);
    doc.fontSize(11).text(`Internal/External checklist:`);
    doc.text(`- ${eventType === 'INTERNAL' ? formatListText(INTERNAL_EXTERNAL_LIST.INTERNAL) : formatListText(INTERNAL_EXTERNAL_LIST.EXTERNAL)}`);

    doc.addPage();

    // --- Page 2: Stage Setup ---
    doc.fontSize(14).text('2) Stage Setup & Furniture');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Registration Tables: ${stepData?.registrationTables ?? 0}`);
    doc.text(`Podiums: ${stepData?.podiums ?? 0}`);
    doc.text(`Chairs: ${stepData?.extraChairs ?? 0}`);
    doc.text(`Directional Signage: ${stepData?.directionalSignage ? 'Yes' : 'No'}`);
    doc.text(`Backdrop: ${stepData?.backdropStandee ? 'Yes' : 'No'}`);
    doc.moveDown(0.5);
    doc.text(`Stage Setup Notes:`);
    doc.text(stepData?.stageSetupDescription ? String(stepData.stageSetupDescription) : 'N/A');
    doc.addPage();

    // --- Page 3: AV ---
    doc.fontSize(14).text('3) AV & IT');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Cordless Mics: ${stepData?.cordlessMics ?? 0}`);
    doc.text(`Lapel Mics: ${stepData?.lapelMics ?? 0}`);
    doc.text(`Podium Mic: ${stepData?.podiumMic ? 'Yes' : 'No'}`);
    doc.text(`Projector & Screen: ${stepData?.projectorScreen ? 'Yes' : 'No'}`);
    doc.text(`AV Description: ${stepData?.avDescription ? String(stepData.avDescription) : 'N/A'}`);
    doc.addPage();

    // --- Page 4: Food & Beverage ---
    doc.fontSize(14).text('4) Food & Beverage (Catering Details)');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Food Court Venue: ${stepData?.foodCourtVenue || 'N/A'}`);
    doc.text(`Water Bottle Count: ${stepData?.waterBottleCount ?? 0}`);
    doc.text(`Catering Description: ${stepData?.cateringDescription ? String(stepData.cateringDescription) : 'N/A'}`);
    if (stepData?.mealTypes) {
        doc.moveDown(0.5);
        doc.text(`Meal Types: HighTea=${stepData.mealTypes.highTea ? 'Yes' : 'No'}, Lunch=${stepData.mealTypes.lunch ? 'Yes' : 'No'}, Breakfast=${stepData.mealTypes.breakfast ? 'Yes' : 'No'}, ContinuousTea=${stepData.mealTypes.continuouslyTea ? 'Yes' : 'No'}`);
        doc.text(`Veg Count: ${stepData?.vegCount ?? 0} | Non-Veg Count: ${stepData?.nonVegCount ?? 0}`);
    }
    doc.addPage();

    // --- Page 5: Manpower & Hospitality ---
    doc.fontSize(14).text('5) Manpower & Hospitality');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Vehicle Parking: ${stepData?.vehicleParking ? 'Yes' : 'No'}`);
    if (eventType === 'INTERNAL') {
        doc.text(`Lift assistance: ${stepData?.liftAssistance ? 'Yes' : 'No'}`);
    }
    doc.moveDown(0.3);
    if (eventType === 'INTERNAL') {
        doc.fontSize(11).text(`Tea Needed: ${stepData?.teaNeeded ? 'Yes' : 'No'}`);
        doc.text(`Coffee Needed: ${stepData?.coffeeNeeded ? 'Yes' : 'No'}`);
    } else {
        doc.fontSize(11).text(`Total People Count: ${stepData?.totalPeopleCount ?? 0}`);
        doc.text(`Coordinator Required: ${stepData?.coordinatorRequired ? 'Yes' : 'No'}`);
        doc.text(`Photographer Required: ${stepData?.photographerRequired ? 'Yes' : 'No'}`);
        doc.text(`Videographer Required: ${stepData?.videographerRequired ? 'Yes' : 'No'}`);
    }

    doc.moveDown(0.5);
    doc.text(`Hospitality Options: Shawl=${stepData?.shawl ? 'Yes' : 'No'}, Memento=${stepData?.memento ? 'Yes' : 'No'}, WelcomeKit=${stepData?.welcomeKit ? 'Yes' : 'No'}`);

    doc.addPage();

    // --- Page 6: Submission details ---
    doc.fontSize(14).text('6) Submitter Details');
    doc.moveDown(0.3);
    doc.fontSize(11).text(`Name: ${submission?.name || 'N/A'}`);
    doc.text(`Email: ${submission?.email || 'N/A'}`);
    doc.text(`Mobile: ${submission?.mobile || 'N/A'}`);
    doc.text(`Department: ${submission?.department || 'N/A'}`);

    doc.end();
    return done;
};

const sendEmailWithAttachment = async ({ to, subject, text, pdfBuffer, filename }) => {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? Number.parseInt(process.env.SMTP_PORT, 10) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || smtpUser;

    // If not configured, silently skip (still returns ok).
    if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !smtpFrom) {
        console.log('SMTP not configured; skipping requisition email.');
        return;
    }

    const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
        from: smtpFrom,
        to,
        subject,
        text,
        attachments: pdfBuffer
            ? [
                {
                    filename: filename || 'Requisition.pdf',
                    content: pdfBuffer,
                },
            ]
            : [],
    });
};

// --- Authentication Routes (JWT only; users from database with hashed passwords) ---
app.post('/api/auth/login', authLimiter, async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    const emailStr = String(email).trim();
    if (emailStr.length > MAX.email) return res.status(400).json({ error: 'Email too long' });

    try {
        const result = await query('SELECT id, name, email, password, role FROM users WHERE email = $1', [emailStr]);
        if (result.rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const row = result.rows[0];
        const stored = row.password;
        const looksLikeBcrypt = typeof stored === 'string' && stored.startsWith('$2');
        if (!looksLikeBcrypt) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        const valid = await comparePassword(password, stored);
        if (!valid) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const role = toApiRole(row.role);
        const token = jwt.sign(
            { id: row.id, email: row.email, role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRY }
        );
        setAuthCookie(res, token);
        res.json({
            success: true,
            user: {
                id: row.id,
                name: row.name,
                email: row.email,
                role
            },
            expiresIn: JWT_EXPIRY
        });
    } catch (err) {
        console.error('Login error:', err.message, err.stack);
        res.status(500).json({ error: 'Login failed.' });
    }
});

app.post('/api/auth/register', authLimiter, async (req, res) => {
    const { name, email, password } = req.body;
    const teamName = name || req.body.teamName;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    const emailStr = String(email).trim();
    if (emailStr.length > MAX.email) return res.status(400).json({ error: 'Email too long' });
    const passwordStr = String(password);
    const passwordTooShort = passwordStr.length < 10;
    const missingUpper = !/[A-Z]/.test(passwordStr);
    const missingLower = !/[a-z]/.test(passwordStr);
    const missingDigit = !/[0-9]/.test(passwordStr);
    const missingSymbol = !/[^A-Za-z0-9]/.test(passwordStr);
    if (passwordTooShort || missingUpper || missingLower || missingDigit || missingSymbol) {
        return res.status(400).json({
            error: 'Password must be at least 10 characters and include upper, lower, number, and symbol characters.'
        });
    }
    const displayName = (teamName && String(teamName).trim()) ? String(teamName).trim().slice(0, MAX.name) : emailStr.split('@')[0].slice(0, MAX.name);

    try {
        const existing = await query('SELECT id FROM users WHERE email = $1', [emailStr]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const hashed = await hashPassword(password);
        const result = await query(
            'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
            [displayName, emailStr, hashed, 'team']
        );
        const row = result.rows[0];
        const role = toApiRole(row.role);

        const token = jwt.sign(
            { id: row.id, email: row.email, role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRY }
        );
        setAuthCookie(res, token);
        res.status(201).json({
            success: true,
            user: {
                id: row.id,
                name: row.name,
                email: row.email,
                role
            },
            expiresIn: JWT_EXPIRY
        });
    } catch (err) {
        console.error('Register error:', err.message, err.stack);
        res.status(500).json({ error: 'Registration failed.' });
    }
});

// Current user (cookie or Bearer); 200 + { user } or { user: null } when not logged in
app.get('/api/auth/me', optionalAuth, async (req, res) => {
    if (!req.user) return res.json({ user: null });
    try {
        const result = await query(
            'SELECT id, name, email, role FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) return res.json({ user: null });
        const row = result.rows[0];
        res.json({
            user: {
                id: row.id,
                name: row.name,
                email: row.email,
                role: toApiRole(row.role)
            }
        });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.post('/api/auth/logout', (req, res) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME] || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.substring(7) : null);
    if (token) revokedTokens.add(token);
    clearAuthCookie(res);
    res.json({ success: true, message: 'Logged out successfully' });
});

// --- Event Routes ---
app.post('/api/events', verifyToken, async (req, res) => {
    const {
        name,
        date,
        startTime,
        endTime,
        venue,
        venues,
        foodCourtVenue,
        conceptNote,
        brandingReqs,
        designFiles,
        autoOpen
    } = req.body;

    const venueList = Array.isArray(venues) ? venues.filter(Boolean) : [];
    const venueDisplay = venue || (venueList.length > 0 ? venueList.join(', ') : null);
    const startDateTime = buildStartDateTime(date, startTime);
    const shouldAutoOpen = autoOpen !== false;
    const isOpen = shouldAutoOpen && startDateTime ? new Date() >= startDateTime : false;
    const openedAt = isOpen ? new Date() : null;

    if (!venueDisplay) {
        return res.status(400).json({ error: 'Venue is required.' });
    }
    const nameSafe = (name != null ? String(name) : '').trim().slice(0, MAX.name);
    const venueSafe = (venueDisplay != null ? String(venueDisplay) : '').slice(0, MAX.venue);
    const conceptSafe = (conceptNote != null ? String(conceptNote) : '').slice(0, MAX.conceptNote);
    const brandingSafe = (brandingReqs != null ? String(brandingReqs) : '').slice(0, MAX.conceptNote);

    try {
        const userId = req.user.id;
        const result = await query(
            `INSERT INTO events
            (name, date, start_time, end_time, venue, venues, food_court_venue, concept_note, branding_reqs, design_files, auto_open, is_open, opened_at, user_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING *`,
            [
                nameSafe,
                date,
                startTime,
                endTime,
                venueSafe,
                JSON.stringify(venueList),
                foodCourtVenue || null,
                conceptSafe,
                brandingSafe,
                JSON.stringify(designFiles || []),
                shouldAutoOpen,
                isOpen,
                openedAt,
                userId
            ]
        );
        
        // Create notification for admin
        try {
            const adminId = await getFirstAdminId();
            await createNotification({
                userId: adminId,
                title: 'New Event Request',
                message: `New event "${name}" has been submitted for approval.`,
                type: 'info',
                relatedId: result.rows[0].id,
                relatedType: 'event'
            });
        } catch {}
        
        const event = result.rows[0];
        // Parse JSON fields
        if (event.venues && typeof event.venues === 'string') {
            event.venues = JSON.parse(event.venues);
        }
        if (event.design_files && typeof event.design_files === 'string') {
            event.design_files = JSON.parse(event.design_files);
        }
        
        res.status(201).json(event);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.get('/api/events', verifyToken, async (req, res) => {
    try {
        const userId = parseInt(req.user.id);
        const userRole = req.user.role || 'TEAM'; // Default to TEAM if role not provided
        
        // Admin users see all events, team users see only their own
        const where = userRole === 'ADMIN' ? '' : 'WHERE e.user_id = $1';
        const params = userRole === 'ADMIN' ? [] : [userId];
        
        const result = await query(`
            SELECT 
                e.*,
                r.id as requisition_id,
                r.step_data,
                r.status as requisition_status,
                r.created_at as requisition_created_at,
                u.name as user_name,
                u.email as user_email
            FROM events e
            LEFT JOIN requisitions r ON e.id = r.event_id
            LEFT JOIN users u ON e.user_id = u.id
            ${where}
            ORDER BY e.created_at DESC
        `, params);
        const now = new Date();
        const rows = await Promise.all(result.rows.map(async (row) => {
            const startDateTime = buildStartDateTime(row.date, row.start_time);
            let isOpen = row.is_open;
            let openedAt = row.opened_at;

            if (row.closed_at) {
                isOpen = false;
            } else if (row.auto_open && !row.opened_at && startDateTime && now >= startDateTime) {
                isOpen = true;
                openedAt = now;
                await query(
                    'UPDATE events SET is_open = $1, opened_at = $2 WHERE id = $3',
                    [true, openedAt, row.id]
                );
            }

            return {
                ...row,
                venues: Array.isArray(row.venues) ? row.venues : (row.venues ? JSON.parse(row.venues) : []),
                design_files: Array.isArray(row.design_files) ? row.design_files : (row.design_files ? JSON.parse(row.design_files) : []),
                is_open: isOpen,
                opened_at: openedAt
            };
        }));

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Requisition Routes ---
// Get draft requisition for an event
app.get('/api/requisitions/draft/:eventId', verifyToken, async (req, res) => {
    const eventId = parsePositiveInt(req.params.eventId, 'eventId');
    if (!eventId) return res.status(400).json({ error: 'Invalid event id.' });
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        if (!isAdmin) {
            const own = await query('SELECT id FROM events WHERE id = $1 AND user_id = $2', [eventId, req.user.id]);
            if (own.rows.length === 0) return res.status(403).json({ error: 'Not allowed.' });
        }
        const result = await query(
            'SELECT * FROM requisitions WHERE event_id = $1 ORDER BY created_at DESC LIMIT 1',
            [eventId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No draft found for this event' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// Save or update draft requisition
app.put('/api/requisitions/draft/:eventId', verifyToken, async (req, res) => {
    const eventId = parsePositiveInt(req.params.eventId, 'eventId');
    if (!eventId) return res.status(400).json({ error: 'Invalid event id.' });
    const { stepData } = req.body;
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        if (!isAdmin) {
            const own = await query('SELECT id FROM events WHERE id = $1 AND user_id = $2', [eventId, req.user.id]);
            if (own.rows.length === 0) return res.status(403).json({ error: 'Not allowed.' });
        }
        const existing = await query(
            'SELECT id FROM requisitions WHERE event_id = $1',
            [eventId]
        );
        
        if (existing.rows.length > 0) {
            const result = await query(
                'UPDATE requisitions SET step_data = $1 WHERE event_id = $2 RETURNING *',
                [JSON.stringify(stepData), eventId]
            );
            res.json(result.rows[0]);
        } else {
            const result = await query(
                'INSERT INTO requisitions (event_id, step_data, status) VALUES ($1, $2, $3) RETURNING *',
                [eventId, JSON.stringify(stepData), 'DRAFT']
            );
            res.status(201).json(result.rows[0]);
        }
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// Submit final requisition
app.post('/api/requisitions', verifyToken, async (req, res) => {
    const eventId = req.body?.eventId != null ? parsePositiveInt(String(req.body.eventId), 'eventId') : null;
    const { stepData } = req.body || {};
    if (!eventId) return res.status(400).json({ error: 'Valid eventId is required.' });
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        if (!isAdmin) {
            const own = await query('SELECT id FROM events WHERE id = $1 AND user_id = $2', [eventId, req.user.id]);
            if (own.rows.length === 0) return res.status(403).json({ error: 'Not allowed.' });
        }

        // --- Business Rules: booking window enforcement ---
        // External: at least 7 days in advance
        // Internal: at least 12 hours in advance
        const eventRes = await query('SELECT id, date, start_time FROM events WHERE id = $1', [eventId]);
        if (!eventRes.rows.length) return res.status(404).json({ error: 'Event not found.' });

        const eventTypeRaw = stepData?.eventType;
        const eventType = eventTypeRaw ? String(eventTypeRaw).toUpperCase() : '';
        if (!['INTERNAL', 'EXTERNAL'].includes(eventType)) {
            return res.status(400).json({ error: 'eventType must be INTERNAL or EXTERNAL.' });
        }

        const startDateTime = buildStartDateTime(eventRes.rows[0].date, eventRes.rows[0].start_time);
        if (!startDateTime) {
            return res.status(400).json({ error: 'Event start date/time is invalid.' });
        }

        const now = new Date();
        const minAdvanceMs = eventType === 'EXTERNAL' ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
        // Require: startDateTime >= now + minAdvanceMs
        if (now.getTime() > startDateTime.getTime() - minAdvanceMs) {
            const friendly = eventType === 'EXTERNAL' ? '7 days' : '12 hours';
            return res.status(400).json({
                error: `This ${eventType.toLowerCase()} event must be booked at least ${friendly} in advance.`
            });
        }

        const existing = await query(
            'SELECT id FROM requisitions WHERE event_id = $1',
            [eventId]
        );
        
        if (existing.rows.length > 0) {
            // Update existing to submitted
            const result = await query(
                'UPDATE requisitions SET step_data = $1, status = $2 WHERE event_id = $3 RETURNING *',
                [JSON.stringify(stepData), 'SUBMITTED', eventId]
            );
            try {
                const adminId = await getFirstAdminId();
                await createNotification({
                    userId: adminId,
                    title: 'Requisition submitted',
                    message: `A requisition was submitted for event #${eventId}.`,
                    type: 'info',
                    relatedId: eventId,
                    relatedType: 'requisition'
                });
            } catch {}
            res.json(result.rows[0]);
        } else {
            // Create new requisition as submitted
            const result = await query(
                'INSERT INTO requisitions (event_id, step_data, status) VALUES ($1, $2, $3) RETURNING *',
                [eventId, JSON.stringify(stepData), 'SUBMITTED']
            );
            try {
                const adminId = await getFirstAdminId();
                await createNotification({
                    userId: adminId,
                    title: 'Requisition submitted',
                    message: `A requisition was submitted for event #${eventId}.`,
                    type: 'info',
                    relatedId: eventId,
                    relatedType: 'requisition'
                });
            } catch {}
            res.status(201).json(result.rows[0]);
        }
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Feedback Routes ---
app.get('/api/feedbacks', verifyToken, async (req, res) => {
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        const eventIdParam = req.query.eventId != null ? parsePositiveInt(String(req.query.eventId), 'eventId') : null;
        const userIdParam = req.query.userId != null ? parsePositiveInt(String(req.query.userId), 'userId') : null;
        let result;
        if (isAdmin) {
            if (eventIdParam) {
                result = await query(
                    'SELECT id, user_id, event_id, payload, created_at FROM feedbacks WHERE event_id = $1 ORDER BY created_at DESC',
                    [eventIdParam]
                );
            } else if (userIdParam) {
                result = await query(
                    'SELECT id, user_id, event_id, payload, created_at FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC',
                    [userIdParam]
                );
            } else {
                result = await query(
                    'SELECT id, user_id, event_id, payload, created_at FROM feedbacks ORDER BY created_at DESC'
                );
            }
        } else {
            if (eventIdParam) {
                const ownsEvent = await query('SELECT id FROM events WHERE id = $1 AND user_id = $2', [eventIdParam, req.user.id]);
                if (ownsEvent.rows.length === 0) {
                    return res.status(403).json({ error: 'Not allowed.' });
                }
                result = await query(
                    'SELECT id, user_id, event_id, payload, created_at FROM feedbacks WHERE user_id = $1 AND event_id = $2 ORDER BY created_at DESC',
                    [req.user.id, eventIdParam]
                );
            } else {
                result = await query(
                    'SELECT id, user_id, event_id, payload, created_at FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC',
                    [req.user.id]
                );
            }
        }
        const rows = result.rows.map((r) => ({
            id: r.id,
            userId: r.user_id,
            eventId: r.event_id,
            ...(typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload),
            submittedAt: r.created_at
        }));
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.post('/api/feedbacks', verifyToken, async (req, res) => {
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        const { eventId, ...payload } = req.body;
        const resolvedEventId = eventId || payload.eventId || null;
        if (!resolvedEventId) {
            return res.status(400).json({ error: 'eventId is required.' });
        }

        if (!isAdmin) {
            const ownsEvent = await query('SELECT id FROM events WHERE id = $1 AND user_id = $2', [resolvedEventId, req.user.id]);
            if (ownsEvent.rows.length === 0) {
                return res.status(403).json({ error: 'Not allowed.' });
            }
        }

        const payloadJson = JSON.stringify(payload);
        const result = await query(
            'INSERT INTO feedbacks (user_id, event_id, payload) VALUES ($1, $2, $3) RETURNING id, user_id, event_id, payload, created_at',
            [req.user.id, resolvedEventId, payloadJson]
        );
        const r = result.rows[0];
        try {
            const adminId = await getFirstAdminId();
            await createNotification({
                userId: adminId,
                title: 'New feedback submitted',
                message: `Feedback was submitted for event #${resolvedEventId}.`,
                type: 'info',
                relatedId: resolvedEventId,
                relatedType: 'feedback'
            });
        } catch {}
        res.status(201).json({
            id: r.id,
            userId: r.user_id,
            eventId: r.event_id,
            ...(typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload),
            submittedAt: r.created_at
        });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.get('/api/feedbacks/:id', verifyToken, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid feedback id.' });
    try {
        const result = await query(
            'SELECT id, user_id, event_id, payload, created_at FROM feedbacks WHERE id = $1',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Feedback not found.' });
        }
        const r = result.rows[0];
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        if (!isAdmin && String(r.user_id) !== String(req.user.id)) {
            return res.status(403).json({ error: 'Not allowed.' });
        }
        res.json({
            id: r.id,
            userId: r.user_id,
            eventId: r.event_id,
            ...(typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload),
            submittedAt: r.created_at
        });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Event Status Update ---
app.patch('/api/events/:id', verifyToken, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid event id.' });
    const { status, rejection_reason } = req.body;
    const allowedStatuses = new Set(['PENDING', 'APPROVED', 'REJECTED']);

    if (!status || !allowedStatuses.has(status)) {
        return res.status(400).json({ error: 'Invalid status.' });
    }
    const reasonSafe = (rejection_reason != null ? String(rejection_reason) : '').slice(0, MAX.rejection_reason);

    try {
        const result = await query(
            'UPDATE events SET status = $1, rejection_reason = $2 WHERE id = $3 RETURNING *',
            [status, reasonSafe || null, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        
        const event = result.rows[0];
        
        // Parse JSON fields
        if (event.venues && typeof event.venues === 'string') {
            event.venues = JSON.parse(event.venues);
        }
        if (event.design_files && typeof event.design_files === 'string') {
            event.design_files = JSON.parse(event.design_files);
        }
        
        // Create notification for the team member who created the event
        if (event.user_id && (status === 'APPROVED' || status === 'REJECTED')) {
            const notifTitle = status === 'APPROVED' ? 'Event Approved!' : 'Event Rejected';
            const notifMessage = status === 'APPROVED' 
                ? `Your event "${event.name}" has been approved.`
                : `Your event "${event.name}" has been rejected. Reason: ${reasonSafe || 'No reason provided.'}`;
            const notifType = status === 'APPROVED' ? 'success' : 'warning';
            
            await query(
                'INSERT INTO notifications (user_id, title, message, type, related_id, related_type) VALUES ($1, $2, $3, $4, $5, $6)',
                [event.user_id, notifTitle, notifMessage, notifType, event.id, 'event']
            );
        }

        // Send email to submitter (from requisition submission details) + include structured PDF
        if (status === 'APPROVED' || status === 'REJECTED') {
            try {
                const reqResult = await query(
                    'SELECT step_data FROM requisitions WHERE event_id = $1 ORDER BY created_at DESC LIMIT 1',
                    [event.id]
                );
                if (reqResult.rows.length) {
                    const stepData = reqResult.rows[0].step_data;
                    const parsedStep = typeof stepData === 'string' ? JSON.parse(stepData) : stepData;
                    const email = parsedStep?.submissionDetails?.email ? String(parsedStep.submissionDetails.email).trim() : '';

                    if (email) {
                        const eventType = parsedStep?.eventType ? String(parsedStep.eventType).toUpperCase() : '';
                        const checklist = eventType === 'INTERNAL' ? INTERNAL_EXTERNAL_LIST.INTERNAL : INTERNAL_EXTERNAL_LIST.EXTERNAL;
                        const submitName = parsedStep?.submissionDetails?.name ? String(parsedStep.submissionDetails.name).trim() : '';

                        const subject = `Requisition ${status} - ${event.name}`;
                        const text = [
                            `Hi ${submitName || 'there'},`,
                            '',
                            `Your requisition for "${event.name}" has been ${status.toLowerCase()}.`,
                            status === 'REJECTED' ? `Reason: ${reasonSafe || 'No reason provided.'}` : '',
                            '',
                            `Event Type: ${eventType || 'N/A'}`,
                            `Checklist: ${formatListText(checklist)}`,
                            '',
                            'Attached is the structured PDF with the requisition details.',
                        ].filter(Boolean).join('\n');

                        const pdfBuffer = await generateRequisitionPdfBuffer({
                            event: {
                                ...event,
                                venues: Array.isArray(event.venues) ? event.venues : [],
                            },
                            stepData: parsedStep,
                            status,
                            rejectionReason: status === 'REJECTED' ? reasonSafe || null : null,
                        });

                        await sendEmailWithAttachment({
                            to: email,
                            subject,
                            text,
                            pdfBuffer,
                            filename: `Requisition_${event.id}.pdf`,
                        });
                    }
                }
            } catch (err) {
                console.error('Failed to send requisition email/PDF:', err?.message || err);
            }
        }
        
        res.json(event);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.patch('/api/events/:id/open', verifyToken, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid event id.' });
    const openedAt = new Date();

    try {
        const result = await query(
            'UPDATE events SET is_open = TRUE, opened_at = COALESCE(opened_at, $1) WHERE id = $2 RETURNING *',
            [openedAt, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        
        const event = result.rows[0];
        // Parse JSON fields
        if (event.venues && typeof event.venues === 'string') {
            event.venues = JSON.parse(event.venues);
        }
        if (event.design_files && typeof event.design_files === 'string') {
            event.design_files = JSON.parse(event.design_files);
        }
        res.json(event);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.patch('/api/events/:id/close', verifyToken, requireAdmin, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid event id.' });
    const { closeFeedback, closedAt } = req.body;
    const closedAtValue = closedAt ? (parseValidDate(closedAt) || new Date()) : new Date();

    try {
        const result = await query(
            'UPDATE events SET is_open = FALSE, closed_at = $1, close_feedback = $2 WHERE id = $3 RETURNING *',
            [closedAtValue, closeFeedback || null, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found.' });
        }
        
        const event = result.rows[0];
        // Parse JSON fields
        if (event.venues && typeof event.venues === 'string') {
            event.venues = JSON.parse(event.venues);
        }
        if (event.design_files && typeof event.design_files === 'string') {
            event.design_files = JSON.parse(event.design_files);
        }
        res.json(event);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Ticket Routes ---
app.get('/api/tickets', verifyToken, async (req, res) => {
    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        const userIdParam = req.query.userId != null ? parsePositiveInt(String(req.query.userId), 'userId') : null;

        if (isAdmin) {
            if (userIdParam) {
                const result = await query('SELECT * FROM tickets WHERE user_id = $1 ORDER BY created_at DESC', [userIdParam]);
                return res.json(result.rows);
            }
            const result = await query('SELECT * FROM tickets ORDER BY created_at DESC');
            return res.json(result.rows);
        }

        // Non-admin: always return only their own tickets (ignore userId query)
        const result = await query('SELECT * FROM tickets WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
        return res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.post('/api/tickets', verifyToken, async (req, res) => {
    const { subject, category, description } = req.body;
    if (!subject || !String(subject).trim()) {
        return res.status(400).json({ error: 'Missing required fields.' });
    }
    const subj = String(subject).trim().slice(0, MAX.subject);
    const desc = (description != null ? String(description) : '').slice(0, MAX.description);

    try {
        const result = await query(
            'INSERT INTO tickets (user_id, subject, category, description, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [req.user.id, subj, category || 'General', desc, 'OPEN']
        );
        try {
            const adminId = await getFirstAdminId();
            await createNotification({
                userId: adminId,
                title: 'New support ticket',
                message: `A new ticket was created: "${subject}".`,
                type: 'info',
                relatedId: result.rows[0].id,
                relatedType: 'ticket'
            });
        } catch {}
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.patch('/api/tickets/:id', verifyToken, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid ticket id.' });
    const { status } = req.body;
    const normalizedStatus = status === 'RESOLVED' ? 'ARCHIVED' : status;
    const allowedStatuses = new Set(['OPEN', 'ARCHIVED']);

    if (!normalizedStatus || !allowedStatuses.has(normalizedStatus)) {
        return res.status(400).json({ error: 'Invalid status.' });
    }

    try {
        const isAdmin = req.user?.role && String(req.user.role).toUpperCase() === 'ADMIN';
        if (!isAdmin) {
            const own = await query('SELECT id FROM tickets WHERE id = $1 AND user_id = $2', [id, req.user.id]);
            if (own.rows.length === 0) {
                return res.status(403).json({ error: 'Not allowed.' });
            }
        }

        const result = await query(
            'UPDATE tickets SET status = $1 WHERE id = $2 RETURNING *',
            [normalizedStatus, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ticket not found.' });
        }
        // Notify the ticket owner when an admin changes status
        if (isAdmin) {
            try {
                const t = result.rows[0];
                await createNotification({
                    userId: t.user_id,
                    title: 'Ticket updated',
                    message: `Your ticket "${t.subject}" was marked as ${t.status}.`,
                    type: t.status === 'ARCHIVED' ? 'success' : 'info',
                    relatedId: t.id,
                    relatedType: 'ticket'
                });
            } catch {}
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Notification Routes ---
app.get('/api/notifications', verifyToken, async (req, res) => {
    const { offset = 0, limit = 10 } = req.query;
    const userId = req.user.id; // Get from JWT token

    try {
        const offsetNum = Math.max(0, parseInt(offset) || 0);
        const limitNum = Math.max(1, Math.min(50, parseInt(limit) || 10)); // Cap at 50

        const result = await query(
            'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
            [userId, limitNum, offsetNum]
        );
        
        const countResult = await query(
            'SELECT COUNT(*) as total FROM notifications WHERE user_id = $1',
            [userId]
        );
        
        res.json({
            notifications: result.rows,
            total: parseInt(countResult.rows[0].total),
            offset: offsetNum,
            limit: limitNum
        });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.patch('/api/notifications/:id/read', verifyToken, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 'id');
    if (!id) return res.status(400).json({ error: 'Invalid notification id.' });
    try {
        const result = await query(
            'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
            [id, req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Notification not found.' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

app.patch('/api/notifications/read-all', verifyToken, async (req, res) => {
    const userId = req.user.id; // Get from JWT token

    try {
        await query(
            'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
            [userId]
        );
        res.json({ success: true, message: 'All notifications marked as read.' });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

// --- Reports ---
app.get('/api/reports/feedback', verifyToken, requireAdmin, async (req, res) => {
    const { period = 'monthly', year } = req.query;
    const targetYear = year ? Number.parseInt(year, 10) : new Date().getFullYear();

    if (!['monthly', 'yearly'].includes(period)) {
        return res.status(400).json({ error: 'Invalid period.' });
    }

    try {
        const result = await query('SELECT id, category, status, created_at FROM tickets');
        const tickets = result.rows.map((ticket) => ({
            ...ticket,
            created_at: new Date(ticket.created_at)
        }));

        if (period === 'yearly') {
            const yearly = {};
            tickets.forEach((ticket) => {
                const y = ticket.created_at.getFullYear();
                if (!yearly[y]) {
                    yearly[y] = { year: y, total: 0, open: 0, archived: 0, categories: {} };
                }
                yearly[y].total += 1;
                yearly[y].open += ticket.status === 'OPEN' ? 1 : 0;
                yearly[y].archived += ticket.status === 'ARCHIVED' ? 1 : 0;
                const cat = ticket.category || 'General';
                yearly[y].categories[cat] = (yearly[y].categories[cat] || 0) + 1;
            });

            return res.json({ period, data: Object.values(yearly).sort((a, b) => b.year - a.year) });
        }

        const monthly = Array.from({ length: 12 }, (_, idx) => ({
            month: idx + 1,
            total: 0,
            open: 0,
            archived: 0,
            categories: {}
        }));

        tickets.forEach((ticket) => {
            const y = ticket.created_at.getFullYear();
            if (y !== targetYear) return;
            const idx = ticket.created_at.getMonth();
            const bucket = monthly[idx];
            bucket.total += 1;
            bucket.open += ticket.status === 'OPEN' ? 1 : 0;
            bucket.archived += ticket.status === 'ARCHIVED' ? 1 : 0;
            const cat = ticket.category || 'General';
            bucket.categories[cat] = (bucket.categories[cat] || 0) + 1;
        });

        res.json({ period, year: targetYear, data: monthly });
    } catch (err) {
        res.status(500).json({ error: safeError(err) });
    }
});

async function ensureSeedUsers() {
    const seedAdminEmail = process.env.SEED_ADMIN_EMAIL;
    const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
    const seedTeamEmail = process.env.SEED_TEAM_EMAIL;
    const seedTeamPassword = process.env.SEED_TEAM_PASSWORD;
    const users = [];
    if (seedAdminEmail && seedAdminPassword) {
        users.push({ name: 'Team Admin', email: seedAdminEmail, password: seedAdminPassword, role: 'admin' });
    }
    if (seedTeamEmail && seedTeamPassword) {
        users.push({ name: 'Outreach Team', email: seedTeamEmail, password: seedTeamPassword, role: 'team' });
    }
    if (users.length === 0) return;
    try {
        for (const u of users) {
            const hashed = await hashPassword(u.password);
            await query(
                `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
                 ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password = EXCLUDED.password, role = EXCLUDED.role`,
                [u.name, u.email, hashed, u.role]
            );
        }
        console.log('Seed users ready.');
    } catch (e) {
        console.error('Seed users failed:', e.message);
    }
}

ensureSeedUsers().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
