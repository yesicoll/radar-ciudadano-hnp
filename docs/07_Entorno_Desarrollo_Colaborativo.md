# CONFIGURACIÓN DEL ENTORNO DE DESARROLLO COLABORATIVO Y ESTRUCTURA BASE

**Plataforma Web:** Radar Ciudadano HNP – Archivo Digital y Observatorio Comunitario  
**Proyecto:** Hechos No Palabras (HNP) – Cunduacán, Tabasco  
**Unidad Receptora:** ALLS BASIC SUPPLY COMPANY SA DE CV  
**Estudiante / Desarrollador:** Yesenia Sarai Martínez Collado  
**Responsable del Proyecto:** Alexis Miguel Lazo Fuentes  
**Fase de Desarrollo:** Fase 2 – Base de Datos y Panel Administrativo (Semanas 3 a 5\)  
**Versión del Documento:** 1.0

---

## 1\. OBJETIVO DEL DOCUMENTO

Establecer los estándares técnicos, herramientas, flujos de control de versiones (Git/GitHub), gestión de variables de entorno y procedimientos de inicialización para garantizar un entorno de desarrollo colaborativo ordenado, reproducible y seguro entre los integrantes del equipo y futuros desarrolladores que den mantenimiento a la plataforma.

---

## 2\. FLUJO DE TRABAJO EN GIT Y GITHUB (BRANCHING STRATEGY)

Para mantener la estabilidad del código y llevar una trazabilidad clara de los avances semanales de prácticas profesionales, el repositorio `radar-ciudadano-hnp` opera bajo un esquema de **Gitflow Simplificado**:

### 2.1 Estructura de Ramas

* **`main` (Producción / Entregables Aprobados):** Contiene únicamente versiones estables, documentación validada y código probado listo para despliegue. Está protegida contra cambios directos sin revisión.  
* **`develop` (Integración / Desarrollo Activo):** Rama principal de trabajo donde se integran las nuevas funcionalidades del Backend, Base de Datos y Frontend antes de pasar a `main`.  
* **Ramas de Características (`feature/...`):** Ramas temporales creadas a partir de `develop` para módulos específicos (ej. `feature/backend-auth`, `feature/panel-admin`).

### 2.2 Convención de Mensajes de Commit (Conventional Commits)

Todos los *commits* registrados en el historial del repositorio siguen el estándar semántico para facilitar la auditoría del expediente técnico:

* `docs(fase-X): ...` $\rightarrow$ Creación o actualización de documentación técnica, SRS, diagramas o manuales.  
* `feat(fase-X): ...` $\rightarrow$ Implementación de nuevas funcionalidades, scripts SQL, endpoints o vistas.  
* `fix(fase-X): ...` $\rightarrow$ Corrección de errores o incidencias detectadas en pruebas.  
* `chore(fase-X): ...` $\rightarrow$ Tareas de configuración, actualización de dependencias o mantenimiento.

---

## 3\. ARQUITECTURA DE DIRECTORIOS DEL REPOSITORIO

El proyecto mantiene un desacoplamiento estricto entre la documentación, el cliente PWA y la API REST del servidor:

```
radar-ciudadano-hnp/
├── docs/                                      # Expediente técnico y documentación
│   ├── 01_SRS_Requerimientos.md
│   ├── 02_Arquitectura_y_Stack.md
│   ├── 03_Mapa_del_Sitio.md
│   ├── 04_Diagrama_General_Sistema.md
│   ├── 05_Modelo_Entidad_Relacion.md
│   ├── 06_Especificacion_APIs_REST.md
│   └── 07_Entorno_Desarrollo_Colaborativo.md
├── backend/                                   # Servidor API REST (Node.js + Express)
│   ├── database/
│   │   └── schema.sql                         # DDL, Triggers y Datos Semilla PostgreSQL
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                          # Pool de conexión a PostgreSQL
│   │   ├── controllers/                       # Lógica de negocio de los endpoints
│   │   ├── middlewares/                       # Validación JWT, Multer y errores
│   │   ├── routes/                            # Definición de rutas /api/v1/*
│   │   ├── services/                          # Integración con Cloudflare R2 (S3)
│   │   └── app.js                             # Configuración de Express y CORS
│   ├── .env.example                           # Plantilla pública de variables de entorno
│   ├── package.json                           # Manifiesto de dependencias Node.js
│   └── server.js                              # Punto de entrada del servidor HTTP
├── frontend/                                  # Cliente SPA / PWA (React + Vite)
├── .gitignore                                 # Exclusión de node_modules, .env y builds
└── README.md                                  # Portada institucional del repositorio
```

---

## 4\. REQUISITOS DEL ENTORNO LOCAL (PREREQUISITOS)

Para levantar el entorno de desarrollo en cualquier estación de trabajo (Windows, Linux o macOS), se requieren las siguientes herramientas base:

