import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import Auth from '../components/Auth';
import type { Post, Profile as ProfileType } from '../types';
import PostCard from '../components/PostCard';
import CreatorBadge from '../components/CreatorBadge';
import { ImageIcon } from '../components/icons';
import { useModal } from '../hooks/useModal';

const mockSavedPosts: Post[] = [
    { id: 'p2', content: 'This is a post I saved from another user.', image_url: 'https://picsum.photos/seed/dev/1200/800', user: { id: 'u2', username: 'sara_ux', avatar_url: 'https://picsum.photos/id/1011/200/200' }, created_at: '2023-10-27T11:30:00Z', reaction_count: 42, comment_count: 12 },
];

const Profile: React.FC = () => {
    const { user, profile, signOut, loading: authLoading, refreshProfile } = useAuth();
    const { showAlert } = useModal();
    const [activeTab, setActiveTab] = useState<'made' | 'saved'>('made');
    
    // Editing state
    const [editing, setEditing] = useState(false);
    const [username, setUsername] = useState('');
    const [bio, setBio] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [bannerUrl, setBannerUrl] = useState('');
    const [uploading, setUploading] = useState(false);
    
    const [userPosts, setUserPosts] = useState<Post[]>([]);
    const [postsError, setPostsError] = useState<string | null>(null);
    const [savedPosts, setSavedPosts] = useState<Post[]>([]); // Mocked for now

    useEffect(() => {
        if (profile) {
            setUsername(profile.username || '');
            setBio(profile.bio || '');
            setAvatarUrl(profile.avatar_url || '');
            setBannerUrl(profile.banner_url || '');
        }

        const fetchUserContent = async () => {
            if (user) {
                setPostsError(null);
                const { data, error } = await supabase
                    .from('posts')
                    .select('*, profiles(*)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });
                
                if (error) {
                    console.error("Error fetching user's posts:", error.message);
                    setPostsError("Could not fetch your posts. Please ensure the 'posts' table is set up.");
                } else if (data) {
                    const formattedPosts = data.map(post => ({
                        ...post,
                        user: post.profiles,
                    }));
                    setUserPosts(formattedPosts as any);
                }

                // Saved posts would be fetched here from a 'saved_posts' junction table
                setSavedPosts(mockSavedPosts);
            }
        };
        fetchUserContent();

    }, [user, profile]);

    const uploadFile = async (file: File, bucket: string, isAvatar: boolean) => {
        try {
            setUploading(true);
            const fileExt = file.name.split('.').pop();
            const fileName = `${user!.id}-${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;
    
            let { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true });
            if (uploadError) throw uploadError;
    
            const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
            if (isAvatar) setAvatarUrl(data.publicUrl);
            else setBannerUrl(data.publicUrl);
        } catch (error: any) {
            showAlert(error.message, 'Error de Subida');
        } finally {
            setUploading(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        const updates: Partial<ProfileType> = {
            id: user.id,
            username,
            bio,
            avatar_url: avatarUrl,
            banner_url: bannerUrl,
        };

        const { error } = await supabase.from('profiles').upsert(updates);
        if (error) {
            showAlert(error.message, 'Error al Actualizar');
        } else {
            await refreshProfile();
            setEditing(false);
            showAlert('¡Perfil actualizado con éxito!');
        }
    };

    const handlePostDeleted = (deletedPostId: string) => {
        setUserPosts(posts => posts.filter(post => post.id !== deletedPostId));
    };

    if (authLoading) return <div className="flex justify-center items-center h-screen"><p>Loading...</p></div>;
    if (!user || !profile) return <Auth />;
    
    const TabButton: React.FC<{ tab: 'made' | 'saved'; label: string; }> = ({ tab, label }) => (
         <button onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-lg font-semibold transition-colors duration-200 w-full ${activeTab === tab ? 'border-b-2 border-brand-orange-500 text-white' : 'text-gray-400 hover:text-white'}`}>
            {label}
        </button>
    );

    return (
        <div className="py-6">
            <div className="relative h-48 bg-dark-700 rounded-t-lg">
                {profile.banner_url && <img src={profile.banner_url} alt="Profile banner" className="w-full h-full object-cover rounded-t-lg" />}
            </div>
            <div className="bg-dark-800 p-4 rounded-b-lg">
                <div className="flex flex-col items-center text-center -mt-20">
                    <img src={profile.avatar_url || `https://picsum.photos/seed/${user.id}/200`} alt="Avatar" className="relative w-32 h-32 rounded-full object-cover border-4 border-dark-800 shadow-lg"/>
                    <div className="flex items-center space-x-2 mt-4">
                        <h1 className="text-3xl font-bold text-white">{profile.username}</h1>
                        {profile.role === 'creator' && <CreatorBadge />}
                    </div>
                    {profile.bio && (
                        <p className="text-gray-300 mt-2 max-w-xl">{profile.bio}</p>
                    )}
                    <p className="text-gray-400 mt-2">Se unió el {new Date(user.created_at).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                     <div className="mt-4 flex space-x-2">
                        <button onClick={() => setEditing(!editing)} className="bg-brand-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-brand-orange-600 transition-colors text-sm">{editing ? 'Cancelar' : 'Editar Perfil'}</button>
                        <button onClick={signOut} className="bg-dark-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-dark-600 transition-colors text-sm">Cerrar Sesión</button>
                    </div>
                </div>
            </div>

            {editing && (
                <div className="mt-6 bg-dark-800 border border-dark-700 rounded-lg p-6 max-w-2xl mx-auto animate-fade-in">
                    <h2 className="text-2xl font-bold text-brand-orange-500 mb-4 text-center">Editar Perfil</h2>
                    <form onSubmit={handleUpdateProfile} className="space-y-6">
                        <div>
                            <label className="block text-gray-300 mb-2 font-semibold">Imagen de Banner</label>
                            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dark-700 border-dashed rounded-md">
                                <div className="space-y-1 text-center">
                                    <ImageIcon className="mx-auto h-12 w-12 text-gray-500" />
                                    <div className="flex text-sm text-gray-400">
                                        <label htmlFor="banner-upload" className="relative cursor-pointer bg-dark-800 rounded-md font-medium text-brand-orange-500 hover:text-brand-orange-600"><span>Sube un archivo</span><input id="banner-upload" type="file" className="sr-only" onChange={(e) => e.target.files && uploadFile(e.target.files[0], 'banners', false)} disabled={uploading} /></label>
                                    </div>
                                    {bannerUrl && <img src={bannerUrl} alt="Banner Preview" className="mt-2 mx-auto max-h-24 rounded"/>}
                                </div>
                            </div>
                        </div>
                         <div>
                            <label className="block text-gray-300 mb-2 font-semibold">Imagen de Avatar</label>
                            <div className="flex items-center space-x-4">
                                <img src={avatarUrl || `https://picsum.photos/seed/${user.id}/200`} alt="Avatar Preview" className="w-24 h-24 rounded-full object-cover border-2 border-dark-600" />
                                <label htmlFor="avatar-upload" className="cursor-pointer bg-dark-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-dark-600 transition-colors text-sm">
                                    <span>Cambiar Avatar</span>
                                    <input id="avatar-upload" type="file" className="sr-only" onChange={(e) => e.target.files && uploadFile(e.target.files[0], 'avatars', true)} disabled={uploading} />
                                </label>
                            </div>
                        </div>
                        <div><label htmlFor="username" className="block text-gray-300 mb-2 font-semibold">Nombre de usuario</label><input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white" /></div>
                        <div><label htmlFor="bio" className="block text-gray-300 mb-2 font-semibold">Biografía</label><textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white h-24"></textarea></div>
                        <button type="submit" disabled={uploading} className="w-full bg-brand-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600">{uploading ? 'Subiendo...' : 'Guardar Cambios'}</button>
                    </form>
                </div>
            )}

            <div className="mt-8 border-b border-dark-700"><div className="flex justify-center"><div className="w-full sm:w-2/3 md:w-1/2 flex"><TabButton tab="made" label="Posts Hechos" /><TabButton tab="saved" label="Posts Guardados" /></div></div></div>
            <div className="mt-6">
                {activeTab === 'made' && (
                    <div className="animate-fade-in">
                        {postsError ? (
                            <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center">
                                <p className="font-bold">Database Error</p>
                                <p className="text-sm">{postsError}</p>
                            </div>
                        ) : userPosts.length > 0 ? (
                            userPosts.map(post => <PostCard key={post.id} post={post} onPostDeleted={handlePostDeleted} />)
                        ) : (
                            <p className="text-center text-gray-400 py-8">No has hecho ningún post todavía.</p>
                        )}
                    </div>
                )}
                {activeTab === 'saved' && <div className="animate-fade-in">{savedPosts.length > 0 ? savedPosts.map(post => <PostCard key={post.id} post={post} />) : <p className="text-center text-gray-400 py-8">No has guardado ningún post todavía.</p>}</div>}
            </div>
        </div>
    );
};

export default Profile;