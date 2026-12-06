import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            ok: false,
            error: true,
            message: 'Correo y contraseña requeridos',
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, nombre_completo, email, password_hash, rol
             FROM usuarios_admin
             WHERE email = $1 AND activo = TRUE`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                ok: false,
                error: true,
                message: 'Credenciales incorrectas',
            });
        }

        const admin = result.rows[0];
        const valid = await bcrypt.compare(password, admin.password_hash);
        if (!valid) {
            return res.status(401).json({
                ok: false,
                error: true,
                message: 'Credenciales incorrectas',
            });
        }

        const payload = {
            id: admin.id,
            email: admin.email,
            rol: admin.rol,
            nombre_completo: admin.nombre_completo,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        });

        res.json({
            ok: true,
            message: 'Inicio de sesión exitoso',
            data: {
                token,
                usuario: payload,
            },
        });
    } catch (err) {
        res.status(500).json({
            ok: false,
            error: true,
            message: err.message,
        });
    }
});

// GET /api/v1/auth/me
router.get('/me', verificarToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, nombre_completo, email, rol, activo, created_at
             FROM usuarios_admin
             WHERE id = $1 AND activo = TRUE`,
            [req.admin.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                ok: false,
                error: true,
                message: 'Usuario administrador inactivo o no encontrado',
            });
        }

        res.json({
            ok: true,
            data: result.rows[0],
        });
    } catch (err) {
        res.status(500).json({
            ok: false,
            error: true,
            message: err.message,
        });
    }
});

export default router;
