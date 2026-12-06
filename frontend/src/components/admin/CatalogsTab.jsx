import { useState } from 'react';

const LOCALIDAD_TIPOS = [
    'ZONA_CENTRO',
    'COLONIA',
    'BARRIO',
    'EJIDO',
    'RANCHERIA',
    'POBLADO',
    'FRACCIONAMIENTO',
];

export default function CatalogsTab({
    catalogos,
    onAddCategoria,
    onToggleCategoria,
    onAddCentro,
    onToggleCentro,
    onAddLocalidad,
    onToggleLocalidad,
}) {
    const [newCat, setNewCat] = useState({ nombre: '', color_hex: '#2563EB' });
    const [newCentro, setNewCentro] = useState({ nombre: '', descripcion: '' });
    const [newLoc, setNewLoc] = useState({ centro_integrador_id: '', nombre: '', tipo: 'COLONIA' });
    const [error, setError] = useState('');

    const runAction = async (fn) => {
        setError('');
        try {
            await fn();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Error al guardar en catálogo');
        }
    };

    return (
        <div>
            {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                    {error}
                </div>
            )}

            <div className="grid md:grid-cols-3 gap-6">
                {/* Categorías */}
                <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-3">Categorías de Reporte</h3>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            runAction(async () => {
                                await onAddCategoria(newCat);
                                setNewCat({ nombre: '', color_hex: '#2563EB' });
                            });
                        }}
                        className="flex gap-2 mb-4"
                    >
                        <input
                            type="text"
                            required
                            placeholder="Ej. Alcantarilla"
                            value={newCat.nombre}
                            onChange={(e) => setNewCat({ ...newCat, nombre: e.target.value })}
                            className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                        <input
                            type="color"
                            value={newCat.color_hex}
                            onChange={(e) => setNewCat({ ...newCat, color_hex: e.target.value })}
                            className="w-10 h-9 border border-slate-300 rounded cursor-pointer"
                        />
                        <button
                            type="submit"
                            className="bg-blue-900 hover:bg-blue-800 text-white px-3 rounded-lg text-sm font-semibold cursor-pointer"
                        >
                            +
                        </button>
                    </form>

                    <ul className="space-y-2 text-sm max-h-72 overflow-y-auto">
                        {catalogos.categorias.map((c) => (
                            <li
                                key={c.id}
                                className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100"
                            >
                                <span className={`flex items-center gap-2 font-medium ${c.activo ? '' : 'opacity-50 line-through'}`}>
                                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color_hex }} />
                                    {c.nombre}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => runAction(() => onToggleCategoria(c))}
                                    className="text-[11px] font-semibold text-slate-600 hover:text-blue-900"
                                >
                                    {c.activo ? 'Desactivar' : 'Activar'}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Centros Integradores */}
                <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-3">Centros Integradores</h3>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            runAction(async () => {
                                await onAddCentro(newCentro);
                                setNewCentro({ nombre: '', descripcion: '' });
                            });
                        }}
                        className="space-y-2 mb-4"
                    >
                        <input
                            type="text"
                            required
                            placeholder="Nombre del Centro Integrador"
                            value={newCentro.nombre}
                            onChange={(e) => setNewCentro({ ...newCentro, nombre: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                        <input
                            type="text"
                            placeholder="Descripción breve (opcional)"
                            value={newCentro.descripcion}
                            onChange={(e) => setNewCentro({ ...newCentro, descripcion: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                        <button
                            type="submit"
                            className="w-full bg-blue-900 hover:bg-blue-800 text-white py-1.5 rounded-lg text-sm font-semibold cursor-pointer"
                        >
                            Agregar Centro
                        </button>
                    </form>

                    <ul className="space-y-2 text-sm max-h-64 overflow-y-auto">
                        {catalogos.centros_integradores.map((ci) => (
                            <li
                                key={ci.id}
                                className="flex items-center justify-between gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100"
                            >
                                <span className={`font-medium ${ci.activo ? '' : 'opacity-50 line-through'}`}>
                                    {ci.nombre}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => runAction(() => onToggleCentro(ci))}
                                    className="text-[11px] font-semibold text-slate-600 hover:text-blue-900 shrink-0"
                                >
                                    {ci.activo ? 'Desactivar' : 'Activar'}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Localidades */}
                <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-3">Localidades / Colonias</h3>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            runAction(async () => {
                                await onAddLocalidad(newLoc);
                                setNewLoc({ centro_integrador_id: '', nombre: '', tipo: 'COLONIA' });
                            });
                        }}
                        className="space-y-2 mb-4"
                    >
                        <select
                            required
                            value={newLoc.centro_integrador_id}
                            onChange={(e) => setNewLoc({ ...newLoc, centro_integrador_id: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        >
                            <option value="">Selecciona Centro Integrador...</option>
                            {catalogos.centros_integradores.map((ci) => (
                                <option key={ci.id} value={ci.id}>
                                    {ci.nombre}
                                </option>
                            ))}
                        </select>
                        <input
                            required
                            placeholder="Nombre de Colonia, Ejido o Ranchería"
                            value={newLoc.nombre}
                            onChange={(e) => setNewLoc({ ...newLoc, nombre: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm"
                        />
                        <select
                            value={newLoc.tipo}
                            onChange={(e) => setNewLoc({ ...newLoc, tipo: e.target.value })}
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        >
                            {LOCALIDAD_TIPOS.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            className="w-full bg-blue-900 hover:bg-blue-800 text-white py-1.5 rounded-lg text-sm font-semibold cursor-pointer"
                        >
                            Agregar Localidad
                        </button>
                    </form>

                    <ul className="space-y-2 text-sm max-h-60 overflow-y-auto">
                        {catalogos.localidades.map((l) => (
                            <li
                                key={l.id}
                                className="flex items-center justify-between gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100"
                            >
                                <div className={l.activo ? '' : 'opacity-50 line-through'}>
                                    <p className="font-medium">{l.nombre}</p>
                                    <p className="text-[11px] text-slate-500">{l.tipo}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => runAction(() => onToggleLocalidad(l))}
                                    className="text-[11px] font-semibold text-slate-600 hover:text-blue-900 shrink-0"
                                >
                                    {l.activo ? 'Desactivar' : 'Activar'}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
