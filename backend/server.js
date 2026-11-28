import dotenv from 'dotenv';
import app from './src/app.js';
import { testConnection } from './src/config/db.js';

dotenv.config();

const PORT = process.env.PORT || 4000;

const startServer = async () => {
    await testConnection();
    app.listen(PORT, () => {
        console.log(`🚀 Servidor Radar Ciudadano HNP corriendo en http://localhost:${PORT}`);
        console.log(`🩺 Health check disponible en http://localhost:${PORT}/api/v1/health`);
    });
};

startServer();