# MODELO ENTIDAD-RELACIÓN (ERD) Y DICCIONARIO DE DATOS

**Plataforma Web:** Radar Ciudadano HNP – Archivo Digital y Observatorio Comunitario  
**Proyecto:** Hechos No Palabras (HNP) – Cunduacán, Tabasco  
**Unidad Receptora:** ALLS BASIC SUPPLY COMPANY SA DE CV  
**Estudiante / Desarrollador:** Yesenia Sarai Martínez Collado  
**Responsable del Proyecto:** Alexis Miguel Lazo Fuentes  
**Fase de Desarrollo:** Fase 2 – Base de Datos y Panel Administrativo (Semanas 3 a 5\)  
**Motor de Base de Datos:** PostgreSQL 15+

---

## 1\. DIAGRAMA ENTIDAD-RELACIÓN (ERD)

El diseño relacional garantiza la integridad referencial de los expedientes ciudadanos, la trazabilidad cronológica de cada gestión, la clasificación territorial por Centros Integradores y Localidades de Cunduacán, y el soporte multimedia desacoplado mediante URLs de almacenamiento en la nube.

```mermaid
erDiagram
    USUARIOS_ADMIN ||--o{ CRONOLOGIA_CASOS : "registra avances"
    USUARIOS_ADMIN ||--o{ BIBLIOTECA_DOCUMENTOS : "publica"
    CATEGORIAS ||--o{ CASOS : "clasifica"
    ESTADOS_CASO ||--o{ CASOS : "define estado"
    CENTROS_INTEGRADORES ||--o{ LOCALIDADES : "agrupa"
    CENTROS_INTEGRADORES ||--o{ CASOS : "ubica zona"
    LOCALIDADES ||--o{ CASOS : "ubica localidad"
    CASOS ||--o{ EVIDENCIAS : "contiene fotos"
    CASOS ||--o{ CRONOLOGIA_CASOS : "tiene historial"

    USUARIOS_ADMIN {
        uuid id PK
        varchar nombre_completo
        varchar email UK
        varchar password_hash
        varchar rol
        boolean activo
        timestamp created_at
    }

    CATEGORIAS {
        serial id PK
        varchar nombre UK
        varchar slug UK
        varchar color_hex
        varchar icono
        boolean activo
    }

    ESTADOS_CASO {
        serial id PK
        varchar nombre UK
        varchar color_badge
        int orden
    }

    CENTROS_INTEGRADORES {
        serial id PK
        varchar nombre UK
        text descripcion
        boolean activo
    }

    LOCALIDADES {
        serial id PK
        int centro_integrador_id FK
        varchar nombre
        varchar tipo
        boolean activo
    }

    CASOS {
        uuid id PK
        varchar folio_id UK
        varchar titulo
        text descripcion
        int categoria_id FK
        int status_id FK
        int centro_integrador_id FK
        int localidad_id FK
        decimal latitude
        decimal longitude
        varchar direccion_referencia
        varchar reportante_nombre
        varchar reportante_email
        text resultado_documentado
        boolean visible_publico
        timestamp fecha_reporte_cliente
        timestamp created_at
        timestamp updated_at
    }

    EVIDENCIAS {
        uuid id PK
        uuid caso_id FK
        varchar tipo_evidencia
        text url_archivo
        text storage_key
        varchar descripcion_foto
        int orden
        timestamp created_at
    }

    CRONOLOGIA_CASOS {
        uuid id PK
        uuid caso_id FK
        int status_anterior_id FK
        int status_nuevo_id FK
        uuid admin_id FK
        text comentario_seguimiento
        timestamp fecha_evento
    }

    BIBLIOTECA_DOCUMENTOS {
        uuid id PK
        uuid admin_id FK
        varchar titulo
        text descripcion
        varchar categoria_doc
        varchar tipo_archivo
        text url_archivo
        text storage_key
        bigint tamano_bytes
        date fecha_publicacion
        boolean activo
        timestamp created_at
    }
```

&nbsp;

---

## 2\. DICCIONARIO DE DATOS

### 2.1 Tabla `usuarios_admin`

Almacena las cuentas autorizadas del equipo del Observatorio Comunitario para acceder al Panel Administrativo (Backoffice).

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único del administrador. |
| `nombre_completo` | `VARCHAR(150)` | `NOT NULL` | Nombre del moderador o administrador. |
| `email` | `VARCHAR(150)` | `UNIQUE`, `NOT NULL` | Correo institucional de inicio de sesión. |
| `password_hash` | `TEXT` | `NOT NULL` | Contraseña cifrada mediante `bcrypt`. |
| `rol` | `VARCHAR(30)` | `NOT NULL`, `DEFAULT 'MODERADOR'` | Nivel de privilegios (`SUPERADMIN`, `MODERADOR`). |
| `activo` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Permite desactivar cuentas sin perder historial. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Fecha de creación del usuario. |

