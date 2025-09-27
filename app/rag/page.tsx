import RagChatAssistant from "@/components/chat/rag-chat-assistant";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RagAgent() {
  return (
    <div className="h-screen bg-background flex flex-col max-w-4xl mx-auto overflow-hidden">
      <div className="border-b p-4 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-xl font-semibold">RAG Assistant</h1>
      </div>
      
      <div className="flex-1 overflow-hidden">
        <RagChatAssistant />
      </div>
    </div>
  );
}