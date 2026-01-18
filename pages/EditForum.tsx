import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const EditForum: React.FC = () => {
    const { forumId } = useParams<{ forumId: string }>();
    const navigate = useNavigate();
    const { user, loading: authLoading } = useAuth();
    const { showAlert } = useModal();
    
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchForum = async () => {
            if (!forumId || !user) return;
            
            const { data, error } = await supabase
                .from('forums')
                .select('*')
                .eq('id', forumId)
                .single();

            if (error || !data) {
                showAlert("No se pudo encontrar el foro.", "Error");
                navigate('/forums');
                return;
            }

            if (data.user_id !== user.id) {
                showAlert("No tienes permiso para editar este foro.", "Acceso Denegado");
                navigate('/forums');
                return;
            }

            setName(data.name);
            setDescription(data.description);
            setLoading(false);
        };

        if (!authLoading) {
            if (user) {
                fetchForum();
            } else {
                showAlert("Debes iniciar sesión para editar un foro.", "Acción Requerida");
                navigate('/forums');
            }
        }
    }, [forumId, user, authLoading, navigate, showAlert]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !description.trim()) {
            showAlert("El nombre y la descripción no pueden estar vacíos.", "Campos Incompletos");
            return;
        }

        setLoading(true);
        try {
            const { error } = await supabase
                .from('forums')
                .update({ name, description })
                .eq('id', forumId!);
            
            if (error) throw error;
            
            showAlert("¡Foro actualizado con éxito!");
            navigate(`/forums/${forumId}`);

        } catch (error: any) {
            showAlert('Error al actualizar el foro.', 'Error');
            console.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (authLoading || loading) return <p className="text-center py-10">Cargando editor...</p>;

    return (
        <div className="py-6">
            <Link to={`/forums/${forumId}`} className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Volver al Foro</Link>
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Editar Foro</h1>
            <form onSubmit={handleSubmit} className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700">
                <div>
                    <label htmlFor="name" className="block text-gray-300 mb-2 font-semibold">Nombre del Foro</label>
                    <input
                        id="name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"
                    />
                </div>
                <div>
                    <label htmlFor="description" className="block text-gray-300 mb-2 font-semibold">Descripción</label>
                    <textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                        className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500 h-32"
                    />
                </div>
                <div className="flex justify-end space-x-4">
                    <Link to={`/forums/${forumId}`} className="bg-dark-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-dark-600 transition-colors">Cancelar</Link>
                    <button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600">
                        {loading ? 'Guardando...' : 'Guardar Cambios'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditForum;