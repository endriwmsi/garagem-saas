ALTER TABLE "user" DROP CONSTRAINT "user_referral_code_unique";--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_referralCode_unique" UNIQUE("referral_code");