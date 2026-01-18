import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';
import { ImageIcon, XCircleIcon } from '../components/icons';

const EditTopic: React.FC = () => {
    const { topicId } = useParams<{ topicId: string }>();
    const navigate = useNavigate();
    const { user, loading: authLoading } = useAuth();
    const { showAlert } = useModal();
    const imageInputRef = useRef<HTMLInputElement>(null);

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTopic = async () => {
            if (!topicId || !user) return;
            setLoading(true);
            const { data, error } = await supabase.from('forum_topics').select('*').eq('id', topicId).single();
            if (error || !data) {
                showAlert("No se pudo encontrar el tema.", "Error");
                navigate('/forums');
            } else {
                if (data.user_id !== user.id) {
                    showAlert("No tienes permiso para editar este tema.", "Acceso Denegado");
                    navigate(`/topics/${topicId}`);
                    return;
                }
                setTitle(data.title);
                setContent(data.content || '');
                setImagePreview(data.image_url || null);
                setOriginalImageUrl(data.image_url || null);
            }
            setLoading(false);
        };
        if (!authLoading) {
             if (user) fetchTopic();
             else navigate('/forums');
        }
    }, [topicId, user, authLoading, navigate, showAlert]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const removeImage = () => {
        setImageFile(null);
        setImagePreview(null);
        if (imageInputRef.current) imageInputRef.current.value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        let updatedImageUrl = originalImageUrl;

        if (imageFile) {
            const fileExt = imageFile.name.split('.').pop();
            const filePath = `public/topics/${user!.id}-${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, imageFile, { upsert: true });
            if (uploadError) {
                showAlert('No se pudo subir la nueva imagen.', 'Error');
                setLoading(false);
                return;
            }
            const { data } = supabase.storage.from('posts').getPublicUrl(filePath);
            updatedImageUrl = data.publicUrl;
        } else if (originalImageUrl && !imagePreview) {
            updatedImageUrl = null;
        }

        const { error } = await supabase
            .from('forum_topics')
            .update({ title, content, image_url: updatedImageUrl })
            .eq('id', topicId!);
        
        if (error) {
            showAlert('No se pudo actualizar el tema.', 'Error');
        } else {
            showAlert("¡Tema actualizado con éxito!");
            navigate(`/topics/${topicId}`);
        }
        setLoading(false);
    };

    if (loading || authLoading) return <p className="text-center py-10">Cargando editor...</p>;
    
    return (
        <div className="py-6">
            <Link to={`/topics/${topicId}`} className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Volver al Tema</Link>
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Editar Tema</h1>
            <form onSubmit={handleSubmit} className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700">
                <div>
                    <label htmlFor="title" className="block text-gray-300 mb-2 font-semibold">Título</label>
                    <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                    <label htmlFor="content" className="block text-gray-300 mb-2 font-semibold">Mensaje</label>
                    <textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white h-48" />
                </div>
                <div>
                    <label className="block text-gray-300 mb-2 font-semibold">Imagen</label>
                    {imagePreview && (
                        <div className="relative">
                            <img src={imagePreview} alt="Current" className="rounded-lg w-full max-h-96 object-cover" />
                            <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300"><XCircleIcon className="w-7 h-7"/></button>
                        </div>
                    )}
                    <button type="button" onClick={() => imageInputRef.current?.click()} className="mt-2 text-sm text-brand-orange-500 hover:underline">{imagePreview ? 'Cambiar' : 'Añadir'} imagen</button>
                    <input type="file" ref={imageInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                </div>
                <div className="flex justify-end space-x-4">
                    <Link to={`/topics/${topicId}`} className="bg-dark-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-dark-600">Cancelar</Link>
                    <button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600">{loading ? 'Guardando...' : 'Guardar Cambios'}</button>
                </div>
            </form>
        </div>
    );
};

export default EditTopic;