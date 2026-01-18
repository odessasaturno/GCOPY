
import React from 'react';
import { NavLink } from 'react-router-dom';
import { HomeIcon, ForumIcon, VideoIcon, ProfileIcon, ThreadsIcon } from './icons';

const BottomNav: React.FC = () => {
  const navItems = [
    { to: '/', icon: HomeIcon, label: 'Home' },
    { to: '/threads', icon: ThreadsIcon, label: 'Threads' },
    { to: '/forums', icon: ForumIcon, label: 'Forums' },
    { to: '/videos', icon: VideoIcon, label: 'Videos' },
    { to: '/profile', icon: ProfileIcon, label: 'Profile' },
  ];

  const activeLinkClass = 'text-brand-orange-500';
  const inactiveLinkClass = 'text-gray-400 hover:text-brand-orange-500';

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-dark-800 border-t border-dark-700 shadow-lg z-40">
      <div className="flex justify-around max-w-4xl mx-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 
                `flex flex-col items-center justify-center w-full pt-2 pb-1 transition-colors duration-200 ${isActive ? activeLinkClass : inactiveLinkClass}`
            }
          >
            <item.icon className="h-6 w-6" />
            <span className="text-xs mt-1">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;