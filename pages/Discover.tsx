
import React, { useState, useEffect } from 'react';
import type { Profile } from '../types';
import { supabase } from '../services/supabaseClient';

const Discover: React.FC = () => {
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfiles = async () => {
            setLoading(true);
            const { data, error } = await supabase.from('profiles').select('*');
            if (error) {
                console.error('Error fetching profiles:', error.message);
            } else if (data) {
                setProfiles(data);
            }
            setLoading(false);
        };
        fetchProfiles();
    }, []);

    return (
        <div className="py-6">
            <h1 className="text-3xl font-bold text-white mb-6">Discover Users</h1>
            {loading ? (
                <p className="text-center text-gray-400">Loading users...</p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profiles.map(profile => (
                        <div key={profile.id} className="bg-dark-800 rounded-lg p-4 flex flex-col items-center text-center border border-dark-700">
                            <img src={profile.avatar_url || `https://picsum.photos/seed/${profile.id}/200`} alt={profile.username} className="w-24 h-24 rounded-full mb-4 object-cover" />
                            <h2 className="text-lg font-bold text-white">{profile.username}</h2>
                            <p className="text-gray-400 text-sm mt-1">{profile.bio || 'No bio yet.'}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Discover;
