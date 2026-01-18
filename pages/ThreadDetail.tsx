import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import type { Thread, ThreadBlock } from '../types';
import { HeartIcon, SaveIcon, ShareIcon } from '../components/icons';
import CommentSection from '../components/CommentSection';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';
import ThreadActions from '../components/ThreadActions';

const ThreadBlockRenderer: React.FC<{ block: ThreadBlock }> = ({ block }) => {
    switch (block.type) {
        case 'text':
            return <p className="text-gray-300 text-lg leading-relaxed my-6">{block.content}</p>;
        case 'image':
            return <img src={block.content} alt="Thread content" className="w-full h-auto object-cover rounded-lg my-6" />;
        default:
            return null;
    }
};

const ThreadDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();
    const [thread, setThread] = useState<Thread | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const isAuthor = user && thread && user.id === thread.user.id;

    useEffect(() => {
        const fetchThread = async () => {
            if (!id) return;
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase
                .from('threads')
                .select('*, profiles(*)')
                .eq('id', id)
                .single();
            
            if (dbError) {
                console.error('Error fetching thread:', dbError.message);
                setThread(null);
                setError("Could not find thread. It may have been deleted, or the 'threads' table is missing.");
            } else if (data) {
                const formattedThread = {
                    ...data,
                    user: data.profiles,
                };
                setThread(formattedThread as any);
                // Increment view count
                supabase.rpc('increment_thread_view', { thread_id_in: id }).then(({error}) => {
                    if (!error) {
                        setThread(prev => {
                            if (!prev) return null;
                            return { ...prev, view_count: prev.view_count + 1 };
                        });
                    } else {
                        console.error('Failed to increment view count', error);
                    }
                });
            }
            setLoading(false);
        };
        fetchThread();
    }, [id]);

    const handleDelete = () => {
        showConfirm({
            title: 'Borrar Hilo',
            message: '¿Estás seguro de que quieres borrar este hilo? Esto también borrará todos sus comentarios. Esta acción no se puede deshacer.',
            confirmText: 'Borrar',
            onConfirm: async () => {
                try {
                    // Comments are deleted by cascade or trigger, just delete thread
                    const { data, error: threadError } = await supabase
                        .from('threads')
                        .delete()
                        .eq('id', id!)
                        .select();

                    if (threadError) {
                        throw new Error(`Failed to delete thread: ${threadError.message}`);
                    }
                    
                    if (data && data.length > 0) {
                        showAlert('¡El hilo y sus comentarios han sido borrados con éxito!');
                        navigate('/threads');
                    } else {
                         showAlert('No se pudo borrar el hilo. Puede que ya haya sido borrado o que no tengas los permisos necesarios (RLS).');
                    }
                } catch (error: any) {
                    showAlert(`Ocurrió un error: ${error.message}`, 'Error');
                    console.error('Error during deletion process:', error);
                }
            },
        });
    };

    const handleCommentAction = (action: 'added' | 'deleted') => {
        setThread(prev => {
            if (!prev) return null;
            const newCommentCount = action === 'added' 
                ? prev.comment_count + 1 
                : prev.comment_count - 1;
            return { ...prev, comment_count: newCommentCount };
        });
    };

    if (loading) {
        return <p className="text-center text-gray-400 py-10">Loading thread...</p>;
    }

    if (error) {
        return (
            <div className="py-6 text-center">
                 <p className="text-red-500">{error}</p>
                 <Link to="/threads" className="text-brand-orange-500 hover:underline mt-4 inline-block">&larr; Back to threads</Link>
            </div>
        );
    }

    if (!thread) return null;


    return (
        <div className="py-6">
            <Link to="/threads" className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; Back to threads</Link>
            
            <article className="bg-dark-800 rounded-lg shadow-lg border border-dark-700 overflow-hidden">
                <div className="relative">
                    <img src={thread.cover_image_url} alt={thread.title} className="w-full h-64 md:h-96 object-cover" />
                    {thread.category && <span className="absolute top-4 left-4 bg-brand-orange-500 text-white text-sm font-semibold px-3 py-1 rounded-full">{thread.category}</span>}
                </div>
                <div className="p-6 md:p-8">
                    {isAuthor && (
                        <div className="float-right flex space-x-2 mb-4">
                            <Link to={`/thread/${id}/edit`} className="bg-dark-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-dark-600 transition-colors text-sm">
                                Edit
                            </Link>
                            <button onClick={handleDelete} className="bg-red-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors text-sm">
                                Delete
                            </button>
                        </div>
                    )}
                    <h1 className="text-4xl font-extrabold text-brand-orange-500 mb-4">{thread.title}</h1>
                    <div className="flex items-center mb-6">
                        <img src={thread.user.avatar_url || `https://picsum.photos/seed/${thread.user.id}/50`} alt={thread.user.username} className="w-12 h-12 rounded-full mr-4 object-cover" />
                        <div>
                            <p className="font-semibold text-white">{thread.user.username}</p>
                            <p className="text-sm text-gray-400">{new Date(thread.created_at).toDateString()}</p>
                        </div>
                    </div>

                    <ThreadActions thread={thread} isDetailView={true} />

                    <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                        {thread.content.map((block, index) => (
                            <ThreadBlockRenderer key={index} block={block} />
                        ))}
                    </div>
                    
                    <div id="comments" className="mt-8">
                        <CommentSection 
                            contentId={thread.id} 
                            contentType="threads"
                            onCommentAction={handleCommentAction}
                        />
                    </div>
                </div>
            </article>
        </div>
    );
};

export default ThreadDetail;