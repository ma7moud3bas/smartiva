-- DropForeignKey
ALTER TABLE `Product` DROP FOREIGN KEY `Product_categoryId_fkey`;

-- DropForeignKey
ALTER TABLE `Product` DROP FOREIGN KEY `Product_merchantId_fkey`;

-- DropForeignKey
ALTER TABLE `customer_order_product` DROP FOREIGN KEY `customer_order_product_customerOrderId_fkey`;

-- DropForeignKey
ALTER TABLE `customer_order_product` DROP FOREIGN KEY `customer_order_product_productId_fkey`;

-- DropForeignKey
ALTER TABLE `Wishlist` DROP FOREIGN KEY `Wishlist_productId_fkey`;

-- DropForeignKey
ALTER TABLE `Wishlist` DROP FOREIGN KEY `Wishlist_userId_fkey`;

-- DropForeignKey
ALTER TABLE `Notification` DROP FOREIGN KEY `Notification_userId_fkey`;

-- DropForeignKey
ALTER TABLE `bulk_upload_batch` DROP FOREIGN KEY `bulk_upload_batch_userId_fkey`;

-- DropForeignKey
ALTER TABLE `bulk_upload_item` DROP FOREIGN KEY `bulk_upload_item_batchId_fkey`;

-- DropForeignKey
ALTER TABLE `bulk_upload_item` DROP FOREIGN KEY `bulk_upload_item_productId_fkey`;

-- DropIndex
DROP INDEX `Product_slug_key` ON `Product`;

-- DropIndex
DROP INDEX `User_email_key` ON `User`;

-- DropIndex
DROP INDEX `Category_name_key` ON `Category`;

-- AlterTable
ALTER TABLE `Product` ADD COLUMN `stockQuantity` INTEGER NULL,
    ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Image` ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `User` ADD COLUMN `name` VARCHAR(191) NULL,
    ADD COLUMN `phone` VARCHAR(191) NULL,
    ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Customer_order` ADD COLUMN `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    ADD COLUMN `paidTotalMinor` INTEGER NULL,
    ADD COLUMN `tenantId` VARCHAR(191) NULL,
    ADD COLUMN `userId` VARCHAR(191) NULL,
    ADD COLUMN `userTenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `customer_order_product` ADD COLUMN `tenantId` VARCHAR(191) NULL,
    ADD COLUMN `titleSnapshot` VARCHAR(191) NULL,
    ADD COLUMN `unitPriceMinor` INTEGER NULL;

