-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'STAFF';

-- CreateTable
CREATE TABLE "StageOwner" (
    "id" TEXT NOT NULL,
    "type" "PhaseType" NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "StageOwner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StageOwner_type_key" ON "StageOwner"("type");

-- CreateIndex
CREATE INDEX "StageOwner_userId_idx" ON "StageOwner"("userId");

-- AddForeignKey
ALTER TABLE "StageOwner" ADD CONSTRAINT "StageOwner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
