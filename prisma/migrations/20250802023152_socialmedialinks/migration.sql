/*
  Warnings:

  - The primary key for the `socialmediarequest` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `facebookUrl` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `instagramUrl` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `linkedinUrl` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `twitterUrl` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `profile` ADD COLUMN `facebookUrl` VARCHAR(191) NULL,
    ADD COLUMN `instagramUrl` VARCHAR(191) NULL,
    ADD COLUMN `linkedinUrl` VARCHAR(191) NULL,
    ADD COLUMN `twitterUrl` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `socialmediarequest` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `users` DROP COLUMN `facebookUrl`,
    DROP COLUMN `instagramUrl`,
    DROP COLUMN `linkedinUrl`,
    DROP COLUMN `twitterUrl`;
