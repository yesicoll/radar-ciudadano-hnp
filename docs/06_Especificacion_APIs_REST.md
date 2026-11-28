# ESPECIFICACIÓN DE APIS REST (CONTRATOS FRONTEND – BACKEND)

**Plataforma Web:** Radar Ciudadano HNP – Archivo Digital y Observatorio Comunitario  
**Proyecto:** Hechos No Palabras (HNP) – Cunduacán, Tabasco  
**Unidad Receptora:** ALLS BASIC SUPPLY COMPANY SA DE CV  
**Estudiante / Desarrollador:** Yesenia Sarai Martínez Collado  
**Responsable del Proyecto:** Alexis Miguel Lazo Fuentes  
**Fase de Desarrollo:** Fase 2 – Base de Datos y Panel Administrativo (Semanas 3 a 5\)  
**Versión de API:** `v1` (`/api/v1`)

---

## 1\. CONVENCIONES GENERALES DE LA API

* **URL Base (Desarrollo):** `http://localhost:4000/api/v1`  
* **Formato de Intercambio:** `application/json` (excepto rutas de carga de archivos que utilizan `multipart/form-data`).  
* **Autenticación:** Bearer Token mediante **JWT** en la cabecera HTTP para rutas protegidas del Panel Administrativo:  
  ```http
  Authorization: Bearer <token_jwt>
  ```  
* **Estructura Estándar de Respuesta:** Todas las respuestas de la API siguen un formato uniforme para facilitar el manejo en React:

```json
{
  "ok": true,
  "message": "Operación realizada con éxito",
  "data": { ... },
  "meta": { "page": 1, "limit": 12, "total": 48 }
}
```

### Códigos de Estado HTTP Utilizados

* `200 OK`: Consulta o actualización exitosa.  
* `201 Created`: Recurso creado exitosamente (nuevo reporte, evidencia o documento).  
* `400 Bad Request`: Error de validación en los datos enviados o coordenadas fuera de rango.  
* `401 Unauthorized`: Token JWT ausente, inválido o expirado.  
* `403 Forbidden`: El rol del usuario no tiene permisos para la acción.  
* `404 Not Found`: Folio o recurso no encontrado.  
* `429 Too Many Requests`: Límite de peticiones excedido (*Rate Limiting* anti-spam).  
* `500 Internal Server Error`: Error inesperado en el servidor o base de datos.

---

## 2\. MÓDULO DE AUTENTICACIÓN (`/api/v1/auth`)

### 2.1 Iniciar Sesión (Backoffice)

* **Endpoint:** `POST /api/v1/auth/login`  
* **Acceso:** Público  
* **Body (`application/json`):**

```json
{
  "email": "admin@hechosnopalabras.mx",
  "password": "PasswordSeguro2026!"
}
```

* **Respuesta `200 OK`:**

```json
{
  "ok": true,
  "message": "Inicio de sesión exitoso",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "usuario": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "nombre_completo": "Moderador HNP Cunduacán",
      "email": "admin@hechosnopalabras.mx",
      "rol": "SUPERADMIN"
    }
  }
}
```

### 2.2 Verificar Sesión Activa

* **Endpoint:** `GET /api/v1/auth/me`  
* **Acceso:** Privado (Requiere JWT)  
* **Respuesta `200 OK`:** Devuelve los datos actualizados del administrador autenticado.

---

## 3\. MÓDULO DE CASOS CIUDADANOS (`/api/v1/casos`)

### 3.1 Obtener Estadísticas Generales (Portada)

* **Endpoint:** `GET /api/v1/casos/estadisticas`  
* **Acceso:** Público  
* **Descripción:** Alimenta los contadores de la página de inicio.  
* **Respuesta `200 OK`:**

```json
{
  "ok": true,
  "data": {
    "total_registrados": 124,
    "sin_atencion": 38,
    "en_seguimiento": 41,
    "atendidos": 30,
    "cerrados": 15
  }
}
```

### 3.2 Obtener Último Caso Resuelto (Tarjeta Antes y Después)

