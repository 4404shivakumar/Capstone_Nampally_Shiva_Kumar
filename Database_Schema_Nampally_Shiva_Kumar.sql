IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
CREATE TABLE [Reviews] (
    [Id] int NOT NULL IDENTITY,
    [PropertyId] int NOT NULL,
    [UserId] int NOT NULL,
    [Rating] int NOT NULL,
    [Comment] nvarchar(max) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Reviews] PRIMARY KEY ([Id])
);

CREATE TABLE [Users] (
    [Id] int NOT NULL IDENTITY,
    [FullName] nvarchar(max) NOT NULL,
    [Email] nvarchar(450) NOT NULL,
    [PasswordHash] nvarchar(max) NOT NULL,
    [Role] int NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    [IsActive] bit NOT NULL,
    CONSTRAINT [PK_Users] PRIMARY KEY ([Id])
);

CREATE TABLE [Messages] (
    [Id] int NOT NULL IDENTITY,
    [SenderId] int NOT NULL,
    [ReceiverId] int NOT NULL,
    [PropertyId] int NULL,
    [Content] nvarchar(max) NOT NULL,
    [SentAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Messages] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Messages_Users_SenderId] FOREIGN KEY ([SenderId]) REFERENCES [Users] ([Id])
);

CREATE TABLE [Properties] (
    [Id] int NOT NULL IDENTITY,
    [OwnerId] int NOT NULL,
    [Title] nvarchar(max) NOT NULL,
    [Location] nvarchar(max) NOT NULL,
    [Type] nvarchar(max) NOT NULL,
    [Features] nvarchar(max) NULL,
    [Description] nvarchar(max) NULL,
    [PricePerNight] decimal(10,2) NOT NULL,
    [AverageRating] float NULL,
    [IsActive] bit NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Properties] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Properties_Users_OwnerId] FOREIGN KEY ([OwnerId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
);

CREATE TABLE [PropertyImages] (
    [Id] int NOT NULL IDENTITY,
    [PropertyId] int NOT NULL,
    [FileName] nvarchar(max) NOT NULL,
    [SortOrder] int NULL,
    CONSTRAINT [PK_PropertyImages] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_PropertyImages_Properties_PropertyId] FOREIGN KEY ([PropertyId]) REFERENCES [Properties] ([Id]) ON DELETE CASCADE
);

CREATE TABLE [Reservations] (
    [Id] int NOT NULL IDENTITY,
    [PropertyId] int NOT NULL,
    [UserId] int NOT NULL,
    [CheckIn] datetime2 NOT NULL,
    [CheckOut] datetime2 NOT NULL,
    [Status] nvarchar(max) NOT NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_Reservations] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Reservation_Dates] CHECK ([CheckOut] > [CheckIn]),
    CONSTRAINT [FK_Reservations_Properties_PropertyId] FOREIGN KEY ([PropertyId]) REFERENCES [Properties] ([Id]) ON DELETE CASCADE,
    CONSTRAINT [FK_Reservations_Users_UserId] FOREIGN KEY ([UserId]) REFERENCES [Users] ([Id]) ON DELETE CASCADE
);

CREATE INDEX [IX_Messages_SenderId] ON [Messages] ([SenderId]);

CREATE INDEX [IX_Properties_OwnerId] ON [Properties] ([OwnerId]);

CREATE INDEX [IX_PropertyImages_PropertyId] ON [PropertyImages] ([PropertyId]);

CREATE INDEX [IX_Reservations_PropertyId] ON [Reservations] ([PropertyId]);

CREATE INDEX [IX_Reservations_UserId] ON [Reservations] ([UserId]);

CREATE UNIQUE INDEX [IX_Reviews_PropertyId_UserId] ON [Reviews] ([PropertyId], [UserId]);

CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]);

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20250902064200_InitialCreate', N'9.0.8');

COMMIT;
GO

