"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight, RefreshCw, Search, AlertCircle, CheckCircle } from "lucide-react";

interface DebugInfo {
  timestamp: string;
  environment: {
    hasAccessToken: boolean;
    hasOrgId: boolean;
    hasPipelineId: boolean;
    endpointApi: string;
    accessTokenPreview: string;
    orgIdValue: string;
    pipelineIdValue: string;
  };
  tests: {
    serviceCreation?: { status: string; message?: string; error?: string };
    healthCheck?: { status: string; result?: boolean; error?: string };
    documentRetrieval?: { 
      status: string; 
      query?: string;
      documentsFound?: number;
      documents?: any[];
      error?: string;
    };
  };
  summary: {
    configured: boolean;
    working: boolean;
    hasDocuments: boolean;
  };
}

export default function VectorizeDebug() {
  const [isOpen, setIsOpen] = useState(false);
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [testQuery, setTestQuery] = useState("How to use the API?");
  const [queryResult, setQueryResult] = useState<any>(null);

  const runDebugCheck = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/debug-vectorize');
      const data = await response.json();
      setDebugInfo(data);
    } catch (error) {
      console.error('Debug check failed:', error);
    }
    setIsLoading(false);
  };

  const runTestQuery = async () => {
    if (!testQuery.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/debug-vectorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: testQuery })
      });
      const data = await response.json();
      setQueryResult(data);
    } catch (error) {
      console.error('Query test failed:', error);
      setQueryResult({ error: 'Failed to test query' });
    }
    setIsLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': case 'failed': return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <RefreshCw className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variant = status === 'success' ? 'default' : status === 'error' || status === 'failed' ? 'destructive' : 'secondary';
    return <Badge variant={variant}>{status}</Badge>;
  };

  return (
    <Card className="mt-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  Vectorize Debug Panel
                </CardTitle>
                <CardDescription className="text-xs">
                  Diagnose Vectorize integration issues
                </CardDescription>
              </div>
              {debugInfo && (
                <div className="flex gap-1">
                  {debugInfo.summary.configured && <Badge variant="outline" className="text-xs">Configured</Badge>}
                  {debugInfo.summary.working && <Badge variant="default" className="text-xs">Working</Badge>}
                  {debugInfo.summary.hasDocuments && <Badge variant="secondary" className="text-xs">Has Docs</Badge>}
                </div>
              )}
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button 
                onClick={runDebugCheck} 
                disabled={isLoading}
                size="sm"
                className="flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Run Debug Check
              </Button>
            </div>

            {debugInfo && (
              <div className="space-y-4">
                {/* Environment Status */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Environment Configuration</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {debugInfo.environment.hasAccessToken ? 
                        <CheckCircle className="w-3 h-3 text-green-500" /> : 
                        <AlertCircle className="w-3 h-3 text-red-500" />
                      }
                      Access Token: {debugInfo.environment.accessTokenPreview}
                    </div>
                    <div className="flex items-center gap-2">
                      {debugInfo.environment.hasOrgId ? 
                        <CheckCircle className="w-3 h-3 text-green-500" /> : 
                        <AlertCircle className="w-3 h-3 text-red-500" />
                      }
                      Org ID: {debugInfo.environment.orgIdValue}
                    </div>
                    <div className="flex items-center gap-2">
                      {debugInfo.environment.hasPipelineId ? 
                        <CheckCircle className="w-3 h-3 text-green-500" /> : 
                        <AlertCircle className="w-3 h-3 text-red-500" />
                      }
                      Pipeline ID: {debugInfo.environment.pipelineIdValue}
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3 text-green-500" />
                      Endpoint: {debugInfo.environment.endpointApi}
                    </div>
                  </div>
                </div>

                {/* Test Results */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Test Results</h4>
                  <div className="space-y-2">
                    {Object.entries(debugInfo.tests).map(([testName, result]) => (
                      <div key={testName} className="flex items-center gap-2 text-xs">
                        {getStatusIcon(result.status)}
                        <span className="capitalize">{testName.replace(/([A-Z])/g, ' $1').trim()}:</span>
                        {getStatusBadge(result.status)}
                        {result.error && <span className="text-red-500 text-xs">({result.error})</span>}
                        {'documentsFound' in result && result.documentsFound !== undefined && (
                          <span className="text-muted-foreground">({result.documentsFound} docs)</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Query Test */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Test Query</h4>
                  <div className="flex gap-2">
                    <Input
                      value={testQuery}
                      onChange={(e) => setTestQuery(e.target.value)}
                      placeholder="Enter test query..."
                      className="text-xs"
                    />
                    <Button onClick={runTestQuery} disabled={isLoading} size="sm">
                      <Search className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {queryResult && (
                    <div className="mt-2 p-2 bg-muted rounded text-xs">
                      <pre className="text-xs overflow-auto max-h-32">
                        {JSON.stringify(queryResult, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}