---

### 2.2 Tabla `categorias`

Catálogo de problemáticas urbanas y comunitarias, vinculado directamente a la simbología de pines del Mapa Ciudadano (`Leaflet.js`).

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador numérico autoincremental. |
| `nombre` | `VARCHAR(80)` | `UNIQUE`, `NOT NULL` | Nombre de la categoría (ej. *Luminarias*, *Baches*, *Drenaje*). |
| `slug` | `VARCHAR(80)` | `UNIQUE`, `NOT NULL` | Identificador limpio para URLs y filtros. |
| `color_hex` | `VARCHAR(7)` | `NOT NULL` | Código de color del marcador en mapa (ej. `#EAB308`, `#D97706`). |
| `icono` | `VARCHAR(50)` | `NOT NULL` | Nombre del icono UI asociado a la categoría. |
| `activo` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Estado de disponibilidad en formularios. |

---

### 2.3 Tabla `estados_caso`

Catálogo controlado de los estados del ciclo de vida de un expediente ciudadano.

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador numérico (`1` a `4`). |
| `nombre` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | Estado: *Sin atención*, *En seguimiento*, *Atendido*, *Cerrado*. |
| `color_badge` | `VARCHAR(20)` | `NOT NULL` | Color visual de etiqueta (`red`, `amber`, `blue`, `green`). |
| `orden` | `INT` | `NOT NULL` | Orden lógico de progresión del caso. |

---

### 2.4 Tabla `centros_integradores` y `localidades`

Estructura territorial oficial del municipio de Cunduacán, Tabasco para filtrado geográfico.

**`centros_integradores`:**

* `id` (`SERIAL`, PK): Identificador único.  
* `nombre` (`VARCHAR(120)`, UNIQUE, NOT NULL): Nombre del Centro Integrador (ej. *Zona Centro*, *Cucuyulapa*, *Tulipán*, *Huimango*, *Libertad*).  
* `descripcion` (`TEXT`, NULL): Referencia de cobertura territorial.  
* `activo` (`BOOLEAN`, DEFAULT `TRUE`).

**`localidades`:**

* `id` (`SERIAL`, PK): Identificador único.  
* `centro_integrador_id` (`INT`, FK $\rightarrow$ `centros_integradores(id)`, NOT NULL): Centro integrador al que pertenece.  
* `nombre` (`VARCHAR(150)`, NOT NULL): Nombre de la colonia, barrio, ejido o ranchería.  
* `tipo` (`VARCHAR(40)`, NOT NULL): Clasificación (*Colonia*, *Barrio*, *Ejido*, *Ranchería*, *Poblado*).  
* `activo` (`BOOLEAN`, DEFAULT `TRUE`).

---

### 2.5 Tabla `casos` (Entidad Principal)

Almacena el núcleo documental y geográfico de cada reporte registrado en el Observatorio.

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador interno único. |
| `folio_id` | `VARCHAR(25)` | `UNIQUE`, `NOT NULL` | Folio público autogenerado vía trigger (ej. `HNP-2026-001`). |
| `titulo` | `VARCHAR(200)` | `NOT NULL` | Título breve del reporte ciudadano. |
| `descripcion` | `TEXT` | `NOT NULL` | Narrativa detallada de la problemática. |
| `categoria_id` | `INT` | `FK -> categorias(id)`, `NOT NULL` | Clasificación del problema. |
| `status_id` | `INT` | `FK -> estados_caso(id)`, `DEFAULT 1` | Estado actual del expediente. |
| `centro_integrador_id` | `INT` | `FK -> centros_integradores(id)`, `NULL` | Centro integrador asignado por georreferencia o moderación. |
| `localidad_id` | `INT` | `FK -> localidades(id)`, `NULL` | Localidad específica dentro de Cunduacán. |
| `latitude` | `DECIMAL(10, 8)` | `NOT NULL` | Latitud GPS exacta del punto reportado. |
| `longitude` | `DECIMAL(11, 8)` | `NOT NULL` | Longitud GPS exacta del punto reportado. |
| `direccion_referencia` | `VARCHAR(255)` | `NULL` | Calle, esquina o referencia visual cercana. |
| `reportante_nombre` | `VARCHAR(120)` | `NULL` | Opcional (garantiza derecho al anonimato). |
| `reportante_email` | `VARCHAR(150)` | `NULL` | Opcional para notificaciones de seguimiento. |
| `resultado_documentado` | `TEXT` | `NULL` | Resolución final documentada por el observatorio. |
| `visible_publico` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Control de visibilidad pública tras moderación. |
| `fecha_reporte_cliente` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Marca de tiempo real de captura (crucial para reportes *Offline*). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Fecha de inserción en base de datos. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Última actualización del expediente. |

