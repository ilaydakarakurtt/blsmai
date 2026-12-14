-- CreateTable
CREATE TABLE "ExercisePoolItem" (
    "id" TEXT NOT NULL,
    "category" "ExerciseCategory" NOT NULL,
    "question" JSONB NOT NULL,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExercisePoolItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentExerciseHistory" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentExerciseHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExercisePoolItem_category_usageCount_idx" ON "ExercisePoolItem"("category", "usageCount");

-- CreateIndex
CREATE INDEX "StudentExerciseHistory_studentId_idx" ON "StudentExerciseHistory"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentExerciseHistory_studentId_exerciseId_key" ON "StudentExerciseHistory"("studentId", "exerciseId");

-- AddForeignKey
ALTER TABLE "StudentExerciseHistory" ADD CONSTRAINT "StudentExerciseHistory_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "ExercisePoolItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
