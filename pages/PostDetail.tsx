import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import type { Post } from '../types';
import { HeartIcon, CommentIcon, MoreIcon, ShareIcon } from '../components/icons';
import CommentSection from '../components/CommentSection';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const PostDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();
    const [post, setPost] = useState<Post | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    
    const [counts, setCounts] = useState({ reactions: 0, comments: 0 });
    const [userInteraction, setUserInteraction] = useState({ isLiked: false });
    const [loadingInteraction, setLoadingInteraction] = useState(true);

    const isAuthor = user && post && user.id === post.user.id;

    useEffect(() => {
        const fetchPost = async () => {
            if (!id) return;
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase
                .from('posts')
                .select('*, profiles(*)')
                .eq('id', id)
                .single();

            if (dbError) {
                console.error('Error fetching post:', dbError.message);
                setPost(null);
                setError("Could not find the requested post. It may have been deleted, or the 'posts' table may not be configured.");
            } else if (data) {
                const formattedPost = {
                    ...data,
                    user: data.profiles,
                };
                setPost(formattedPost as any);
                setCounts({ 
                    reactions: Number(formattedPost.reaction_count) || 0,
                    comments: Number(formattedPost.comment_count) || 0
                });
            }
            setLoading(false);
        };
        fetchPost();
    }, [id]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);

        const checkUserInteraction = async () => {
            if (!user || !post) {
                setLoadingInteraction(false);
                return;
            }
            setLoadingInteraction(true);
            const { data: likedData } = await supabase
                .from('post_reactions')
                .select('post_id')
                .eq('post_id', post.id)
                .eq('user_id', user.id)
                .single();
            setUserInteraction({ isLiked: !!likedData });
            setLoadingInteraction(false);
        };
        checkUserInteraction();
        
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [post, user]);


    const handleToggleReaction = async () => {
        if (!user) return showAlert('Debes iniciar sesión para reaccionar.');
        if (loadingInteraction) return;
    
        const currentlyLiked = userInteraction.isLiked;
        const originalCount = counts.reactions;
    
        // Optimistic update
        setUserInteraction({ isLiked: !currentlyLiked });
        setCounts(prev => ({ ...prev, reactions: originalCount + (currentlyLiked ? -1 : 1) }));
    
        const { data: newCount, error } = await supabase.rpc('toggle_post_reaction', { post_id_in: post!.id });
    
        if (error) {
            showAlert('No se pudo actualizar la reacción.', 'Error');
            console.error("Post reaction error:", error.message);
            // Revert UI changes on error
            setUserInteraction({ isLiked: currentlyLiked });
            setCounts(prev => ({ ...prev, reactions: originalCount }));
        } else {
            // Re-sync with the accurate count from the server
            setCounts(prev => ({ ...prev, reactions: newCount }));
        }
    };

    const handleDelete = () => {
        setMenuOpen(false);
        showConfirm({
            title: 'Borrar Post',
            message: '¿Estás seguro de que quieres borrar este post? Esto también borrará todos sus comentarios. Esta acción no se puede deshacer.',
            confirmText: 'Borrar',
            onConfirm: async () => {
                try {
                    // Step 1: Delete all comments associated with the post
                    const { error: commentsError } = await supabase
                        .from('comments')
                        .delete()
                        .eq('content_id', id!);

                    if (commentsError) {
                        throw new Error(`No se pudieron borrar los comentarios: ${commentsError.message}`);
                    }

                    // Step 2: Delete the post itself
                    const { data, error: postError } = await supabase
                        .from('posts')
                        .delete()
                        .eq('id', id!)
                        .select();

                    if (postError) {
                        throw new Error(`No se pudo borrar el post: ${postError.message}`);
                    }

                    if (data && data.length > 0) {
                        showAlert('Post y comentarios borrados con éxito.');
                        navigate('/');
                    } else {
                        showAlert('No se pudo borrar el post. Es posible que ya no exista o que no tengas permisos (RLS).');
                    }
                } catch (error: any) {
                    showAlert(`Ocurrió un error: ${error.message}`, 'Error');
                    console.error('Error durante el proceso de borrado:', error);
                }
            },
        });
    };
    
    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href)
            .then(() => showAlert('¡Enlace copiado al portapapeles!'))
            .catch(err => {
                console.error('Failed to copy: ', err);
                showAlert('No se pudo copiar el enlace.', 'Error');
            });
    };
    
    const handleCommentAction = (action: 'added' | 'deleted') => {
        setCounts(prev => {
            if (!prev) return prev;
            const newCommentCount = action === 'added' 
                ? prev.comments + 1 
                : Math.max(0, prev.comments - 1);
            return { ...prev, comments: newCommentCount };
        });
    };

    if (loading) return <p className="text-center text-gray-400 py-10">Loading post...</p>;
    
    if (error) {
         return (
            <div className="py-6 text-center">
                 <p className="text-red-500">{error}</p>
                 <Link to="/" className="text-brand-orange-500 hover:underline mt-4 inline-block">&larr; Back to feed</Link>
            </div>
        );
    }
    
    if (!post) return null;
    
    const reactionClasses = `flex items-center space-x-1.5 transition-colors ${userInteraction.isLiked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-brand-orange-500'}`;

    return (
        <div className="py-6">
            <Link to="/" className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Back to feed</Link>
            
            <article className="bg-dark-800 rounded-lg shadow-lg p-6 border border-dark-700">
                <div className="flex items-center mb-4">
                    <img src={post.user.avatar_url} alt={post.user.username} className="w-12 h-12 rounded-full mr-4" />
                    <div className="flex-1">
                        <p className="font-semibold text-white">{post.user.username}</p>
                        <p className="text-sm text-gray-400">{new Date(post.created_at).toLocaleString()}</p>
                    </div>
                    {isAuthor && (
                        <div className="relative" ref={menuRef}>
                            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-2 rounded-full">
                                <MoreIcon className="w-5 h-5"/>
                            </button>
                            {menuOpen && (
                                <div className="absolute right-0 mt-2 w-48 bg-dark-700 rounded-md shadow-lg z-10 border border-dark-600">
                                    <Link to={`/post/${id}/edit`} className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</Link>
                                    <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {post.content && <p className="text-gray-200 text-xl leading-relaxed my-6">{post.content}</p>}
                {post.image_url && <img src={post.image_url} alt="Post content" className="w-full h-auto object-cover rounded-lg my-6" />}
                
                <div className="flex items-center text-gray-400 text-sm gap-x-6 border-t border-dark-700 pt-4">
                    <button onClick={handleToggleReaction} className={reactionClasses} disabled={loadingInteraction}>
                        <HeartIcon className="w-5 h-5" /><span>{counts.reactions} Likes</span>
                    </button>
                    <span className="flex items-center space-x-1.5">
                        <CommentIcon className="w-5 h-5" /><span>{counts.comments} Comments</span>
                    </span>
                    <button onClick={handleShare} className="flex items-center space-x-1.5 hover:text-brand-orange-500">
                        <ShareIcon className="w-5 h-5" /><span>Share</span>
                    </button>
                </div>
                
                <CommentSection 
                    contentId={post.id} 
                    contentType="posts" 
                    onCommentAction={handleCommentAction}
                />
            </article>
        </div>
    );
};

export default PostDetail;