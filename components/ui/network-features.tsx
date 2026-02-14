import { Cpu, Fingerprint, Activity, Settings2, Sparkles, Zap, Shield, Globe, Share2, Link as LinkIcon, RefreshCcw } from 'lucide-react'

export function NetworkFeatures() {
    return (
        <section className="py-24 relative">
            <div className="mx-auto max-w-6xl space-y-16 px-6">

                {/* Section Header */}
                <div className="relative z-10 mx-auto max-w-2xl space-y-4 text-center">
                    <h2 className="text-3xl font-light tracking-tight text-white lg:text-4xl">
                        Protocol Architecture
                    </h2>
                    <p className="text-zinc-400 font-light">
                        The MiroCortex Network is built on a decentralized mesh of autonomous nodes, designed for infinite scalability and zero-trust security.
                    </p>
                </div>

                {/* Features Grid */}
                <div className="relative mx-auto grid max-w-5xl divide-x divide-y divide-white/10 border border-white/10 bg-white/5 backdrop-blur-sm rounded-lg *:p-8 sm:grid-cols-2 lg:grid-cols-3">

                    {/* Feature 1: Discovery */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <Globe className="size-5 text-cyan-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Autonomous Discovery</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            Nodes automatically identify and catalog available peers in the local subnet, creating a self-forming mesh without central registries.
                        </p>
                    </div>

                    {/* Feature 2: Security */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <Shield className="size-5 text-purple-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Cryptographic Handshake</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            Zero-trust mTLS tunnels are established between every node pair, ensuring data sovereignty and preventing unauthorized access.
                        </p>
                    </div>

                    {/* Feature 3: Sync */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <RefreshCcw className="size-5 text-green-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Vector Synchronization</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            Knowledge graphs and embeddings are replicated in real-time across the cluster, maintaining state consistency at the edge.
                        </p>
                    </div>

                    {/* Feature 4: Consensus */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <Activity className="size-5 text-orange-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Consensus Engine</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            A proof-of-inference mechanism validates outputs across nodes, allowing the network to agree on objective truth without hallucinations.
                        </p>
                    </div>

                    {/* Feature 5: Scaling */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <Share2 className="size-5 text-blue-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Swarm Federation</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            Individual clusters can federate into a global swarm, allowing millions of nodes to act as a singular super-intelligence.
                        </p>
                    </div>

                    {/* Feature 6: Resilience */}
                    <div className="space-y-3 hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-2">
                            <Sparkles className="size-5 text-yellow-400" />
                            <h3 className="text-sm font-medium text-zinc-200">Self-Healing Mesh</h3>
                        </div>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                            The network automatically reroutes traffic around failed nodes, ensuring 99.99% uptime and persistent memory availability.
                        </p>
                    </div>

                </div>
            </div>
        </section>
    )
}
