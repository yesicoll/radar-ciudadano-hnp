import express from 'express';
import { pool } from '../config/db.js';
import { opcionalToken, verificarToken } from '../middlewares/authMiddleware.js';
import { buildFileUrl, deleteLocalFile, uploadEvidencia } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/v1/casos/estadisticas
router.get('/estadisticas', opcionalToken, async (req, res) => {
    const scopeSql = req.admin && req.query.incluir_ocultos === 'true' ? '' : 'WHERE visible_publico = TRUE';

    try {
        const { rows } = await pool.query(`
            SELECT
                COUNT(*)::int AS total_registrados,
                COUNT(*) FILTER (WHERE status_id = 1)::int AS sin_atencion,
                COUNT(*) FILTER (WHERE status_id = 2)::int AS en_seguimiento,
                COUNT(*) FILTER (WHERE status_id = 3)::int AS atendidos,
                COUNT(*) FILTER (WHERE status_id = 4)::int AS cerrados
            FROM casos
            ${scopeSql}
        `);

        res.json({ ok: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// GET /api/v1/casos/destacado
router.get('/destacado', async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT
                c.id,
                c.folio_id,
                c.titulo,
                loc.nombre AS localidad,
                (SELECT e.url_archivo FROM evidencias e
                 WHERE e.caso_id = c.id AND e.tipo_evidencia = 'ANTES'
                 ORDER BY e.orden ASC, e.created_at ASC LIMIT 1) AS evidencia_antes,
                (SELECT e.url_archivo FROM evidencias e
                 WHERE e.caso_id = c.id AND e.tipo_evidencia = 'DESPUES'
                 ORDER BY e.orden ASC, e.created_at ASC LIMIT 1) AS evidencia_despues
            FROM casos c
            LEFT JOIN localidades loc ON c.localidad_id = loc.id
            WHERE c.visible_publico = TRUE
              AND c.status_id IN (3, 4)
              AND EXISTS (SELECT 1 FROM evidencias e WHERE e.caso_id = c.id AND e.tipo_evidencia = 'ANTES')
              AND EXISTS (SELECT 1 FROM evidencias e WHERE e.caso_id = c.id AND e.tipo_evidencia = 'DESPUES')
            ORDER BY c.updated_at DESC
            LIMIT 1
        `);

        res.json({ ok: true, data: rows[0] || null });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// GET /api/v1/casos
router.get('/', opcionalToken, async (req, res) => {
    const {
        search,
        categoria_id,
        status_id,
        centro_integrador_id,
        localidad_id,
        visible_publico,
        modo,
        page = 1,
        limit = 12,
    } = req.query;

    const conditions = [];
    const params = [];

    if (!req.admin) {
        conditions.push('c.visible_publico = TRUE');
    } else if (visible_publico === 'true' || visible_publico === 'false') {
        params.push(visible_publico === 'true');
        conditions.push(`c.visible_publico = $${params.length}`);
    }

    if (search?.trim()) {
        params.push(`%${search.trim()}%`);
        conditions.push(
            `(c.titulo ILIKE $${params.length} OR c.descripcion ILIKE $${params.length} OR c.folio_id ILIKE $${params.length})`
        );
    }
    if (categoria_id) {
        params.push(Number(categoria_id));
        conditions.push(`c.categoria_id = $${params.length}`);
    }
    if (status_id) {
        params.push(Number(status_id));
        conditions.push(`c.status_id = $${params.length}`);
    }
    if (centro_integrador_id) {
        params.push(Number(centro_integrador_id));
        conditions.push(`c.centro_integrador_id = $${params.length}`);
    }
    if (localidad_id) {
        params.push(Number(localidad_id));
        conditions.push(`c.localidad_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        if (modo === 'mapa') {
            const { rows } = await pool.query(
                `SELECT
                    c.id, c.folio_id, c.titulo, c.latitude, c.longitude,
                    c.categoria_id, c.status_id, c.centro_integrador_id, c.localidad_id,
                    cat.nombre AS categoria_nombre, cat.color_hex, cat.icono,
                    est.nombre AS estado_nombre, est.color_badge,
                    (SELECT e.url_archivo FROM evidencias e
                     WHERE e.caso_id = c.id
                     ORDER BY CASE WHEN e.tipo_evidencia = 'ANTES' THEN 0 ELSE 1 END, e.orden ASC LIMIT 1) AS foto_principal
                 FROM casos c
                 LEFT JOIN categorias cat ON c.categoria_id = cat.id
                 LEFT JOIN estados_caso est ON c.status_id = est.id
                 ${whereClause}
                 ORDER BY c.created_at DESC`,
                params
            );
            return res.json({ ok: true, data: rows });
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = req.admin && !req.query.limit ? 100 : Math.min(100, Math.max(1, Number(limit) || 12));
        const offset = (pageNum - 1) * limitNum;

        const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM casos c ${whereClause}`, params);
        const total = countRes.rows[0].total;

        const queryParams = [...params, limitNum, offset];
        const { rows } = await pool.query(
            `SELECT
                c.*,
                cat.nombre AS categoria_nombre, cat.color_hex, cat.icono,
                est.nombre AS estado_nombre, est.color_badge,
                ci.nombre AS centro_integrador_nombre,
                loc.nombre AS localidad_nombre,
                COALESCE(
                    (SELECT json_agg(e.* ORDER BY e.orden ASC, e.created_at ASC)
                     FROM evidencias e WHERE e.caso_id = c.id),
                    '[]'::json
                ) AS evidencias,
                COALESCE(
                    (SELECT json_agg(
                        json_build_object(
                            'id', cr.id,
                            'status_anterior_id', cr.status_anterior_id,
                            'status_nuevo_id', cr.status_nuevo_id,
                            'status_nuevo_nombre', est_n.nombre,
                            'admin_id', cr.admin_id,
                            'admin_nombre', ua.nombre_completo,
                            'comentario_seguimiento', cr.comentario_seguimiento,
                            'fecha_evento', cr.fecha_evento
                        ) ORDER BY cr.fecha_evento DESC
                     )
                     FROM cronologia_casos cr
                     LEFT JOIN estados_caso est_n ON cr.status_nuevo_id = est_n.id
                     LEFT JOIN usuarios_admin ua ON cr.admin_id = ua.id
                     WHERE cr.caso_id = c.id),
                    '[]'::json
                ) AS cronologia
             FROM casos c
             LEFT JOIN categorias cat ON c.categoria_id = cat.id
             LEFT JOIN estados_caso est ON c.status_id = est.id
             LEFT JOIN centros_integradores ci ON c.centro_integrador_id = ci.id
             LEFT JOIN localidades loc ON c.localidad_id = loc.id
             ${whereClause}
             ORDER BY c.created_at DESC
             LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
            queryParams
        );

        res.json({
            ok: true,
            data: rows,
            meta: {
                page: pageNum,
                limit: limitNum,
                total,
                total_pages: Math.max(1, Math.ceil(total / limitNum)),
            },
        });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// GET /api/v1/casos/:folioOrId
router.get('/:folioOrId', opcionalToken, async (req, res) => {
    const { folioOrId } = req.params;
    const isUuid = UUID_REGEX.test(folioOrId);
    const lookupCol = isUuid ? 'c.id = $1' : 'UPPER(c.folio_id) = UPPER($1)';
    const visibilityFilter = req.admin ? '' : 'AND c.visible_publico = TRUE';

    try {
        const { rows } = await pool.query(
            `SELECT
                c.*,
                cat.nombre AS categoria_nombre, cat.color_hex, cat.icono,
                est.nombre AS estado_nombre, est.color_badge,
                ci.nombre AS centro_integrador_nombre,
                loc.nombre AS localidad_nombre,
                COALESCE(
                    (SELECT json_agg(e.* ORDER BY e.orden ASC, e.created_at ASC)
                     FROM evidencias e WHERE e.caso_id = c.id),
                    '[]'::json
                ) AS evidencias,
                COALESCE(
                    (SELECT json_agg(
                        json_build_object(
                            'id', cr.id,
                            'status_anterior_id', cr.status_anterior_id,
                            'status_nuevo_id', cr.status_nuevo_id,
                            'status_nuevo_nombre', est_n.nombre,
                            'admin_id', cr.admin_id,
                            'admin_nombre', ua.nombre_completo,
                            'comentario_seguimiento', cr.comentario_seguimiento,
                            'fecha_evento', cr.fecha_evento
                        ) ORDER BY cr.fecha_evento DESC
                     )
                     FROM cronologia_casos cr
                     LEFT JOIN estados_caso est_n ON cr.status_nuevo_id = est_n.id
                     LEFT JOIN usuarios_admin ua ON cr.admin_id = ua.id
                     WHERE cr.caso_id = c.id),
                    '[]'::json
                ) AS cronologia
             FROM casos c
             LEFT JOIN categorias cat ON c.categoria_id = cat.id
             LEFT JOIN estados_caso est ON c.status_id = est.id
             LEFT JOIN centros_integradores ci ON c.centro_integrador_id = ci.id
             LEFT JOIN localidades loc ON c.localidad_id = loc.id
             WHERE ${lookupCol} ${visibilityFilter}`,
            [folioOrId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Caso no encontrado' });
        }
        res.json({ ok: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// POST /api/v1/casos (Público o Admin; soporta JSON y multipart/form-data)
router.post('/', opcionalToken, uploadEvidencia.array('evidencias', 3), async (req, res) => {
    const {
        titulo,
        descripcion,
        categoria_id,
        status_id,
        centro_integrador_id,
        localidad_id,
        latitude,
        longitude,
        direccion_referencia,
        reportante_nombre,
        reportante_email,
        visible_publico,
        fecha_reporte_cliente,
    } = req.body;

    if (!titulo?.trim() || !descripcion?.trim() || !categoria_id || latitude === undefined || longitude === undefined) {
        (req.files || []).forEach((f) => deleteLocalFile(f.filename));
        return res.status(400).json({
            ok: false,
            error: true,
            message: 'Título, descripción, categoría y coordenadas (latitude, longitude) son obligatorios',
        });
    }

    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
        (req.files || []).forEach((f) => deleteLocalFile(f.filename));
        return res.status(400).json({ ok: false, error: true, message: 'Coordenadas inválidas' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const initialStatus = req.admin && status_id ? Number(status_id) : 1;
        const isVisible =
            req.admin && visible_publico !== undefined
                ? visible_publico === true || visible_publico === 'true'
                : true;

        const { rows } = await client.query(
            `INSERT INTO casos (
                folio_id, titulo, descripcion, categoria_id, status_id,
                centro_integrador_id, localidad_id, latitude, longitude,
                direccion_referencia, reportante_nombre, reportante_email,
                visible_publico, fecha_reporte_cliente
             ) VALUES (
                '', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13::timestamptz, NOW())
             )
             RETURNING *`,
            [
                titulo.trim(),
                descripcion.trim(),
                Number(categoria_id),
                initialStatus,
                centro_integrador_id ? Number(centro_integrador_id) : null,
                localidad_id ? Number(localidad_id) : null,
                parsedLat,
                parsedLng,
                direccion_referencia?.trim() || null,
                reportante_nombre?.trim() || (req.admin ? 'Captura Observatorio' : null),
                reportante_email?.trim() || null,
                isVisible,
                fecha_reporte_cliente || null,
            ]
        );

        const nuevoCaso = rows[0];

        if (req.files && req.files.length > 0) {
            for (let idx = 0; idx < req.files.length; idx++) {
                const file = req.files[idx];
                await client.query(
                    `INSERT INTO evidencias (caso_id, tipo_evidencia, url_archivo, storage_key, orden)
                     VALUES ($1, 'ANTES', $2, $3, $4)`,
                    [nuevoCaso.id, buildFileUrl(req, file.filename), file.filename, idx + 1]
                );
            }
        }

        const notaInicial = req.admin
            ? 'Caso registrado manualmente desde el Panel Administrativo.'
            : 'Reporte ciudadano recibido y georreferenciado en la plataforma.';

        await client.query(
            `INSERT INTO cronologia_casos (caso_id, status_anterior_id, status_nuevo_id, admin_id, comentario_seguimiento)
             VALUES ($1, NULL, $2, $3, $4)`,
            [nuevoCaso.id, initialStatus, req.admin?.id || null, notaInicial]
        );

        await client.query('COMMIT');
        res.status(201).json({
            ok: true,
            message: 'Reporte registrado correctamente',
            data: nuevoCaso,
        });
    } catch (err) {
        await client.query('ROLLBACK');
        (req.files || []).forEach((f) => deleteLocalFile(f.filename));
        res.status(500).json({ ok: false, error: true, message: err.message });
    } finally {
        client.release();
    }
});

// PUT /api/v1/casos/:id
router.put('/:id', verificarToken, async (req, res) => {
    const { id } = req.params;
    const {
        titulo,
        descripcion,
        categoria_id,
        status_id,
        centro_integrador_id,
        localidad_id,
        latitude,
        longitude,
        direccion_referencia,
        resultado_documentado,
        visible_publico,
        comentario_seguimiento,
    } = req.body;

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const prev = await client.query('SELECT status_id FROM casos WHERE id = $1', [id]);
        if (prev.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ ok: false, error: true, message: 'Caso no encontrado' });
        }

        const statusAnterior = prev.rows[0].status_id;

        const { rows } = await client.query(
            `UPDATE casos SET
                titulo = COALESCE($1, titulo),
                descripcion = COALESCE($2, descripcion),
                categoria_id = COALESCE($3, categoria_id),
                status_id = COALESCE($4, status_id),
                centro_integrador_id = $5,
                localidad_id = $6,
                latitude = COALESCE($7, latitude),
                longitude = COALESCE($8, longitude),
                direccion_referencia = COALESCE($9, direccion_referencia),
                resultado_documentado = COALESCE($10, resultado_documentado),
                visible_publico = COALESCE($11, visible_publico)
             WHERE id = $12
             RETURNING *`,
            [
                titulo?.trim() || null,
                descripcion?.trim() || null,
                categoria_id ? Number(categoria_id) : null,
                status_id ? Number(status_id) : null,
                centro_integrador_id === '' || centro_integrador_id === null
                    ? null
                    : Number(centro_integrador_id),
                localidad_id === '' || localidad_id === null ? null : Number(localidad_id),
                latitude !== undefined && latitude !== '' ? Number(latitude) : null,
                longitude !== undefined && longitude !== '' ? Number(longitude) : null,
                direccion_referencia !== undefined ? direccion_referencia : null,
                resultado_documentado !== undefined ? resultado_documentado : null,
                visible_publico !== undefined ? Boolean(visible_publico) : null,
                id,
            ]
        );

        const casoActualizado = rows[0];
        const statusCambio = casoActualizado.status_id !== statusAnterior;
        const tieneComentario = Boolean(comentario_seguimiento?.trim());

        if (statusCambio || tieneComentario) {
            const nota = tieneComentario
                ? comentario_seguimiento.trim()
                : 'Actualización de estado del caso desde el Panel Administrativo.';

            await client.query(
                `INSERT INTO cronologia_casos (
                    caso_id, status_anterior_id, status_nuevo_id, admin_id, comentario_seguimiento
                 ) VALUES ($1, $2, $3, $4, $5)`,
                [id, statusAnterior, casoActualizado.status_id, req.admin.id, nota]
            );
        }

        await client.query('COMMIT');
        res.json({ ok: true, message: 'Caso actualizado correctamente', data: casoActualizado });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ ok: false, error: true, message: err.message });
    } finally {
        client.release();
    }
});

// PUT /api/v1/casos/:id/status
router.put('/:id/status', verificarToken, async (req, res) => {
    const { id } = req.params;
    const { status_nuevo_id, comentario_seguimiento, resultado_documentado } = req.body;

    if (!status_nuevo_id || !comentario_seguimiento?.trim()) {
        return res.status(400).json({
            ok: false,
            error: true,
            message: 'El nuevo estado (status_nuevo_id) y comentario_seguimiento son obligatorios',
        });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const prev = await client.query('SELECT status_id FROM casos WHERE id = $1', [id]);
        if (prev.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ ok: false, error: true, message: 'Caso no encontrado' });
        }

        const statusAnterior = prev.rows[0].status_id;

        const { rows } = await client.query(
            `UPDATE casos SET
                status_id = $1,
                resultado_documentado = COALESCE($2, resultado_documentado)
             WHERE id = $3
             RETURNING *`,
            [Number(status_nuevo_id), resultado_documentado ?? null, id]
        );

        await client.query(
            `INSERT INTO cronologia_casos (
                caso_id, status_anterior_id, status_nuevo_id, admin_id, comentario_seguimiento
             ) VALUES ($1, $2, $3, $4, $5)`,
            [id, statusAnterior, Number(status_nuevo_id), req.admin.id, comentario_seguimiento.trim()]
        );

        await client.query('COMMIT');
        res.json({ ok: true, message: 'Estado y cronología actualizados', data: rows[0] });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ ok: false, error: true, message: err.message });
    } finally {
        client.release();
    }
});

// POST /api/v1/casos/:id/evidencias
router.post('/:id/evidencias', verificarToken, uploadEvidencia.single('archivo'), async (req, res) => {
    const { id } = req.params;
    const { tipo_evidencia, descripcion_foto } = req.body;

    if (!req.file) {
        return res.status(400).json({ ok: false, error: true, message: 'Debe adjuntar una fotografía' });
    }

    const tipo = (tipo_evidencia || 'ANTES').toUpperCase();
    if (!['ANTES', 'DESPUES', 'SEGUIMIENTO'].includes(tipo)) {
        deleteLocalFile(req.file.filename);
        return res.status(400).json({
            ok: false,
            error: true,
            message: 'tipo_evidencia debe ser ANTES, DESPUES o SEGUIMIENTO',
        });
    }

    try {
        const urlArchivo = buildFileUrl(req, req.file.filename);
        const { rows } = await pool.query(
            `INSERT INTO evidencias (caso_id, tipo_evidencia, url_archivo, storage_key, descripcion_foto)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [id, tipo, urlArchivo, req.file.filename, descripcion_foto?.trim() || null]
        );

        res.status(201).json({ ok: true, message: 'Evidencia registrada', data: rows[0] });
    } catch (err) {
        deleteLocalFile(req.file.filename);
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

// DELETE /api/v1/casos/:id/evidencias/:evidenciaId
router.delete('/:id/evidencias/:evidenciaId', verificarToken, async (req, res) => {
    const { id, evidenciaId } = req.params;
    try {
        const { rows } = await pool.query(
            `DELETE FROM evidencias
             WHERE id = $1 AND caso_id = $2
             RETURNING id, storage_key`,
            [evidenciaId, id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ ok: false, error: true, message: 'Evidencia no encontrada' });
        }

        deleteLocalFile(rows[0].storage_key);
        res.json({ ok: true, message: 'Evidencia eliminada' });
    } catch (err) {
        res.status(500).json({ ok: false, error: true, message: err.message });
    }
});

export default router;