| Herramienta | Versión Mínima Recomendada | Propósito en el Proyecto |
| :---- | :---- | :---- |
| **Node.js** | `v20.x LTS` | Entorno de ejecución para Backend (Express) y empaquetador Frontend (Vite). |
| **npm** | `v10.x` | Gestor de paquetes y dependencias (`package-lock.json` sincronizado). |
| **PostgreSQL** | `v15.x` o superior | Motor de base de datos relacional local o conexión remota a Neon.tech / Supabase. |
| **Git** | `v2.40+` | Control de versiones distribuido y sincronización con GitHub. |
| **Visual Studio Code** | Última versión | Editor recomendado con soporte para ESLint, Prettier y terminal integrada. |

---

## 5\. GESTIÓN DE SEGURIDAD Y VARIABLES DE ENTORNO

Por políticas de seguridad informática, **ninguna credencial, contraseña de base de datos o llave secreta JWT se almacena en el repositorio de GitHub**.

1. El archivo `.gitignore` en la raíz excluye explícitamente todos los archivos `.env` y `.env.*` (a excepción de `.env.example`).  
2. Se incluye la plantilla `backend/.env.example` con las claves requeridas documentadas:

| Variable | Descripción | Ejemplo de Valor |
| :---- | :---- | :---- |
| `PORT` | Puerto local de escucha de la API Express. | `4000` |
| `NODE_ENV` | Entorno de ejecución (`development` / `production`). | `development` |
| `FRONTEND_URL` | Origen permitido por la política CORS. | `http://localhost:5173` |
| `DATABASE_URL` | Cadena de conexión URI hacia PostgreSQL. | `postgresql://user:pass@localhost:5432/radar_hnp_db` |
| `JWT_SECRET` | Clave privada para firmar tokens de sesión del Backoffice. | `clave_secreta_hnp_2026` |
| `JWT_EXPIRES_IN` | Tiempo de validez de la sesión administrativa. | `8h` |
| `R2_ACCOUNT_ID` | Identificador de cuenta de almacenamiento Cloudflare R2. | `a1b2c3d4e5f6...` |
| `R2_ACCESS_KEY_ID` | Llave pública de acceso al bucket S3/R2. | `access_key_ejemplo` |
| `R2_SECRET_ACCESS_KEY` | Llave secreta de acceso al bucket S3/R2. | `secret_key_ejemplo` |
| `R2_BUCKET_NAME` | Nombre del contenedor multimedia en la nube. | `radar-hnp-evidencias` |
| `R2_PUBLIC_URL` | Dominio CDN público para servir evidencias WebP y PDFs. | `https://pub-ejemplo.r2.dev` |

---

## 6\. PROCEDIMIENTO DE INICIALIZACIÓN DEL BACKEND Y BASE DE DATOS

Para replicar el entorno desde cero tras clonar el repositorio:

### Paso 1: Clonación del Repositorio

```sh
git clone https://github.com/<usuario>/radar-ciudadano-hnp.git
cd radar-ciudadano-hnp
git checkout develop
```

### Paso 2: Creación y Poblado de la Base de Datos PostgreSQL

1. Crear la base de datos vacía en PostgreSQL (`radar_hnp_db`) o crear un proyecto gratuito en **Neon.tech / Supabase**.  
2. Ejecutar el script maestro ubicado en `backend/database/schema.sql` para generar las 9 tablas, índices, secuencia de folios (`HNP-2026-XXX`), triggers y catálogos semilla de Cunduacán, Tabasco:

```sh
psql -U postgres -d radar_hnp_db -f backend/database/schema.sql
```

### Paso 3: Instalación y Ejecución del Servidor API

```sh
cd backend
cp .env.example .env
# Editar .env con las credenciales reales de PostgreSQL y JWT
npm install
npm run dev
```

### Paso 4: Verificación del Entorno (Health Check)

Abrir en el navegador o cliente HTTP la ruta `http://localhost:4000/api/v1/health`. Una configuración exitosa retorna:

```json
{
  "status": "OK",
  "service": "API Radar Ciudadano HNP",
  "database": "CONNECTED"
}
```

---

## 7\. APROBACIÓN Y SEGUIMIENTO DEL ENTREGABLE

Este documento respalda formalmente la actividad **Configuración del entorno de desarrollo colaborativo** correspondiente a la **Fase 2 (Semanas 3 a 5\)** del cronograma de prácticas profesionales.

* **Elaborado por:** Yesenia Sarai Martínez Collado (Estudiante de Ingeniería en Sistemas Computacionales \- UJAT)  
* **Revisado por:** Alexis Miguel Lazo Fuentes (Responsable de Proyecto \- ALLS BASIC SUPPLY COMPANY SA DE CV)