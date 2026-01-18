import React, { useState, useEffect, useRef } from 'react';
import type { Comment } from '../types';
import { useAuth } from '../hooks/useAuth';
import { HeartIcon, MoreIcon, ImageIcon, XCircleIcon } from './icons';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

interface CommentSectionProps {
  contentId: string;
  contentType: 'threads' | 'posts' | 'videos';
  onCommentAction?: (action: 'added' | 'deleted') => void;
}

const CommentItem: React.FC<{ 
    comment: Comment;
    onDelete: (commentId: string) => Promise<void>;
    onUpdate: (commentId: string, newContent: string) => Promise<void>;
}> = ({ comment, onDelete, onUpdate }) => {
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();
    const isAuthor = user && user.id === comment.user.id;

    const [menuOpen, setMenuOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editedContent, setEditedContent] = useState(comment.content);
    const menuRef = useRef<HTMLDivElement>(null);
    
    const [counts, setCounts] = useState({ reactions: Number(comment.reaction_count) || 0 });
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
            const { data } = await supabase
                .from('comment_reactions')
                .select('comment_id')
                .eq('comment_id', comment.id)
                .eq('user_id', user.id)
                .single();
            setUserInteraction({ isLiked: !!data });
            setLoadingInteraction(false);
        };
        checkUserInteraction();
        
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [comment.id, user]);

    const handleToggleReaction = async () => {
        if (!user) return showAlert('Debes iniciar sesión para reaccionar.');
        if (loadingInteraction) return;

        const currentlyLiked = userInteraction.isLiked;
        setUserInteraction({ isLiked: !currentlyLiked });
        setCounts(prev => ({ reactions: (Number(prev.reactions) || 0) + (currentlyLiked ? -1 : 1) }));
        
        let error;
        if (currentlyLiked) {
            ({ error } = await supabase.from('comment_reactions').delete().match({ user_id: user.id, comment_id: comment.id }));
        } else {
            ({ error } = await supabase.from('comment_reactions').insert({ user_id: user.id, comment_id: comment.id }));
        }
        
        if (error) {
            showAlert('No se pudo actualizar la reacción.', 'Error');
            console.error("Comment reaction error:", error.message);
            setUserInteraction({ isLiked: currentlyLiked });
            setCounts(prev => ({ reactions: Number(prev.reactions) + (currentlyLiked ? 1 : -1) }));
        }
    };

    const handleDelete = () => {
        setMenuOpen(false);
        showConfirm({
            title: 'Borrar Comentario',
            message: '¿Estás seguro de que quieres borrar este comentario?',
            confirmText: 'Borrar',
            onConfirm: () => onDelete(comment.id),
        });
    };

    const handleEdit = () => {
        setEditedContent(comment.content);
        setIsEditing(true);
        setMenuOpen(false);
    };

    const handleSave = async () => {
        await onUpdate(comment.id, editedContent);
        setIsEditing(false);
    };
    
    const reactionClasses = `flex items-center space-x-1 transition-colors text-xs ${userInteraction.isLiked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-brand-orange-500'}`;

    return (
        <div className="flex items-start space-x-3 py-3">
            <img src={comment.user.avatar_url || `https://picsum.photos/seed/${comment.user.id}/50`} alt={comment.user.username} className="w-9 h-9 rounded-full object-cover"/>
            <div className="flex-1">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="font-semibold text-white text-sm">{comment.user.username}</span>
                        <span className="text-gray-500 text-xs ml-2">{new Date(comment.created_at).toLocaleDateString()}</span>
                    </div>
                     {isAuthor && (
                        <div className="relative" ref={menuRef}>
                            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-1 rounded-full"><MoreIcon className="w-4 h-4"/></button>
                            {menuOpen && (
                                <div className="absolute right-0 mt-2 w-32 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                                    <button onClick={handleEdit} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</button>
                                    <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {!isEditing ? (
                    <>
                        {comment.content && <p className="text-gray-300 mt-1 whitespace-pre-wrap">{comment.content}</p>}
                        {comment.image_url && <img src={comment.image_url} alt="Comment image" className="mt-2 rounded-lg w-full max-w-xs object-cover" />}
                    </>
                ) : (
                    <div className="mt-2">
                        <textarea value={editedContent} onChange={(e) => setEditedContent(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500" rows={3}/>
                        <div className="flex justify-end space-x-2 mt-2">
                            <button onClick={() => setIsEditing(false)} className="bg-dark-600 text-white font-bold py-1 px-3 rounded-lg text-sm hover:bg-dark-700">Cancelar</button>
                            <button onClick={handleSave} className="bg-brand-orange-500 text-white font-bold py-1 px-3 rounded-lg text-sm hover:bg-brand-orange-600">Guardar</button>
                        </div>
                    </div>
                )}

                {!isEditing && (
                    <div className="mt-2 flex items-center">
                        <button onClick={handleToggleReaction} className={reactionClasses} disabled={loadingInteraction}>
                            <HeartIcon className="w-4 h-4" />
                            <span>{counts.reactions}</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
};

const CommentSection: React.FC<CommentSectionProps> = ({ contentId, contentType, onCommentAction }) => {
    const { user, profile } = useAuth();
    const { showAlert } = useModal();
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const imageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const fetchComments = async () => {
            setLoading(true);
            const { data: commentsData, error: commentsError } = await supabase
                .from('comments')
                .select('*')
                .eq('content_id', contentId)
                .order('created_at', { ascending: false });
            
            if (commentsError) {
                console.error('Error fetching comments:', commentsError.message);
                setComments([]);
            } else if (commentsData && commentsData.length > 0) {
                const userIds = [...new Set(commentsData.map(c => c.user_id))];
                const { data: profilesData, error: profilesError } = await supabase
                    .from('profiles')
                    .select('*')
                    .in('id', userIds);

                if (profilesError) {
                    console.error('Error fetching profiles for comments:', profilesError.message);
                    const commentsWithPlaceholderUsers = commentsData.map(comment => ({
                        ...comment,
                        user: { id: comment.user_id, username: 'Unknown User' }
                    }));
                    setComments(commentsWithPlaceholderUsers as any);
                } else {
                    const profilesMap = new Map(profilesData.map(p => [p.id, p]));
                    const commentsWithUsers = commentsData.map(comment => ({
                        ...comment,
                        user: profilesMap.get(comment.user_id) || { id: comment.user_id, username: 'Unknown User' }
                    }));
                    setComments(commentsWithUsers as any);
                }
            } else {
                setComments([]);
            }
            setLoading(false);
        };
        fetchComments();
    }, [contentId]);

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

    const handlePostComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !profile || (!newComment.trim() && !imageFile)) return;

        setLoading(true);
        let imageUrl: string | undefined = undefined;

        if (imageFile) {
            const fileExt = imageFile.name.split('.').pop();
            const filePath = `public/comments/${contentId}-${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, imageFile);
            if (uploadError) {
                showAlert('Error al subir la imagen', 'Error');
                console.error(uploadError);
                setLoading(false);
                return;
            }
            const { data } = supabase.storage.from('posts').getPublicUrl(filePath);
            imageUrl = data.publicUrl;
        }

        const { data: commentData, error } = await supabase
            .from('comments')
            .insert({
                content: newComment,
                image_url: imageUrl,
                user_id: user.id,
                content_id: contentId,
                content_type: contentType
            })
            .select()
            .single();

        if (error) {
            showAlert('No se pudo publicar el comentario.', 'Error');
            console.error(error.message);
        } else if (commentData) {
            const newCommentWithProfile: Comment = {
                ...(commentData as any),
                user: profile,
            };
            setComments([newCommentWithProfile, ...comments]);
            setNewComment('');
            removeImage();
            onCommentAction?.('added');
        }
        setLoading(false);
    };

    const handleDeleteComment = async (commentId: string) => {
        const { data, error } = await supabase
            .from('comments')
            .delete()
            .eq('id', commentId)
            .select();

        if (error) {
            showAlert(`No se pudo borrar el comentario: ${error.message}`, 'Error');
        } else {
            if (data && data.length > 0) {
                setComments(comments => comments.filter(c => c.id !== commentId));
                onCommentAction?.('deleted');
            } else {
                showAlert('No se pudo borrar el comentario. Esto probablemente se deba a permisos de la base de datos (Row Level Security).', 'Error de Permiso');
            }
        }
    };
    
    const handleUpdateComment = async (commentId: string, newContent: string) => {
        const { error } = await supabase.from('comments').update({ content: newContent }).eq('id', commentId).select().single();
        if (error) {
            showAlert('No se pudo actualizar el comentario.', 'Error');
        } else {
            setComments(comments => comments.map(c => c.id === commentId ? { ...c, content: newContent } : c));
        }
    };
    
    const canPost = !loading && user && (!!newComment.trim() || !!imageFile);

    return (
        <div className="mt-8">
            <h3 className="text-xl font-bold text-white mb-4">{comments.length} Comments</h3>
            
            {user && profile ? (
                <form onSubmit={handlePostComment} className="mb-6 flex items-start space-x-3">
                    <img src={profile.avatar_url || `https://picsum.photos/seed/${user.id}/50`} alt="Your avatar" className="w-10 h-10 rounded-full object-cover" />
                    <div className="flex-1">
                        <div className="border border-dark-600 rounded-lg focus-within:ring-2 focus-within:ring-brand-orange-500">
                            <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment..." className="w-full bg-dark-700 rounded-t-lg px-3 py-2 text-white focus:outline-none resize-none" rows={2}/>
                            {imagePreview && (
                                <div className="p-2 bg-dark-700 relative">
                                    <img src={imagePreview} alt="Selected preview" className="rounded-lg w-full max-h-60 object-cover" />
                                    <button type="button" onClick={removeImage} className="absolute top-3 right-3 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300"><XCircleIcon className="w-6 h-6"/></button>
                                </div>
                            )}
                            <div className="flex justify-between items-center p-2 bg-dark-700 rounded-b-lg">
                               <button type="button" onClick={() => imageInputRef.current?.click()} className="text-gray-400 hover:text-brand-orange-500 p-2 rounded-full" aria-label="Add image"><ImageIcon className="w-5 h-5" /></button>
                                <input type="file" ref={imageInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                                <button type="submit" disabled={!canPost} className="bg-brand-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-brand-orange-600 transition-colors text-sm disabled:bg-dark-600 disabled:text-gray-400 disabled:cursor-not-allowed">
                                    {loading ? 'Posting...' : 'Post Comment'}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            ) : <p className="text-gray-400 text-center bg-dark-800 p-4 rounded-lg">You must be logged in to comment.</p>}
            
            <div className="space-y-4 divide-y divide-dark-700">
                {loading && comments.length === 0 ? <p>Loading comments...</p> : comments.map(comment => <CommentItem key={comment.id} comment={comment} onDelete={handleDeleteComment} onUpdate={handleUpdateComment} />)}
            </div>
        </div>
    );
};

export default CommentSection;