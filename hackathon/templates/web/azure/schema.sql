IF OBJECT_ID(N'dbo.tasks', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tasks (
        id uniqueidentifier NOT NULL CONSTRAINT PK_tasks PRIMARY KEY DEFAULT NEWID(),
        owner_id nvarchar(128) NOT NULL,
        title nvarchar(200) NOT NULL CHECK (LEN(LTRIM(RTRIM(title))) BETWEEN 1 AND 200),
        done bit NOT NULL DEFAULT 0,
        created_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
    );

    CREATE INDEX IX_tasks_owner_created ON dbo.tasks (owner_id, created_at DESC);
END;
