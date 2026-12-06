import { useCallback, useEffect, useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Edit3,
    Eye,
    EyeOff,
    FileText,
    FolderPlus,
    LogOut,
    MapPin,
    Plus,
    Search,
    Shield,
} from 'lucide-react';
import {
    authApi,
    bibliotecaApi,
    casosApi,
    catalogosApi,
    TOKEN_KEY,
    USER_KEY,
} from '../services/api';
import CaseCreateModal from '../components/admin/CaseCreateModal';
import CaseManageModal from '../components/admin/CaseManageModal';
import CatalogsTab from '../components/admin/CatalogsTab';
import BibliotecaTab from '../components/admin/BibliotecaTab';

const getSavedUser = () => {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
        return null;
    }
};

export default function AdminPanel() {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
    const [adminUser, setAdminUser] = useState(getSavedUser);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loggingIn, setLoggingIn] = useState(false);

    const [activeTab, setActiveTab] = useState('casos');
    const [casos, setCasos] = useState([]);
    const [catalogos, setCatalogos] = useState({
        categorias: [],
        estados_caso: [],
        centros_integradores: [],
        localidades: [],
    });
    const [documentos, setDocumentos] = useState([]);
    const [loading, setLoading] = useState(false);

    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const [showNewModal, setShowNewModal] = useState(false);
    const [selectedCasoId, setSelectedCasoId] = useState(null);

    const handleLogout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setToken('');
        setAdminUser(null);
        setSelectedCasoId(null);
    }, []);

    const fetchAllData = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const [resCasos, resCat, resBib] = await Promise.all([
                casosApi.list({ limit: 100 }),
                catalogosApi.getAll(true),
                bibliotecaApi.list(),
            ]);
            setCasos(resCasos.data || []);
            setCatalogos(
                resCat.data || {
                    categorias: [],
                    estados_caso: [],
                    centros_integradores: [],
                    localidades: [],
                }
            );
            setDocumentos(resBib.data || []);
        } catch (err) {
            if (err.response?.status === 401) {
                handleLogout();
            }
        } finally {
            setLoading(false);
        }
    }, [token, handleLogout]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        setLoggingIn(true);
        try {
            const res = await authApi.login({ email, password });
            const { token: newToken, usuario } = res.data;
            localStorage.setItem(TOKEN_KEY, newToken);
            localStorage.setItem(USER_KEY, JSON.stringify(usuario));
            setToken(newToken);
            setAdminUser(usuario);
        } catch (err) {
            setLoginError(err.response?.data?.message || 'Error al iniciar sesión');
        } finally {
            setLoggingIn(false);
        }
    };

    const handleCreateCaso = async (payload) => {
        await casosApi.create(payload);
        setShowNewModal(false);
        await fetchAllData();
    };

    const handleUpdateCaso = async (id, payload) => {
        await casosApi.update(id, payload);
        setSelectedCasoId(null);
        await fetchAllData();
    };

    const handleUploadEvidencia = async (casoId, formData) => {
        await casosApi.uploadEvidencia(casoId, formData);
        await fetchAllData();
    };

    const handleDeleteEvidencia = async (casoId, evidenciaId) => {
        if (!confirm('¿Eliminar esta fotografía de evidencia?')) return;
        await casosApi.deleteEvidencia(casoId, evidenciaId);
        await fetchAllData();
    };

    const handleAddCategoria = async (payload) => {
        await catalogosApi.createCategoria(payload);
        await fetchAllData();
    };

    const handleToggleCategoria = async (cat) => {
        await catalogosApi.updateCategoria(cat.id, { activo: !cat.activo });
        await fetchAllData();
    };

    const handleAddCentro = async (payload) => {
        await catalogosApi.createCentro(payload);
        await fetchAllData();
    };

    const handleToggleCentro = async (ci) => {
        await catalogosApi.updateCentro(ci.id, { activo: !ci.activo });
        await fetchAllData();
    };

    const handleAddLocalidad = async (payload) => {
        await catalogosApi.createLocalidad(payload);
        await fetchAllData();
    };

    const handleToggleLocalidad = async (loc) => {
        await catalogosApi.updateLocalidad(loc.id, { activo: !loc.activo });
        await fetchAllData();
    };

    const handleUploadDocumento = async (formData) => {
        await bibliotecaApi.upload(formData);
        await fetchAllData();
    };

    const handleDeleteDocumento = async (id) => {
        if (!confirm('¿Retirar este documento de la Biblioteca Ciudadana?')) return;
        await bibliotecaApi.remove(id);
        await fetchAllData();
    };

    if (!token) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-blue-900 text-white p-3 rounded-xl">
                            <Shield className="w-7 h-7" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900">Panel Administrativo</h1>
                            <p className="text-xs text-slate-500">
                                Observatorio Comunitario Hechos No Palabras • Cunduacán, Tab.
                            </p>
                        </div>
                    </div>

                    {loginError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
                            {loginError}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Correo Institucional
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="admin@hechosnopalabras.mx"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-800 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Contraseña
                            </label>
                            <input
                                type="password"
                                required
                                placeholder="Ingresa tu contraseña"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-800 outline-none"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loggingIn}
                            className="w-full bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition cursor-pointer"
                        >
                            {loggingIn ? 'Verificando...' : 'Ingresar al Backoffice'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const totalCasos = casos.length;
    const sinAtencion = casos.filter((c) => c.status_id === 1).length;
    const enSeguimiento = casos.filter((c) => c.status_id === 2).length;
    const atendidos = casos.filter((c) => c.status_id === 3 || c.status_id === 4).length;

    const casosFiltrados = casos.filter((c) => {
        const matchesSearch =
            !searchText.trim() ||
            c.titulo.toLowerCase().includes(searchText.toLowerCase()) ||
            c.folio_id.toLowerCase().includes(searchText.toLowerCase());
        const matchesStatus = !statusFilter || String(c.status_id) === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const selectedCaso = casos.find((c) => c.id === selectedCasoId) || null;

    return (
        <div className="min-h-screen bg-slate-100">
            <header className="bg-slate-900 text-white shadow-md">
                <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Shield className="w-7 h-7 text-amber-400" />
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-lg tracking-tight">Radar Ciudadano HNP</span>
                                <span className="text-xs bg-blue-800 px-2.5 py-0.5 rounded-full">
                                    Backoffice Cunduacán
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-300 hidden sm:inline">
                            Hola, {adminUser?.nombre_completo || adminUser?.email || 'Administrador'}
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                            Salir
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Tarjetas de Indicadores */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-900">
                        <p className="text-xs text-slate-500 uppercase font-semibold">Total Registrados</p>
                        <p className="text-2xl font-bold text-slate-900 mt-1">{totalCasos}</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-red-600">
                        <p className="text-xs text-slate-500 uppercase font-semibold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Sin Atención
                        </p>
                        <p className="text-2xl font-bold text-red-600 mt-1">{sinAtencion}</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-amber-500">
                        <p className="text-xs text-slate-500 uppercase font-semibold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-500" /> En Seguimiento
                        </p>
                        <p className="text-2xl font-bold text-amber-600 mt-1">{enSeguimiento}</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-green-600">
                        <p className="text-xs text-slate-500 uppercase font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> Atendidos / Cerrados
                        </p>
                        <p className="text-2xl font-bold text-green-600 mt-1">{atendidos}</p>
                    </div>
                </div>

                {/* Pestañas */}
                <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-300 pb-3">
                    <button
                        type="button"
                        onClick={() => setActiveTab('casos')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                            activeTab === 'casos'
                                ? 'bg-blue-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                        <MapPin className="w-4 h-4" />
                        Gestión de Casos Ciudadanos
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('catalogos')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                            activeTab === 'catalogos'
                                ? 'bg-blue-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                        <FolderPlus className="w-4 h-4" />
                        Categorías y Centros Integradores
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('biblioteca')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                            activeTab === 'biblioteca'
                                ? 'bg-blue-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                        <FileText className="w-4 h-4" />
                        Biblioteca Ciudadana
                    </button>
                </div>

                {/* TAB 1: CASOS */}
                {activeTab === 'casos' && (
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Expedientes y Moderación de Reportes
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Modera reportes ciudadanos, cambia estados, sube fotos Antes/Después y registra cronología.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowNewModal(true)}
                                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
                            >
                                <Plus className="w-4 h-4" />
                                Registrar Caso Manual
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-3 mb-4">
                            <div className="relative flex-1 min-w-[220px]">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                                <input
                                    type="text"
                                    placeholder="Buscar por folio (HNP-2026-...) o título..."
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                                />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                            >
                                <option value="">Todos los estados</option>
                                {catalogos.estados_caso.map((est) => (
                                    <option key={est.id} value={String(est.id)}>
                                        {est.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {loading ? (
                            <p className="text-sm text-slate-500 py-8 text-center">Cargando expedientes...</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-slate-600 text-xs uppercase">
                                            <th className="py-3 px-3">Folio</th>
                                            <th className="py-3 px-3">Título / Ubicación</th>
                                            <th className="py-3 px-3">Categoría</th>
                                            <th className="py-3 px-3">Estado</th>
                                            <th className="py-3 px-3">Evidencias</th>
                                            <th className="py-3 px-3">Visibilidad</th>
                                            <th className="py-3 px-3 text-right">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {casosFiltrados.map((caso) => (
                                            <tr key={caso.id} className="hover:bg-slate-50">
                                                <td className="py-3 px-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                                                    {caso.folio_id}
                                                </td>
                                                <td className="py-3 px-3">
                                                    <p className="font-semibold text-slate-900">{caso.titulo}</p>
                                                    <p className="text-xs text-slate-500">
                                                        {caso.centro_integrador_nombre || 'Sin Centro Integrador'}
                                                        {caso.localidad_nombre ? ` • ${caso.localidad_nombre}` : ''}
                                                    </p>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <span
                                                        className="px-2.5 py-1 rounded-full text-xs font-semibold text-white whitespace-nowrap"
                                                        style={{ backgroundColor: caso.color_hex || '#2563EB' }}
                                                    >
                                                        {caso.categoria_nombre}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <span
                                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                                                            caso.status_id === 1
                                                                ? 'bg-red-100 text-red-700'
                                                                : caso.status_id === 2
                                                                  ? 'bg-amber-100 text-amber-700'
                                                                  : 'bg-green-100 text-green-700'
                                                        }`}
                                                    >
                                                        {caso.estado_nombre}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-xs text-slate-600">
                                                    {caso.evidencias?.length || 0} foto(s)
                                                </td>
                                                <td className="py-3 px-3">
                                                    {caso.visible_publico ? (
                                                        <span className="inline-flex items-center gap-1 text-xs text-green-700 font-medium">
                                                            <Eye className="w-3.5 h-3.5" /> Público
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                                                            <EyeOff className="w-3.5 h-3.5" /> Oculto
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedCasoId(caso.id)}
                                                        className="inline-flex items-center gap-1 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                        Gestionar
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {casosFiltrados.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                                                    No se encontraron casos con esos filtros.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'catalogos' && (
                    <CatalogsTab
                        catalogos={catalogos}
                        onAddCategoria={handleAddCategoria}
                        onToggleCategoria={handleToggleCategoria}
                        onAddCentro={handleAddCentro}
                        onToggleCentro={handleToggleCentro}
                        onAddLocalidad={handleAddLocalidad}
                        onToggleLocalidad={handleToggleLocalidad}
                    />
                )}

                {activeTab === 'biblioteca' && (
                    <BibliotecaTab
                        documentos={documentos}
                        onUpload={handleUploadDocumento}
                        onDelete={handleDeleteDocumento}
                    />
                )}
            </main>

            {showNewModal && (
                <CaseCreateModal
                    catalogos={catalogos}
                    onClose={() => setShowNewModal(false)}
                    onSubmit={handleCreateCaso}
                />
            )}

            {selectedCaso && (
                <CaseManageModal
                    caso={selectedCaso}
                    catalogos={catalogos}
                    onClose={() => setSelectedCasoId(null)}
                    onUpdateCaso={handleUpdateCaso}
                    onUploadEvidencia={handleUploadEvidencia}
                    onDeleteEvidencia={handleDeleteEvidencia}
                />
            )}
        </div>
    );
}
