export function cleanJsonString(response: string): string {
    // Try to find JSON content between code blocks
    const jsonRegex = /```(?:json)?\s*([\s\S]*?)```/;
    const match = response.match(jsonRegex);
    
    if (match && match[1]) {
        return match[1].trim();
    }
    
    // If no code blocks found, try to find JSON content directly
    // Look for content that starts with { and ends with }
    const directJsonRegex = /(\{[\s\S]*\})/;
    const directMatch = response.match(directJsonRegex);
    
    if (directMatch && directMatch[1]) {
        return directMatch[1].trim();
    }
    
    // If no JSON-like content found, return the original string
    // This will likely fail when parsing, but at least we tried
    return response.trim();
}
