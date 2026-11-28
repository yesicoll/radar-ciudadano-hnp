-- ============================================================================
-- BASE DE DATOS: RADAR CIUDADANO HNP / ARCHIVO CIUDADANO HNP
-- Motor: PostgreSQL 15+
-- Proyecto: Observatorio Comunitario Hechos No Palabras - Cunduacán, Tabasco
-- ============================================================================

-- Habilitar extensión para generación de UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLAS DE CATÁLOGOS Y ADMINISTRACIÓN
-- ============================================================================

CREATE TABLE usuarios_admin (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'MODERADOR' CHECK (rol IN ('SUPERADMIN', 'MODERADOR')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(80) UNIQUE NOT NULL,
    slug VARCHAR(80) UNIQUE NOT NULL,
    color_hex VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
    icono VARCHAR(50) NOT NULL DEFAULT 'map-pin',
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE estados_caso (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    color_badge VARCHAR(20) NOT NULL,
    orden INT NOT NULL DEFAULT 1
);

CREATE TABLE centros_integradores (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(120) UNIQUE NOT NULL,
    descripcion TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE localidades (
    id SERIAL PRIMARY KEY,
    centro_integrador_id INT REFERENCES centros_integradores(id) ON DELETE SET NULL,
    nombre VARCHAR(150) NOT NULL,
    tipo VARCHAR(40) NOT NULL DEFAULT 'COLONIA' CHECK (tipo IN ('ZONA_CENTRO', 'COLONIA', 'BARRIO', 'EJIDO', 'RANCHERIA', 'POBLADO', 'FRACCIONAMIENTO')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (centro_integrador_id, nombre)
);

-- ============================================================================
-- 2. TABLA PRINCIPAL: CASOS CIUDADANOS Y FOLIO AUTOMÁTICO
-- ============================================================================

CREATE SEQUENCE seq_folio_casos START WITH 1 INCREMENT BY 1;

CREATE TABLE casos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    folio_id VARCHAR(20) UNIQUE NOT NULL,
    titulo VARCHAR(180) NOT NULL,
    descripcion TEXT NOT NULL,
    categoria_id INT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    status_id INT NOT NULL DEFAULT 1 REFERENCES estados_caso(id) ON DELETE RESTRICT,
    centro_integrador_id INT REFERENCES centros_integradores(id) ON DELETE SET NULL,
    localidad_id INT REFERENCES localidades(id) ON DELETE SET NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    direccion_referencia VARCHAR(255),
    reportante_nombre VARCHAR(120),
    reportante_email VARCHAR(150),
    resultado_documentado TEXT,
    visible_publico BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_reporte_cliente TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Función y Trigger para autogenerar folio institucional (Ej. HNP-2026-001)
CREATE OR REPLACE FUNCTION generar_folio_hnp()
RETURNS TRIGGER AS $$
DECLARE
    anio_actual VARCHAR(4);
    consecutivo VARCHAR(6);
BEGIN
    IF NEW.folio_id IS NULL OR NEW.folio_id = '' THEN
        anio_actual := EXTRACT(YEAR FROM COALESCE(NEW.fecha_reporte_cliente, NOW()))::VARCHAR;
        consecutivo := LPAD(nextval('seq_folio_casos')::VARCHAR, 3, '0');
        NEW.folio_id := 'HNP-' || anio_actual || '-' || consecutivo;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_generar_folio_hnp
BEFORE INSERT ON casos
FOR EACH ROW
EXECUTE FUNCTION generar_folio_hnp();

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION actualizar_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_casos_updated_at
BEFORE UPDATE ON casos
FOR EACH ROW
EXECUTE FUNCTION actualizar_updated_at();

-- ============================================================================
-- 3. TABLAS DEPENDIENTES: EVIDENCIAS, CRONOLOGÍA Y BIBLIOTECA
-- ============================================================================

CREATE TABLE evidencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caso_id UUID NOT NULL REFERENCES casos(id) ON DELETE CASCADE,
    tipo_evidencia VARCHAR(15) NOT NULL DEFAULT 'ANTES' CHECK (tipo_evidencia IN ('ANTES', 'DESPUES', 'SEGUIMIENTO')),
    url_archivo TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    descripcion_foto VARCHAR(255),
    orden INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cronologia_casos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caso_id UUID NOT NULL REFERENCES casos(id) ON DELETE CASCADE,
    status_anterior_id INT REFERENCES estados_caso(id) ON DELETE SET NULL,
    status_nuevo_id INT NOT NULL REFERENCES estados_caso(id) ON DELETE RESTRICT,
    admin_id UUID REFERENCES usuarios_admin(id) ON DELETE SET NULL,
    comentario_seguimiento TEXT NOT NULL,
    fecha_evento TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE biblioteca_documentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES usuarios_admin(id) ON DELETE SET NULL,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    categoria_doc VARCHAR(80) NOT NULL DEFAULT 'INFORME',
    tipo_archivo VARCHAR(20) NOT NULL DEFAULT 'PDF',
    url_archivo TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    tamano_bytes BIGINT,
    fecha_publicacion DATE NOT NULL DEFAULT CURRENT_DATE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. ÍNDICES DE RENDIMIENTO (BÚSQUEDA, FILTROS Y COORDENADAS)
-- ============================================================================

CREATE INDEX idx_casos_folio ON casos(folio_id);
CREATE INDEX idx_casos_categoria ON casos(categoria_id);
CREATE INDEX idx_casos_status ON casos(status_id);
CREATE INDEX idx_casos_centro_integrador ON casos(centro_integrador_id);
CREATE INDEX idx_casos_localidad ON casos(localidad_id);
CREATE INDEX idx_casos_coordenadas ON casos(latitude, longitude);
CREATE INDEX idx_casos_visible ON casos(visible_publico);
CREATE INDEX idx_evidencias_caso ON evidencias(caso_id, tipo_evidencia);
CREATE INDEX idx_cronologia_caso ON cronologia_casos(caso_id, fecha_evento DESC);

-- ============================================================================
-- 5. DATOS SEMILLA INICIALES (SEED DATA - CUNDUACÁN, TABASCO)
-- ============================================================================

INSERT INTO estados_caso (id, nombre, color_badge, orden) VALUES
(1, 'Sin atención', 'red', 1),
(2, 'En seguimiento', 'amber', 2),
(3, 'Atendido', 'green', 3),
(4, 'Cerrado', 'slate', 4);

SELECT setval('estados_caso_id_seq', (SELECT MAX(id) FROM estados_caso));

INSERT INTO categorias (nombre, slug, color_hex, icono) VALUES
('Luminarias', 'luminarias', '#EAB308', 'lightbulb'),
('Baches', 'baches', '#C2410C', 'alert-triangle'),
('Drenaje', 'drenaje', '#2563EB', 'droplets'),
('Áreas Verdes', 'areas-verdes', '#16A34A', 'trees'),
('Reparaciones', 'reparaciones', '#15803D', 'wrench'),
('Alcantarilla', 'alcantarilla', '#0284C7', 'layers'),
('Vialidad', 'vialidad', '#EA580C', 'navigation'),
('Seguridad', 'seguridad', '#DC2626', 'shield-alert');

INSERT INTO centros_integradores (id, nombre, descripcion) VALUES
(1, 'Cabecera Municipal (Zona Centro)', 'Zona urbana principal de Cunduacán, Tabasco'),
(2, 'Centro Integrador Libertad', 'Zona rural y comunidades aledañas a Libertad'),
(3, 'Centro Integrador Huimango', 'Comunidades de Huimango 1ra y 2da Sección'),
(4, 'Centro Integrador Cumuapa', 'Comunidades de Cumuapa y alrededores'),
(5, 'Centro Integrador Cucuyulapa', 'Zona carretero-industrial y poblado Cucuyulapa');

SELECT setval('centros_integradores_id_seq', (SELECT MAX(id) FROM centros_integradores));

INSERT INTO localidades (centro_integrador_id, nombre, tipo) VALUES
(1, 'Cunduacán Centro', 'ZONA_CENTRO'),
(1, 'Colonia Abraham de la Cruz', 'COLONIA'),
(1, 'Colonia Emiliano Zapata', 'COLONIA'),
(1, 'Fraccionamiento Las Fincas', 'FRACCIONAMIENTO'),
(1, 'Barrio San Antonio', 'BARRIO'),
(2, 'Poblado Libertad', 'POBLADO'),
(3, 'Huimango 1ra. Sección', 'RANCHERIA'),
(4, 'Cumuapa 1ra. Sección', 'RANCHERIA'),
(5, 'Poblado Cucuyulapa', 'POBLADO');