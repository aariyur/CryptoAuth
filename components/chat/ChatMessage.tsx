import { clsx } from "clsx";
import { Message } from "./ChatInterface";

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  const formatContent = (content: string) => {
    // Convert markdown-like formatting
    return content
      .split('\n')
      .map(line => {
        // Bold text
        line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Bullet points
        if (line.startsWith('• ')) {
          line = `<span class="block ml-4">• ${line.substring(2)}</span>`;
        }
        return line;
      })
      .join('<br />');
  };

  return (
    <div
      className={clsx(
        "group relative mb-6 flex",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={clsx(
          "relative max-w-3xl rounded-2xl px-5 py-3.5",
          isUser
            ? "bg-black text-white dark:bg-white dark:text-black"
            : "bg-gray-100 text-gray-900 dark:bg-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-800"
        )}
      >
        {!isUser && (
          <div className="mb-2 text-xs font-medium text-gray-500 dark:text-gray-400">
            Fingerprint Analyzer
          </div>
        )}
        <div className="text-sm leading-relaxed">
          {isUser ? (
            <p className="break-words">{message.content}</p>
          ) : (
            <div 
              className="space-y-1"
              dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
            />
          )}
        </div>
        {message.isStreaming && (
          <span className="inline-flex ml-1">
            <span className="animate-pulse">▊</span>
          </span>
        )}
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
    </div>
  );
}