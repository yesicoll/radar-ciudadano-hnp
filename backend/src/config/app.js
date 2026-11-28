import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './config/db.js';

const app = express();

// Middlewares de seguridad y parseo
app.use(helmet());
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Ruta de verificación de estado (Health Check)
app.get('/api/v1/health', async (req, res) => {
    try {
        const dbCheck = await pool.query('SELECT 1 AS ok');
        res.status(200).json({
            status: 'OK',
            service: 'API Radar Ciudadano HNP',
            database: dbCheck.rows[0].ok === 1 ? 'CONNECTED' : 'ERROR',
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        res.status(503).json({
            status: 'ERROR',
            service: 'API Radar Ciudadano HNP',
            database: 'DISCONNECTED',
            message: error.message,
        });
    }
});

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({
        error: true,
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    });
});

export default app;