* **Endpoint:** `GET /api/v1/casos/destacado`  
* **Acceso:** Público  
* **Descripción:** Retorna el caso atendido/cerrado más reciente que cuente con evidencia `ANTES` y `DESPUES` para renderizar en el Hero de la portada.  
* **Respuesta `200 OK`:**

```json
{
  "ok": true,
  "data": {
    "folio_id": "HNP-2026-018",
    "titulo": "Reparación de socavón en Calle Las Flores",
    "localidad": "Cunduacán Centro",
    "evidencia_antes": "https://cdn.hechosnopalabras.mx/casos/hnp-2026-018-antes.webp",
    "evidencia_despues": "https://cdn.hechosnopalabras.mx/casos/hnp-2026-018-despues.webp"
  }
}
```

### 3.3 Listar y Filtrar Casos (Catálogo y Mapa Ciudadano)

* **Endpoint:** `GET /api/v1/casos`  
* **Acceso:** Público (Solo devuelve `visible_publico = true`; si envía token JWT de admin devuelve todos).  
* **Query Params Opcionales:**  
  * `search`: Búsqueda por texto en título, descripción o folio (`?search=HNP-2026`).  
  * `categoria_id`: Filtrar por categoría (`?categoria_id=2`).  
  * `status_id`: Filtrar por estado (`?status_id=1`).  
  * `centro_integrador_id`: Filtrar por Centro Integrador (`?centro_integrador_id=1`).  
  * `localidad_id`: Filtrar por localidad.  
  * `modo`: Si es `?modo=mapa`, omite la paginación y devuelve coordenadas ligeras para pintar todos los pines en Leaflet.js.  
  * `page` y `limit`: Control de paginación (por defecto `page=1&limit=12`).  
* **Respuesta `200 OK`:**

```json
{
  "ok": true,
  "data": [
    {
      "id": "a1b2c3d4-...",
      "folio_id": "HNP-2026-042",
      "titulo": "Bache profundo en Av. Pedro Méndez",
      "categoria": { "id": 2, "nombre": "Baches", "color_hex": "#C2410C", "icono": "alert-triangle" },
      "estado": { "id": 1, "nombre": "Sin atención", "color_badge": "red" },
      "centro_integrador": "Cabecera Municipal (Zona Centro)",
      "localidad": "Cunduacán Centro",
      "latitude": 18.064512,
      "longitude": -93.172405,
      "foto_principal": "https://cdn.hechosnopalabras.mx/casos/hnp-2026-042-1.webp",
      "fecha_reporte_cliente": "2026-11-10T14:30:00Z"
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 42, "total_pages": 4 }
}
```

### 3.4 Obtener Expediente Completo por Folio

* **Endpoint:** `GET /api/v1/casos/:folio`  
* **Acceso:** Público  
* **Ejemplo:** `GET /api/v1/casos/HNP-2026-042`  
* **Respuesta `200 OK`:** Incluye todos los datos del caso, arreglo de `evidencias` (separadas por `ANTES`, `DESPUES`, `SEGUIMIENTO`) y arreglo de `cronologia` ordenado cronológicamente.

### 3.5 Crear Nuevo Reporte Ciudadano (Soporta Sync Offline)

* **Endpoint:** `POST /api/v1/casos`  
* **Acceso:** Público (Protegido con *Rate Limiting*)  
* **Content-Type:** `multipart/form-data`  
* **Campos del Formulario:**  
  * `titulo` (String, Obligatorio)  
  * `descripcion` (String, Obligatorio)  
  * `categoria_id` (Integer, Obligatorio)  
  * `latitude` (Decimal, Obligatorio)  
  * `longitude` (Decimal, Obligatorio)  
  * `direccion_referencia` (String, Opcional)  
  * `reportante_nombre` (String, Opcional)  
  * `reportante_email` (String, Opcional)  
  * `fecha_reporte_cliente` (ISO Date String, Opcional \- enviado por IndexedDB cuando se sincroniza desde modo Offline)  
  * `evidencias` (File\[\], Máximo 3 imágenes WebP/JPEG comprimidas)  
* **Respuesta `201 Created`:**

