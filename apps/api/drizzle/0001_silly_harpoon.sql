ALTER TABLE "institutes" ADD COLUMN "invite_code" varchar(20);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "approval_status" varchar(20) DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "institutes" ADD CONSTRAINT "institutes_invite_code_unique" UNIQUE("invite_code");