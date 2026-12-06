# DESPLIEGUE Y PUESTA EN MARCHA DEL PANEL ADMINISTRATIVO

**Plataforma Web:** Radar Ciudadano HNP – Archivo Digital y Observatorio Comunitario  
**Proyecto:** Hechos No Palabras (HNP) – Cunduacán, Tabasco  
**Unidad Receptora:** ALLS BASIC SUPPLY COMPANY SA DE CV  
**Estudiante / Desarrollador:** Yesenia Sarai Martínez Collado  
**Responsable del Proyecto:** Alexis Miguel Lazo Fuentes  
**Fase de Desarrollo:** Fase 2 – Base de Datos y Panel Administrativo (Semanas 3 a 5)  
**Versión del Documento:** 1.0

---

## 1. OBJETIVO DE LA ACTIVIDAD

Implementar, integrar y validar el **Panel Administrativo (Backoffice)** de manera desacoplada entre el Backend (`Node.js + Express + PostgreSQL`) y el Frontend (`React + Vite + Tailwind CSS`), cubriendo autenticación segura mediante JWT, moderación y alta de casos ciudadanos, registro de cronología de seguimiento, carga de evidencias comparativas (**ANTES** y **DESPUÉS**), administración de catálogos municipales y publicación de documentos en la Biblioteca Ciudadana.

---

## 2. ARQUITECTURA DESPLEGADA EN FASE 2

### 2.1 Backend API REST (`backend/`)
* **Configuración de Base de Datos (`src/config/db.js`):** Pool de conexiones `pg` configurado con soporte SSL automático para instancias PostgreSQL en la nube (**Neon**).
* **Seguridad y Carga de Archivos (`src/middlewares/`):**
  * `authMiddleware.js`: Validación estricta de tokens **JWT** (`verificarToken`) y detección opcional (`opcionalToken`) para distinguir vistas públicas de consultas administrativas.
  * `uploadMiddleware.js`: Almacenamiento temporal local con `multer` en `backend/uploads/` (imágenes JPG/PNG/WebP hasta `10 MB` y documentos PDF/imagen hasta `15 MB`), preparado para migración a Object Storage (Cloudflare R2) en Fase 4.
* **Módulos de Rutas (`src/routes/`):**
  * `/api/v1/auth` (`authRoutes.js`): Inicio de sesión (`POST /login`) con validación `bcryptjs` y consulta de perfil (`GET /me`).
  * `/api/v1/casos` (`casosRoutes.js`): Estadísticas, caso destacado Antes/Después, listado filtrado, consulta por folio/UUID, alta de casos, actualización integral, cambio de estado con cronología automática y gestión de evidencias (`POST` / `DELETE`).
  * `/api/v1/catalogos` (`catalogosRoutes.js`): Consulta unificada y CRUD administrativo para `categorias`, `centros-integradores` y `localidades`.
  * `/api/v1/biblioteca` (`bibliotecaRoutes.js`): Consulta pública, publicación (`multipart/form-data`) y retiro de documentos.
* **Aplicación Principal (`src/app.js`):** Exposición de rutas `/api/v1/*`, archivo estático `/uploads`, políticas de seguridad (`helmet`, `cors`) y manejador centralizado de errores.

### 2.2 Frontend Backoffice (`frontend/`)
* **Stack:** React 19, Vite 6, Tailwind CSS v4, React Router DOM v7, Axios y Lucide React.
* **Cliente HTTP (`src/services/api.js`):** Instancia de Axios configurada mediante `VITE_API_URL` con interceptor automático de cabecera `Authorization: Bearer <token>`.
* **Vistas y Componentes (`src/pages/` y `src/components/admin/`):**
  * `AdminPanel.jsx`: Pantalla de autenticación JWT, tablero de indicadores en tiempo real (Total, Sin atención, En seguimiento, Atendidos/Cerrados) y navegación por pestañas.
  * `CaseCreateModal.jsx`: Alta manual de casos (reportes recibidos vía Facebook o WhatsApp) con filtrado dinámico de localidades por Centro Integrador.
  * `CaseManageModal.jsx`: Moderación de visibilidad, edición de expediente, actualización de estado con notas de cronología, visualización de historial y carga/eliminación de evidencias **ANTES** (marco rojo) y **DESPUÉS** (marco verde).
  * `CatalogsTab.jsx`: Gestión de Categorías, Centros Integradores y Localidades con activación/desactivación.
  * `BibliotecaTab.jsx`: Carga, consulta y retiro de informes, acuerdos, infografías y documentos normativos.

---

## 3. SEGURIDAD Y CONTROL DE VERSIONES

Para proteger credenciales y datos sensibles antes de publicar en GitHub:
1. Se configuró `.gitignore` en la raíz excluyendo `.env`, `backend/.env`, `frontend/.env`, `node_modules/`, `backend/uploads/` y carpetas de compilación (`dist/`).
2. Se retiró `backend/.env` del índice de seguimiento de Git (`git rm --cached backend/.env`), manteniendo únicamente plantillas seguras (`.env.example`) en el repositorio.
3. Las credenciales de acceso administrativo no se almacenan en texto plano en el código fuente del Frontend ni en la documentación.

---

## 4. PRUEBAS DE VALIDACIÓN REALIZADAS

| Prueba | Resultado |
| :--- | :--- |
| Conexión PostgreSQL en nube (Neon SSL) y ejecución de `seed.js` | **Exitosa** (`CONNECTED`) |
| Endpoint `GET /api/v1/health` | **200 OK** |
| Autenticación `POST /api/v1/auth/login` y `GET /api/v1/auth/me` con JWT | **200 OK** |
| Protección de rutas privadas sin token (`GET /api/v1/auth/me`) | **401 Unauthorized** |
| Consulta de estadísticas, caso destacado (`HNP-2026-001`), catálogos y biblioteca | **200 OK** |
| Compilación de producción Frontend (`vite build`) | **Exitosa** (`1656` módulos) |

---

## 5. PROCEDIMIENTO DE ARRANQUE LOCAL

```powershell
# Terminal 1: Backend API
cd backend
npm.cmd run dev

# Terminal 2: Frontend Backoffice
cd frontend
npm.cmd run dev
```

Acceso en navegador: `http://localhost:5173/admin`

---

*Con este entregable concluye formalmente la **Fase 2 (Base de Datos y Panel Administrativo)** del proyecto **Radar Ciudadano HNP**.*
