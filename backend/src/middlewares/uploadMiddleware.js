import multer from 'multer';
import path from 'path';
import fs from 'fs';

export const uploadDir = path.resolve('uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${unique}${ext}`);
    },
});

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DOC_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const createFileFilter = (allowedMimes, errorMsg) => (req, file, cb) => {
    if (allowedMimes.has(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(errorMsg));
    }
};

export const uploadEvidencia = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: createFileFilter(
        IMAGE_MIMES,
        'Formato no permitido. Solo se aceptan imágenes JPG, PNG o WebP.'
    ),
});

export const uploadDocumento = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: createFileFilter(
        DOC_MIMES,
        'Formato no permitido. Solo se aceptan archivos PDF o imágenes (JPG, PNG, WebP).'
    ),
});

export const buildFileUrl = (req, filename) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return `${baseUrl}/uploads/${filename}`;
};

export const deleteLocalFile = (storageKey) => {
    if (!storageKey || storageKey.startsWith('seed/')) return;
    const safeName = path.basename(storageKey);
    const fullPath = path.join(uploadDir, safeName);
    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};
