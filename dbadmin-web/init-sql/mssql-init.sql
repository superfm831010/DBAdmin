-- MONITOR_CENTER_MAIN 开发环境初始化
-- 幂等:重复执行不会重复建表/插数据
IF DB_ID('MONITOR_CENTER_MAIN') IS NULL
BEGIN
  CREATE DATABASE MONITOR_CENTER_MAIN;
END;
GO

USE MONITOR_CENTER_MAIN;
GO

-- 导出目标表 HPHG
IF OBJECT_ID('dbo.ZCB_TableInfo_HPHG') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo_HPHG](
    [id] BIGINT IDENTITY(1,1) NOT NULL,
    [Server] NVARCHAR(200) NULL,
    [DbName] NVARCHAR(100) NULL,
    [TableName] NVARCHAR(100) NULL,
    [TableDesc] NVARCHAR(100) NULL,
    [ColName] NVARCHAR(100) NULL,
    [ColDesc] NVARCHAR(200) NULL,
    [DataSize] NUMERIC(18, 2) NULL,
    [RowNum] NUMERIC(18, 0) NULL,
    [ColType] NVARCHAR(100) NULL,
    [ColTypeDesc] NVARCHAR(100) NULL,
    [ColLength] NUMERIC(18, 0) NULL,
    [ColScale] NUMERIC(18, 0) NULL,
    CONSTRAINT PK_ZCB_TableInfo_HPHG PRIMARY KEY CLUSTERED ([id] ASC)
  );
END;
GO

-- 导出目标表 HGZS
IF OBJECT_ID('dbo.ZCB_TableInfo_HGZS') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo_HGZS](
    [id] BIGINT IDENTITY(1,1) NOT NULL,
    [Server] NVARCHAR(200) NULL,
    [DbName] NVARCHAR(100) NULL,
    [TableName] NVARCHAR(100) NULL,
    [TableDesc] NVARCHAR(100) NULL,
    [ColName] NVARCHAR(100) NULL,
    [ColDesc] NVARCHAR(200) NULL,
    [DataSize] NUMERIC(18, 2) NULL,
    [RowNum] NUMERIC(18, 0) NULL,
    [ColType] NVARCHAR(100) NULL,
    [ColTypeDesc] NVARCHAR(100) NULL,
    [ColLength] NUMERIC(18, 0) NULL,
    [ColScale] NUMERIC(18, 0) NULL,
    CONSTRAINT PK_ZCB_TableInfo_HGZS PRIMARY KEY CLUSTERED ([id] ASC)
  );
END;
GO

-- 统计处报表依赖表
IF OBJECT_ID('dbo.ZCB_System_Database_Relation') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_System_Database_Relation](
    FeatureCode NVARCHAR(50),
    SystemName NVARCHAR(200),
    DatabaseName NVARCHAR(100)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_System_Database_Table_Relation') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_System_Database_Table_Relation](
    FeatureCode NVARCHAR(50),
    SystemName NVARCHAR(200),
    DatabaseName NVARCHAR(100),
    TableName NVARCHAR(200)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_TableInfo') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_TableInfo](
    DbName NVARCHAR(100),
    TableName NVARCHAR(200),
    TableDesc NVARCHAR(500),
    ColName NVARCHAR(200),
    ColDesc NVARCHAR(500),
    DataSize NUMERIC(18,2),
    RowNum NUMERIC(18,0)
  );
END;
GO

IF OBJECT_ID('dbo.ZCB_GUIDE_ITEM') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_GUIDE_ITEM](
    CODE NVARCHAR(50),
    SUBSYSNAME NVARCHAR(200),
    DEPART NVARCHAR(200),
    IS_SHOW NVARCHAR(2)
  );
END;
GO

