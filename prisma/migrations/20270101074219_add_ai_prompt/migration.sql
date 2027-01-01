-- CreateTable
CREATE TABLE "AiPrompt" (
    "id" TEXT NOT NULL,
    "task" "AiTask" NOT NULL,
    "text" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "startedAt" TIMESTAMP(3),

    CONSTRAINT "AiPrompt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiPromptTest" (
    "promptId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "testedAt" TIMESTAMP(3) NOT NULL,
    "testedTrick" BOOLEAN NOT NULL,
    "testMs" INTEGER,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,

    CONSTRAINT "AiPromptTest_pkey" PRIMARY KEY ("promptId","modelId")
);

-- CreateIndex
CREATE INDEX "AiPrompt_task_startedAt_idx" ON "AiPrompt"("task", "startedAt");

-- CreateIndex
CREATE INDEX "AiPrompt_createdById_idx" ON "AiPrompt"("createdById");

-- CreateIndex
CREATE INDEX "AiPromptTest_modelId_idx" ON "AiPromptTest"("modelId");

-- AddForeignKey
ALTER TABLE "AiPrompt" ADD CONSTRAINT "AiPrompt_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiPromptTest" ADD CONSTRAINT "AiPromptTest_promptId_fkey" FOREIGN KEY ("promptId") REFERENCES "AiPrompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiPromptTest" ADD CONSTRAINT "AiPromptTest_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "AiModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
