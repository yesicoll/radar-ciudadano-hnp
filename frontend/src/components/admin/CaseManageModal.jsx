import { useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';

const EVIDENCE_STYLES = {
    ANTES: { border: 'border-red-600', badge: 'bg-red-600' },
    DESPUES: { border: 'border-green-600', badge: 'bg-green-600' },
    SEGUIMIENTO: { border: 'border-slate-500', badge: 'bg-slate-600' },
};

export default function CaseManageModal({
    caso,
    catalogos,
    onClose,
    onUpdateCaso,
    onUploadEvidencia,
    onDeleteEvidencia,
}) {
    const [form, setForm] = useState({
        titulo: caso.titulo || '',
        descripcion: caso.descripcion || '',
        categoria_id: caso.categoria_id || '',
        status_id: caso.status_id || 1,
        centro_integrador_id: caso.centro_integrador_id || '',
        localidad_id: caso.localidad_id || '',
        direccion_referencia: caso.direccion_referencia || '',
        resultado_documentado: caso.resultado_documentado || '',
        visible_publico: caso.visible_publico ?? true,
        comentario_seguimiento: '',
    });

    const [evidenciaFile, setEvidenciaFile] = useState(null);
    const [tipoEvidencia, setTipoEvidencia] = useState('ANTES');
    const [descFoto, setDescFoto] = useState('');
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    const localidadesFiltradas = form.centro_integrador_id
        ? catalogos.localidades.filter(
              (l) => String(l.centro_integrador_id) === String(form.centro_integrador_id)
          )
        : catalogos.localidades;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFeedback({ type: '', text: '' });
        try {
            await onUpdateCaso(caso.id, form);
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err.response?.data?.message || err.message || 'Error al actualizar el caso',
            });
            setSaving(false);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!evidenciaFile) {
            setFeedback({ type: 'error', text: 'Selecciona una fotografía primero.' });
            return;
        }
        setUploading(true);
        setFeedback({ type: '', text: '' });
        try {
            const fd = new FormData();
            fd.append('archivo', evidenciaFile);
            fd.append('tipo_evidencia', tipoEvidencia);
            fd.append('descripcion_foto', descFoto);
            await onUploadEvidencia(caso.id, fd);
            setEvidenciaFile(null);
            setDescFoto('');
            e.target.reset();
            setFeedback({ type: 'ok', text: `Evidencia (${tipoEvidencia}) subida correctamente.` });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err.response?.data?.message || err.message || 'Error al subir la evidencia',
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full p-6 max-h-[92vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-3">
                    <div>
                        <span className="text-xs font-mono font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">
                            {caso.folio_id}
                        </span>
                        <h3 className="font-bold text-lg text-slate-900 mt-1">
                            Seguimiento, Moderación y Evidencias
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {feedback.text && (
                    <div
                        className={`mb-4 p-3 rounded-lg text-xs border ${
                            feedback.type === 'error'
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-green-50 border-green-200 text-green-800'
                        }`}
                    >
                        {feedback.text}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 text-sm mb-6">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Título</label>
                        <input
                            required
                            value={form.titulo}
                            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
                        <textarea
                            required
                            rows={2}
                            value={form.descripcion}
                            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Estado del Caso</label>
                            <select
                                value={form.status_id}
                                onChange={(e) => setForm({ ...form, status_id: Number(e.target.value) })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-semibold bg-white"
                            >
                                {catalogos.estados_caso.map((est) => (
                                    <option key={est.id} value={est.id}>
                                        {est.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría</label>
                            <select
                                value={form.categoria_id}
                                onChange={(e) => setForm({ ...form, categoria_id: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                {catalogos.categorias.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Visibilidad Pública</label>
                            <select
                                value={form.visible_publico ? 'true' : 'false'}
                                onChange={(e) => setForm({ ...form, visible_publico: e.target.value === 'true' })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                <option value="true">Visible en Portal Público</option>
                                <option value="false">Oculto (En revisión / Spam)</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Centro Integrador</label>
                            <select
                                value={form.centro_integrador_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        centro_integrador_id: e.target.value,
                                        localidad_id: '',
                                    })
                                }
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                <option value="">Sin asignar</option>
                                {catalogos.centros_integradores.map((ci) => (
                                    <option key={ci.id} value={ci.id}>
                                        {ci.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Localidad / Colonia</label>
                            <select
                                value={form.localidad_id}
                                onChange={(e) => setForm({ ...form, localidad_id: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                <option value="">Sin asignar</option>
                                {localidadesFiltradas.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Agregar Nota a la Cronología de Seguimiento
                        </label>
                        <input
                            type="text"
                            placeholder="Ej. Se turnó oficio a Obras Públicas del Ayuntamiento..."
                            value={form.comentario_seguimiento}
                            onChange={(e) => setForm({ ...form, comentario_seguimiento: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Resultado Documentado (Al atender/cerrar)
                        </label>
                        <textarea
                            rows={2}
                            placeholder="Describe la solución aplicada..."
                            value={form.resultado_documentado}
                            onChange={(e) => setForm({ ...form, resultado_documentado: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition cursor-pointer"
                    >
                        {saving ? 'Guardando cambios...' : 'Guardar Actualización del Expediente'}
                    </button>
                </form>

                {/* Evidencias Fotográficas ANTES / DESPUÉS */}
                <div className="border-t border-slate-200 pt-4 mb-6">
                    <h4 className="font-bold text-sm text-slate-900 mb-2">
                        Evidencias Fotográficas (Comparativo Antes y Después)
                    </h4>
                    <form
                        onSubmit={handleUpload}
                        className="flex flex-wrap gap-2 items-center mb-4 bg-slate-50 p-3 rounded-xl border border-slate-200"
                    >
                        <select
                            value={tipoEvidencia}
                            onChange={(e) => setTipoEvidencia(e.target.value)}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white"
                        >
                            <option value="ANTES">ANTES (Marco Rojo)</option>
                            <option value="DESPUES">DESPUÉS (Marco Verde)</option>
                            <option value="SEGUIMIENTO">SEGUIMIENTO</option>
                        </select>

                        <input
                            type="text"
                            placeholder="Descripción breve (opcional)"
                            value={descFoto}
                            onChange={(e) => setDescFoto(e.target.value)}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs flex-1 min-w-[160px] bg-white"
                        />

                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setEvidenciaFile(e.target.files?.[0] || null)}
                            className="text-xs max-w-[210px]"
                        />

                        <button
                            type="submit"
                            disabled={uploading}
                            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            {uploading ? 'Subiendo...' : 'Subir Foto'}
                        </button>
                    </form>

                    {caso.evidencias && caso.evidencias.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {caso.evidencias.map((ev) => {
                                const style = EVIDENCE_STYLES[ev.tipo_evidencia] || EVIDENCE_STYLES.SEGUIMIENTO;
                                return (
                                    <div
                                        key={ev.id}
                                        className={`relative border-2 rounded-lg overflow-hidden ${style.border}`}
                                    >
                                        <button
                                            type="button"
                                            title="Eliminar evidencia"
                                            onClick={() => onDeleteEvidencia(caso.id, ev.id)}
                                            className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-red-50 text-red-600 p-1 rounded-md shadow"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                        <img
                                            src={ev.url_archivo}
                                            alt={ev.tipo_evidencia}
                                            className="w-full h-28 object-cover"
                                        />
                                        <div className={`text-center text-[10px] font-bold text-white py-0.5 ${style.badge}`}>
                                            {ev.tipo_evidencia}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-500">Aún no hay fotografías cargadas en este expediente.</p>
                    )}
                </div>

                {/* Cronología del Caso */}
                <div className="border-t border-slate-200 pt-4">
                    <h4 className="font-bold text-sm text-slate-900 mb-2">Historial de Cronología</h4>
                    {caso.cronologia && caso.cronologia.length > 0 ? (
                        <ul className="space-y-2 max-h-44 overflow-y-auto pr-1">
                            {caso.cronologia.map((cr) => (
                                <li
                                    key={cr.id}
                                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex justify-between gap-3"
                                >
                                    <div>
                                        <span className="font-semibold text-blue-900">
                                            {cr.status_nuevo_nombre || `Estado #${cr.status_nuevo_id}`}
                                        </span>
                                        <p className="text-slate-700 mt-0.5">{cr.comentario_seguimiento}</p>
                                    </div>
                                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                                        {new Date(cr.fecha_evento).toLocaleDateString('es-MX')}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-slate-500">Sin entradas de cronología registradas.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
