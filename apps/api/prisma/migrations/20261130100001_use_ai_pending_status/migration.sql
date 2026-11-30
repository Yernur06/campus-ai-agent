UPDATE "AiPendingAction"
SET "status" = 'PENDING'
WHERE "status" = 'PROPOSED';

ALTER TABLE "AiPendingAction"
ALTER COLUMN "status" SET DEFAULT 'PENDING';
