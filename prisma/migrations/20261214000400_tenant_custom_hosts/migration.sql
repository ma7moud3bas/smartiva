ALTER TABLE `Tenant` ADD COLUMN `customHost` VARCHAR(253) NULL;
CREATE UNIQUE INDEX `Tenant_customHost_key` ON `Tenant` (`customHost`);
