import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './config/db.js';
import { uploadDir } from './middlewares/uploadMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import casosRoutes from './routes/casosRoutes.js';
import catalogosRoutes from './routes/catalogosRoutes.js';
import bibliotecaRoutes from './routes/bibliotecaRoutes.js';

const app = express();

// Middlewares de seguridad y parseo (crossOriginResourcePolicy: false permite servir /uploads al frontend)
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Servir archivos subidos localmente (evidencias y documentos de biblioteca)
app.use('/uploads', express.static(uploadDir));

// Ruta de verificación de estado (Health Check)
app.get('/api/v1/health', async (req, res) => {
    try {
        const dbCheck = await pool.query('SELECT 1 AS ok');
        res.status(200).json({
            ok: true,
            status: 'OK',
            service: 'API Radar Ciudadano HNP',
            database: dbCheck.rows[0].ok === 1 ? 'CONNECTED' : 'ERROR',
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        res.status(503).json({
            ok: false,
            status: 'ERROR',
            service: 'API Radar Ciudadano HNP',
            database: 'DISCONNECTED',
            message: error.message,
        });
    }
});

// Rutas de la API REST v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/casos', casosRoutes);
app.use('/api/v1/catalogos', catalogosRoutes);
app.use('/api/v1/biblioteca', bibliotecaRoutes);

// Manejo de errores de Multer / JSON
app.use((err, req, res, next) => {
    if (err) {
        return res.status(400).json({
            ok: false,
            error: true,
            message: err.message || 'Error en la solicitud',
        });
    }
    next();
});

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({
        ok: false,
        error: true,
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    });
});

export default app;
