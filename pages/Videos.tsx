import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Video } from '../types';
import { MoreIcon } from '../components/icons';
import { supabase } from '../services/supabaseClient';
import { BUNNY_CDN_URL } from '../config';

const categories = ['Todos', 'Amor Youtuber', 'Gory', 'Bagrezuko', 'Goryhub'];

const VideoCard: React.FC<{ video: Video }> = ({ video }) => {
    // Construye la URL completa solo si la ruta en la DB no es ya una URL completa.
    const getFullUrl = (path: string) => {
        if (!path) return '';
        if (path.startsWith('http')) return path;
        return `${BUNNY_CDN_URL}/${path}`;
    };

    const thumbnailUrl = getFullUrl(video.thumbnail_url);
    const avatarUrl = getFullUrl(video.uploader.avatar_url);

    return (
        <div className="flex flex-col">
            <Link to={`/video/${video.id}`} className="block mb-2">
                <img src={thumbnailUrl} alt={video.title} className="w-full h-auto object-cover rounded-lg aspect-video transition-transform hover:scale-105" />
            </Link>
            <div className="flex items-start">
                <img src={avatarUrl} alt={video.uploader.username} className="w-9 h-9 rounded-full mr-3 mt-1 object-cover" />
                <div className="flex-1">
                    <Link to={`/video/${video.id}`}>
                        <h3 className="text-md font-semibold text-brand-orange-500 leading-tight mb-1">{video.title}</h3>
                    </Link>
                    <p className="text-sm text-gray-400">{video.uploader.username}</p>
                </div>
                 <button className="text-gray-400 hover:text-white mt-1"><MoreIcon className="w-5 h-5"/></button>
            </div>
        </div>
    );
};

const Videos: React.FC = () => {
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchVideos = async () => {
            setLoading(true);
            setError(null);
            const { data, error: dbError } = await supabase
                .from('videos')
                .select('*, profiles(*)')
                .order('created_at', { ascending: false });

            if (dbError) {
                console.error('Error fetching videos:', dbError.message);
                setError("Could not fetch videos. Please ensure the 'videos' table is correctly set up in your Supabase project.");
            } else if (data) {
                const formattedVideos = data.map(video => ({
                    ...video,
                    uploader: video.profiles,
                }));
                setVideos(formattedVideos as unknown as Video[]);
            }
            setLoading(false);
        };

        fetchVideos();

        const channel = supabase.channel('videos-updates');
        channel
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'videos' },
            (payload) => {
              const updatedVideo = payload.new;
              setVideos(currentVideos => 
                currentVideos.map(video => {
                  if (video.id === updatedVideo.id) {
                    // Merge new data, keeping existing profile info
                    return { ...video, ...updatedVideo };
                  }
                  return video;
                })
              );
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };
    }, []);

    const filteredVideos = selectedCategory === 'Todos'
        ? videos
        : videos.filter(video => video.category === selectedCategory);

    return (
        <div className="py-6">
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-4">Videos</h1>
            
            <Alert message="Envia tu aporte a hola@goryhub.com" />
            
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

            {loading && <p className="text-center text-gray-400">Loading videos...</p>}

            {error && (
                <div className="my-6 bg-dark-800 border border-red-900/50 text-red-400 p-4 rounded-lg text-center">
                    <p className="font-bold">Database Error</p>
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {!loading && !error && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-8">
                    {filteredVideos.length > 0 ? (
                        filteredVideos.map(video => (
                            <VideoCard key={video.id} video={video} />
                        ))
                    ) : (
                        <p className="text-center text-gray-400 sm:col-span-2">No videos found in this category.</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default Videos;