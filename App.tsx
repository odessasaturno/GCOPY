
import React from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import Home from './pages/Home';
import Videos from './pages/Videos';
import Profile from './pages/Profile';
import ThreadDetail from './pages/ThreadDetail';
import VideoDetail from './pages/VideoDetail';
import CreateThread from './pages/CreateThread';
import EditThread from './pages/EditThread';
import Threads from './pages/Threads';
import PostDetail from './pages/PostDetail';
import EditPost from './pages/EditPost';
import { useAuth } from './hooks/useAuth';
import { PlusIcon } from './components/icons';
import { isSupabaseConfigured } from './services/supabaseClient';
import ErrorOverlay from './components/ErrorOverlay';
import ForumsList from './pages/ForumsList';
import ForumTopicsList from './pages/ForumTopicsList';
import CreateTopic from './pages/CreateTopic';
import TopicDetail from './pages/TopicDetail';
import CreateForum from './pages/CreateForum';
import EditForum from './pages/EditForum';
import EditTopic from './pages/EditTopic';
import DMCAPolicy from './pages/DMCAPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import PrivacyPolicy from './pages/PrivacyPolicy';
import VerifyEmail from './pages/VerifyEmail';

function App() {
  const location = useLocation();
  const { user } = useAuth();

  const showThreadsFab = location.pathname === '/threads';
  const forumTopicsMatch = location.pathname.match(/^\/forums\/([^/]+)$/);
  const showTopicsFab = forumTopicsMatch && forumTopicsMatch[1];


  if (!isSupabaseConfigured) {
    return (
      <ErrorOverlay 
        title="Supabase Configuration Error"
        message="The application cannot connect to the backend. This is likely due to missing credentials or incorrect network settings."
      />
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-gray-200 font-sans pb-20">
      <main className="container mx-auto px-4 max-w-4xl">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/threads" element={<Threads />} />
          <Route path="/forums" element={<ForumsList />} />
          <Route path="/create-forum" element={<CreateForum />} />
          <Route path="/forums/:forumId" element={<ForumTopicsList />} />
          <Route path="/forums/:forumId/edit" element={<EditForum />} />
          <Route path="/forums/:forumId/create-topic" element={<CreateTopic />} />
          <Route path="/topics/:topicId" element={<TopicDetail />} />
          <Route path="/topics/:topicId/edit" element={<EditTopic />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/post/:id/edit" element={<EditPost />} />
          <Route path="/thread/:id" element={<ThreadDetail />} />
          <Route path="/video/:id" element={<VideoDetail />} />
          <Route path="/create-thread" element={<CreateThread />} />
          <Route path="/thread/:id/edit" element={<EditThread />} />
          <Route path="/dmca" element={<DMCAPolicy />} />
          <Route path="/terms" element={<TermsAndConditions />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
        </Routes>
      </main>
      <BottomNav />
      {showThreadsFab && user && (
        <Link 
          to="/create-thread" 
          className="fixed bottom-24 right-6 bg-brand-orange-500 hover:bg-brand-orange-600 text-white rounded-full p-4 shadow-lg z-50 transition-transform hover:scale-110 animate-fade-in"
          aria-label="Create new thread"
        >
          <PlusIcon className="w-6 h-6" />
        </Link>
      )}
      {showTopicsFab && user && (
        <Link 
          to={`/forums/${showTopicsFab}/create-topic`}
          className="fixed bottom-24 right-6 bg-brand-orange-500 hover:bg-brand-orange-600 text-white rounded-full p-4 shadow-lg z-50 transition-transform hover:scale-110 animate-fade-in"
          aria-label="Create new topic"
        >
          <PlusIcon className="w-6 h-6" />
        </Link>
      )}
    </div>
  );
}

export default App;