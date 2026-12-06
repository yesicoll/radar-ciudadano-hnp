import { useState } from 'react';
import { ExternalLink, Trash2, Upload } from 'lucide-react';

export default function BibliotecaTab({ documentos, onUpload, onDelete }) {
    const [newDoc, setNewDoc] = useState({
        titulo: '',
        descripcion: '',
        categoria_doc: 'INFORME',
        file: null,
    });
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newDoc.file) {
            setError('Selecciona un archivo PDF o imagen.');
            return;
        }
        setError('');
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append('archivo', newDoc.file);
            fd.append('titulo', newDoc.titulo);
            fd.append('descripcion', newDoc.descripcion);
            fd.append('categoria_doc', newDoc.categoria_doc);
            await onUpload(fd);
            setNewDoc({ titulo: '', descripcion: '', categoria_doc: 'INFORME', file: null });
            e.target.reset();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Error al subir el documento');
        } finally {
            setUploading(false);
        }
    };

    const formatSize = (bytes) => {
        if (!bytes) return '';
        const kb = bytes / 1024;
        return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
    };

    return (
        <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-200">
                <h3 className="font-bold text-slate-900 mb-3">Publicar Documento</h3>

                {error && (
                    <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <input
                        type="text"
                        required
                        placeholder="Título del documento o informe"
                        value={newDoc.titulo}
                        onChange={(e) => setNewDoc({ ...newDoc, titulo: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <textarea
                        rows={2}
                        placeholder="Descripción breve para el ciudadano"
                        value={newDoc.descripcion}
                        onChange={(e) => setNewDoc({ ...newDoc, descripcion: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <select
                        value={newDoc.categoria_doc}
                        onChange={(e) => setNewDoc({ ...newDoc, categoria_doc: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                        <option value="INFORME">Informe de Avances</option>
                        <option value="ACUERDO">Acuerdo Comunitario</option>
                        <option value="INFOGRAFIA">Infografía</option>
                        <option value="NORMATIVO">Marco Normativo</option>
                    </select>
                    <input
                        type="file"
                        required
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => setNewDoc({ ...newDoc, file: e.target.files?.[0] || null })}
                        className="w-full text-xs"
                    />
                    <button
                        type="submit"
                        disabled={uploading}
                        className="w-full flex items-center justify-center gap-2 bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-semibold cursor-pointer"
                    >
                        <Upload className="w-4 h-4" />
                        {uploading ? 'Subiendo...' : 'Subir a Biblioteca'}
                    </button>
                </form>
            </div>

            <div className="md:col-span-2 bg-white rounded-xl shadow-sm p-5 border border-slate-200">
                <h3 className="font-bold text-slate-900 mb-3">
                    Documentos Publicados ({documentos.length})
                </h3>
                {documentos.length === 0 ? (
                    <p className="text-sm text-slate-500">No hay documentos publicados todavía.</p>
                ) : (
                    <div className="space-y-3">
                        {documentos.map((doc) => (
                            <div
                                key={doc.id}
                                className="flex items-center justify-between gap-4 p-3 border border-slate-200 rounded-xl"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded">
                                            {doc.categoria_doc}
                                        </span>
                                        <span className="text-[11px] text-slate-400">
                                            {doc.tipo_archivo} {formatSize(doc.tamano_bytes) && `• ${formatSize(doc.tamano_bytes)}`}
                                        </span>
                                    </div>
                                    <h4 className="font-semibold text-sm text-slate-900 mt-1">{doc.titulo}</h4>
                                    {doc.descripcion && (
                                        <p className="text-xs text-slate-500 mt-0.5">{doc.descripcion}</p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <a
                                        href={doc.url_archivo}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline px-2 py-1"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        Ver
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => onDelete(doc.id)}
                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                        title="Retirar documento"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
