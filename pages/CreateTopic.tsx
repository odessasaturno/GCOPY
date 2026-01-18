import React, { useState, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import Auth from '../components/Auth';
import { ImageIcon, XCircleIcon } from '../components/icons';
import { useModal } from '../hooks/useModal';

const CreateTopic: React.FC = () => {
    const { forumId } = useParams<{ forumId: string }>();
    const navigate = useNavigate();
    const { user, loading: authLoading } = useAuth();
    const { showAlert } = useModal();
    
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
          const file = event.target.files[0];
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
        if (!user || !forumId) {
            showAlert("Debes iniciar sesión para crear un tema.", "Acción Requerida");
            return;
        }
        if (!title.trim() && !content.trim() && !imageFile) {
            showAlert("El tema debe tener un título y contenido o una imagen.", "Campos Incompletos");
            return;
        }

        setLoading(true);
        let imageUrl: string | undefined = undefined;

        if (imageFile) {
            const fileExt = imageFile.name.split('.').pop();
            const filePath = `public/topics/${user.id}-${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, imageFile);
            
            if (uploadError) {
                showAlert('Error al subir la imagen.', 'Error');
                console.error(uploadError);
                setLoading(false);
                return;
            }
            const { data } = supabase.storage.from('posts').getPublicUrl(filePath);
            imageUrl = data.publicUrl;
        }

        try {
            const { data, error } = await supabase
                .from('forum_topics')
                .insert({
                    title,
                    content,
                    image_url: imageUrl,
                    user_id: user.id,
                    forum_id: forumId,
                })
                .select()
                .single();
            
            if (error) throw error;
            
            showAlert("¡Tema creado con éxito!");
            navigate(`/topics/${data.id}`);

        } catch (error: any) {
            showAlert('No se pudo crear el tema. Asegúrate de haber creado la tabla `forum_topics` en Supabase y de haber añadido la columna `image_url`.', 'Error de Base de Datos');
            console.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) return <p className="text-center py-10">Loading...</p>;
    if (!user) return <Auth />;

    return (
        <div className="py-6">
            <Link to={`/forums/${forumId}`} className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Back to topics</Link>
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Create New Topic</h1>
            <form onSubmit={handleSubmit} className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700">
                <div>
                    <label htmlFor="title" className="block text-gray-300 mb-2 font-semibold">Title</label>
                    <input
                        id="title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                        className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"
                        placeholder="What is your topic about?"
                    />
                </div>
                <div>
                    <label htmlFor="content" className="block text-gray-300 mb-2 font-semibold">Your Message</label>
                    <textarea
                        id="content"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500 h-48"
                        placeholder="Start the discussion here..."
                    />
                </div>

                {imagePreview && (
                    <div className="relative">
                        <img src={imagePreview} alt="Selected preview" className="rounded-lg w-full max-h-96 object-cover" />
                        <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300"><XCircleIcon className="w-7 h-7"/></button>
                    </div>
                )}
                
                <div className="flex justify-between items-center">
                    <button type="button" onClick={() => imageInputRef.current?.click()} className="flex items-center space-x-2 text-gray-400 hover:text-brand-orange-500 p-2 rounded-full" aria-label="Add image">
                        <ImageIcon className="w-6 h-6" />
                        <span className="text-sm font-semibold">Add Image</span>
                    </button>
                    <input type="file" ref={imageInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />

                    <button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600">
                        {loading ? 'Posting...' : 'Post Topic'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateTopic;