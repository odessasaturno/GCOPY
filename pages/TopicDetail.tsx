import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import type { ForumTopic, ForumReply } from '../types';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { ImageIcon, XCircleIcon, MoreIcon, ShareIcon } from '../components/icons';
import { useModal } from '../hooks/useModal';

const ReplyItem: React.FC<{
    reply: ForumReply;
    onDelete: (replyId: string) => void;
    onUpdate: (replyId: string, newContent: string) => void;
}> = ({ reply, onDelete, onUpdate }) => {
    const { user } = useAuth();
    const { showConfirm } = useModal();
    const isAuthor = user && user.id === reply.user.id;

    const [menuOpen, setMenuOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editedContent, setEditedContent] = useState(reply.content);
    const menuRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleDelete = () => {
        setMenuOpen(false);
        showConfirm({
            title: 'Borrar Respuesta',
            message: '¿Estás seguro de que quieres borrar esta respuesta?',
            confirmText: 'Borrar',
            onConfirm: () => onDelete(reply.id),
        });
    };

    const handleSave = async () => {
        await onUpdate(reply.id, editedContent);
        setIsEditing(false);
    };

    return (
        <div className="bg-dark-800 p-4 rounded-lg border border-dark-700 flex items-start space-x-4">
            <img src={reply.user.avatar_url || `https://picsum.photos/seed/${reply.user.id}/40`} alt={reply.user.username} className="w-10 h-10 rounded-full mt-1" />
            <div className="flex-1">
                <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-3 text-sm">
                        <span className="font-semibold text-white">{reply.user.username}</span>
                        <span className="text-gray-500">{new Date(reply.created_at).toLocaleString()}</span>
                    </div>
                    {isAuthor && (
                        <div className="relative" ref={menuRef}>
                            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-1 rounded-full"><MoreIcon className="w-4 h-4" /></button>
                            {menuOpen && (
                                <div className="absolute right-0 mt-2 w-32 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                                    <button onClick={() => { setIsEditing(true); setMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</button>
                                    <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                {!isEditing ? (
                    <>
                        {reply.content && <p className="text-gray-300 mt-2 whitespace-pre-wrap">{reply.content}</p>}
                        {reply.image_url && <img src={reply.image_url} alt="Reply image" className="mt-2 rounded-lg w-full max-w-sm object-cover" />}
                    </>
                ) : (
                    <div className="mt-2">
                        <textarea value={editedContent} onChange={(e) => setEditedContent(e.target.value)} className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white" rows={3}/>
                        <div className="flex justify-end space-x-2 mt-2">
                            <button onClick={() => setIsEditing(false)} className="bg-dark-600 text-white font-bold py-1 px-3 rounded-lg text-sm hover:bg-dark-700">Cancelar</button>
                            <button onClick={handleSave} className="bg-brand-orange-500 text-white font-bold py-1 px-3 rounded-lg text-sm hover:bg-brand-orange-600">Guardar</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


const ReplyForm: React.FC<{ topicId: string; onReplyPosted: (newReply: ForumReply) => void }> = ({ topicId, onReplyPosted }) => {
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
        if (imageInputRef.current) imageInputRef.current.value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || (!content.trim() && !imageFile)) return;

        setLoading(true);
        let imageUrl: string | undefined = undefined;

        if (imageFile) {
            const fileExt = imageFile.name.split('.').pop();
            const filePath = `public/replies/${topicId}-${user.id}-${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, imageFile);
            
            if (uploadError) {
                showAlert('Error al subir la imagen.', 'Error');
                setLoading(false);
                return;
            }
            const { data } = supabase.storage.from('posts').getPublicUrl(filePath);
            imageUrl = data.publicUrl;
        }

        const { data, error } = await supabase
            .from('forum_replies')
            .insert({ content, image_url: imageUrl, user_id: user.id, topic_id: topicId })
            .select('*, profiles(*)')
            .single();
        
        if (error) {
            showAlert('No se pudo publicar la respuesta. Asegúrate de haber creado la tabla `forum_replies` y de haber añadido la columna `image_url`.', 'Error de Base de Datos');
            console.error(error);
        } else if (data) {
            const formattedReply = { ...data, user: data.profiles };
            onReplyPosted(formattedReply as any);
            setContent('');
            removeImage();
        }
        setLoading(false);
    };

    if (!user || !profile) {
        return <p className="text-gray-400 text-center bg-dark-800 p-4 rounded-lg my-6">You must be logged in to reply.</p>;
    }

    return (
        <form onSubmit={handleSubmit} className="mt-8 flex items-start space-x-3">
            <img src={profile.avatar_url || `https://picsum.photos/seed/${user.id}/50`} alt="Your avatar" className="w-10 h-10 rounded-full" />
            <div className="flex-1">
                 <div className="border border-dark-600 rounded-lg focus-within:ring-2 focus-within:ring-brand-orange-500">
                    <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your reply..." className="w-full bg-dark-700 rounded-t-lg px-3 py-2 text-white focus:outline-none resize-none" rows={3}/>
                    {imagePreview && (
                        <div className="p-2 bg-dark-700 relative">
                            <img src={imagePreview} alt="Selected preview" className="rounded-lg w-full max-h-60 object-cover" />
                            <button type="button" onClick={removeImage} className="absolute top-3 right-3 bg-black bg-opacity-60 rounded-full text-white hover:text-gray-300"><XCircleIcon className="w-6 h-6"/></button>
                        </div>
                    )}
                    <div className="flex justify-between items-center p-2 bg-dark-700 rounded-b-lg">
                       <button type="button" onClick={() => imageInputRef.current?.click()} className="text-gray-400 hover:text-brand-orange-500 p-2 rounded-full" aria-label="Add image"><ImageIcon className="w-5 h-5" /></button>
                        <input type="file" ref={imageInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                        <button type="submit" disabled={loading || (!content.trim() && !imageFile)} className="bg-brand-orange-500 text-white font-bold py-2 px-5 rounded-lg hover:bg-brand-orange-600 transition-colors disabled:bg-dark-600">
                            {loading ? 'Posting...' : 'Post Reply'}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
};

const TopicDetail: React.FC = () => {
    const { topicId } = useParams<{ topicId: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();

    const [topic, setTopic] = useState<ForumTopic | null>(null);
    const [replies, setReplies] = useState<ForumReply[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchTopicData = async () => {
            if (!topicId) return;
            setLoading(true);
            setError(null);
            const { data: topicData, error: topicError } = await supabase.from('forum_topics').select('*, profiles(*)').eq('id', topicId).single();
            if (topicError) {
                setError("Could not load topic. Please check if the 'forum_topics' table is correctly set up.");
            } else {
                setTopic({ ...topicData, user: topicData.profiles } as any);
            }

            const { data: repliesData, error: repliesError } = await supabase.from('forum_replies').select('*, profiles(*)').eq('topic_id', topicId).order('created_at', { ascending: true });
            if (repliesError) {
                if (!topicError) setError("Could not load replies. Please check if the 'forum_replies' table is correctly set up.");
            } else if (repliesData) {
                setReplies(repliesData.map(reply => ({ ...reply, user: reply.profiles })) as any);
            }
            setLoading(false);
        };
        fetchTopicData();

        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [topicId]);

    const isTopicAuthor = user && topic && user.id === topic.user.id;

    const handleTopicDelete = () => {
        showConfirm({
            title: 'Borrar Tema',
            message: '¿Estás seguro? Esto borrará permanentemente el tema y todas sus respuestas.',
            confirmText: 'Borrar',
            onConfirm: async () => {
                try {
                    await supabase.from('forum_replies').delete().eq('topic_id', topicId!);
                    await supabase.from('forum_topics').delete().eq('id', topicId!);
                    showAlert('Tema borrado con éxito.');
                    navigate(`/forums/${topic?.forum_id}`);
                } catch (error: any) {
                    showAlert(`Error al borrar: ${error.message}`, 'Error');
                }
            },
        });
    };
    
    const handleReplyAction = (action: 'added' | 'deleted') => {
        setTopic(prev => {
            if (!prev) return null;
            const currentCount = prev.reply_count || 0;
            const newReplyCount = action === 'added' ? currentCount + 1 : Math.max(0, currentCount - 1);
            return { ...prev, reply_count: newReplyCount };
        });
    };

    const handleReplyDelete = async (replyId: string) => {
        const { error } = await supabase.from('forum_replies').delete().eq('id', replyId);
        if (error) {
            showAlert(`Error al borrar respuesta: ${error.message}`, 'Error');
        } else {
            setReplies(currentReplies => currentReplies.filter(r => r.id !== replyId));
            handleReplyAction('deleted');
        }
    };

    const handleReplyUpdate = async (replyId: string, newContent: string) => {
        const { data, error } = await supabase.from('forum_replies').update({ content: newContent }).eq('id', replyId).select('*, profiles(*)').single();
        if (error) showAlert(`Error al actualizar: ${error.message}`, 'Error');
        else if (data) setReplies(currentReplies => currentReplies.map(r => r.id === replyId ? { ...data, user: data.profiles } as any : r));
    };

    const handleNewReply = (newReply: ForumReply) => {
        setReplies(currentReplies => [...currentReplies, newReply]);
        handleReplyAction('added');
    };

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href)
            .then(() => showAlert('¡Enlace copiado al portapapeles!'))
            .catch(err => {
                console.error('Failed to copy: ', err);
                showAlert('No se pudo copiar el enlace.', 'Error');
            });
    };

    if (loading) return <p className="text-center text-gray-400 py-10">Loading topic...</p>;
    if (!topic || (error && !topic)) return <p className="text-center text-red-500 py-10">{error || 'Topic not found.'}</p>;

    const replyCount = topic.reply_count || 0;

    return (
        <div className="py-6">
            <Link to={`/forums/${topic.forum_id}`} className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Back to Topic List</Link>
            
            <div className="bg-dark-800 rounded-lg shadow-lg p-6 border border-dark-700">
                <div className="flex justify-between items-start">
                    <h1 className="text-3xl font-bold text-brand-orange-500 mb-3 flex-1">{topic.title}</h1>
                     {isTopicAuthor && (
                        <div className="relative ml-4 flex-shrink-0" ref={menuRef}>
                            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-2 rounded-full">
                                <MoreIcon className="w-5 h-5"/>
                            </button>
                            {menuOpen && (
                                <div className="absolute right-0 mt-2 w-40 bg-dark-700 rounded-md shadow-lg z-10 border border-dark-600">
                                    <Link to={`/topics/${topicId}/edit`} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar Tema</Link>
                                    <button onClick={() => { setMenuOpen(false); handleTopicDelete(); }} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar Tema</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex items-center mb-6 text-sm text-gray-400">
                    <img src={topic.user.avatar_url || `https://picsum.photos/seed/${topic.user.id}/30`} alt={topic.user.username} className="w-8 h-8 rounded-full mr-3" />
                    <span>Started by <span className="font-semibold text-white">{topic.user.username}</span> on {new Date(topic.created_at).toLocaleString()}</span>
                </div>
                {topic.content && <p className="text-gray-300 text-lg leading-relaxed whitespace-pre-wrap">{topic.content}</p>}
                {topic.image_url && <img src={topic.image_url} alt="Topic image" className="mt-4 rounded-lg w-full max-w-2xl mx-auto object-cover" />}

                <div className="mt-6 pt-4 border-t border-dark-700 flex items-center">
                    <button onClick={handleShare} className="flex items-center space-x-2 text-gray-400 hover:text-brand-orange-500 font-semibold text-sm transition-colors">
                        <ShareIcon className="w-5 h-5" />
                        <span>Share Topic</span>
                    </button>
                </div>
            </div>

            {error && !replies.length && (<div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center"><p className="font-bold">Database Error</p><p className="text-sm">{error}</p></div>)}

            <div className="mt-8">
                <h3 className="text-xl font-bold text-white mb-4">
                    {replyCount} {replyCount === 1 ? 'Reply' : 'Replies'}
                </h3>
                <div className="space-y-4">
                    {replies.map(reply => <ReplyItem key={reply.id} reply={reply} onDelete={handleReplyDelete} onUpdate={handleReplyUpdate} />)}
                </div>
            </div>

            <ReplyForm topicId={topic.id} onReplyPosted={handleNewReply} />
        </div>
    );
};

export default TopicDetail;