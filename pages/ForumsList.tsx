import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Forum } from '../types';
import { supabase } from '../services/supabaseClient';
import { CommentIcon, PlusIcon, MoreIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';
import { useModal } from '../hooks/useModal';

const ForumItem: React.FC<{
    forum: Forum;
    isAuthor: boolean;
    onDelete: (forumId: string) => void;
}> = ({ forum, isAuthor, onDelete }) => {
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
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleDelete = () => {
        setMenuOpen(false);
        showConfirm({
            title: 'Borrar Foro',
            message: '¿Estás seguro? Borrar este foro eliminará permanentemente todos sus temas y respuestas. Esta acción no se puede deshacer.',
            confirmText: 'Sí, Borrar Todo',
            onConfirm: () => onDelete(forum.id),
        });
    };

    return (
        <div className="bg-dark-800 rounded-lg p-5 border border-dark-700 hover:border-brand-orange-500 transition-colors duration-200 relative group">
            <Link to={`/forums/${forum.id}`} className="block">
                <div className="flex items-center space-x-4">
                    <div className="bg-dark-700 p-3 rounded-full">
                        <CommentIcon className="w-6 h-6 text-brand-orange-500" />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-lg font-bold text-white">{forum.name}</h2>
                        <p className="text-gray-400 text-sm mt-1">{forum.description}</p>
                    </div>
                </div>
            </Link>
            {isAuthor && (
                 <div className="absolute top-4 right-4" ref={menuRef}>
                    <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-400 hover:text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreIcon className="w-5 h-5" />
                    </button>
                    {menuOpen && (
                        <div className="absolute right-0 mt-2 w-40 bg-dark-700 rounded-md shadow-lg z-20 border border-dark-600">
                            <Link to={`/forums/${forum.id}/edit`} className="block px-4 py-2 text-sm text-gray-200 hover:bg-dark-600 rounded-t-md">Editar</Link>
                            <button onClick={handleDelete} className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-dark-600 rounded-b-md">Borrar</button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


const ForumsList: React.FC = () => {
    const [forums, setForums] = useState<Forum[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const { showAlert } = useModal();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchForums = async () => {
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase.from('forums').select('*').order('name');
            if (dbError) {
                console.error('Error fetching forums:', dbError.message);
                setError("Could not fetch forums. Please ensure the 'forums' table is correctly set up in your Supabase project.");
            } else if (data) {
                setForums(data);
            }
            setLoading(false);
        };
        fetchForums();
    }, []);

    const handleDeleteForum = async (forumId: string) => {
        try {
            const { data: topics, error: topicsError } = await supabase
                .from('forum_topics').select('id').eq('forum_id', forumId);
            if (topicsError) throw topicsError;

            if (topics && topics.length > 0) {
                const topicIds = topics.map(t => t.id);
                const { error: repliesError } = await supabase.from('forum_replies').delete().in('topic_id', topicIds);
                if (repliesError) throw repliesError;

                const { error: topicsDeleteError } = await supabase.from('forum_topics').delete().eq('forum_id', forumId);
                if (topicsDeleteError) throw topicsDeleteError;
            }

            const { error: forumError } = await supabase.from('forums').delete().eq('id', forumId);
            if (forumError) throw forumError;

            showAlert('Foro y todo su contenido borrado con éxito.');
            setForums(currentForums => currentForums.filter(f => f.id !== forumId));

        } catch (error: any) {
            showAlert(`Ocurrió un error al borrar el foro: ${error.message}`, 'Error');
            console.error('Error during forum deletion:', error);
        }
    };

    return (
        <div className="py-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-brand-orange-500">Forums</h1>
                {user && (
                    <Link 
                        to="/create-forum"
                        className="flex items-center space-x-2 bg-brand-orange-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-brand-orange-600 transition-colors"
                    >
                        <PlusIcon className="w-5 h-5" />
                        <span>Crear Foro</span>
                    </Link>
                )}
            </div>
            {loading && <p className="text-center text-gray-400">Loading forums...</p>}

            {error && (
                <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center">
                    <p className="font-bold">Database Error</p>
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {!loading && !error && (
                <div className="space-y-4">
                    {forums.length > 0 ? forums.map(forum => (
                        <ForumItem 
                            key={forum.id}
                            forum={forum}
                            isAuthor={user?.id === forum.user_id}
                            onDelete={handleDeleteForum}
                        />
                    )) : (
                         <div className="text-center py-12 bg-dark-800 rounded-lg border border-dark-700">
                            <p className="text-gray-300 font-semibold">No Forums Found</p>
                            <p className="text-gray-400 text-sm mt-2">It looks like no forums have been created yet.</p>
                             <p className="text-gray-500 text-xs mt-4">Please create the `forums` table and add some categories in your Supabase dashboard.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ForumsList;