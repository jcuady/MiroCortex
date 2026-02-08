"use client";

import { motion } from 'framer-motion';
import { FileText, Image as ImageIcon, File, Trash2, Eye, Calendar } from 'lucide-react';

interface DocumentCardProps {
    id: string;
    title: string;
    type: 'pdf' | 'image' | 'text' | 'markdown' | 'other';
    preview?: string; // First ~100 chars of content or thumbnail URL
    created_at: string;
    onView: () => void;
    onDelete: () => void;
}

export function DocumentCard({
    title,
    type,
    preview,
    created_at,
    onView,
    onDelete
}: DocumentCardProps) {

    const getFileIcon = () => {
        const iconClass = "w-8 h-8";
        switch (type) {
            case 'pdf': return <FileText className={`${iconClass} text-red-400`} />;
            case 'image': return <ImageIcon className={`${iconClass} text-blue-400`} />;
            case 'markdown': return <FileText className={`${iconClass} text-purple-400`} />;
            case 'text': return <FileText className={`${iconClass} text-green-400`} />;
            default: return <File className={`${iconClass} text-zinc-400`} />;
        }
    };

    const getTypeLabel = () => {
        switch (type) {
            case 'pdf': return 'PDF';
            case 'image': return 'Image';
            case 'markdown': return 'Markdown';
            case 'text': return 'Text';
            default: return 'Document';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
        });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02 }}
            className="group relative bg-zinc-900/50 border border-white/10 rounded-xl overflow-hidden hover:border-white/20 transition-all cursor-pointer"
            onClick={onView}
        >
            {/* Preview Area */}
            <div className="h-32 bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 flex items-center justify-center relative">
                {type === 'image' && preview ? (
                    <img
                        src={preview}
                        alt={title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        {getFileIcon()}
                        <span className="text-xs text-zinc-500 uppercase tracking-wider">
                            {getTypeLabel()}
                        </span>
                    </div>
                )}

                {/* Hover Actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                        onClick={(e) => { e.stopPropagation(); onView(); }}
                        className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                        title="View Document"
                    >
                        <Eye className="w-5 h-5 text-white" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(); }}
                        className="p-2 bg-red-500/20 rounded-lg hover:bg-red-500/40 transition-colors"
                        title="Delete Document"
                    >
                        <Trash2 className="w-5 h-5 text-red-400" />
                    </button>
                </div>
            </div>

            {/* Info */}
            <div className="p-4">
                <h3 className="text-sm font-medium text-white truncate mb-1 group-hover:text-cyan-400 transition-colors">
                    {title}
                </h3>
                {preview && type !== 'image' && (
                    <p className="text-xs text-zinc-500 line-clamp-2 mb-2">
                        {preview}
                    </p>
                )}
                <div className="flex items-center gap-1 text-xs text-zinc-600">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(created_at)}</span>
                </div>
            </div>
        </motion.div>
    );
}
