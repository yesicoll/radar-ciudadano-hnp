import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const isProduction = process.env.NODE_ENV === 'production';
const dbUrl = process.env.DATABASE_URL || '';
const requiresSsl =
    isProduction ||
    dbUrl.includes('sslmode=require') ||
    (!dbUrl.includes('localhost') && !dbUrl.includes('127.0.0.1'));

export const pool = new Pool({
    connectionString: dbUrl,
    ssl: requiresSsl ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
    console.error('❌ Error inesperado en el cliente de PostgreSQL:', err);
    process.exit(-1);
});

export const testConnection = async () => {
    try {
        const client = await pool.connect();
        const res = await client.query('SELECT NOW() AS server_time');
        console.log('✅ PostgreSQL conectado correctamente:', res.rows[0].server_time);
        client.release();
    } catch (error) {
        console.error('❌ Error al conectar con PostgreSQL:', error.message);
    }
};