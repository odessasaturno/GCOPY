import React, { useState, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { Post } from '../types';
import { ImageIcon, XCircleIcon } from './icons';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

interface CreatePostProps {
  onPostCreated: (newPost: Post) => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const { user, profile } = useAuth();
  const { showAlert } = useModal();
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
    if (imageInputRef.current) {
        imageInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || (!content.trim() && !imageFile)) return;

    setLoading(true);
    let imageUrl: string | undefined = undefined;

    if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const filePath = `public/${user.id}-${Date.now()}.${fileExt}`;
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

    const { data: newPostData, error } = await supabase
        .from('posts')
        .insert({ content: content, image_url: imageUrl, user_id: user.id })
        .select('*, profiles(*)')
        .single();
    
    if (error) {
        showAlert('No se pudo crear el post.', 'Error');
        console.error(error);
    } else if (newPostData) {
        const formattedPost = {
            ...newPostData,
            user: newPostData.profiles
        };
        onPostCreated(formattedPost as any);
        setContent('');
        removeImage();
    }
    
    setLoading(false);
  };

  const canPost = !loading && user && (!!content.trim() || !!imageFile);

  if (!profile) {
    return (
        <div className="bg-dark-800 rounded-lg p-4 mb-6 border border-dark-700 text-center text-gray-400">
            Please sign in to create a post.
        </div>
    );
  }

  return (
    <div className="bg-dark-800 rounded-lg shadow-lg p-4 mb-6 border border-dark-700">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start space-x-4">
          <img 
            src={profile.avatar_url || `https://picsum.photos/seed/${profile.id}/50`} 
            alt={profile.username}
            className="w-12 h-12 rounded-full object-cover" 
          />
          <div className="flex-1">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-orange-500 transition-all"
              rows={3}
              aria-label="New post content"
            />
            {imagePreview && (
                <div className="mt-3 relative">
                    <img src={imagePreview} alt="Selected preview" className="rounded-lg w-full max-h-80 object-cover" />
                    <button type="button" onClick={removeImage} className="absolute top-2 right-2 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300">
                        <XCircleIcon className="w-6 h-6"/>
                    </button>
                </div>
            )}
            <div className="flex justify-between items-center mt-2">
              <button 
                type="button" 
                onClick={() => imageInputRef.current?.click()} 
                className="text-gray-400 hover:text-brand-orange-500 p-2 rounded-full"
                aria-label="Add image"
              >
                  <ImageIcon className="w-6 h-6" />
              </button>
              <input 
                type="file" 
                ref={imageInputRef} 
                onChange={handleImageChange} 
                accept="image/*" 
                className="hidden" 
              />
              <button 
                type="submit" 
                disabled={!canPost}
                className="bg-brand-orange-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;