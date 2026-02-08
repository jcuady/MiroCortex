"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, ZoomIn, ZoomOut, FileText, Image as ImageIcon, File, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Document {
    id: string;
    title: string;
    content: string;
    type: 'pdf' | 'image' | 'text' | 'markdown' | 'other';
    file_url?: string;
    created_at: string;
}

interface DocumentViewerProps {
    document: Document | null;
    isOpen: boolean;
    onClose: () => void;
}

export function DocumentViewer({ document, isOpen, onClose }: DocumentViewerProps) {
    const [zoom, setZoom] = useState(1);
    const [isFullscreen, setIsFullscreen] = useState(false);

    if (!document) return null;

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
    const toggleFullscreen = () => setIsFullscreen(prev => !prev);

    const getFileIcon = () => {
        switch (document.type) {
            case 'pdf': return <FileText className="w-5 h-5" />;
            case 'image': return <ImageIcon className="w-5 h-5" />;
            default: return <File className="w-5 h-5" />;
        }
    };

    const renderContent = () => {
        switch (document.type) {
            case 'image':
                return (
                    <div className="flex items-center justify-center h-full overflow-auto p-4">
                        <img
                            src={document.file_url || `data:image/png;base64,${document.content}`}
                            alt={document.title}
                            style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s' }}
                            className="max-w-full max-h-full object-contain rounded-lg"
                        />
                    </div>
                );

            case 'pdf':
                if (document.file_url) {
                    return (
                        <iframe
                            src={document.file_url}
                            className="w-full h-full rounded-lg"
                            title={document.title}
                        />
                    );
                }
                // Fallback to text content for extracted PDFs
                return (
                    <div
                        className="h-full overflow-auto p-6 bg-zinc-900/50 rounded-lg"
                        style={{ fontSize: `${zoom}rem` }}
                    >
                        <pre className="whitespace-pre-wrap font-mono text-zinc-300 leading-relaxed">
                            {document.content}
                        </pre>
                    </div>
                );

            case 'markdown':
                return (
                    <div
                        className="h-full overflow-auto p-6 bg-zinc-900/50 rounded-lg prose prose-invert prose-sm max-w-none"
                        style={{ fontSize: `${zoom}rem` }}
                    >
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {document.content}
                        </ReactMarkdown>
                    </div>
                );

            default:
                return (
                    <div
                        className="h-full overflow-auto p-6 bg-zinc-900/50 rounded-lg"
                        style={{ fontSize: `${zoom}rem` }}
                    >
                        <pre className="whitespace-pre-wrap font-mono text-zinc-300 leading-relaxed">
                            {document.content}
                        </pre>
                    </div>
                );
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className={`fixed z-50 bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col ${isFullscreen
                                ? 'inset-4'
                                : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-4xl h-[80vh]'
                            }`}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/50">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/10 rounded-lg">
                                    {getFileIcon()}
                                </div>
                                <div>
                                    <h2 className="text-lg font-medium text-white truncate max-w-md">
                                        {document.title}
                                    </h2>
                                    <p className="text-xs text-zinc-500">
                                        {new Date(document.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                {/* Zoom Controls */}
                                <div className="flex items-center gap-1 mr-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handleZoomOut}
                                        className="h-8 w-8 text-zinc-400 hover:text-white"
                                    >
                                        <ZoomOut className="w-4 h-4" />
                                    </Button>
                                    <span className="text-xs text-zinc-500 w-12 text-center">
                                        {Math.round(zoom * 100)}%
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handleZoomIn}
                                        className="h-8 w-8 text-zinc-400 hover:text-white"
                                    >
                                        <ZoomIn className="w-4 h-4" />
                                    </Button>
                                </div>

                                {/* Fullscreen Toggle */}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={toggleFullscreen}
                                    className="h-8 w-8 text-zinc-400 hover:text-white"
                                >
                                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                </Button>

                                {/* Download */}
                                {document.file_url && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        asChild
                                        className="h-8 w-8 text-zinc-400 hover:text-white"
                                    >
                                        <a href={document.file_url} download={document.title}>
                                            <Download className="w-4 h-4" />
                                        </a>
                                    </Button>
                                )}

                                {/* Close */}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={onClose}
                                    className="h-8 w-8 text-zinc-400 hover:text-white"
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-hidden p-4">
                            {renderContent()}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
