import express from 'express';
import { pool } from '../config/db.js';
import { verificarToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

const slugify = (text) =>
    text
        .toString()
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

// GET /api/v1/catalogos
router.get('/', async (req, res) => {
    const incluirInactivos = req.query.incluir_inactivos === 'true';
    const whereActivo = incluirInactivos ? '' : 'WHERE activo = TRUE';

    try {
        const [categorias, estados, centros, localidades] = await Promise.all([
            pool.query(`SELECT * FROM categorias ${whereActivo} ORDER BY id ASC`),
            pool.query('SELECT * FROM estados_caso ORDER BY orden ASC'),
            pool.query(`SELECT * FROM centros_integradores ${whereActivo} ORDER BY id ASC`),
            pool.query(`SELECT * FROM localidades ${whereActivo} ORDER BY nombre ASC`),
        ]);

        res.json({
            ok: true,
            data: {
                categorias: categorias.rows,
                estados_caso: estados.rows,
                centros_integradores: centros.rows,
                localidades: localidades.rows,
            },
        });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// POST /api/v1/catalogos/categorias
router.post('/categorias', verificarToken, async (req, res) => {
    const { nombre, color_hex, icono } = req.body;
    if (!nombre?.trim()) {
        return res.status(400).json({ ok: false, error: true, message: 'El nombre de la categoría es obligatorio' });
    }

    try {
        const slug = slugify(nombre);
        const { rows } = await pool.query(
            `INSERT INTO categorias (nombre, slug, color_hex, icono)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [nombre.trim(), slug, color_hex || '#2563EB', icono || 'map-pin']
        );

        res.status(201).json({ ok: true, message: 'Categoría creada', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

// PUT /api/v1/catalogos/categorias/:id
router.put('/categorias/:id', verificarToken, async (req, res) => {
    const { id } = req.params;
    const { nombre, color_hex, icono, activo } = req.body;

    try {
        const slug = nombre?.trim() ? slugify(nombre) : null;
        const { rows } = await pool.query(
            `UPDATE categorias
             SET nombre = COALESCE($1, nombre),
                 slug = COALESCE($2, slug),
                 color_hex = COALESCE($3, color_hex),
                 icono = COALESCE($4, icono),
                 activo = COALESCE($5, activo)
             WHERE id = $6
             RETURNING *`,
            [nombre?.trim() || null, slug, color_hex || null, icono || null, activo ?? null, id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Categoría no encontrada' });
        }
        res.json({ ok: true, message: 'Categoría actualizada', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

// POST /api/v1/catalogos/centros-integradores
router.post('/centros-integradores', verificarToken, async (req, res) => {
    const { nombre, descripcion } = req.body;
    if (!nombre?.trim()) {
        return res.status(400).json({ ok: false, error: true, message: 'El nombre del Centro Integrador es obligatorio' });
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO centros_integradores (nombre, descripcion)
             VALUES ($1, $2)
             RETURNING *`,
            [nombre.trim(), descripcion?.trim() || null]
        );
        res.status(201).json({ ok: true, message: 'Centro Integrador creado', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

// PUT /api/v1/catalogos/centros-integradores/:id
router.put('/centros-integradores/:id', verificarToken, async (req, res) => {
    const { id } = req.params;
    const { nombre, descripcion, activo } = req.body;

    try {
        const { rows } = await pool.query(
            `UPDATE centros_integradores
             SET nombre = COALESCE($1, nombre),
                 descripcion = COALESCE($2, descripcion),
                 activo = COALESCE($3, activo)
             WHERE id = $4
             RETURNING *`,
            [nombre?.trim() || null, descripcion !== undefined ? descripcion : null, activo ?? null, id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Centro Integrador no encontrado' });
        }
        res.json({ ok: true, message: 'Centro Integrador actualizado', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

// POST /api/v1/catalogos/localidades
router.post('/localidades', verificarToken, async (req, res) => {
    const { centro_integrador_id, nombre, tipo } = req.body;
    if (!nombre?.trim()) {
        return res.status(400).json({ ok: false, error: true, message: 'El nombre de la localidad es obligatorio' });
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO localidades (centro_integrador_id, nombre, tipo)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [centro_integrador_id || null, nombre.trim(), tipo || 'COLONIA']
        );
        res.status(201).json({ ok: true, message: 'Localidad creada', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

// PUT /api/v1/catalogos/localidades/:id
router.put('/localidades/:id', verificarToken, async (req, res) => {
    const { id } = req.params;
    const { centro_integrador_id, nombre, tipo, activo } = req.body;

    try {
        const { rows } = await pool.query(
            `UPDATE localidades
             SET centro_integrador_id = COALESCE($1, centro_integrador_id),
                 nombre = COALESCE($2, nombre),
                 tipo = COALESCE($3, tipo),
                 activo = COALESCE($4, activo)
             WHERE id = $5
             RETURNING *`,
            [centro_integrador_id ?? null, nombre?.trim() || null, tipo || null, activo ?? null, id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Localidad no encontrada' });
        }
        res.json({ ok: true, message: 'Localidad actualizada', data: rows[0] });
    } catch (err) {
        res.status(400).json({ ok: false, error: true, message: err.message });
    }
});

export default router;
