"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, Link, Calendar, Loader2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    resourceType: 'document' | 'conversation';
    resourceId: string;
    resourceTitle: string;
}

export function ShareModal({ isOpen, onClose, resourceType, resourceId, resourceTitle }: ShareModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [shareUrl, setShareUrl] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [expiresInDays, setExpiresInDays] = useState<number | null>(null);

    const createShare = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/share', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    resource_type: resourceType,
                    resource_id: resourceId,
                    title: resourceTitle,
                    expires_in_days: expiresInDays
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create share');
            }

            setShareUrl(data.share.url);
            toast.success('Share link created!');
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const copyLink = () => {
        if (shareUrl) {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            toast.success('Link copied to clipboard');
        }
    };

    const handleClose = () => {
        setShareUrl(null);
        setCopied(false);
        onClose();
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
                        onClick={handleClose}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90vw] max-w-md bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-white/10">
                            <div className="flex items-center gap-2">
                                <Share2 className="w-5 h-5 text-cyan-400" />
                                <h2 className="text-lg font-medium text-white">
                                    Share {resourceType === 'document' ? 'Document' : 'Conversation'}
                                </h2>
                            </div>
                            <button
                                onClick={handleClose}
                                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-zinc-400" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                            {!shareUrl ? (
                                <>
                                    <p className="text-sm text-zinc-400 mb-4">
                                        Create a public link to share "{resourceTitle}" with anyone.
                                    </p>

                                    {/* Expiration Options */}
                                    <div className="mb-6">
                                        <label className="text-xs text-zinc-500 mb-2 block">Link expires</label>
                                        <div className="flex gap-2">
                                            {[
                                                { value: null, label: 'Never' },
                                                { value: 7, label: '7 days' },
                                                { value: 30, label: '30 days' },
                                            ].map(option => (
                                                <button
                                                    key={option.label}
                                                    onClick={() => setExpiresInDays(option.value)}
                                                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${expiresInDays === option.value
                                                            ? 'border-cyan-400 bg-cyan-400/10 text-cyan-400'
                                                            : 'border-white/10 text-zinc-400 hover:border-white/20'
                                                        }`}
                                                >
                                                    {option.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <Button
                                        onClick={createShare}
                                        disabled={isLoading}
                                        className="w-full bg-white text-black hover:bg-zinc-200"
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Creating...
                                            </>
                                        ) : (
                                            <>
                                                <Link className="w-4 h-4 mr-2" />
                                                Create Share Link
                                            </>
                                        )}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm text-zinc-400 mb-4">
                                        Your share link is ready! Anyone with this link can view this content.
                                    </p>

                                    {/* Share URL */}
                                    <div className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            value={shareUrl}
                                            readOnly
                                            className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono"
                                        />
                                        <Button
                                            onClick={copyLink}
                                            variant="outline"
                                            className="border-white/20"
                                        >
                                            {copied ? (
                                                <Check className="w-4 h-4 text-green-400" />
                                            ) : (
                                                <Copy className="w-4 h-4" />
                                            )}
                                        </Button>
                                    </div>

                                    {expiresInDays && (
                                        <p className="text-xs text-zinc-500 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            Expires in {expiresInDays} days
                                        </p>
                                    )}

                                    <Button
                                        onClick={handleClose}
                                        variant="ghost"
                                        className="w-full mt-4 text-zinc-400"
                                    >
                                        Done
                                    </Button>
                                </>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
