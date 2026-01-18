// Fix: Correctly import useState and useEffect from React.
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Thread } from '../types';
import { supabase } from '../services/supabaseClient';
import ThreadActions from '../components/ThreadActions';

const categories = ['Todos', 'Amor Youtuber', 'Gory', 'Bagrezuko', 'Goryhub'];

const ThreadCard: React.FC<{ thread: Thread }> = ({ thread }) => {
    return (
        <div className="bg-dark-800 rounded-lg shadow-lg mb-4 border border-dark-700 overflow-hidden">
            <Link to={`/thread/${thread.id}`} className="block relative">
                <img src={thread.cover_image_url} alt={thread.title} className="w-full h-48 object-cover" />
                 {thread.category && <span className="absolute top-2 left-2 bg-brand-orange-500 text-white text-xs font-semibold px-2 py-1 rounded-full">{thread.category}</span>}
            </Link>
            <div className="p-4">
                <div className="flex items-center mb-3">
                  <img src={thread.user.avatar_url || `https://picsum.photos/seed/${thread.user.id}/50`} alt={thread.user.username} className="w-10 h-10 rounded-full mr-3 object-cover" />
                  <div>
                    <p className="font-semibold text-white">{thread.user.username}</p>
                    <p className="text-sm text-gray-400">{new Date(thread.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <Link to={`/thread/${thread.id}`}>
                    <h2 className="text-xl font-bold text-brand-orange-500 mb-2 transition-colors">{thread.title}</h2>
                    <p className="text-gray-400 mb-4 truncate">{thread.description}</p>
                </Link>
                <ThreadActions thread={thread} />
            </div>
        </div>
    );
};

const Threads: React.FC = () => {
    const [threads, setThreads] = useState<Thread[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchThreads = async () => {
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase
                .from('threads')
                .select('*, profiles(*)')
                .order('created_at', { ascending: false });
            
            if (dbError) {
                console.error('Error fetching threads:', dbError.message);
                setError("Could not fetch threads. Please ensure the 'threads' table is correctly set up in your Supabase project.");
            } else if (data) {
                const formattedThreads = data.map(thread => ({
                    ...thread,
                    user: thread.profiles,
                }));
                setThreads(formattedThreads as unknown as Thread[]);
            }
            setLoading(false);
        };

        fetchThreads();
    }, []);

    const filteredThreads = selectedCategory === 'Todos'
        ? threads
        : threads.filter(thread => thread.category === selectedCategory);

    return (
        <div className="py-6">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-bold text-brand-orange-500">Threads</h1>
            </div>
            
            <div className="flex space-x-2 mb-6 overflow-x-auto pb-2 -mx-4 px-4 hide-scrollbar">
                {categories.map(category => (
                    <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-4 py-2 text-sm font-semibold rounded-full whitespace-nowrap transition-colors duration-200 ${
                            selectedCategory === category
                                ? 'bg-brand-orange-500 text-white'
                                : 'bg-dark-700 text-gray-300 hover:bg-dark-600'
                        }`}
                    >
                        {category}
                    </button>
                ))}
            </div>
            
            {loading && <p className="text-center text-gray-400">Loading threads...</p>}

            {error && (
                <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center">
                    <p className="font-bold">Database Error</p>
                    <p className="text-sm">{error}</p>
                </div>
            )}
            
            {!loading && !error && (filteredThreads.length > 0 ? (
                filteredThreads.map(thread =>
                    <ThreadCard key={thread.id} thread={thread} />
                )
            ) : (
                <p className="text-center text-gray-400 sm:col-span-2">No threads found in this category.</p>
            ))}
        </div>
    );
};

export default Threads;