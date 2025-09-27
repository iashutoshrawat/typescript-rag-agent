import { RAG_SYSTEM_INSTRUCTIONS, RAG_CONTEXT_TEMPLATE } from "@/components/agent/rag-prompt";
import { getVectorizeService, VectorizeDocument } from "@/lib/vectorize";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { NextRequest, NextResponse } from "next/server";

function formatDocumentsForPrompt(documents: VectorizeDocument[]): string {
  if (documents.length === 0) {
    return "No relevant documents were found in the knowledge base.";
  }

  return documents
    .map((doc, index) => {
      const score = doc.score ? ` (Similarity: ${(doc.score * 100).toFixed(1)}%)` : '';
      return `Document ${index + 1} [ID: ${doc.id}]${score}:
${doc.content}

---`;
    })
    .join('\n');
}

export async function POST(request: NextRequest) {
  try {
    const { 
      message, 
      numResults = 5, 
      enableReranking = false,
      enableQueryRewriting = false,
      conversationHistory = []
    } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    let retrievedDocuments: VectorizeDocument[] = [];
    let retrievalError: string | null = null;
    let retrievalResult: any = null;

    // Attempt to retrieve documents from Vectorize
    try {
      console.log(`[RAG] Starting document retrieval for query: "${message}"`);
      console.log(`[RAG] Environment check:`, {
        hasAccessToken: !!process.env.VECTORIZE_ACCESS_TOKEN,
        hasOrgId: !!process.env.VECTORIZE_ORG_ID,
        hasPipelineId: !!process.env.VECTORIZE_PIPELINE_ID,
        orgId: process.env.VECTORIZE_ORG_ID,
        pipelineId: process.env.VECTORIZE_PIPELINE_ID
      });

      const vectorizeService = getVectorizeService();
      retrievalResult = await vectorizeService.retrieveDocuments(message, {
        numResults,
        enableReranking,
        enableQueryRewriting,
        conversationHistory
      });
      retrievedDocuments = retrievalResult.documents;
      
      // Log detailed retrieval information
      console.log(`[RAG] Retrieval details:`, {
        originalQuery: retrievalResult.originalQuery,
        rewrittenQuery: retrievalResult.rewrittenQuery,
        rerankingEnabled: retrievalResult.rerankingEnabled,
        queryRewritingEnabled: retrievalResult.queryRewritingEnabled,
        conversationHistoryUsed: retrievalResult.conversationHistoryUsed,
        documentsFound: retrievedDocuments.length
      });
      
      console.log(`[RAG] Retrieved ${retrievedDocuments.length} documents for query: "${message}"`);
      if (retrievedDocuments.length > 0) {
        console.log(`[RAG] Document details:`, retrievedDocuments.map(doc => ({
          id: doc.id,
          contentLength: doc.content?.length,
          score: doc.score
        })));
      } else {
        console.log(`[RAG] No documents found. This might indicate:`);
        console.log(`[RAG] - No documents in the knowledge base`);
        console.log(`[RAG] - Query doesn't match any indexed content`);
        console.log(`[RAG] - Vectorize pipeline configuration issue`);
      }
    } catch (error: any) {
      console.error("[RAG] Vectorize retrieval failed:", error);
      console.error("[RAG] Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });
      retrievalError = error.message;
    }

    // Format the prompt with retrieved documents
    const documentsContext = formatDocumentsForPrompt(retrievedDocuments);
    const contextualPrompt = RAG_CONTEXT_TEMPLATE
      .replace('{documents}', documentsContext)
      .replace('{question}', message);

    // Add retrieval status to the system instructions if there was an error
    let systemInstructions = RAG_SYSTEM_INSTRUCTIONS;
    if (retrievalError) {
      systemInstructions += `\n\nIMPORTANT: Document retrieval is currently unavailable (${retrievalError}). Please inform the user and provide general knowledge assistance where appropriate.`;
    }

    const { text } = await generateText({
      model: openai("gpt-5"),
      system: systemInstructions,
      prompt: contextualPrompt,
    });

    // Return response with enhanced metadata about retrieval
    return NextResponse.json({ 
      response: text,
      metadata: {
        documentsRetrieved: retrievedDocuments.length,
        retrievalError: retrievalError,
        originalQuery: message,
        rewrittenQuery: retrievalResult?.rewrittenQuery,
        rerankingEnabled: retrievalResult?.rerankingEnabled,
        queryRewritingEnabled: retrievalResult?.queryRewritingEnabled,
        conversationHistoryUsed: retrievalResult?.conversationHistoryUsed
      }
    });

  } catch (error: any) {
    console.error("RAG API error:", error);
    return NextResponse.json(
      { error: "Failed to generate response" },
      { status: 500 }
    );
  }
}