-- 正面清单表
IF OBJECT_ID('dbo.ZCB_ZsDataPositiveList') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_ZsDataPositiveList](
    SystemId NVARCHAR(50), Manager NVARCHAR(200), [System] NVARCHAR(200),
    Id NVARCHAR(50), TableName NVARCHAR(200), TableDesc NVARCHAR(500),
    Scope NVARCHAR(100), DistributeMode NVARCHAR(100), [Rule] NVARCHAR(500),
    Rule_Add NVARCHAR(500), TableType NVARCHAR(50),
    LocalServer NVARCHAR(200), LocalDbname NVARCHAR(100), LocalTableName NVARCHAR(200),
    Remark NVARCHAR(500)
  );
END;
GO

-- 非正面清单表
IF OBJECT_ID('dbo.ZCB_APPLY_HISTORY_NEW') IS NULL
BEGIN
  CREATE TABLE [dbo].[ZCB_APPLY_HISTORY_NEW](
    FileNumber NVARCHAR(200), [FileName] NVARCHAR(500),
    LocalServer NVARCHAR(200), LocalDbname NVARCHAR(100), LocalTableName NVARCHAR(200),
    [系统名称] NVARCHAR(200), [系统中间库英文表名] NVARCHAR(200),
    [系统中间库中文表名] NVARCHAR(500), [备注] NVARCHAR(500),
    ZMQD_ID NVARCHAR(50)
  );
END;
GO

-- 假数据(幂等:用 NOT EXISTS 判断)
IF NOT EXISTS (SELECT 1 FROM ZCB_GUIDE_ITEM WHERE CODE='R101')
BEGIN
  INSERT INTO ZCB_GUIDE_ITEM VALUES
    ('R101','二级分类A','业务一处','1'),
    ('R102','二级分类B','业务二处','1'),
    ('R201','其它','业务三处','0');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_System_Database_Relation WHERE FeatureCode='R101')
BEGIN
  INSERT INTO ZCB_System_Database_Relation VALUES
    ('R101','报关系统','BG_DB'),
    ('R101','报关系统','BG_DB2'),
    ('R102','查验系统','CY_DB');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_System_Database_Table_Relation WHERE FeatureCode='R102')
BEGIN
  INSERT INTO ZCB_System_Database_Table_Relation VALUES
    ('R102','查验系统','CY_DB','T_CY_ITEM');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_TableInfo WHERE DbName='BG_DB' AND TableName='T_DECL')
BEGIN
  INSERT INTO ZCB_TableInfo VALUES
    ('BG_DB','T_DECL','报关单','decl_id','报关单号', 102400, 10000),
    ('BG_DB','T_DECL','报关单','decl_time','申报时间', 102400, 10000),
    ('BG_DB2','T_ITEM','商品项','item_name','商品名称', 51200, 5000),
    ('CY_DB','T_CY_ITEM','查验项','cy_id','查验ID', 10240, 800);
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_ZsDataPositiveList WHERE TableName='T_APPROVED')
BEGIN
  INSERT INTO ZCB_ZsDataPositiveList VALUES
    ('S01','张三','报关系统','1','T_APPROVED','已批准清单','全量','下发','规则A','附加A','TABLE','10.6.2.100','BG_DB','LOCAL_APPROVED','备注'),
    ('S01','张三','查验系统','2','T_CY','查验清单','增量','下发','规则B','附加B','TABLE','10.6.2.101','CY_DB','LOCAL_CY','');
END;
GO

IF NOT EXISTS (SELECT 1 FROM ZCB_APPLY_HISTORY_NEW WHERE FileNumber='WH-001')
BEGIN
  INSERT INTO ZCB_APPLY_HISTORY_NEW VALUES
    ('WH-001','非清单申请1.pdf','10.6.2.200','DATA_DB','T_NEW_A','进口系统','T_NEW_A','新增表A','测试', NULL),
    ('WH-002','非清单申请2.pdf','10.6.2.200','RH2K','T_OLD_B','旧系统','T_OLD_B','旧系统表B','', NULL);
END;
GO

PRINT 'MONITOR_CENTER_MAIN init done';
GO
