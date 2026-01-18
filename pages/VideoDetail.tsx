import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { Video } from '../types';
import CommentSection from '../components/CommentSection';
import { HeartIcon, ReportIcon, ShareIcon, CommentIcon } from '../components/icons';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';
import { BUNNY_CDN_URL } from '../config';

// Helper to construct full URLs
const getFullUrl = (path: string) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${BUNNY_CDN_URL}/${path}`;
};

const RecommendedVideoCard: React.FC<{ video: Video }> = ({ video }) => {
    const views = video.view_count || 0;
    return (
        <Link to={`/video/${video.id}`} className="flex space-x-3 hover:bg-dark-800 p-1 rounded-lg">
            <img src={getFullUrl(video.thumbnail_url)} alt={video.title} className="w-40 h-24 object-cover rounded-lg aspect-video" />
            <div>
                <h4 className="text-sm font-semibold text-brand-orange-500 leading-tight">{video.title}</h4>
                <p className="text-xs text-gray-400 mt-1">{video.uploader.username}</p>
                <p className="text-xs text-gray-400">{views.toLocaleString()} views</p>
            </div>
        </Link>
    );
};

const VideoPlayer: React.FC<{ src: string }> = ({ src }) => {
    // Bunny Stream URLs are for iframes, not direct video sources.
    if (src.includes('iframe.mediadelivery.net')) {
        return (
            <iframe
                src={src}
                loading="lazy"
                className="w-full h-full border-none absolute top-0 left-0"
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                allowFullScreen={true}
            ></iframe>
        );
    }

    // Standard video files (e.g., from Bunny CDN Pull Zone)
    return (
        <video controls src={src} className="w-full h-full">
            Your browser does not support the video tag.
        </video>
    );
};


const VideoDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [video, setVideo] = useState<Video | null>(null);
    const [recommendedVideos, setRecommendedVideos] = useState<Video[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const { showAlert } = useModal();

    useEffect(() => {
        const fetchVideoData = async () => {
            if (!id) return;
            setLoading(true);
            setError(null);

            // Fetch main video
            const { data: videoData, error: videoError } = await supabase
                .from('videos')
                .select('*, profiles(*)')
                .eq('id', id)
                .single();

            if (videoError) {
                console.error('Error fetching video:', videoError.message);
                setError("Could not load video. It might have been deleted, or the 'videos' table is missing.");
            } else if (videoData) {
                const formattedVideo = {
                    ...videoData,
                    uploader: videoData.profiles,
                };
                setVideo(formattedVideo as any);

                // Increment view count
                supabase.rpc('increment_video_view', { video_id_in: id }).then(({error}) => {
                    if (!error) {
                        setVideo(prev => {
                            if (!prev) return null;
                            return { ...prev, view_count: (prev.view_count || 0) + 1 };
                        });
                    } else {
                        console.error('Failed to increment video view count', error);
                    }
                });

                // Fetch recommended videos (e.g., from the same category, excluding the current one)
                if (formattedVideo.category) {
                     const { data: recData, error: recError } = await supabase
                        .from('videos')
                        .select('*, profiles(*)')
                        .eq('category', formattedVideo.category)
                        .neq('id', id)
                        .limit(5);
                    
                    if (recError) {
                        console.error('Error fetching recommended videos:', recError.message);
                    } else if (recData) {
                        const formattedRecommended = recData.map(v => ({
                            ...v,
                            uploader: v.profiles,
                        }));
                        setRecommendedVideos(formattedRecommended as any);
                    }
                }
            }
            setLoading(false);
        };

        fetchVideoData();
    }, [id]);

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href)
            .then(() => showAlert('¡Enlace copiado al portapapeles!'))
            .catch(err => {
                console.error('Failed to copy: ', err);
                showAlert('No se pudo copiar el enlace.', 'Error');
            });
    };

    const handleCommentAction = (action: 'added' | 'deleted') => {
        setVideo(prev => {
            if (!prev) return null;
            const currentCount = prev.comment_count || 0;
            const newCommentCount = action === 'added' 
                ? currentCount + 1 
                : Math.max(0, currentCount - 1);
            return { ...prev, comment_count: newCommentCount };
        });
    };
    
    if (loading) {
        return <p className="text-center text-gray-400 py-10">Loading video...</p>;
    }

    if (error) {
        return (
            <div className="py-6 text-center">
                 <p className="text-red-500">{error}</p>
                 <Link to="/videos" className="text-brand-orange-500 hover:underline mt-4 inline-block">&larr; Back to videos</Link>
            </div>
        );
    }

    if (!video) return null;

    const videoUrl = getFullUrl(video.video_url);
    const avatarUrl = getFullUrl(video.uploader.avatar_url);

    return (
        <div className="py-6 lg:flex lg:space-x-8">
            <div className="lg:w-2/3">
                <div className="aspect-video bg-black rounded-lg overflow-hidden relative">
                   <VideoPlayer src={videoUrl} />
                </div>
                <h1 className="text-2xl font-bold text-brand-orange-500 mt-4">{video.title}</h1>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-2">
                    <div className="flex items-center mb-3 sm:mb-0">
                        <img src={avatarUrl} alt={video.uploader.username} className="w-12 h-12 rounded-full mr-3 object-cover" />
                        <div>
                            <p className="font-semibold text-white">{video.uploader.username}</p>
                            <p className="text-sm text-gray-400">
                                {(video.view_count || 0).toLocaleString()} views
                                <span className="mx-2">&middot;</span>
                                {(video.comment_count || 0)} comments
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3">
                        <button className="flex items-center space-x-2 bg-dark-800 hover:bg-dark-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            <HeartIcon className="w-5 h-5" />
                            <span>{video.reaction_count}</span>
                        </button>
                        <button onClick={handleShare} className="flex items-center space-x-2 bg-dark-800 hover:bg-dark-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            <ShareIcon className="w-5 h-5" />
                            <span>Share</span>
                        </button>
                        <button className="flex items-center space-x-2 bg-dark-800 hover:bg-dark-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            <ReportIcon className="w-5 h-5" />
                            <span>Report</span>
                        </button>
                    </div>
                </div>
                <div className="mt-4 bg-dark-800 rounded-lg p-4">
                    <p className="text-gray-300">{video.description}</p>
                </div>

                <CommentSection 
                    contentId={video.id} 
                    contentType="videos" 
                    onCommentAction={handleCommentAction} 
                />
            </div>

            <aside className="lg:w-1/3 mt-8 lg:mt-0">
                <h3 className="text-xl font-bold text-white mb-4">Up Next</h3>
                <div className="space-y-4">
                    {recommendedVideos.map(recVideo => (
                        <RecommendedVideoCard key={recVideo.id} video={recVideo} />
                    ))}
                </div>
            </aside>
        </div>
    );
};

export default VideoDetail;
