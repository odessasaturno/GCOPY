
import React from 'react';
import { CreatorBadgeIcon } from './icons';

const CreatorBadge: React.FC = () => (
    <div className="flex-shrink-0" title="Creator">
        <CreatorBadgeIcon className="w-4 h-4 text-brand-orange-500" />
    </div>
);

export default CreatorBadge;
