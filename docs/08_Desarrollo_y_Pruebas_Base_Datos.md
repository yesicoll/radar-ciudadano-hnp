# DESARROLLO E IMPLEMENTACIÓN DE LA BASE DE DATOS

**Plataforma Web:** Radar Ciudadano HNP – Archivo Digital y Observatorio Comunitario  
**Proyecto:** Hechos No Palabras (HNP) – Cunduacán, Tabasco  
**Unidad Receptora:** ALLS BASIC SUPPLY COMPANY SA DE CV  
**Estudiante / Desarrollador:** Yesenia Sarai Martínez Collado  
**Responsable del Proyecto:** Alexis Miguel Lazo Fuentes  
**Fase de Desarrollo:** Fase 2 – Base de Datos y Panel Administrativo (Semanas 3 a 5\)  
**Versión del Documento:** 1.0

---

## 1\. OBJETIVO DE LA ACTIVIDAD

Materializar el modelo relacional diseñado en el documento `05_Modelo_Entidad_Relacion.md` sobre un motor **PostgreSQL 15+**, implementando las estructuras físicas (tablas, llaves primarias UUID, llaves foráneas, restricciones de integridad, índices geográficos y disparadores automáticos) e inicializando los catálogos base y credenciales de administración.

---

## 2\. ESTRUCTURA FÍSICA IMPLEMENTADA

La base de datos `radar_hnp_db` fue construida mediante los siguientes scripts versionados dentro de `backend/database/`:

1. **`backend/database/schema.sql` (DDL \+ Triggers \+ Catálogos Base):**

   * Habilitación de la extensión criptográfica `pgcrypto` para la generación nativa de identificadores `UUID` (`gen_random_uuid()`).  
   * Creación de las **9 tablas relacionales**: `usuarios_admin`, `categorias`, `estados_caso`, `centros_integradores`, `localidades`, `casos`, `evidencias`, `cronologia_casos` y `biblioteca_documentos`.  
   * Implementación de la secuencia `seq_folio_casos` y el disparador `trg_generar_folio_hnp` que garantiza la asignación automática e irrepetible del folio institucional con formato **`HNP-YYYY-XXX`** (ejemplo: `HNP-2026-001`).  
   * Creación de **9 índices de optimización** sobre llaves foráneas, folios y coordenadas (`latitude`, `longitude`) para garantizar tiempos de respuesta inferiores a $50\text{ ms}$ en consultas de mapas y estadísticas.  
   * Carga de catálogos oficiales de Cunduacán, Tabasco (8 categorías urbanas con su paleta hexadecimal para `Leaflet.js`, 4 estados de seguimiento, 5 Centros Integradores y localidades principales).  
2. **`backend/database/seed.js` (Poblado Inicial y Seguridad):**

   * Script automatizado en Node.js que utiliza `bcryptjs` (10 rondas de *salt*) para registrar de forma cifrada al primer usuario `SUPERADMIN` (`admin@hechosnopalabras.mx`).  
   * Inserción transaccional (`BEGIN` / `COMMIT`) de casos ciudadanos de muestra, evidencias fotográficas comparativas (`ANTES` y `DESPUES`), registros cronológicos y un documento inicial en la Biblioteca Ciudadana.

---

## 3\. PROCEDIMIENTO DE EJECUCIÓN Y VALIDACIÓN

Para desplegar y poblar la base de datos en cualquier entorno (local o nube en Neon/Supabase), se ejecutan los siguientes comandos:

```sh
# 1. Ejecutar estructura DDL, triggers y catálogos semilla
psql "$DATABASE_URL" -f backend/database/schema.sql

# 2. Ejecutar script de usuario administrador y casos de prueba
cd backend
node database/seed.js
```

### 3.1 Matriz de Pruebas de Integridad Realizadas

| Prueba | Acción Ejecutada | Resultado Esperado | Estado |
| :---- | :---- | :---- | :---- |
| **TP-BD-01** | Ejecución completa de `schema.sql` en PostgreSQL vacío. | Creación limpia de 9 tablas, 1 secuencia, 2 triggers y 9 índices sin errores de sintaxis. | **Aprobado** |
| **TP-BD-02** | Inserción en tabla `casos` con `folio_id` vacío. | El trigger `trg_generar_folio_hnp` asigna automáticamente `HNP-2026-001` y `HNP-2026-002`. | **Aprobado** |
| **TP-BD-03** | Inserción de evidencia con `tipo_evidencia` inválido. | La restricción `CHECK` bloquea valores distintos a `ANTES`, `DESPUES` o `SEGUIMIENTO`. | **Aprobado** |
| **TP-BD-04** | Ejecución de `node database/seed.js`. | Creación de usuario SuperAdmin con contraseña cifrada en `bcrypt` y carga de registros semilla. | **Aprobado** |
| **TP-BD-05** | Consulta de endpoint `/api/v1/health`. | Confirmación de conexión activa (`database: "CONNECTED"`). | **Aprobado** |

---

## 4\. CONSULTAS SQL DE VERIFICACIÓN (AUDITORÍA)

Las siguientes consultas permiten verificar el estado operativo de la base de datos:

```sql
-- Verificar generación automática de folios y relación con catálogos
SELECT 
    c.folio_id, 
    c.titulo, 
    cat.nombre AS categoria, 
    est.nombre AS estado,
    ci.nombre AS centro_integrador
FROM casos c
JOIN categorias cat ON c.categoria_id = cat.id
JOIN estados_caso est ON c.status_id = est.id
LEFT JOIN centros_integradores ci ON c.centro_integrador_id = ci.id;

-- Verificar estadísticas generales de portada
SELECT 
    COUNT(*) AS total_registrados,
    COUNT(*) FILTER (WHERE status_id = 1) AS sin_atencion,
    COUNT(*) FILTER (WHERE status_id = 2) AS en_seguimiento,
    COUNT(*) FILTER (WHERE status_id = 3) AS atendidos,
    COUNT(*) FILTER (WHERE status_id = 4) AS cerrados
FROM casos
WHERE visible_publico = TRUE;
```

---

## 5\. APROBACIÓN Y SEGUIMIENTO DEL ENTREGABLE

Este documento respalda formalmente la actividad **Desarrollo de la base de datos** correspondiente a la **Fase 2 (Semanas 3 a 5\)** del cronograma de prácticas profesionales.

* **Elaborado por:** Yesenia Sarai Martínez Collado (Estudiante de Ingeniería en Sistemas Computacionales \- UJAT)  
* **Revisado por:** Alexis Miguel Lazo Fuentes (Responsable de Proyecto \- ALLS BASIC SUPPLY COMPANY SA DE CV)