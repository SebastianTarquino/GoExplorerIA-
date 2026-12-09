-- CreateEnum
CREATE TYPE "TravelCaseStatus" AS ENUM ('PENDING', 'NEEDS_CLARIFICATION', 'COMPLETED', 'FAILED', 'OUT_OF_SCOPE');

-- CreateEnum
CREATE TYPE "ItineraryStatus" AS ENUM ('DRAFT', 'SAVED');

-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('USER', 'ASSISTANT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('RUNNING', 'SUCCESS', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "DistanceType" AS ENUM ('RUTA_ORS', 'LINEA_RECTA_CALCULADA', 'NO_DISPONIBLE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "sessionKeyHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "travel_cases" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "queryText" TEXT NOT NULL,
    "budgetCop" INTEGER,
    "durationDays" INTEGER,
    "preferences" JSONB NOT NULL DEFAULT '[]',
    "experienceType" TEXT,
    "originLabel" TEXT,
    "originLat" DOUBLE PRECISION,
    "originLon" DOUBLE PRECISION,
    "status" "TravelCaseStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "travel_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analyses" (
    "id" UUID NOT NULL,
    "travelCaseId" UUID NOT NULL,
    "experienceType" TEXT,
    "extractedPreferences" JSONB NOT NULL DEFAULT '[]',
    "imageAnalysis" TEXT,
    "imageMimeType" TEXT,
    "imageSizeBytes" INTEGER,
    "imageSha256" TEXT,
    "inDomain" BOOLEAN NOT NULL DEFAULT true,
    "insufficientInfo" BOOLEAN NOT NULL DEFAULT false,
    "clarifications" JSONB NOT NULL DEFAULT '[]',
    "contradictions" JSONB NOT NULL DEFAULT '[]',
    "requiredTools" JSONB NOT NULL DEFAULT '[]',
    "searchTerms" JSONB NOT NULL DEFAULT '[]',
    "rawStructuredJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendations" (
    "id" UUID NOT NULL,
    "travelCaseId" UUID NOT NULL,
    "destinationName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "locationLabel" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "mainFeatures" JSONB NOT NULL DEFAULT '[]',
    "reason" TEXT NOT NULL,
    "distanceKm" DOUBLE PRECISION,
    "distanceType" "DistanceType" NOT NULL DEFAULT 'NO_DISPONIBLE',
    "durationMinutes" INTEGER,
    "possibleActivities" JSONB NOT NULL DEFAULT '[]',
    "estimatedBudgetCop" INTEGER,
    "budgetIsEstimate" BOOLEAN NOT NULL DEFAULT true,
    "verificationLevel" TEXT NOT NULL DEFAULT 'parcial',
    "sourceSummary" TEXT,
    "pois" JSONB NOT NULL DEFAULT '[]',
    "routeGeoJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "itineraries" (
    "id" UUID NOT NULL,
    "travelCaseId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "totalDays" INTEGER NOT NULL,
    "estimatedTotalCop" INTEGER,
    "warnings" JSONB NOT NULL DEFAULT '[]',
    "alternatives" JSONB NOT NULL DEFAULT '[]',
    "status" "ItineraryStatus" NOT NULL DEFAULT 'DRAFT',
    "confirmationToken" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "itineraries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "itinerary_activities" (
    "id" UUID NOT NULL,
    "itineraryId" UUID NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "timeSlot" TEXT,
    "title" TEXT NOT NULL,
    "placeName" TEXT NOT NULL,
    "description" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "estimatedCostCop" INTEGER,
    "isEstimate" BOOLEAN NOT NULL DEFAULT true,
    "sourceLabel" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "itinerary_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL,
    "travelCaseId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "conversationId" UUID NOT NULL,
    "role" "MessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "uploadedById" UUID,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "storagePath" TEXT,
    "category" TEXT,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PROCESSING',
    "errorMessage" TEXT,
    "chunkCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_chunks" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "tokenCount" INTEGER,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_executions" (
    "id" UUID NOT NULL,
    "travelCaseId" UUID NOT NULL,
    "agentName" TEXT NOT NULL,
    "stepOrder" INTEGER NOT NULL,
    "inputSummary" JSONB NOT NULL,
    "outputJson" JSONB,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'RUNNING',
    "durationMs" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tool_executions" (
    "id" UUID NOT NULL,
    "agentExecutionId" UUID NOT NULL,
    "toolName" TEXT NOT NULL,
    "inputParams" JSONB NOT NULL,
    "outputResult" JSONB,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'RUNNING',
    "durationMs" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tool_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_references" (
    "id" UUID NOT NULL,
    "documentChunkId" UUID,
    "recommendationId" UUID,
    "messageId" UUID,
    "sourceType" TEXT NOT NULL,
    "sourceTitle" TEXT NOT NULL,
    "excerpt" TEXT,
    "relevanceScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "source_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_cache" (
    "id" UUID NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "geo_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit_buckets" (
    "id" UUID NOT NULL,
    "bucketKey" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "windowStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_sessionKeyHash_key" ON "users"("sessionKeyHash");

-- CreateIndex
CREATE INDEX "travel_cases_userId_createdAt_idx" ON "travel_cases"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "travel_cases_status_idx" ON "travel_cases"("status");

-- CreateIndex
CREATE INDEX "analyses_travelCaseId_idx" ON "analyses"("travelCaseId");

-- CreateIndex
CREATE INDEX "recommendations_travelCaseId_idx" ON "recommendations"("travelCaseId");

-- CreateIndex
CREATE UNIQUE INDEX "itineraries_confirmationToken_key" ON "itineraries"("confirmationToken");

-- CreateIndex
CREATE INDEX "itineraries_travelCaseId_status_idx" ON "itineraries"("travelCaseId", "status");

-- CreateIndex
CREATE INDEX "itinerary_activities_itineraryId_dayNumber_orderIndex_idx" ON "itinerary_activities"("itineraryId", "dayNumber", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_travelCaseId_key" ON "conversations"("travelCaseId");

-- CreateIndex
CREATE INDEX "messages_conversationId_createdAt_idx" ON "messages"("conversationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "documents_sha256_key" ON "documents"("sha256");

-- CreateIndex
CREATE INDEX "documents_status_idx" ON "documents"("status");

-- CreateIndex
CREATE INDEX "document_chunks_documentId_idx" ON "document_chunks"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "document_chunks_documentId_chunkIndex_key" ON "document_chunks"("documentId", "chunkIndex");

-- CreateIndex
CREATE INDEX "agent_executions_travelCaseId_stepOrder_idx" ON "agent_executions"("travelCaseId", "stepOrder");

-- CreateIndex
CREATE INDEX "tool_executions_agentExecutionId_idx" ON "tool_executions"("agentExecutionId");

-- CreateIndex
CREATE INDEX "tool_executions_toolName_idx" ON "tool_executions"("toolName");

-- CreateIndex
CREATE INDEX "source_references_recommendationId_idx" ON "source_references"("recommendationId");

-- CreateIndex
CREATE INDEX "source_references_messageId_idx" ON "source_references"("messageId");

-- CreateIndex
CREATE INDEX "source_references_documentChunkId_idx" ON "source_references"("documentChunkId");

-- CreateIndex
CREATE UNIQUE INDEX "geo_cache_cacheKey_key" ON "geo_cache"("cacheKey");

-- CreateIndex
CREATE INDEX "geo_cache_expiresAt_idx" ON "geo_cache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "rate_limit_buckets_bucketKey_key" ON "rate_limit_buckets"("bucketKey");

-- AddForeignKey
ALTER TABLE "travel_cases" ADD CONSTRAINT "travel_cases_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_travelCaseId_fkey" FOREIGN KEY ("travelCaseId") REFERENCES "travel_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_travelCaseId_fkey" FOREIGN KEY ("travelCaseId") REFERENCES "travel_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itineraries" ADD CONSTRAINT "itineraries_travelCaseId_fkey" FOREIGN KEY ("travelCaseId") REFERENCES "travel_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itinerary_activities" ADD CONSTRAINT "itinerary_activities_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "itineraries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_travelCaseId_fkey" FOREIGN KEY ("travelCaseId") REFERENCES "travel_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_executions" ADD CONSTRAINT "agent_executions_travelCaseId_fkey" FOREIGN KEY ("travelCaseId") REFERENCES "travel_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tool_executions" ADD CONSTRAINT "tool_executions_agentExecutionId_fkey" FOREIGN KEY ("agentExecutionId") REFERENCES "agent_executions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_references" ADD CONSTRAINT "source_references_documentChunkId_fkey" FOREIGN KEY ("documentChunkId") REFERENCES "document_chunks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_references" ADD CONSTRAINT "source_references_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_references" ADD CONSTRAINT "source_references_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
