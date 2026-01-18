import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Post } from '../types';
import { XCircleIcon } from '../components/icons';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const EditPost: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showAlert } = useModal();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [content, setContent] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchPost = async () => {
        if (!id) return;
        setLoading(true);
        const { data, error } = await supabase.from('posts').select('*').eq('id', id).single();
        if (error) {
            console.error('Error fetching post for editing:', error);
            navigate('/');
        } else if (data) {
            if (data.user_id !== user?.id) {
                showAlert("No tienes permiso para editar este post.", "Acceso Denegado");
                navigate('/');
            }
            setContent(data.content);
            setImagePreview(data.image_url || null);
            setOriginalImageUrl(data.image_url || null);
        }
        setLoading(false);
    };
    if (user) fetchPost();
  }, [id, user, navigate, showAlert]);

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
    setLoading(true);
    let updatedImageUrl = originalImageUrl;

    if (imageFile) { // New image uploaded
        const fileExt = imageFile.name.split('.').pop();
        const filePath = `public/${user!.id}-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, imageFile);
        if (uploadError) {
            showAlert('No se pudo subir la nueva imagen.', 'Error');
            console.error(uploadError);
            setLoading(false);
            return;
        }
        const { data } = supabase.storage.from('posts').getPublicUrl(filePath);
        updatedImageUrl = data.publicUrl;
    } else if (originalImageUrl && !imagePreview) { // Image was removed
        updatedImageUrl = null;
    }

    const { error } = await supabase
        .from('posts')
        .update({ content, image_url: updatedImageUrl })
        .eq('id', id!);
    
    if (error) {
        showAlert('No se pudo actualizar el post.', 'Error');
        console.error(error);
    } else {
        showAlert("¡Post actualizado con éxito!");
        navigate(`/post/${id}`);
    }
    setLoading(false);
  };

  if (loading) return <p className="text-center py-10">Loading editor...</p>;

  return (
    <div className="py-6">
      <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Edit Post</h1>
      <form onSubmit={handleSubmit} className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700">
        <div>
          <label htmlFor="content" className="block text-gray-300 mb-2 font-semibold">Content</label>
          <textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500 h-48"/>
        </div>
        
        <div>
            <label className="block text-gray-300 mb-2 font-semibold">Image</label>
            {imagePreview ? (
                <div className="relative">
                    <img src={imagePreview} alt="Current post" className="rounded-lg w-full max-h-96 object-cover" />
                    <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300"><XCircleIcon className="w-7 h-7"/></button>
                </div>
            ) : (
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dark-700 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                        <div className="flex text-sm text-gray-400">
                            <label htmlFor="file-upload" className="relative cursor-pointer bg-dark-800 rounded-md font-medium text-brand-orange-500 hover:text-brand-orange-600 focus-within:outline-none"><span>Upload a file</span><input id="file-upload" name="file-upload" type="file" className="sr-only" ref={imageInputRef} onChange={handleImageChange} accept="image/*" /></label>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                    </div>
                </div>
            )}
            {imagePreview && (<button type="button" onClick={() => imageInputRef.current?.click()} className="mt-2 text-sm text-brand-orange-500 hover:underline">Change image</button>)}
        </div>
        
        <div className="flex justify-end space-x-4">
            <Link to={`/post/${id}`} className="bg-dark-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-dark-600 transition-colors">Cancel</Link>
            <button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors">{loading ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </form>
    </div>
  );
};
export default EditPost;