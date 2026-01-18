import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import type { Forum, ForumTopic } from '../types';
import { supabase } from '../services/supabaseClient';
import { PlusIcon, CommentIcon, MoreIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';
import { useModal } from '../hooks/useModal';

const TopicItem: React.FC<{ 
    topic: ForumTopic; 
    isAuthor: boolean; 
    onDelete: (topicId: string) => void;
}> = ({ topic, isAuthor, onDelete }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const { showConfirm } = useModal();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleDelete = () => {
        setMenuOpen(false);
        showConfirm({
            title: 'Borrar Tema',
            message: '¿Estás seguro? Esto borrará permanentemente el tema y todas sus respuestas.',
            confirmText: 'Borrar',
            onConfirm: () => onDelete(topic.id),
        });
    };

    return (
        <div className="bg-dark-800 p-4 rounded-lg border border-dark-700 hover:border-brand-orange-500 transition-colors relative group">
            <Link to={`/topics/${topic.id}`} className="block">
                <div className="flex justify-between items-start">
                    <div className="flex-1 pr-10">
                        <h2 className="text-lg font-semibold text-white mb-1">{topic.title}</h2>
                        <div className="flex items-center text-sm text-gray-400 space-x-4">
                            <div className="flex items-center space-x-1.5">
                                <img src={topic.user.avatar_url || `https://picsum.photos/seed/${topic.user.id}/30`} alt={topic.user.username} className="w-5 h-5 rounded-full object-cover" />
                                <span>{topic.user.username}</span>
                            </div>
                            <span>{new Date(topic.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div className="text-right ml-4 flex-shrink-0">
                        <div className="flex items-center space-x-1.5 text-gray-300">
                           <CommentIcon className="w-5 h-5" />
                           <span className="font-bold">{topic.reply_count || 0}</span>
                        </div>
                        <p className="text-xs text-gray-500">Replies</p>
                    </div>
                </div>
            </Link>
             {isAuthor && (
                <div className="absolute top-3 right-3" ref={menuRef}>
                    <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreIcon className="w-5 h-5" />
                    </button>
                    {menuOpen && (
                        <div className="absolute right-0 mt-2 w-32 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                            <Link to={`/topics/${topic.id}/edit`} className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</Link>
                            <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const ForumHeaderMenu: React.FC<{ forumId: string; onDelete: () => void }> = ({ forumId, onDelete }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleDeleteClick = () => {
        setMenuOpen(false);
        onDelete();
    };

    return (
        <div className="relative" ref={menuRef}>
            <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-2 rounded-full">
                <MoreIcon className="w-5 h-5" />
            </button>
            {menuOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                    <Link to={`/forums/${forumId}/edit`} className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar Foro</Link>
                    <button onClick={handleDeleteClick} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar Foro</button>
                </div>
            )}
        </div>
    );
};

const ForumTopicsList: React.FC = () => {
    const { forumId } = useParams<{ forumId: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showConfirm, showAlert } = useModal();
    const [forum, setForum] = useState<Forum | null>(null);
    const [topics, setTopics] = useState<ForumTopic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchForumData = async () => {
            if (!forumId) return;
            setLoading(true);
            setError(null);

            const { data: forumData, error: forumError } = await supabase.from('forums').select('*').eq('id', forumId).single();
            if (forumError) {
                setError("Could not load the forum. It may not exist or the 'forums' table is missing.");
                setLoading(false);
                return;
            }
            setForum(forumData);

            const { data: topicsData, error: topicsError } = await supabase.from('forum_topics').select('*, profiles(*)').eq('forum_id', forumId).order('created_at', { ascending: false });
            if (topicsError) {
                setError("Could not load topics for this forum. Please ensure the 'forum_topics' table is set up correctly.");
            } else if (topicsData) {
                const formattedTopics = topicsData.map(topic => ({ ...topic, user: topic.profiles }));
                setTopics(formattedTopics as any);
            }
            setLoading(false);
        };
        fetchForumData();
    }, [forumId]);

    const handleTopicDelete = async (topicId: string) => {
        try {
            const { error: repliesError } = await supabase.from('forum_replies').delete().eq('topic_id', topicId);
            if (repliesError) throw repliesError;

            const { error: topicError } = await supabase.from('forum_topics').delete().eq('id', topicId);
            if (topicError) throw topicError;
            
            showAlert('Tema borrado con éxito.');
            setTopics(currentTopics => currentTopics.filter(t => t.id !== topicId));
        } catch (error: any) {
            showAlert(`Ocurrió un error al borrar el tema: ${error.message}`, 'Error');
        }
    };

    const handleForumDelete = async () => {
        showConfirm({
            title: 'Borrar Foro Completo',
            message: '¿Estás seguro? Borrar este foro eliminará permanentemente todos sus temas y respuestas. Esta acción no se puede deshacer.',
            confirmText: 'Sí, Borrar Todo',
            onConfirm: async () => {
                try {
                    const { data: topicsData, error: topicsError } = await supabase.from('forum_topics').select('id').eq('forum_id', forumId!);
                    if (topicsError) throw topicsError;

                    if (topicsData && topicsData.length > 0) {
                        const topicIds = topicsData.map(t => t.id);
                        await supabase.from('forum_replies').delete().in('topic_id', topicIds);
                        await supabase.from('forum_topics').delete().eq('forum_id', forumId!);
                    }
                    await supabase.from('forums').delete().eq('id', forumId!);
                    showAlert('Foro borrado con éxito.');
                    navigate('/forums');
                } catch (error: any) {
                    showAlert(`Ocurrió un error: ${error.message}`, 'Error');
                }
            },
        });
    };

    if (loading) return <p className="text-center text-gray-400 py-10">Loading topics...</p>;
    if (error && !forum) return <p className="text-center text-red-500 py-10">{error}</p>;
    if (!forum) return <p className="text-center text-red-500 py-10">Forum not found.</p>;

    const isForumAuthor = user?.id === forum.user_id;

    return (
        <div className="py-6">
            <Link to="/forums" className="text-brand-orange-500 hover:underline mb-4 inline-block">&larr; All Forums</Link>
            <div className="flex justify-between items-start mb-6">
                <div className="flex-1">
                    <h1 className="text-3xl font-bold text-brand-orange-500">{forum.name}</h1>
                    <p className="text-gray-400 mt-1">{forum.description}</p>
                </div>
                {isForumAuthor && (
                  <div className="ml-4 flex-shrink-0">
                    <ForumHeaderMenu forumId={forumId!} onDelete={handleForumDelete} />
                  </div>
                )}
            </div>

            {error && <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center"><p className="font-bold">Database Error</p><p className="text-sm">{error}</p></div>}

            <div className="space-y-3">
                {!error && (topics.length > 0 ? topics.map(topic => (
                    <TopicItem key={topic.id} topic={topic} isAuthor={user?.id === topic.user.id} onDelete={handleTopicDelete} />
                )) : (
                    <div className="text-center py-10 bg-dark-800 rounded-lg border border-dark-700">
                        <p className="text-gray-400">No topics here yet.</p>
                        <p className="text-gray-500 text-sm mt-1">Be the first one to start a discussion!</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ForumTopicsList;