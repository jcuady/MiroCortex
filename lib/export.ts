/**
 * Export utilities for chat conversations
 */

interface ExportMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

/**
 * Export chat messages to Markdown format
 */
export function exportToMarkdown(messages: ExportMessage[], title?: string): string {
    const date = new Date().toLocaleString();
    let markdown = `# ${title || 'MiroCortex Chat Export'}\n\n`;
    markdown += `*Exported on ${date}*\n\n---\n\n`;

    for (const msg of messages) {
        const roleLabel = msg.role === 'user' ? '**You**' : msg.role === 'assistant' ? '**MiroCortex**' : '*System*';
        markdown += `${roleLabel}:\n\n${msg.content}\n\n---\n\n`;
    }

    return markdown;
}

/**
 * Download content as a file
 */
export function downloadFile(content: string, filename: string, mimeType: string = 'text/plain') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Export chat to Markdown file download
 */
export function exportChatToMarkdown(messages: ExportMessage[], title?: string) {
    const markdown = exportToMarkdown(messages, title);
    const filename = `mirocortex-chat-${new Date().toISOString().slice(0, 10)}.md`;
    downloadFile(markdown, filename, 'text/markdown');
}

/**
 * Export chat to PDF using browser print
 */
export function exportChatToPDF(messages: ExportMessage[], title?: string) {
    const markdown = exportToMarkdown(messages, title);

    // Create a printable HTML document
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert('Please allow popups to export PDF');
        return;
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>${title || 'MiroCortex Chat Export'}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px 20px;
            line-height: 1.6;
            color: #333;
        }
        h1 { color: #000; border-bottom: 2px solid #000; padding-bottom: 10px; }
        hr { border: none; border-top: 1px solid #eee; margin: 20px 0; }
        strong { color: #000; }
        pre { background: #f5f5f5; padding: 10px; border-radius: 5px; overflow-x: auto; }
        code { background: #f5f5f5; padding: 2px 5px; border-radius: 3px; }
        em { color: #666; }
        @media print {
            body { padding: 20px; }
        }
    </style>
</head>
<body>
    ${markdownToHtml(markdown)}
</body>
</html>`;

    printWindow.document.write(html);
    printWindow.document.close();

    // Wait for content to load then print
    setTimeout(() => {
        printWindow.print();
    }, 250);
}

/**
 * Simple markdown to HTML converter
 */
function markdownToHtml(markdown: string): string {
    return markdown
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
        .replace(/\*(.*)\*/gim, '<em>$1</em>')
        .replace(/```([\s\S]*?)```/gim, '<pre><code>$1</code></pre>')
        .replace(/`(.*?)`/gim, '<code>$1</code>')
        .replace(/^---$/gim, '<hr>')
        .replace(/\n/gim, '<br>');
}
