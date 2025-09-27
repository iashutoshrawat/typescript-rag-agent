import { Configuration, PipelinesApi } from "@vectorize-io/vectorize-client";

export interface VectorizeDocument {
  id: string;
  content: string;
  metadata?: Record<string, any>;
  score?: number;
  rerankScore?: number;
}

export interface ConversationMessage {
  role: string;
  content: string;
}

export interface VectorizeRetrievalOptions {
  numResults?: number;
  enableReranking?: boolean;
  enableQueryRewriting?: boolean;
  rerankingModel?: string;
  conversationHistory?: ConversationMessage[];
}

export interface VectorizeRetrievalResult {
  documents: VectorizeDocument[];
  totalResults: number;
  originalQuery?: string;
  rewrittenQuery?: string;
  rerankingEnabled?: boolean;
  queryRewritingEnabled?: boolean;
  conversationHistoryUsed?: boolean;
}

class VectorizeService {
  private pipelinesApi: PipelinesApi;
  private organizationId: string;
  private pipelineId: string;

  constructor() {
    const accessToken = process.env.VECTORIZE_ACCESS_TOKEN;
    const endpointApi = process.env.VECTORIZE_ENDPOINT_API || "https://api.vectorize.io/v1";
    this.organizationId = process.env.VECTORIZE_ORG_ID!;
    this.pipelineId = process.env.VECTORIZE_PIPELINE_ID!;

    if (!accessToken || !this.organizationId || !this.pipelineId) {
      throw new Error(
        "Missing required Vectorize environment variables: VECTORIZE_ACCESS_TOKEN, VECTORIZE_ORG_ID, VECTORIZE_PIPELINE_ID"
      );
    }

    const config = new Configuration({
      accessToken: accessToken,
      basePath: endpointApi,
    });

    this.pipelinesApi = new PipelinesApi(config);
  }

  async retrieveDocuments(
    question: string, 
    options: VectorizeRetrievalOptions = {}
  ): Promise<VectorizeRetrievalResult> {
    const {
      numResults = 5,
      enableReranking = false,
      enableQueryRewriting = false,
      rerankingModel = "cross-encoder/ms-marco-MiniLM-L-12-v2",
      conversationHistory = []
    } = options;

    try {
      console.log(`[Vectorize] Attempting to retrieve documents for: "${question}"`);
      console.log(`[Vectorize] Using organization: ${this.organizationId}`);
      console.log(`[Vectorize] Using pipeline: ${this.pipelineId}`);
      console.log(`[Vectorize] Options:`, {
        numResults,
        enableReranking,
        enableQueryRewriting,
        conversationHistoryLength: conversationHistory.length,
        rerankingModel: enableReranking ? rerankingModel : 'disabled'
      });

      // Build the request with optional features
      const retrieveRequest: any = {
        question: question,
        numResults: numResults,
      };

      // Add reranking configuration
      if (enableReranking) {
        retrieveRequest.rerank = true;
        console.log(`[Vectorize] Reranking enabled with model: ${rerankingModel}`);
      }

      // Add conversation context for query rewriting
      if (enableQueryRewriting) {
        if (conversationHistory.length > 0) {
          retrieveRequest.context = {
            messages: conversationHistory.map(msg => ({
              role: msg.role,
              content: msg.content
            }))
          };
          console.log(`[Vectorize] Query rewriting enabled with ${conversationHistory.length} context messages`);
        } else {
          // Enable query rewriting even without conversation history
          retrieveRequest.context = {
            messages: []
          };
          console.log(`[Vectorize] Query rewriting enabled without conversation history`);
        }
      }

      console.log(`[Vectorize] Request payload:`, {
        question: retrieveRequest.question,
        numResults: retrieveRequest.numResults,
        hasRerank: !!retrieveRequest.rerank,
        hasContext: !!retrieveRequest.context,
        contextMessages: retrieveRequest.context?.messages?.length || 0
      });

      const response = await this.pipelinesApi.retrieveDocuments({
        organizationId: this.organizationId,
        pipelineId: this.pipelineId,
        retrieveDocumentsRequest: retrieveRequest
      });

      console.log(`[Vectorize] Raw response:`, {
        hasDocuments: !!response.documents,
        documentsLength: response.documents?.length || 0,
        hasRewrittenQuery: !!(response as any).rewrittenQuery,
        rewrittenQuery: (response as any).rewrittenQuery,
        responseKeys: Object.keys(response)
      });

      // Transform the response to match our interface
      const documents: VectorizeDocument[] = response.documents?.map((doc: any, index: number) => {
        console.log(`[Vectorize] Processing document ${index}:`, {
          id: doc.id,
          hasContent: !!doc.content,
          hasText: !!doc.text,
          contentLength: (doc.content || doc.text || '').length,
          score: doc.score || doc.similarity,
          rerankScore: doc.rerankScore || doc.rerank_score,
          metadataKeys: Object.keys(doc.metadata || {})
        });

        return {
          id: doc.id || `doc_${index}`,
          content: doc.content || doc.text || '',
          metadata: doc.metadata || {},
          score: doc.score || doc.similarity || 0,
          rerankScore: doc.rerankScore || doc.rerank_score
        };
      }) || [];

      console.log(`[Vectorize] Successfully processed ${documents.length} documents`);
      
      if (enableReranking && documents.some(doc => doc.rerankScore !== undefined)) {
        console.log(`[Vectorize] Reranking scores:`, documents.map(doc => ({
          id: doc.id,
          originalScore: doc.score,
          rerankScore: doc.rerankScore
        })));
      }

      if ((response as any).rewrittenQuery) {
        console.log(`[Vectorize] Query rewritten: "${question}" → "${(response as any).rewrittenQuery}"`);
      }

      return {
        documents,
        totalResults: documents.length,
        originalQuery: question,
        rewrittenQuery: (response as any).rewrittenQuery || undefined,
        rerankingEnabled: enableReranking,
        queryRewritingEnabled: enableQueryRewriting,
        conversationHistoryUsed: enableQueryRewriting && conversationHistory.length > 0
      };
    } catch (error: any) {
      console.error('[Vectorize] Retrieval error occurred:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          baseURL: error.config?.baseURL
        }
      });
      
      // Throw the error to allow proper error handling upstream
      throw new Error(`Vectorize retrieval failed: ${error.message}`);
    }
  }

  // Backward compatibility method
  async retrieveDocumentsSimple(
    question: string, 
    numResults: number = 5
  ): Promise<VectorizeRetrievalResult> {
    return this.retrieveDocuments(question, { numResults });
  }

  async healthCheck(): Promise<boolean> {
    try {
      // Simple test query to check if the service is working
      const result = await this.retrieveDocuments("test", { numResults: 1 });
      return true;
    } catch (error) {
      console.error('Vectorize health check failed:', error);
      return false;
    }
  }
}

// Create a singleton instance
let vectorizeService: VectorizeService | null = null;

export function getVectorizeService(): VectorizeService {
  if (!vectorizeService) {
    vectorizeService = new VectorizeService();
  }
  return vectorizeService;
}

export { VectorizeService };