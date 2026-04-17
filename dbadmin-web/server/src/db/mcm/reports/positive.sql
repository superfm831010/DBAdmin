SELECT TOP 10000
  REPLACE(REPLACE([SystemId], CHAR(10), ''), CHAR(13), '') AS [SystemId],
  REPLACE(REPLACE([Manager], CHAR(10), ''), CHAR(13), '') AS [Manager],
  REPLACE(REPLACE([System], CHAR(10), ''), CHAR(13), '') AS [System],
  REPLACE(REPLACE([Id], CHAR(10), ''), CHAR(13), '') AS [Id],
  REPLACE(REPLACE([TableName], CHAR(10), ''), CHAR(13), '') AS [TableName],
  REPLACE(REPLACE([TableDesc], CHAR(10), ''), CHAR(13), '') AS [TableDesc],
  REPLACE(REPLACE([Scope], CHAR(10), ''), CHAR(13), '') AS [Scope],
  REPLACE(REPLACE([DistributeMode], CHAR(10), ''), CHAR(13), '') AS [DistributeMode],
  REPLACE(REPLACE([Rule], CHAR(10), ''), CHAR(13), '') AS [Rule],
  REPLACE(REPLACE([Rule_Add], CHAR(10), ''), CHAR(13), '') AS [Rule_Add],
  REPLACE(REPLACE([TableType], CHAR(10), ''), CHAR(13), '') AS [TableType],
  REPLACE(REPLACE([LocalServer], CHAR(10), ''), CHAR(13), '') AS [LocalServer],
  REPLACE(REPLACE([LocalDbname], CHAR(10), ''), CHAR(13), '') AS [LocalDbname],
  REPLACE(REPLACE([LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE([Remark], CHAR(10), ''), CHAR(13), '') AS [Remark]
FROM [dbo].[ZCB_ZsDataPositiveList]
WHERE [System] <> 'H2010通关管理'
ORDER BY CASE LEN([Id])
  WHEN 1 THEN CONCAT('000', [Id])
  WHEN 2 THEN CONCAT('00', [Id])
  WHEN 3 THEN CONCAT('0', [Id])
  ELSE [Id]
END;