-- AlterTable
ALTER TABLE `Category` ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Wishlist` ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Notification` ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Merchant` ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `bulk_upload_batch` ADD COLUMN `tenantId` VARCHAR(191) NULL,
    ADD COLUMN `userTenantId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `bulk_upload_item` ADD COLUMN `productTenantId` VARCHAR(191) NULL,
    ADD COLUMN `tenantId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `Tenant` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `themeColor` VARCHAR(191) NOT NULL DEFAULT '#0B5ED7',
    `logo` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `demoCoupon` VARCHAR(191) NULL,

    UNIQUE INDEX `Tenant_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MobileSession` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MobileSession_tokenHash_key`(`tokenHash`),
    INDEX `MobileSession_tenantId_userId_idx`(`tenantId`, `userId`),
    UNIQUE INDEX `MobileSession_tenantId_id_key`(`tenantId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CheckoutAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `userTenantId` VARCHAR(191) NULL,
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `statusKeyHash` VARCHAR(191) NOT NULL,
    `status` ENUM('CREATING', 'OPEN', 'PAID', 'EXPIRED') NOT NULL DEFAULT 'CREATING',
    `checkoutSession` VARCHAR(191) NULL,
    `paymentIntent` VARCHAR(191) NULL,
    `orderId` VARCHAR(191) NULL,
    `orderTenantId` VARCHAR(191) NULL,
    `snapshot` JSON NOT NULL,
    `totalMinor` INTEGER NOT NULL,
    `currency` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CheckoutAttempt_checkoutSession_key`(`checkoutSession`),
    UNIQUE INDEX `CheckoutAttempt_paymentIntent_key`(`paymentIntent`),
    INDEX `CheckoutAttempt_tenantId_status_expiresAt_idx`(`tenantId`, `status`, `expiresAt`),
    UNIQUE INDEX `CheckoutAttempt_tenantId_id_key`(`tenantId`, `id`),
    UNIQUE INDEX `CheckoutAttempt_tenantId_idempotencyKey_key`(`tenantId`, `idempotencyKey`),
    UNIQUE INDEX `CheckoutAttempt_orderTenantId_orderId_key`(`orderTenantId`, `orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Assign the existing storefront and its data to the primary tenant.
INSERT INTO `Tenant` (`id`, `slug`, `name`, `themeColor`)
VALUES ('smartiva', 'smartiva', 'Smartiva', '#0B5ED7');

UPDATE `bulk_upload_batch` SET `userTenantId` = 'smartiva' WHERE `userId` IS NOT NULL;
UPDATE `bulk_upload_item` SET `productTenantId` = 'smartiva' WHERE `productId` IS NOT NULL;

-- Keep one historical wishlist row for each user and product pair.
DELETE dup FROM `Wishlist` dup
JOIN `Wishlist` keep ON keep.`userId` = dup.`userId`
  AND keep.`productId` = dup.`productId` AND keep.`id` < dup.`id`;

UPDATE `Product` SET `tenantId` = 'smartiva';
ALTER TABLE `Product` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Image` SET `tenantId` = 'smartiva';
ALTER TABLE `Image` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `User` SET `tenantId` = 'smartiva';
ALTER TABLE `User` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Customer_order` SET `tenantId` = 'smartiva';
ALTER TABLE `Customer_order` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `customer_order_product` SET `tenantId` = 'smartiva';
ALTER TABLE `customer_order_product` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Category` SET `tenantId` = 'smartiva';
ALTER TABLE `Category` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Wishlist` SET `tenantId` = 'smartiva';
ALTER TABLE `Wishlist` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Notification` SET `tenantId` = 'smartiva';
ALTER TABLE `Notification` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `Merchant` SET `tenantId` = 'smartiva';
ALTER TABLE `Merchant` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `bulk_upload_batch` SET `tenantId` = 'smartiva';
ALTER TABLE `bulk_upload_batch` MODIFY `tenantId` VARCHAR(191) NOT NULL;
UPDATE `bulk_upload_item` SET `tenantId` = 'smartiva';
ALTER TABLE `bulk_upload_item` MODIFY `tenantId` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Product_tenantId_id_key` ON `Product`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `Product_tenantId_slug_key` ON `Product`(`tenantId`, `slug`);

-- CreateIndex
CREATE UNIQUE INDEX `Image_tenantId_imageID_key` ON `Image`(`tenantId`, `imageID`);

-- CreateIndex
CREATE UNIQUE INDEX `User_tenantId_id_key` ON `User`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `User_tenantId_email_key` ON `User`(`tenantId`, `email`);

-- CreateIndex
CREATE INDEX `Customer_order_tenantId_userId_dateTime_idx` ON `Customer_order`(`tenantId`, `userId`, `dateTime`);

-- CreateIndex
CREATE UNIQUE INDEX `Customer_order_tenantId_id_key` ON `Customer_order`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `customer_order_product_tenantId_id_key` ON `customer_order_product`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `Category_tenantId_id_key` ON `Category`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `Category_tenantId_name_key` ON `Category`(`tenantId`, `name`);

-- CreateIndex
CREATE UNIQUE INDEX `Wishlist_tenantId_id_key` ON `Wishlist`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `Wishlist_tenantId_userId_productId_key` ON `Wishlist`(`tenantId`, `userId`, `productId`);

-- CreateIndex
CREATE UNIQUE INDEX `Notification_tenantId_id_key` ON `Notification`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `Merchant_tenantId_id_key` ON `Merchant`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `bulk_upload_batch_tenantId_id_key` ON `bulk_upload_batch`(`tenantId`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `bulk_upload_item_tenantId_id_key` ON `bulk_upload_item`(`tenantId`, `id`);

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_tenantId_categoryId_fkey` FOREIGN KEY (`tenantId`, `categoryId`) REFERENCES `Category`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_tenantId_merchantId_fkey` FOREIGN KEY (`tenantId`, `merchantId`) REFERENCES `Merchant`(`tenantId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Image` ADD CONSTRAINT `Image_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Image` ADD CONSTRAINT `Image_tenantId_productID_fkey` FOREIGN KEY (`tenantId`, `productID`) REFERENCES `Product`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `User` ADD CONSTRAINT `User_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer_order` ADD CONSTRAINT `Customer_order_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer_order` ADD CONSTRAINT `Customer_order_userTenantId_userId_fkey` FOREIGN KEY (`userTenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order_product` ADD CONSTRAINT `customer_order_product_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order_product` ADD CONSTRAINT `customer_order_product_tenantId_customerOrderId_fkey` FOREIGN KEY (`tenantId`, `customerOrderId`) REFERENCES `Customer_order`(`tenantId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_order_product` ADD CONSTRAINT `customer_order_product_tenantId_productId_fkey` FOREIGN KEY (`tenantId`, `productId`) REFERENCES `Product`(`tenantId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Category` ADD CONSTRAINT `Category_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Wishlist` ADD CONSTRAINT `Wishlist_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Wishlist` ADD CONSTRAINT `Wishlist_tenantId_productId_fkey` FOREIGN KEY (`tenantId`, `productId`) REFERENCES `Product`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Wishlist` ADD CONSTRAINT `Wishlist_tenantId_userId_fkey` FOREIGN KEY (`tenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_tenantId_userId_fkey` FOREIGN KEY (`tenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Merchant` ADD CONSTRAINT `Merchant_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bulk_upload_batch` ADD CONSTRAINT `bulk_upload_batch_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bulk_upload_batch` ADD CONSTRAINT `bulk_upload_batch_userTenantId_userId_fkey` FOREIGN KEY (`userTenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bulk_upload_item` ADD CONSTRAINT `bulk_upload_item_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bulk_upload_item` ADD CONSTRAINT `bulk_upload_item_tenantId_batchId_fkey` FOREIGN KEY (`tenantId`, `batchId`) REFERENCES `bulk_upload_batch`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bulk_upload_item` ADD CONSTRAINT `bulk_upload_item_productTenantId_productId_fkey` FOREIGN KEY (`productTenantId`, `productId`) REFERENCES `Product`(`tenantId`, `id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MobileSession` ADD CONSTRAINT `MobileSession_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MobileSession` ADD CONSTRAINT `MobileSession_tenantId_userId_fkey` FOREIGN KEY (`tenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CheckoutAttempt` ADD CONSTRAINT `CheckoutAttempt_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CheckoutAttempt` ADD CONSTRAINT `CheckoutAttempt_userTenantId_userId_fkey` FOREIGN KEY (`userTenantId`, `userId`) REFERENCES `User`(`tenantId`, `id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CheckoutAttempt` ADD CONSTRAINT `CheckoutAttempt_orderTenantId_orderId_fkey` FOREIGN KEY (`orderTenantId`, `orderId`) REFERENCES `Customer_order`(`tenantId`, `id`) ON DELETE SET NULL ON UPDATE CASCADE;

