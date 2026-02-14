"use client";

import { useState } from 'react';
import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { DocumentCard } from "@/components/document-card";
import { DocumentViewer } from "@/components/document-viewer";
import { useDocuments, Document } from "@/lib/hooks/useDocuments";
import { useBrain } from "@/lib/brain-context";
import { motion } from "framer-motion";
import { Loader2, Upload, FileText, Search, Database, Layout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// Miro Colors
const MIRO = {
    yellow: '#ffd02f',
    blue: '#4262ff',
    red: '#f24726',
    green: '#8fd14f',
    violet: '#da0063',
    cyan: '#12cdd4',
    dark: '#050038',
};

export default function KnowledgePage() {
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
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `${MIRO.blue}20` }}>
                            <Database className="w-5 h-5" style={{ color: MIRO.blue }} />
                        </div>
                        <h1 className="text-3xl font-bold text-[#050038] tracking-tight">
                            Knowledge Base
                        </h1>
                    </div>
                    <p className="text-[#050038]/60 text-sm">
                        Documents and Miro boards powering your AI assistant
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
                                placeholder="Search knowledge base..."
                                className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm text-[#050038] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4262ff]/50 shadow-sm"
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
                        <div className="p-6 rounded-2xl mb-6" style={{ backgroundColor: `${MIRO.blue}10` }}>
                            <Database className="w-12 h-12" style={{ color: MIRO.blue }} />
                        </div>
                        <h2 className="text-xl font-semibold text-[#050038] mb-2">
                            Sign in to access your Knowledge Base
                        </h2>
                        <p className="text-sm text-[#050038]/60 mb-6 max-w-md">
                            Your documents and Miro boards will be stored securely and used to power intelligent AI responses.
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
                        <div className="p-6 rounded-2xl mb-6" style={{ backgroundColor: `${MIRO.yellow}10` }}>
                            <Layout className="w-12 h-12" style={{ color: MIRO.yellow }} />
                        </div>
                        <h2 className="text-xl font-semibold text-[#050038] mb-2">
                            No knowledge yet
                        </h2>
                        <p className="text-sm text-[#050038]/60 mb-6 max-w-md">
                            Upload documents or import Miro boards in the chat to build your knowledge base.
                            The AI will use this content to answer your questions.
                        </p>
                        <Button
                            className="rounded-full px-6"
                            style={{ backgroundColor: MIRO.yellow, color: MIRO.dark }}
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
                        <div className="mt-8 pt-6 border-t border-gray-200">
                            <p className="text-xs text-[#050038]/50 text-center">
                                {documents.length} item{documents.length !== 1 ? 's' : ''} in your knowledge base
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
