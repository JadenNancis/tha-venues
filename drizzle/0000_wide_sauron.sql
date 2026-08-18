CREATE TABLE `booking_events` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`from_status` text,
	`to_status` text NOT NULL,
	`note` text,
	`actor_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`facility_id` text NOT NULL,
	`user_id` text NOT NULL,
	`event_type` text NOT NULL,
	`event_title` text NOT NULL,
	`expected_attendees` integer,
	`start_at` integer NOT NULL,
	`end_at` integer NOT NULL,
	`rate_applied` real,
	`fee_amount` real,
	`deposit_paid` real DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`admin_notes` text,
	`reviewed_by_id` text,
	`reviewed_at` integer,
	`cancelled_by_id` text,
	`cancelled_at` integer,
	`cancellation_reason` text,
	`completed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`facility_id`) REFERENCES `facilities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cancelled_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_reference_unique` ON `bookings` (`reference`);--> statement-breakpoint
CREATE TABLE `closures` (
	`id` text PRIMARY KEY NOT NULL,
	`facility_id` text NOT NULL,
	`reason` text NOT NULL,
	`from_date` integer NOT NULL,
	`to_date` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`facility_id`) REFERENCES `facilities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `facilities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`type` text NOT NULL,
	`description` text,
	`address` text NOT NULL,
	`community` text NOT NULL,
	`capacity` integer,
	`hourly_rate` real,
	`half_day_rate` real,
	`full_day_rate` real,
	`deposit_amount` real,
	`booking_notice_days` integer DEFAULT 3 NOT NULL,
	`max_advance_days` integer DEFAULT 90 NOT NULL,
	`amenities` text,
	`opening_hours` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `facilities_slug_unique` ON `facilities` (`slug`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text,
	`role` text DEFAULT 'user' NOT NULL,
	`identity_provider` text DEFAULT 'local' NOT NULL,
	`identity_subject` text,
	`phone` text,
	`station` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);