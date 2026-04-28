CREATE TABLE `bills` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`dueDate` varchar(10) NOT NULL,
	`category` enum('rent','utilities','subscription','other') NOT NULL DEFAULT 'other',
	`isRecurring` boolean NOT NULL DEFAULT false,
	`recurrenceType` enum('one-time','weekly','monthly','yearly') NOT NULL DEFAULT 'one-time',
	`isPaid` boolean NOT NULL DEFAULT false,
	`reminderSettings` json,
	`notificationIds` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bills_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`subscriptionPlan` enum('free','premium') NOT NULL DEFAULT 'free',
	`notificationsEnabled` boolean NOT NULL DEFAULT true,
	`reminderPreferences` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `userSettings_userId_unique` UNIQUE(`userId`)
);
