SET NOCOUNT ON;

IF OBJECT_ID('tempdb..#ALL_COLUMN_TJC') IS NOT NULL DROP TABLE #ALL_COLUMN_TJC;

CREATE TABLE #ALL_COLUMN_TJC  (
  FeatureCode VARCHAR(2555),
  SystemName VARCHAR(2555),
  DatabaseName VARCHAR(2555),
  [TableName] VARCHAR(2555),
  [TableDesc]VARCHAR(2555),
  [ColName]VARCHAR(2555),
  [ColDesc]VARCHAR(2555),
  [DataSize]VARCHAR(2555),
  RowNum VARCHAR(2555)
);

INSERT INTO #ALL_COLUMN_TJC
SELECT R.FeatureCode,R.SystemName,R.DatabaseName,T.[TableName],T.[TableDesc],[ColName],[ColDesc],[DataSize],T.RowNum
FROM [ZCB_System_Database_Relation] R JOIN ZCB_TableInfo T ON R.[DatabaseName]=T.DbName
WHERE R.SystemName NOT IN ('供港蔬菜管理应用','检疫处理管理应用')
  AND T.TableName NOT LIKE '%_YXK'
  AND T.TableName NOT LIKE '%BAK%'
  AND T.TableName NOT LIKE '%_TEMP'
UNION ALL
SELECT R.FeatureCode,R.SystemName,R.DatabaseName,T.[TableName],T.[TableDesc],[ColName],[ColDesc],[DataSize],T.RowNum
FROM [ZCB_System_Database_Table_Relation] R JOIN ZCB_TableInfo T ON R.[DatabaseName]=T.DbName AND R.TableName=T.TableName
WHERE T.TableName NOT LIKE '%_YXK'
  AND T.TableName NOT LIKE '%BAK%'
  AND T.TableName NOT LIKE '%_TEMP';

SELECT I.CODE, I.SUBSYSNAME, TT.SystemName, '二级' AS [Level], I.DEPART,
       '曾涛/13500039895' AS Owner, '' AS Col7,
       CONCAT(TT.SystemName, '数据库') AS DbTitle,
       TT.DatabaseName, TT.TableDesc, TT.TableName, '' AS C1, '' AS C2, '' AS C3,
       TT.ColDesc, TT.ColName,
       CONVERT(decimal(15,2), TT.DataSize)/1024/1024 AS DataSizeMB,
       CONVERT(decimal(15,2), TT.RowNum)/10000 AS RowNumWan,
       '全关区' AS Scope
FROM [dbo].[ZCB_GUIDE_ITEM] I
JOIN (
  SELECT FeatureCode, SystemName, DatabaseName, TableName, TableDesc,
         STUFF(( SELECT ',' + ColName FROM #ALL_COLUMN_TJC t2
                 WHERE t1.FeatureCode = t2.FeatureCode AND t1.SystemName = t2.SystemName
                   AND t1.DatabaseName = t2.DatabaseName AND t1.TableName = t2.TableName
                   AND t1.TableDesc = t2.TableDesc
                 FOR XML PATH('') ), 1, 1, '') AS ColName,
         REPLACE(REPLACE(STUFF(( SELECT ',' + ColDesc FROM #ALL_COLUMN_TJC t2
                                 WHERE t1.FeatureCode = t2.FeatureCode AND t1.SystemName = t2.SystemName
                                   AND t1.DatabaseName = t2.DatabaseName AND t1.TableName = t2.TableName
                                   AND t1.TableDesc = t2.TableDesc
                                 FOR XML PATH('') ), 1, 1, ''), CHAR(10), ''), CHAR(13), '') AS ColDesc,
         MAX(DataSize) AS DataSize, MAX(RowNum) AS RowNum
  FROM #ALL_COLUMN_TJC t1
  WHERE t1.RowNum <> '' AND t1.RowNum <> '0'
  GROUP BY FeatureCode, SystemName, DatabaseName, TableName, TableDesc
) AS TT
  ON I.CODE = TT.FeatureCode AND I.CODE LIKE 'R1%' AND I.IS_SHOW = '1';

IF OBJECT_ID('tempdb..#ALL_COLUMN_TJC') IS NOT NULL DROP TABLE #ALL_COLUMN_TJC;
