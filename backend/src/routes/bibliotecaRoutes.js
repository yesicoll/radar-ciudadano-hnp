import express from 'express';
import path from 'path';
import { pool } from '../config/db.js';
import { verificarToken } from '../middlewares/authMiddleware.js';
import { buildFileUrl, deleteLocalFile, uploadDocumento } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// GET /api/v1/biblioteca
router.get('/', async (req, res) => {
    const { categoria_doc, search } = req.query;
    const conditions = ['activo = TRUE'];
    const params = [];

    if (categoria_doc) {
        params.push(categoria_doc);
        conditions.push(`categoria_doc = $${params.length}`);
    }
    if (search?.trim()) {
        params.push(`%${search.trim()}%`);
        conditions.push(`(titulo ILIKE $${params.length} OR descripcion ILIKE $${params.length})`);
    }

    try {
        const { rows } = await pool.query(
            `SELECT * FROM biblioteca_documentos
             WHERE ${conditions.join(' AND ')}
             ORDER BY fecha_publicacion DESC, created_at DESC`,
            params
        );
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// POST /api/v1/biblioteca
router.post('/', verificarToken, uploadDocumento.single('archivo'), async (req, res) => {
    const { titulo, descripcion, categoria_doc, fecha_publicacion } = req.body;

    if (!req.file) {
        return res.status(400).json({ ok: false, error: true, message: 'Archivo PDF o imagen requerido' });
    }
    if (!titulo?.trim()) {
        deleteLocalFile(req.file.filename);
        return res.status(400).json({ ok: false, error: true, message: 'El título del documento es obligatorio' });
    }

    const urlArchivo = buildFileUrl(req, req.file.filename);
    const ext = path.extname(req.file.originalname).replace('.', '').toUpperCase() || 'PDF';

    try {
        const { rows } = await pool.query(
            `INSERT INTO biblioteca_documentos (
                admin_id, titulo, descripcion, categoria_doc, tipo_archivo,
                url_archivo, storage_key, tamano_bytes, fecha_publicacion
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::date, CURRENT_DATE))
             RETURNING *`,
            [
                req.admin.id,
                titulo.trim(),
                descripcion?.trim() || '',
                categoria_doc || 'INFORME',
                ext,
                urlArchivo,
                req.file.filename,
                req.file.size,
                fecha_publicacion || null,
            ]
        );

        res.status(201).json({
            ok: true,
            message: 'Documento publicado en la Biblioteca Ciudadana',
            data: rows[0],
        });
    } catch (err) {
        deleteLocalFile(req.file.filename);
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// DELETE /api/v1/biblioteca/:id
router.delete('/:id', verificarToken, async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE biblioteca_documentos
             SET activo = FALSE
             WHERE id = $1 AND activo = TRUE
             RETURNING id, storage_key`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Documento no encontrado' });
        }

        deleteLocalFile(rows[0].storage_key);
        res.json({ ok: true, message: 'Documento retirado de la biblioteca' });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

export default router;
