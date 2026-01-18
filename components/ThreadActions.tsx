import React, { useState, useEffect } from 'react';
import type { Thread } from '../types';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';
import { HeartIcon, CommentIcon, SaveIcon, ShareIcon, EyeIcon } from './icons';
import { Link } from 'react-router-dom';

interface ThreadActionsProps {
  thread: Thread;
  isDetailView?: boolean;
}

const ThreadActions: React.FC<ThreadActionsProps> = ({ thread, isDetailView = false }) => {
    const { user } = useAuth();
    const { showAlert } = useModal();

    const [counts, setCounts] = useState({
        reactions: Number(thread.reaction_count) || 0,
        saves: Number(thread.save_count) || 0,
        shares: Number(thread.share_count) || 0,
    });
    const [userInteraction, setUserInteraction] = useState({
        isLiked: false,
        isSaved: false,
    });
    const [loadingInteraction, setLoadingInteraction] = useState(true);

    useEffect(() => {
        const checkUserInteraction = async () => {
            if (!user) {
                setLoadingInteraction(false);
                return;
            }
            setLoadingInteraction(true);
            const { data: likedData } = await supabase
                .from('thread_reactions')
                .select('thread_id')
                .eq('thread_id', thread.id)
                .eq('user_id', user.id)
                .single();

            const { data: savedData } = await supabase
                .from('thread_saves')
                .select('thread_id')
                .eq('thread_id', thread.id)
                .eq('user_id', user.id)
                .single();

            setUserInteraction({ isLiked: !!likedData, isSaved: !!savedData });
            setLoadingInteraction(false);
        };
        checkUserInteraction();
    }, [thread.id, user]);
    
    const handleToggleReaction = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return showAlert('Debes iniciar sesión para reaccionar.');
        if (loadingInteraction) return;
    
        const currentlyLiked = userInteraction.isLiked;
        const originalCount = counts.reactions;
    
        // Optimistic update
        setUserInteraction(prev => ({ ...prev, isLiked: !currentlyLiked }));
        setCounts(prev => ({ ...prev, reactions: originalCount + (currentlyLiked ? -1 : 1) }));
        
        const { data: newCount, error } = await supabase.rpc('toggle_thread_reaction', { thread_id_in: thread.id });
    
        if (error) {
            showAlert('No se pudo actualizar la reacción.', 'Error');
            console.error("Reaction error:", error.message);
            // Revert UI changes on error
            setUserInteraction(prev => ({ ...prev, isLiked: currentlyLiked }));
            setCounts(prev => ({ ...prev, reactions: originalCount }));
        } else {
            // Re-sync with the accurate count from the server
            setCounts(prev => ({ ...prev, reactions: newCount }));
        }
    };
    
    const handleToggleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return showAlert('Debes iniciar sesión para guardar.');
        if (loadingInteraction) return;
        
        const currentlySaved = userInteraction.isSaved;
        setUserInteraction(prev => ({ ...prev, isSaved: !currentlySaved }));
        setCounts(prev => ({ ...prev, saves: (Number(prev.saves) || 0) + (currentlySaved ? -1 : 1) }));

        let error;
        if (currentlySaved) {
            ({ error } = await supabase.from('thread_saves').delete().match({ user_id: user.id, thread_id: thread.id }));
        } else {
            ({ error } = await supabase.from('thread_saves').insert({ user_id: user.id, thread_id: thread.id }));
        }

        if (error) {
            showAlert('No se pudo guardar el hilo.', 'Error');
            console.error("Save error:", error.message);
            setUserInteraction(prev => ({ ...prev, isSaved: currentlySaved }));
            setCounts(prev => ({ ...prev, saves: Number(prev.saves) + (currentlySaved ? 1 : -1) }));
        }
    };
    
    const handleShare = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const threadUrl = new URL(`#/thread/${thread.id}`, window.location.href).href;
        navigator.clipboard.writeText(threadUrl)
            .then(async () => {
                showAlert('¡Enlace copiado al portapapeles!');
                const originalShares = counts.shares;
                setCounts(prev => ({...prev, shares: (Number(prev.shares) || 0) + 1}));
                
                const { error } = await supabase.rpc('increment_thread_share', { thread_id_in: thread.id });

                if (error) {
                    showAlert('No se pudo registrar la compartición.', 'Error');
                    console.error("Share count error:", error.message);
                    setCounts(prev => ({ ...prev, shares: originalShares }));
                }
            })
            .catch(err => {
                console.error('Failed to copy: ', err);
                showAlert('No se pudo copiar el enlace.', 'Error');
            });
    };

    const handleScrollToComments = (e: React.MouseEvent) => {
        e.preventDefault();
        const commentsSection = document.getElementById('comments');
        if (commentsSection) {
            commentsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };
    
    const reactionClasses = `flex items-center space-x-1.5 transition-colors ${userInteraction.isLiked ? 'text-red-500 hover:text-red-400' : 'text-gray-400 hover:text-brand-orange-500'}`;
    const saveClasses = `flex items-center space-x-1.5 transition-colors ${userInteraction.isSaved ? 'text-yellow-500 hover:text-yellow-400' : 'text-gray-400 hover:text-brand-orange-500'}`;
    
    if (isDetailView) {
        return (
             <div className="flex flex-wrap items-center text-gray-400 text-sm gap-x-6 gap-y-2 mb-8 border-y border-dark-700 py-4">
                <span className="flex items-center space-x-1.5"><EyeIcon className="w-5 h-5" /><span>{thread.view_count} Views</span></span>
                <button onClick={handleToggleReaction} className={reactionClasses} disabled={loadingInteraction}><HeartIcon className="w-5 h-5" /><span>{counts.reactions} Likes</span></button>
                <button onClick={handleScrollToComments} className="flex items-center space-x-1.5 hover:text-brand-orange-500"><CommentIcon className="w-5 h-5" /><span>{thread.comment_count} Comments</span></button>
                <button onClick={handleToggleSave} className={saveClasses} disabled={loadingInteraction}><SaveIcon className="w-5 h-5" /><span>{counts.saves} Saves</span></button>
                <button onClick={handleShare} className="flex items-center space-x-1.5 hover:text-brand-orange-500"><ShareIcon className="w-5 h-5" /><span>{counts.shares} Shares</span></button>
            </div>
        );
    }
    
    return (
        <div className="flex flex-wrap items-center text-gray-400 text-sm gap-x-4 gap-y-2">
            <span className="flex items-center space-x-1"><EyeIcon className="w-5 h-5" /><span>{thread.view_count}</span></span>
            <button onClick={handleToggleReaction} className={reactionClasses} disabled={loadingInteraction}><HeartIcon className="w-5 h-5" /><span>{counts.reactions}</span></button>
            <span className="flex items-center space-x-1"><CommentIcon className="w-5 h-5" /><span>{thread.comment_count}</span></span>
            <button onClick={handleToggleSave} className={saveClasses} disabled={loadingInteraction}><SaveIcon className="w-5 h-5" /><span>{counts.saves}</span></button>
            <button onClick={handleShare} className="flex items-center space-x-1 hover:text-brand-orange-500"><ShareIcon className="w-5 h-5" /><span>{counts.shares}</span></button>
        </div>
    );
};
export default ThreadActions;