import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { pool } from '../src/config/db.js';

dotenv.config();

const seedDatabase = async () => {
    const client = await pool.connect();

    try {
        console.log('🌱 Iniciando poblado de datos iniciales (Seed) en PostgreSQL...');
        await client.query('BEGIN');

        // 1. Crear Usuario Superadministrador Inicial
        const passwordPlano = 'AdminHNP2026!';
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(passwordPlano, salt);

        const adminRes = await client.query(
            `INSERT INTO usuarios_admin (nombre_completo, email, password_hash, rol, activo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (email) DO UPDATE SET nombre_completo = EXCLUDED.nombre_completo
       RETURNING id, email`,
            [
                'Administrador Observatorio HNP',
                'admin@hechosnopalabras.mx',
                passwordHash,
                'SUPERADMIN',
            ]
        );
        const adminId = adminRes.rows[0].id;
        console.log(`✅ Usuario Admin listo: ${adminRes.rows[0].email} (Clave: ${passwordPlano})`);

        // 2. Insertar Caso 1: Atendido (Con comparativo ANTES y DESPUÉS para portada)
        const caso1Res = await client.query(
            `INSERT INTO casos (
        folio_id, titulo, descripcion, categoria_id, status_id,
        centro_integrador_id, localidad_id, latitude, longitude,
        direccion_referencia, reportante_nombre, resultado_documentado, visible_publico
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, TRUE)
      ON CONFLICT (folio_id) DO NOTHING
      RETURNING id, folio_id`,
            [
                '', // El trigger generará HNP-2026-001 automáticamente
                'Rehabilitación de bache profundo en Calle Las Flores',
                'Hundimiento severo en la carpeta asfáltica que representaba riesgo para motociclistas y peatones frente al parque.',
                2, // Baches
                3, // Atendido
                1, // Cabecera Municipal
                1, // Cunduacán Centro
                18.065210,
                -93.171890,
                'Calle Las Flores esquina con Av. Pedro Méndez, Centro',
                'Vecinos Calle Las Flores',
                'Se realizó bacheo integral con mezcla asfáltica en caliente tras gestión comunitaria.',
            ]
        );

        if (caso1Res.rows.length > 0) {
            const caso1Id = caso1Res.rows[0].id;

            // Evidencias Antes y Después
            await client.query(
                `INSERT INTO evidencias (caso_id, tipo_evidencia, url_archivo, storage_key, descripcion_foto, orden)
         VALUES 
         ($1, 'ANTES', 'https://placehold.co/800x600/dc2626/ffffff?text=ANTES+-+Bache+Calle+Las+Flores', 'seed/caso1-antes.webp', 'Estado inicial del bache reportado por vecinos', 1),
         ($1, 'DESPUES', 'https://placehold.co/800x600/16a34a/ffffff?text=DESPUES+-+Calle+Reparada', 'seed/caso1-despues.webp', 'Vialidad rehabilitada tras atención', 2)`,
                [caso1Id]
            );

            // Cronología del Caso 1
            await client.query(
                `INSERT INTO cronologia_casos (caso_id, status_anterior_id, status_nuevo_id, admin_id, comentario_seguimiento)
         VALUES 
         ($1, NULL, 1, NULL, 'Reporte ciudadano recibido y georreferenciado en el sistema.'),
         ($1, 1, 2, $2, 'Expediente documentado y canalizado al área correspondiente.'),
         ($1, 2, 3, $2, 'Obra concluida. Se adjunta evidencia fotográfica del antes y después.')`,
                [caso1Id, adminId]
            );
        }

        // 3. Insertar Caso 2: Sin atención (Para pruebas de moderación y mapa)
        const caso2Res = await client.query(
            `INSERT INTO casos (
        folio_id, titulo, descripcion, categoria_id, status_id,
        centro_integrador_id, localidad_id, latitude, longitude,
        direccion_referencia, visible_publico
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
      ON CONFLICT (folio_id) DO NOTHING
      RETURNING id, folio_id`,
            [
                '', // Generará HNP-2026-002
                'Luminarias fundidas en acceso a Colonia Emiliano Zapata',
                'Tres postes de alumbrado público llevan dos semanas sin encender, dejando a oscuras el paso peatonal.',
                1, // Luminarias
                1, // Sin atención
                1, // Cabecera Municipal
                3, // Col. Emiliano Zapata
                18.068940,
                -93.165420,
                'Calle Principal acceso Col. Emiliano Zapata',
            ]
        );

        if (caso2Res.rows.length > 0) {
            const caso2Id = caso2Res.rows[0].id;
            await client.query(
                `INSERT INTO evidencias (caso_id, tipo_evidencia, url_archivo, storage_key, descripcion_foto, orden)
         VALUES ($1, 'ANTES', 'https://placehold.co/800x600/eab308/000000?text=Luminaria+Sin+Servicio', 'seed/caso2-antes.webp', 'Poste de alumbrado apagado en horario nocturno', 1)`,
                [caso2Id]
            );
        }

        // 4. Insertar Documento de prueba en Biblioteca Ciudadana
        await client.query(
            `INSERT INTO biblioteca_documentos (
        admin_id, titulo, descripcion, categoria_doc, tipo_archivo, url_archivo, storage_key, tamano_bytes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                adminId,
                'Informe Trimestral de Contraloría Ciudadana HNP 2026',
                'Resumen estadístico de incidencias urbanas reportadas y atendidas en los Centros Integradores de Cunduacán.',
                'INFORME',
                'PDF',
                'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
                'seed/informe-hnp-2026.pdf',
                245760,
            ]
        );

        await client.query('COMMIT');
        console.log('🎉 Poblado inicial completado con éxito.');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error al ejecutar el seed de base de datos:', error);
    } finally {
        client.release();
        await pool.end();
    }
};

seedDatabase();