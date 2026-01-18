import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import Auth from '../components/Auth';
import { useModal } from '../hooks/useModal';

const CreateForum: React.FC = () => {
    const navigate = useNavigate();
    const { user, loading: authLoading } = useAuth();
    const { showAlert } = useModal();
    
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            showAlert("Debes iniciar sesión para crear un foro.", "Acción Requerida");
            return;
        }
        if (!name.trim() || !description.trim()) {
            showAlert("El nombre y la descripción no pueden estar vacíos.", "Campos Incompletos");
            return;
        }

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('forums')
                .insert({
                    name,
                    description,
                    user_id: user.id,
                })
                .select()
                .single();
            
            if (error) throw error;
            
            showAlert("¡Foro creado con éxito!");
            navigate(`/forums/${data.id}`);

        } catch (error: any) {
            showAlert('Error al crear el foro. Asegúrate de haber añadido la columna `user_id` a tu tabla `forums` en Supabase.', 'Error de Base de Datos');
            console.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) return <p className="text-center py-10">Cargando...</p>;
    if (!user) return <Auth />;

    return (
        <div className="py-6">
            <Link to="/forums" className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Volver a los Foros</Link>
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Crear un Nuevo Foro</h1>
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
                        placeholder="¿De qué tratará este foro?"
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
                        placeholder="Una breve descripción para que los usuarios sepan de qué se trata."
                    />
                </div>
                <div className="text-right">
                    <button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600">
                        {loading ? 'Creando...' : 'Crear Foro'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateForum;