import { getVectorizeService } from "@/lib/vectorize";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Check if all required environment variables are present
    const requiredEnvVars = [
      'VECTORIZE_ACCESS_TOKEN',
      'VECTORIZE_ORG_ID', 
      'VECTORIZE_PIPELINE_ID'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      return NextResponse.json({
        status: "error",
        message: `Missing required environment variables: ${missingVars.join(', ')}`,
        configured: false
      }, { status: 400 });
    }

    // Test the Vectorize connection
    const vectorizeService = getVectorizeService();
    const isHealthy = await vectorizeService.healthCheck();
    
    if (isHealthy) {
      // Try a simple retrieval test
      const testResult = await vectorizeService.retrieveDocuments("test query", { numResults: 1 });
      
      return NextResponse.json({
        status: "healthy",
        message: "Vectorize service is working correctly",
        configured: true,
        testResults: {
          documentsRetrieved: testResult.documents.length,
          totalResults: testResult.totalResults
        }
      });
    } else {
      return NextResponse.json({
        status: "error", 
        message: "Vectorize service health check failed",
        configured: true
      }, { status: 503 });
    }

  } catch (error: any) {
    console.error("Vectorize health check error:", error);
    return NextResponse.json({
      status: "error",
      message: error.message || "Unknown error occurred",
      configured: true
    }, { status: 500 });
  }
}