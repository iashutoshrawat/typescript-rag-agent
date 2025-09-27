import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Search } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b">
        <div className="max-w-4xl mx-auto p-6">
          <h1 className="text-2xl font-semibold text-foreground">AI Assistant Hub</h1>
          <p className="text-muted-foreground mt-2">Choose your specialized AI assistant</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-4xl w-full">
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            
            {/* Travel Agent Card */}
            <Link href="/travel" className="group">
              <Card className="h-full transition-all hover:shadow-md hover:scale-[1.02] cursor-pointer">
                <CardHeader className="text-center pb-4">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">Travel Assistant</CardTitle>
                  <CardDescription className="text-center">
                    Get personalized travel recommendations and planning assistance
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button className="w-full" variant="outline">
                    Start Planning
                  </Button>
                  <div className="mt-4 text-sm text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• Destination recommendations</li>
                      <li>• Budget planning</li>
                      <li>• Itinerary suggestions</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* RAG Agent Card */}
            <Link href="/rag" className="group">
              <Card className="h-full transition-all hover:shadow-md hover:scale-[1.02] cursor-pointer">
                <CardHeader className="text-center pb-4">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-secondary/80 flex items-center justify-center group-hover:bg-secondary transition-colors">
                    <Search className="w-6 h-6 text-secondary-foreground" />
                  </div>
                  <CardTitle className="text-xl">RAG Assistant</CardTitle>
                  <CardDescription className="text-center">
                    Ask questions about your documents and knowledge base
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button className="w-full" variant="outline">
                    Ask Questions
                  </Button>
                  <div className="mt-4 text-sm text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• Document analysis</li>
                      <li>• Context-aware answers</li>
                      <li>• Source citations</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </Link>

          </div>
        </div>
      </div>
    </div>
  );
}
