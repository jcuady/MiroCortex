"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    X, 
    Check, 
    Loader2, 
    Layout, 
    GitBranch, 
    Brain, 
    Workflow, 
    StickyNote, 
    Smartphone,
    ExternalLink,
    Download,
    Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMiroStore, MiroItem, MiroItemType, MIRO_COLORS } from '@/lib/stores/miroStore';
import { toast } from 'sonner';

interface MiroImportModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const TYPE_ICONS: Record<MiroItemType, React.ComponentType<{ className?: string }>> = {
    board: Layout,
    diagram: GitBranch,
    mindmap: Brain,
    flowchart: Workflow,
    sticky_pack: StickyNote,
    wireframe: Smartphone,
};

const TYPE_LABELS: Record<MiroItemType, string> = {
    board: 'Board',
    diagram: 'Diagram',
    mindmap: 'Mind Map',
    flowchart: 'Flowchart',
    sticky_pack: 'Sticky Pack',
    wireframe: 'Wireframe',
};

function formatDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function MiroItemCard({ item, onImport, isImporting }: { 
    item: MiroItem; 
    onImport: () => void;
    isImporting: boolean;
}) {
    const Icon = TYPE_ICONS[item.type];
    
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative group rounded-xl border-2 p-4 transition-all duration-200 cursor-pointer
                ${item.imported 
                    ? 'border-emerald-500/50 bg-emerald-500/5' 
                    : 'border-[var(--border)] hover:border-[#4262ff]/50 bg-[var(--card)] hover:bg-[var(--accent)]/30'
                }`}
            onClick={() => !item.imported && !isImporting && onImport()}
        >
            {/* Color accent bar */}
            <div 
                className="absolute top-0 left-0 right-0 h-1 rounded-t-lg"
                style={{ backgroundColor: item.color }}
            />
            
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mt-1">
                <div className="flex items-center gap-3">
                    <div 
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
                        style={{ backgroundColor: `${item.color}20` }}
                    >
                        {item.thumbnail}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-[var(--foreground)] truncate">{item.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span 
                                className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                                style={{ backgroundColor: `${item.color}30`, color: item.color === MIRO_COLORS.yellow ? '#8B6914' : item.color }}
                            >
                                {TYPE_LABELS[item.type]}
                            </span>
                            <span className="text-[10px] text-[var(--muted-foreground)]">
                                {item.itemCount} items
                            </span>
                        </div>
                    </div>
                </div>
                
                {item.imported ? (
                    <div className="flex items-center gap-1 px-2 py-1 bg-emerald-500/20 rounded-full">
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-[10px] font-medium text-emerald-500">Imported</span>
                    </div>
                ) : (
                    <button 
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-[#4262ff] text-white hover:bg-[#4262ff]/80 transition-all"
                        onClick={(e) => { e.stopPropagation(); onImport(); }}
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>
            
            {/* Description */}
            {item.description && (
                <p className="text-xs text-[var(--muted-foreground)] mt-2 line-clamp-2">{item.description}</p>
            )}
            
            {/* Footer */}
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-[var(--border)]">
                <span className="text-[10px] text-[var(--muted-foreground)]">
                    Modified {formatDate(item.lastModified)}
                </span>
                <Icon className="w-3.5 h-3.5 text-[var(--muted-foreground)]" />
            </div>
        </motion.div>
    );
}

export function MiroImportModal({ isOpen, onClose }: MiroImportModalProps) {
    const { availableItems, importedItems, isConnected, isImporting, importProgress, connectMiro, importItem } = useMiroStore();
    const [selectedType, setSelectedType] = useState<MiroItemType | 'all'>('all');
    const [importingItemId, setImportingItemId] = useState<string | null>(null);
    
    const filteredItems = selectedType === 'all' 
        ? availableItems 
        : availableItems.filter(item => item.type === selectedType);
    
    const handleImport = async (itemId: string) => {
        setImportingItemId(itemId);
        try {
            await importItem(itemId);
            const item = availableItems.find(i => i.id === itemId);
            toast.success(`Imported "${item?.name}"`, {
                description: `${item?.itemCount} items added to your knowledge base`,
                icon: <Sparkles className="w-4 h-4 text-[#ffd02f]" />,
            });
        } catch (error) {
            toast.error('Failed to import');
        } finally {
            setImportingItemId(null);
        }
    };
    
    const handleConnect = () => {
        connectMiro();
        toast.success('Connected to Miro!', {
            description: 'Your boards are now available for import',
            icon: <Check className="w-4 h-4 text-emerald-500" />,
        });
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
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[95vw] max-w-3xl max-h-[85vh] bg-[var(--background)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden"
                    >
                        {/* Header with Miro branding */}
                        <div className="relative p-6 border-b border-[var(--border)] bg-gradient-to-r from-[#ffd02f]/10 via-[#4262ff]/10 to-[#050038]/10">
                            {/* Miro color bar */}
                            <div className="absolute top-0 left-0 right-0 h-1 flex">
                                <div className="flex-1 bg-[#ffd02f]" />
                                <div className="flex-1 bg-[#4262ff]" />
                                <div className="flex-1 bg-[#f24726]" />
                                <div className="flex-1 bg-[#8fd14f]" />
                                <div className="flex-1 bg-[#da0063]" />
                            </div>
                            
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    {/* Miro Logo */}
                                    <div className="w-10 h-10 rounded-lg bg-[#ffd02f] flex items-center justify-center shadow-lg">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <path d="M4 4h4l4 16h-4L4 4z" fill="#050038"/>
                                            <path d="M10 4h4l4 16h-4L10 4z" fill="#050038"/>
                                            <path d="M16 4h4l-4 16h-4l4-16z" fill="#050038"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-[var(--foreground)]">Import from Miro</h2>
                                        <p className="text-xs text-[var(--muted-foreground)]">
                                            Bring your boards, diagrams, and more into MiroCortex
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 hover:bg-[var(--accent)] rounded-lg transition-colors"
                                >
                                    <X className="w-5 h-5 text-[var(--muted-foreground)]" />
                                </button>
                            </div>
                            
                            {/* Connection Status */}
                            <div className="mt-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                                    <span className="text-xs text-[var(--muted-foreground)]">
                                        {isConnected ? 'Connected to Miro' : 'Not connected'}
                                    </span>
                                </div>
                                {!isConnected ? (
                                    <Button 
                                        size="sm" 
                                        onClick={handleConnect}
                                        className="bg-[#ffd02f] text-[#050038] hover:bg-[#ffd02f]/90 text-xs font-semibold"
                                    >
                                        <ExternalLink className="w-3 h-3 mr-1.5" />
                                        Connect Miro Account
                                    </Button>
                                ) : (
                                    <span className="text-xs text-[var(--muted-foreground)]">
                                        {importedItems.length} item{importedItems.length !== 1 ? 's' : ''} imported
                                    </span>
                                )}
                            </div>
                        </div>

                        {!isConnected ? (
                            /* Not connected state */
                            <div className="p-12 flex flex-col items-center justify-center text-center">
                                <div className="w-20 h-20 rounded-2xl bg-[#ffd02f]/20 flex items-center justify-center mb-4">
                                    <ExternalLink className="w-10 h-10 text-[#ffd02f]" />
                                </div>
                                <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">
                                    Connect your Miro account
                                </h3>
                                <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6">
                                    Link your Miro workspace to import boards, diagrams, mind maps, and more directly into MiroCortex.
                                </p>
                                <Button 
                                    onClick={handleConnect}
                                    className="bg-[#ffd02f] text-[#050038] hover:bg-[#ffd02f]/90 font-semibold px-6"
                                >
                                    <ExternalLink className="w-4 h-4 mr-2" />
                                    Connect to Miro
                                </Button>
                            </div>
                        ) : (
                            <>
                                {/* Filter tabs */}
                                <div className="px-6 pt-4 flex gap-2 overflow-x-auto pb-2 border-b border-[var(--border)]">
                                    <FilterTab 
                                        active={selectedType === 'all'} 
                                        onClick={() => setSelectedType('all')}
                                        label="All"
                                        count={availableItems.length}
                                    />
                                    {(Object.keys(TYPE_LABELS) as MiroItemType[]).map(type => {
                                        const count = availableItems.filter(i => i.type === type).length;
                                        if (count === 0) return null;
                                        return (
                                            <FilterTab 
                                                key={type}
                                                active={selectedType === type} 
                                                onClick={() => setSelectedType(type)}
                                                label={TYPE_LABELS[type]}
                                                count={count}
                                                icon={TYPE_ICONS[type]}
                                            />
                                        );
                                    })}
                                </div>

                                {/* Items grid */}
                                <div className="p-6 overflow-y-auto max-h-[50vh]">
                                    {isImporting && importingItemId && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="mb-4 p-4 rounded-xl bg-[#4262ff]/10 border border-[#4262ff]/30"
                                        >
                                            <div className="flex items-center gap-3 mb-2">
                                                <Loader2 className="w-4 h-4 animate-spin text-[#4262ff]" />
                                                <span className="text-sm font-medium text-[var(--foreground)]">Importing...</span>
                                            </div>
                                            <div className="h-2 bg-[var(--muted)] rounded-full overflow-hidden">
                                                <motion.div 
                                                    className="h-full bg-[#4262ff]"
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${importProgress}%` }}
                                                    transition={{ duration: 0.2 }}
                                                />
                                            </div>
                                        </motion.div>
                                    )}
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {filteredItems.map(item => (
                                            <MiroItemCard 
                                                key={item.id} 
                                                item={item} 
                                                onImport={() => handleImport(item.id)}
                                                isImporting={isImporting && importingItemId === item.id}
                                            />
                                        ))}
                                    </div>
                                    
                                    {filteredItems.length === 0 && (
                                        <div className="text-center py-12 text-[var(--muted-foreground)]">
                                            <Layout className="w-10 h-10 mx-auto mb-3 opacity-50" />
                                            <p className="text-sm">No items found</p>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}

function FilterTab({ 
    active, 
    onClick, 
    label, 
    count, 
    icon: Icon 
}: { 
    active: boolean; 
    onClick: () => void; 
    label: string; 
    count: number;
    icon?: React.ComponentType<{ className?: string }>;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all
                ${active 
                    ? 'bg-[#4262ff] text-white' 
                    : 'bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--accent)]'
                }`}
        >
            {Icon && <Icon className="w-3 h-3" />}
            {label}
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${active ? 'bg-white/20' : 'bg-[var(--background)]'}`}>
                {count}
            </span>
        </button>
    );
}
