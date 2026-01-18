
import React, { useState, useEffect } from 'react';
import Alert from '../components/Alert';
import CreatePost from '../components/CreatePost';
import type { Post } from '../types';
import PostCard from '../components/PostCard';
import { supabase } from '../services/supabaseClient';

const Home: React.FC = () => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchPosts = async () => {
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase
                .from('posts')
                .select('*, profiles(*)')
                .order('created_at', { ascending: false });
            
            if (dbError) {
                console.error('Error fetching posts:', dbError.message);
                setError("Could not fetch posts. Please ensure the 'posts' table is correctly set up in your Supabase project.");
            } else if (data) {
                const formattedPosts = data.map(post => ({
                    ...post,
                    user: post.profiles,
                }));
                setPosts(formattedPosts as unknown as Post[]);
            }
            setLoading(false);
        };

        fetchPosts();
    }, []);

    const handlePostCreated = (newPost: Post) => {
        setPosts(prevPosts => [newPost, ...prevPosts]);
    };
    
    const handlePostDeleted = (deletedPostId: string) => {
        setPosts(posts => posts.filter(post => post.id !== deletedPostId));
    };

    return (
        <div className="py-6">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-bold text-brand-orange-500">Goryhub</h1>
            </div>
            
            <Alert message="Vuelvete usuario fundador. Ayudanos a mantener Goryhub." />

            <CreatePost onPostCreated={handlePostCreated} />

            {loading && <p className="text-center text-gray-400">Loading posts...</p>}
            
            {error && (
                <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center">
                    <p className="font-bold">Database Error</p>
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {!loading && !error && posts.map(post =>
                <PostCard key={post.id} post={post} onPostDeleted={handlePostDeleted} />
            )}
        </div>
    );
};

export default Home;