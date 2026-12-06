import { useState } from 'react';
import { X } from 'lucide-react';

const INITIAL_FORM = {
    titulo: '',
    descripcion: '',
    categoria_id: '',
    status_id: 1,
    centro_integrador_id: '',
    localidad_id: '',
    latitude: '18.065210',
    longitude: '-93.171890',
    direccion_referencia: '',
    visible_publico: true,
};

export default function CaseCreateModal({ catalogos, onClose, onSubmit }) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const localidadesFiltradas = form.centro_integrador_id
        ? catalogos.localidades.filter(
              (l) => String(l.centro_integrador_id) === String(form.centro_integrador_id)
          )
        : catalogos.localidades;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);
        try {
            await onSubmit(form);
            setForm(INITIAL_FORM);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Error al registrar el caso');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-3">
                    <div>
                        <h3 className="font-bold text-lg text-slate-900">Registrar Caso Ciudadano</h3>
                        <p className="text-xs text-slate-500">Captura manual (reportes recibidos por Facebook / WhatsApp)</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {error && (
                    <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 text-sm">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Título del Reporte *</label>
                        <input
                            required
                            placeholder="Ej. Bache profundo en Av. Pedro Méndez"
                            value={form.titulo}
                            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-800 outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción *</label>
                        <textarea
                            required
                            rows={3}
                            placeholder="Descripción detallada de la problemática"
                            value={form.descripcion}
                            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-800 outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría *</label>
                            <select
                                required
                                value={form.categoria_id}
                                onChange={(e) => setForm({ ...form, categoria_id: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                <option value="">Selecciona categoría...</option>
                                {catalogos.categorias
                                    .filter((c) => c.activo !== false)
                                    .map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.nombre}
                                        </option>
                                    ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Estado Inicial</label>
                            <select
                                value={form.status_id}
                                onChange={(e) => setForm({ ...form, status_id: Number(e.target.value) })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            >
                                {catalogos.estados_caso.map((est) => (
                                    <option key={est.id} value={est.id}>
                                        {est.nombre}
                                    </option>
                                ))}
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
                                {catalogos.centros_integradores
                                    .filter((ci) => ci.activo !== false)
                                    .map((ci) => (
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
                                {localidadesFiltradas
                                    .filter((l) => l.activo !== false)
                                    .map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.nombre}
                                        </option>
                                    ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Dirección o Referencia</label>
                        <input
                            placeholder="Ej. Frente a la escuela primaria, Calle Hidalgo"
                            value={form.direccion_referencia}
                            onChange={(e) => setForm({ ...form, direccion_referencia: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Latitud *</label>
                            <input
                                required
                                type="number"
                                step="any"
                                value={form.latitude}
                                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Longitud *</label>
                            <input
                                required
                                type="number"
                                step="any"
                                value={form.longitude}
                                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2"
                            />
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                        <input
                            type="checkbox"
                            checked={form.visible_publico}
                            onChange={(e) => setForm({ ...form, visible_publico: e.target.checked })}
                            className="rounded border-slate-300"
                        />
                        Publicar inmediatamente en el portal ciudadano
                    </label>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition cursor-pointer"
                    >
                        {saving ? 'Guardando...' : 'Guardar y Generar Folio'}
                    </button>
                </form>
            </div>
        </div>
    );
}