```json
{
  "ok": true,
  "message": "Reporte registrado correctamente",
  "data": {
    "id": "f9e8d7c6-...",
    "folio_id": "HNP-2026-043",
    "estado": "Sin atención"
  }
}
```

### 3.6 Actualizar Datos y Visibilidad del Caso (Admin)

* **Endpoint:** `PUT /api/v1/casos/:id`  
* **Acceso:** Privado (Requiere JWT)  
* **Body (`application/json`):** Permite editar `titulo`, `descripcion`, `categoria_id`, `centro_integrador_id`, `localidad_id`, `direccion_referencia`, `resultado_documentado` y `visible_publico`.

### 3.7 Cambiar Estado y Registrar Avance en Cronología (Admin)

* **Endpoint:** `PUT /api/v1/casos/:id/status`  
* **Acceso:** Privado (Requiere JWT)  
* **Body (`application/json`):**

```json
{
  "status_nuevo_id": 3,
  "comentario_seguimiento": "Personal de obras públicas concluyó el bacheo con mezcla asfáltica.",
  "resultado_documentado": "Vialidad rehabilitada al 100%."
}
```

* **Respuesta `200 OK`:** Actualiza el estado en `casos` e inserta automáticamente el registro histórico en `cronologia_casos`.

### 3.8 Subir Evidencia Fotográfica "DESPUÉS" o "SEGUIMIENTO" (Admin)

* **Endpoint:** `POST /api/v1/casos/:id/evidencias`  
* **Acceso:** Privado (Requiere JWT)  
* **Content-Type:** `multipart/form-data`  
* **Campos:** `tipo_evidencia` (`DESPUES` o `SEGUIMIENTO`), `descripcion_foto` (String), `archivo` (File WebP/JPEG).

---

## 4\. MÓDULO DE CATÁLOGOS (`/api/v1/catalogos`)

### 4.1 Obtener Todos los Catálogos Iniciales (Carga Rápida PWA)

* **Endpoint:** `GET /api/v1/catalogos`  
* **Acceso:** Público (Cacheable por el Service Worker)  
* **Descripción:** Devuelve en una sola petición las listas activas de `categorias`, `estados_caso`, `centros_integradores` y `localidades` para poblar selectores y filtros del mapa sin hacer múltiples llamadas.

### 4.2 Administración de Catálogos (Admin CRUD)

* **Endpoints Privados (Requieren JWT):**  
  * `POST /api/v1/catalogos/categorias` \| `PUT /api/v1/catalogos/categorias/:id`  
  * `POST /api/v1/catalogos/centros-integradores` \| `PUT /api/v1/catalogos/centros-integradores/:id`  
  * `POST /api/v1/catalogos/localidades` \| `PUT /api/v1/catalogos/localidades/:id`

---

## 5\. MÓDULO DE BIBLIOTECA CIUDADANA (`/api/v1/biblioteca`)

### 5.1 Consultar Documentos Públicos

* **Endpoint:** `GET /api/v1/biblioteca`  
* **Acceso:** Público  
* **Query Params:** `?categoria_doc=INFORME&search=presupuesto`  
* **Respuesta `200 OK`:** Lista de documentos activos con `id`, `titulo`, `descripcion`, `categoria_doc`, `tipo_archivo`, `url_archivo`, `tamano_bytes` y `fecha_publicacion`.

### 5.2 Publicar Nuevo Documento (Admin)

* **Endpoint:** `POST /api/v1/biblioteca`  
* **Acceso:** Privado (Requiere JWT)  
* **Content-Type:** `multipart/form-data`  
* **Campos:** `titulo`, `descripcion`, `categoria_doc`, `fecha_publicacion`, `archivo` (PDF o Imagen $\le 15\text{ MB}$).

### 5.3 Eliminar Documento (Admin)

* **Endpoint:** `DELETE /api/v1/biblioteca/:id`  
* **Acceso:** Privado (Requiere JWT)  
* **Acción:** Elimina el archivo físico en Cloudflare R2 (`storage_key`) y borra o desactiva el registro en PostgreSQL.