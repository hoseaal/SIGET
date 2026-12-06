-- AlterTable
ALTER TABLE `cedula` ADD COLUMN `fileName` VARCHAR(191) NULL,
    ADD COLUMN `mimeType` VARCHAR(191) NULL,
    ADD COLUMN `originalName` VARCHAR(191) NULL,
    ADD COLUMN `size` INTEGER NULL,
    ADD COLUMN `uploadedById` INTEGER NULL;

-- CreateTable
CREATE TABLE `PlantillaFormato` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `typeId` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `uploadedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FormatoExpediente` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `auditId` INTEGER NOT NULL,
    `templateId` INTEGER NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `uploadedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notificacion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `idUser` INTEGER NOT NULL,
    `idAudit` INTEGER NOT NULL,
    `teamId` INTEGER NULL,
    `tipo` ENUM('ASIGNACION_AUDITORIA') NOT NULL DEFAULT 'ASIGNACION_AUDITORIA',
    `titulo` VARCHAR(191) NOT NULL,
    `mensaje` VARCHAR(191) NOT NULL,
    `leidaAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Notificacion_teamId_key`(`teamId`),
    INDEX `Notificacion_idUser_leidaAt_idx`(`idUser`, `leidaAt`),
    INDEX `Notificacion_idAudit_idx`(`idAudit`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `UsuarioAuditoria_idUser_idAudit_key` ON `UsuarioAuditoria`(`idUser`, `idAudit`);

-- AddForeignKey
ALTER TABLE `Cedula` ADD CONSTRAINT `Cedula_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PlantillaFormato` ADD CONSTRAINT `PlantillaFormato_typeId_fkey` FOREIGN KEY (`typeId`) REFERENCES `AuditoriaTipo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PlantillaFormato` ADD CONSTRAINT `PlantillaFormato_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormatoExpediente` ADD CONSTRAINT `FormatoExpediente_auditId_fkey` FOREIGN KEY (`auditId`) REFERENCES `Auditoria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormatoExpediente` ADD CONSTRAINT `FormatoExpediente_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `PlantillaFormato`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormatoExpediente` ADD CONSTRAINT `FormatoExpediente_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacion` ADD CONSTRAINT `Notificacion_idUser_fkey` FOREIGN KEY (`idUser`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacion` ADD CONSTRAINT `Notificacion_idAudit_fkey` FOREIGN KEY (`idAudit`) REFERENCES `Auditoria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacion` ADD CONSTRAINT `Notificacion_teamId_fkey` FOREIGN KEY (`teamId`) REFERENCES `UsuarioAuditoria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
