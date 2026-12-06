import jwt from 'jsonwebtoken';

const extractBearerToken = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.split(' ')[1] || null;
};

/**
 * Middleware estricto: requiere un token JWT válido para rutas del Backoffice.
 */
export const verificarToken = (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token) {
        return res.status(401).json({
            ok: false,
            error: true,
            message: 'Token de acceso requerido',
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.admin = decoded;
        next();
    } catch {
        return res.status(401).json({
            ok: false,
            error: true,
            message: 'Token inválido o expirado',
        });
    }
};

/**
 * Middleware opcional: adjunta req.admin si hay token válido; si no, continúa como público.
 */
export const opcionalToken = (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token) {
        req.admin = null;
        return next();
    }

    try {
        req.admin = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        req.admin = null;
    }
    next();
};
