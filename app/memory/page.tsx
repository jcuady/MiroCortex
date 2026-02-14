"use client";

import { useState } from 'react';
import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { DocumentCard } from "@/components/document-card";
import { DocumentViewer } from "@/components/document-viewer";
import { useDocuments, Document } from "@/lib/hooks/useDocuments";
import { useBrain } from "@/lib/brain-context";
import { motion } from "framer-motion";
import { Loader2, Upload, FileText, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function MemoryPage() {
    const { session } = useBrain();
    const userId = session?.user?.id;
    const { documents, isLoading, deleteDocument, getPreview, fetchDocuments } = useDocuments(userId);

    const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const isAuthenticated = session && !session.user?.is_anonymous;

    const handleViewDocument = (doc: Document) => {
        setSelectedDocument(doc);
        setIsViewerOpen(true);
    };

    const handleDeleteDocument = async (docId: string) => {
        const success = await deleteDocument(docId);
        if (success) {
            toast.success("Document deleted");
        } else {
            toast.error("Failed to delete document");
        }
    };

    const filteredDocuments = documents.filter(doc =>
        doc.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <MiroCortexLayout>
            <div className="flex flex-col min-h-[80vh] w-full max-w-6xl mx-auto px-6 py-8">

                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <h1 className="text-3xl font-light text-white tracking-wide mb-2">
                        Memory Bank
                    </h1>
                    <p className="text-zinc-400 text-sm">
                        Your uploaded documents and knowledge base
                    </p>
                </motion.div>

                {/* Search Bar */}
                {isAuthenticated && documents.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="mb-6"
                    >
                        <div className="relative max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search documents..."
                                className="w-full bg-zinc-900/50 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-white/20"
                            />
                        </div>
                    </motion.div>
                )}

                {/* Content */}
                {!isAuthenticated ? (
                    // Not Authenticated State
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex-1 flex flex-col items-center justify-center text-center py-20"
                    >
                        <div className="p-6 bg-white/5 rounded-full mb-6">
                            <FileText className="w-12 h-12 text-zinc-500" />
                        </div>
                        <h2 className="text-xl font-light text-white mb-2">
                            Sign in to access your Memory Bank
                        </h2>
                        <p className="text-sm text-zinc-500 mb-6 max-w-md">
                            Your uploaded documents and knowledge will be stored securely and accessible from anywhere.
                        </p>
                    </motion.div>
                ) : isLoading ? (
                    // Loading State
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                    </div>
                ) : documents.length === 0 ? (
                    // Empty State
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex-1 flex flex-col items-center justify-center text-center py-20"
                    >
                        <div className="p-6 bg-white/5 rounded-full mb-6">
                            <Upload className="w-12 h-12 text-zinc-500" />
                        </div>
                        <h2 className="text-xl font-light text-white mb-2">
                            No documents yet
                        </h2>
                        <p className="text-sm text-zinc-500 mb-6 max-w-md">
                            Upload documents in the chat to build your knowledge base.
                            Drag & drop files or use Ctrl+U to upload.
                        </p>
                        <Button
                            variant="outline"
                            className="border-white/20 text-white hover:bg-white/10"
                            onClick={() => window.location.href = '/chat'}
                        >
                            Go to Chat
                        </Button>
                    </motion.div>
                ) : (
                    // Document Grid
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        {filteredDocuments.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-zinc-500">No documents match your search</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {filteredDocuments.map((doc, index) => (
                                    <motion.div
                                        key={doc.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <DocumentCard
                                            id={doc.id}
                                            title={doc.title}
                                            type={doc.type}
                                            preview={getPreview(doc.content)}
                                            created_at={doc.created_at}
                                            onView={() => handleViewDocument(doc)}
                                            onDelete={() => handleDeleteDocument(doc.id)}
                                        />
                                    </motion.div>
                                ))}
                            </div>
                        )}

                        {/* Stats */}
                        <div className="mt-8 pt-6 border-t border-white/10">
                            <p className="text-xs text-zinc-600 text-center">
                                {documents.length} document{documents.length !== 1 ? 's' : ''} in your memory bank
                            </p>
                        </div>
                    </motion.div>
                )}
            </div>

            {/* Document Viewer Modal */}
            <DocumentViewer
                document={selectedDocument}
                isOpen={isViewerOpen}
                onClose={() => setIsViewerOpen(false)}
            />
        </MiroCortexLayout>
    );
}