---

### 2.6 Tabla `evidencias`

Almacena las referencias a fotografías alojadas en Cloudflare R2 / Object Storage, diferenciando entre el estado inicial (`ANTES`) y el estado resuelto (`DESPUES`).

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador de la evidencia. |
| `caso_id` | `UUID` | `FK -> casos(id) ON DELETE CASCADE` | Expediente al que pertenece la fotografía. |
| `tipo_evidencia` | `VARCHAR(20)` | `CHECK IN ('ANTES', 'DESPUES', 'SEGUIMIENTO')` | Clasificación visual para comparativos Rojo/Verde. |
| `url_archivo` | `TEXT` | `NOT NULL` | URL pública optimizada en CDN (WebP/JPEG). |
| `storage_key` | `TEXT` | `NOT NULL` | Clave interna del objeto en el bucket S3/R2. |
| `descripcion_foto` | `VARCHAR(200)` | `NULL` | Pie de foto opcional. |
| `orden` | `INT` | `NOT NULL`, `DEFAULT 1` | Orden de despliegue en galería. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Fecha de carga de la evidencia. |

---

### 2.7 Tabla `cronologia_casos`

Bitácora inmutable de avances, gestiones comunitarias y cambios de estado de cada caso.

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador del evento cronológico. |
| `caso_id` | `UUID` | `FK -> casos(id) ON DELETE CASCADE` | Expediente asociado. |
| `status_anterior_id` | `INT` | `FK -> estados_caso(id)`, `NULL` | Estado previo al cambio. |
| `status_nuevo_id` | `INT` | `FK -> estados_caso(id)`, `NOT NULL` | Estado resultante de la acción. |
| `admin_id` | `UUID` | `FK -> usuarios_admin(id)`, `NULL` | Moderador que documentó el avance (`NULL` en creación inicial). |
| `comentario_seguimiento` | `TEXT` | `NOT NULL` | Descripción pública de la gestión realizada. |
| `fecha_evento` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Fecha y hora del suceso en la línea de tiempo. |

---

### 2.8 Tabla `biblioteca_documentos`

Repositorio público de acuerdos comunitarios, informes, infografías y marco normativo.

| Columna | Tipo de Dato | Restricciones | Descripción |
| :---- | :---- | :---- | :---- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único del documento. |
| `admin_id` | `UUID` | `FK -> usuarios_admin(id)`, `NOT NULL` | Administrador que publicó el recurso. |
| `titulo` | `VARCHAR(200)` | `NOT NULL` | Título del documento público. |
| `descripcion` | `TEXT` | `NOT NULL` | Síntesis informativa mostrada en la tarjeta. |
| `categoria_doc` | `VARCHAR(80)` | `NOT NULL` | Clasificación (ej. *Informes*, *Acuerdos*, *Infografías*, *Normatividad*). |
| `tipo_archivo` | `VARCHAR(20)` | `NOT NULL` | Formato (`PDF`, `IMAGEN`, `INFOGRAFIA`). |
| `url_archivo` | `TEXT` | `NOT NULL` | Enlace público de descarga en CDN. |
| `storage_key` | `TEXT` | `NOT NULL` | Ruta interna en Object Storage. |
| `tamano_bytes` | `BIGINT` | `NULL` | Peso del archivo para mostrar al usuario antes de descargar. |
| `fecha_publicacion` | `DATE` | `NOT NULL`, `DEFAULT CURRENT_DATE` | Fecha oficial de publicación. |
| `activo` | `BOOLEAN` | `NOT NULL`, `DEFAULT TRUE` | Visibilidad en el portal público. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Fecha de registro en sistema. |

---

## 3\. AUTOMATIZACIÓN A NIVEL BASE DE DATOS

1. **Generación Automática de Folio Único (`HNP-YYYY-XXX`):** Se implementa una secuencia PostgreSQL (`seq_folio_casos`) y una función disparadora (`trg_generar_folio_caso`) que asigna automáticamente un folio irrepetible con el año en curso y relleno de ceros a la izquierda (ejemplo: `HNP-2026-001`, `HNP-2026-042`) al insertar cualquier caso nuevo.  
2. **Actualización Automática de `updated_at`:** Trigger en la tabla `casos` que actualiza la marca de tiempo cada vez que un moderador edita el expediente o cambia su estado.  
3. **Índices de Alto Rendimiento:** Índices compuestos en `(latitude, longitude)`, `categoria_id`, `status_id` y `centro_integrador_id` para acelerar el filtrado del Mapa Ciudadano y las consultas de estadísticas en tiempo real.