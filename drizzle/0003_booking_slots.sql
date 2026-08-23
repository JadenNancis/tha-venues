CREATE TABLE `booking_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`start_at` integer NOT NULL,
	`end_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);

--> statement-breakpoint
-- Backfill one slot per existing booking from its stored window.
INSERT INTO `booking_slots` (`id`, `booking_id`, `start_at`, `end_at`, `created_at`, `updated_at`)
SELECT lower(hex(randomblob(16))), `id`, `start_at`, `end_at`, `created_at`, `created_at` FROM `bookings`;
