
import { User } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  role?: 'user' | 'creator';
  banner_url?: string;
  social_links?: { platform: string; url: string }[];
}

export interface Post {
  id: string;
  created_at: string;
  content: string;
  image_url?: string;
  user: Profile;
  reaction_count: number;
  comment_count: number;
}

export interface ThreadBlock {
    type: 'text' | 'image';
    content: string;
}

export interface Thread {
  id: string;
  created_at: string;
  title: string;
  description: string;
  cover_image_url: string;
  content: ThreadBlock[];
  user: Profile;
  reaction_count: number;
  comment_count: number;
  view_count: number;
  share_count: number;
  save_count: number;
  category?: string;
}

export interface Video {
    id: string;
    title: string;
    description: string;
    video_url: string;
    thumbnail_url: string;
    uploader: Profile;
    reaction_count: number;
    comment_count: number;
    view_count: number;
    category?: string;
}

export interface Comment {
    id: string;
    created_at: string;
    content: string;
    image_url?: string;
    user: Profile;
    reaction_count: number;
}

export interface Forum {
  id: string;
  created_at: string;
  name: string;
  description: string;
  topic_count?: number;
  reply_count?: number;
  user_id?: string;
}

export interface ForumTopic {
  id:string;
  created_at: string;
  title: string;
  content: string;
  user: Profile;
  forum_id: string;
  reply_count?: number;
  image_url?: string;
}

export interface ForumReply {
  id: string;
  created_at: string;
  content: string;
  user: Profile;
  topic_id: string;
  image_url?: string;
}

export type AppUser = User;