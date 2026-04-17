SELECT TOP 1000
  '我关收到的非正面清单数据' AS [数据分类],
  REPLACE(REPLACE(N.[FileNumber], CHAR(10), ''), CHAR(13), '') AS [文号],
  REPLACE(REPLACE(N.[FileName], CHAR(10), ''), CHAR(13), '') AS [文件名称],
  REPLACE(REPLACE(N.[LocalServer], CHAR(10), ''), CHAR(13), '') AS [存储数据库地址],
  REPLACE(REPLACE(N.[LocalDbname], CHAR(10), ''), CHAR(13), '') AS [存储数据库],
  REPLACE(REPLACE(N.[LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE(N.[系统名称], CHAR(10), ''), CHAR(13), '') AS [系统名称],
  REPLACE(REPLACE(N.[系统中间库英文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库英文表名],
  REPLACE(REPLACE(N.[系统中间库中文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库中文表名],
  REPLACE(REPLACE(N.[备注], CHAR(10), ''), CHAR(13), '') AS [备注]
FROM [ZCB_APPLY_HISTORY_NEW] AS N
WHERE (N.ZMQD_ID = '' OR N.ZMQD_ID IS NULL)
  AND N.LocalServer IS NOT NULL AND N.LocalServer <> ''
  AND N.LocalTableName <> '' AND N.LocalTableName IS NOT NULL
  AND N.[系统中间库英文表名] NOT IN (
    SELECT [TableName] FROM [dbo].[ZCB_ZsDataPositiveList]
  )
  AND [LocalDbname] <> 'RH2K'
UNION
SELECT TOP 1000
  '我关收到的非正面清单数据' AS [数据分类],
  REPLACE(REPLACE(N.[FileNumber], CHAR(10), ''), CHAR(13), '') AS [文号],
  REPLACE(REPLACE(N.[FileName], CHAR(10), ''), CHAR(13), '') AS [文件名称],
  REPLACE(REPLACE(N.[LocalServer], CHAR(10), ''), CHAR(13), '') AS [存储数据库地址],
  REPLACE(REPLACE(N.[LocalDbname], CHAR(10), ''), CHAR(13), '') AS [存储数据库],
  REPLACE(REPLACE(N.[LocalTableName], CHAR(10), ''), CHAR(13), '') AS [LocalTableName],
  REPLACE(REPLACE(N.[系统名称], CHAR(10), ''), CHAR(13), '') AS [系统名称],
  REPLACE(REPLACE(N.[系统中间库英文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库英文表名],
  REPLACE(REPLACE(N.[系统中间库中文表名], CHAR(10), ''), CHAR(13), '') AS [系统中间库中文表名],
  REPLACE(REPLACE(N.[备注], CHAR(10), ''), CHAR(13), '') AS [备注]
FROM [ZCB_APPLY_HISTORY_NEW] AS N
WHERE [LocalDbname] = 'RH2K'
ORDER BY [系统名称], [系统中间库英文表名];
