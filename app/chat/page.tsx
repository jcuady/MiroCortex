"use client";

import { Sidebar } from '@/components/sidebar';
import { ChatInterface } from '@/components/chat-interface';

export default function ChatPage() {
  return (
    <div className="flex h-screen bg-[var(--background)] overflow-hidden">
      <Sidebar />

      {/* Main Chat - Full Width */}
      <main className="flex-1 flex flex-col md:pl-72">
        <div className="flex-1 overflow-hidden">
          <ChatInterface />
        </div>
      </main>
    </div>
  );
}
