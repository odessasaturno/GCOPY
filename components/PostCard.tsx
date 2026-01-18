import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Post } from '../types';
import { HeartIcon, CommentIcon, MoreIcon } from './icons';
import CreatorBadge from './CreatorBadge';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

interface PostCardProps {
    post: Post;
    onPostDeleted?: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, onPostDeleted }) => {
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const isAuthor = user && user.id === post.user.id;

    const [counts, setCounts] = useState({ reactions: Number(post.reaction_count) || 0 });
    const [userInteraction, setUserInteraction] = useState({ isLiked: false });
    const [loadingInteraction, setLoadingInteraction] = useState(true);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);

        const checkUserInteraction = async () => {
            if (!user) {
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
    }, [post.id, user]);

    const handleToggleReaction = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return showAlert('Debes iniciar sesión para reaccionar.');
        if (loadingInteraction) return;
    
        const currentlyLiked = userInteraction.isLiked;
        const originalCount = counts.reactions;
    
        // Optimistic update
        setUserInteraction({ isLiked: !currentlyLiked });
        setCounts({ reactions: originalCount + (currentlyLiked ? -1 : 1) });
    
        const { data: newCount, error } = await supabase.rpc('toggle_post_reaction', { post_id_in: post.id });
    
        if (error) {
            showAlert('No se pudo actualizar la reacción.', 'Error');
            console.error("Post reaction error:", error.message);
            // Revert UI changes on error
            setUserInteraction({ isLiked: currentlyLiked });
            setCounts({ reactions: originalCount });
        } else {
            // Re-sync with the accurate count from the server
            setCounts({ reactions: newCount });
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
                        .eq('content_id', post.id);

                    if (commentsError) {
                        throw new Error(`No se pudieron borrar los comentarios: ${commentsError.message}`);
                    }

                    // Step 2: Delete the post itself
                    const { data, error: postError } = await supabase
                        .from('posts')
                        .delete()
                        .eq('id', post.id)
                        .select();

                    if (postError) {
                        throw new Error(`No se pudo borrar el post: ${postError.message}`);
                    }

                    if (data && data.length > 0) {
                        showAlert('Post y comentarios borrados con éxito.');
                        if (onPostDeleted) {
                            onPostDeleted(post.id);
                        }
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
    
    const reactionClasses = `flex items-center space-x-1 transition-colors ${userInteraction.isLiked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-brand-orange-500'}`;

    return (
        <div className="bg-dark-800 rounded-lg shadow-lg p-4 mb-4 border border-dark-700">
            <div className="flex items-start justify-between">
                <div className="flex items-center mb-3">
                    <img src={post.user.avatar_url || `https://picsum.photos/seed/${post.user.id}/50`} alt={post.user.username} className="w-10 h-10 rounded-full mr-3 object-cover" />
                    <div>
                        <div className="flex items-center space-x-1.5">
                            <p className="font-semibold text-white">{post.user.username}</p>
                            {post.user.role === 'creator' && <CreatorBadge />}
                        </div>
                        <p className="text-sm text-gray-400">{new Date(post.created_at).toLocaleString()}</p>
                    </div>
                </div>
                {isAuthor ? (
                    <div className="relative" ref={menuRef}>
                        <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-1 rounded-full">
                            <MoreIcon className="w-5 h-5" />
                        </button>
                        {menuOpen && (
                            <div className="absolute right-0 mt-2 w-40 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                                <Link to={`/post/${post.id}/edit`} className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</Link>
                                <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                            </div>
                        )}
                    </div>
                ) : (
                     <button className="text-gray-400 hover:text-white"><MoreIcon className="w-5 h-5"/></button>
                )}
            </div>
            <Link to={`/post/${post.id}`} className="block space-y-4">
                {post.content && <p className="text-gray-300 whitespace-pre-wrap">{post.content}</p>}
                {post.image_url && <img src={post.image_url} alt="Post content" className="w-full h-auto object-cover rounded-lg mt-2" />}
            </Link>
            <div className="flex items-center text-gray-400 text-sm space-x-4 mt-4">
                <button onClick={handleToggleReaction} className={reactionClasses} disabled={loadingInteraction}><HeartIcon className="w-5 h-5" /><span>{counts.reactions}</span></button>
                <Link to={`/post/${post.id}`} className="flex items-center space-x-1 hover:text-brand-orange-500">
                    <CommentIcon className="w-5 h-5" /><span>{post.comment_count}</span>
                </Link>
            </div>
        </div>
    );
};

export default PostCard;