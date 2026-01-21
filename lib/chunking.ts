export function recursiveCharacterTextSplitter(
    text: string,
    chunkSize: number = 1500, // Increased for better context retention
    chunkOverlap: number = 300 // Increased overlap for continuity
): string[] {
    if (!text) return [];

    const chunks: string[] = [];
    let startIndex = 0;

    while (startIndex < text.length) {
        let endIndex = startIndex + chunkSize;

        if (endIndex < text.length) {
            // Try to find a nice break point (newline, period, space)
            // working backwards from the hard limit

            const textSlice = text.slice(startIndex, endIndex + 50); // Look a bit ahead to see if a newline is close

            // Priority 1: Double newline (Paragraph)
            let breakIndex = text.lastIndexOf('\n\n', endIndex);

            // Priority 2: Single newline
            if (breakIndex === -1 || breakIndex < startIndex) {
                breakIndex = text.lastIndexOf('\n', endIndex);
            }

            // Priority 3: Period
            if (breakIndex === -1 || breakIndex < startIndex) {
                breakIndex = text.lastIndexOf('. ', endIndex);
            }

            // Priority 4: Space
            if (breakIndex === -1 || breakIndex < startIndex) {
                breakIndex = text.lastIndexOf(' ', endIndex);
            }

            // Fallback: Hard break if no delimiter found
            if (breakIndex !== -1 && breakIndex > startIndex) {
                endIndex = breakIndex + 1; // Include the delimiter
            }
        }

        const chunk = text.slice(startIndex, endIndex).trim();
        if (chunk.length > 0) {
            chunks.push(chunk);
        }

        // Move pointer, accounting for overlap
        startIndex = endIndex - chunkOverlap;

        // Prevent infinite loops if overlap is too big relative to unique content found (edge case)
        if (startIndex >= endIndex) {
            startIndex = endIndex;
        }
    }

    return chunks;
}
