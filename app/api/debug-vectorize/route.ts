import { getVectorizeService } from "@/lib/vectorize";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const debugInfo: any = {
    timestamp: new Date().toISOString(),
    environment: {
      hasAccessToken: !!process.env.VECTORIZE_ACCESS_TOKEN,
      hasOrgId: !!process.env.VECTORIZE_ORG_ID,
      hasPipelineId: !!process.env.VECTORIZE_PIPELINE_ID,
      endpointApi: process.env.VECTORIZE_ENDPOINT_API || "https://api.vectorize.io/v1",
      // Show partial values for security (first 4 characters + ***)
      accessTokenPreview: process.env.VECTORIZE_ACCESS_TOKEN ? 
        process.env.VECTORIZE_ACCESS_TOKEN.substring(0, 4) + "***" : "NOT_SET",
      orgIdValue: process.env.VECTORIZE_ORG_ID || "NOT_SET",
      pipelineIdValue: process.env.VECTORIZE_PIPELINE_ID || "NOT_SET"
    },
    tests: {}
  };

  try {
    // Test 1: Check if we can create the service
    debugInfo.tests.serviceCreation = { status: "testing" };
    const vectorizeService = getVectorizeService();
    debugInfo.tests.serviceCreation = { status: "success", message: "Service created successfully" };

    // Test 2: Simple health check
    debugInfo.tests.healthCheck = { status: "testing" };
    try {
      const healthResult = await vectorizeService.healthCheck();
      debugInfo.tests.healthCheck = { 
        status: healthResult ? "success" : "failed", 
        result: healthResult 
      };
    } catch (error: any) {
      debugInfo.tests.healthCheck = { 
        status: "error", 
        error: error.message,
        details: error.toString()
      };
    }

    // Test 3: Test document retrieval with a simple query
    debugInfo.tests.documentRetrieval = { status: "testing" };
    try {
      const testQuery = "test";
      const retrievalResult = await vectorizeService.retrieveDocuments(testQuery, { numResults: 3 });
      debugInfo.tests.documentRetrieval = {
        status: "success",
        query: testQuery,
        documentsFound: retrievalResult.documents.length,
        totalResults: retrievalResult.totalResults,
        documents: retrievalResult.documents.map(doc => ({
          id: doc.id,
          contentLength: doc.content?.length || 0,
          score: doc.score,
          metadataKeys: Object.keys(doc.metadata || {})
        }))
      };
    } catch (error: any) {
      debugInfo.tests.documentRetrieval = {
        status: "error",
        error: error.message,
        details: error.toString(),
        responseData: error.response?.data || null
      };
    }

    // Test 4: Test with a more specific query (if the first test found documents)
    if (debugInfo.tests.documentRetrieval.status === "success" && 
        debugInfo.tests.documentRetrieval.documentsFound > 0) {
      
      debugInfo.tests.specificQuery = { status: "testing" };
      try {
        const specificQuery = "How to use API";
        const specificResult = await vectorizeService.retrieveDocuments(specificQuery, { numResults: 5 });
        debugInfo.tests.specificQuery = {
          status: "success",
          query: specificQuery,
          documentsFound: specificResult.documents.length,
          documents: specificResult.documents.map(doc => ({
            id: doc.id,
            contentPreview: doc.content?.substring(0, 100) + "...",
            score: doc.score
          }))
        };
      } catch (error: any) {
        debugInfo.tests.specificQuery = {
          status: "error",
          error: error.message
        };
      }
    }

  } catch (error: any) {
    debugInfo.tests.serviceCreation = {
      status: "error",
      error: error.message,
      details: error.toString()
    };
  }

  // Summary
  debugInfo.summary = {
    configured: debugInfo.environment.hasAccessToken && 
                debugInfo.environment.hasOrgId && 
                debugInfo.environment.hasPipelineId,
    working: debugInfo.tests.documentRetrieval?.status === "success",
    hasDocuments: debugInfo.tests.documentRetrieval?.documentsFound > 0
  };

  return NextResponse.json(debugInfo, { 
    status: 200,
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

export async function POST(request: NextRequest) {
  try {
    const { query, numResults = 5 } = await request.json();
    
    if (!query) {
      return NextResponse.json({
        error: "Query parameter is required"
      }, { status: 400 });
    }

    const vectorizeService = getVectorizeService();
    const result = await vectorizeService.retrieveDocuments(query, { numResults });
    
    return NextResponse.json({
      query,
      numResults,
      documentsFound: result.documents.length,
      totalResults: result.totalResults,
      documents: result.documents.map(doc => ({
        id: doc.id,
        content: doc.content,
        score: doc.score,
        metadata: doc.metadata
      }))
    });

  } catch (error: any) {
    return NextResponse.json({
      error: error.message,
      details: error.toString(),
      responseData: error.response?.data || null
    }, { status: 500 });
  }
}