USE [GUIDE_PORTAL]
GO
/****** Object:  Table [dbo].[System_Database_Relation]    Script Date: 2026/1/21 17:13:34 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[System_Database_Relation](
	[FeatureCode] [nvarchar](50) NULL,
	[SystemName] [nvarchar](50) NULL,
	[DataBaseName] [nvarchar](50) NULL
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[System_Database_Table_Relation]    Script Date: 2026/1/21 17:13:34 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[System_Database_Table_Relation](
	[FeatureCode] [nvarchar](50) NULL,
	[SystemName] [nvarchar](50) NULL,
	[DataBaseName] [nvarchar](50) NULL,
	[TableName] [nvarchar](50) NULL
) ON [PRIMARY]

GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201016001P0601N0601', N'智慧监管应用', N'JKL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201002001P1401N1401', N'跨境寄递智慧监管应用', N'KJDS_FZXT_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201008001P1402N1501', N'黄埔海关案件计税应用', N'HPHGCM')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201009001P1901N1901', N'实验室管理应用', N'Hplab')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201015002P1404N1401', N'黄埔海关智能云卡口管理应用', N'ZNYKK_DB')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201016002P0601N1001', N'进出口汽车智能监管应用', N'CPSII')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201023001P0601N0701', N'保税综合管理应用', N'BWL_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201025001P1901N1901', N'风险作业子系统', N'Sjhx')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201026001P1901N1901', N'总署缉私办案平台推广及深化应用', N'ZFZY_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201033001P1901N1901', N'监控指挥应用', N'CVOS ')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201068001P1901N1901', N'FBAS食品审单助手应用', N'FBAS')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201070001P2001N2001', N'黄埔海关水尺计重监管应用', N'SCJZJG_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_CGSJ')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_FZXCCSQ')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_GWJD')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_GWYC')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_GZSQ')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_HQGL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_HYGL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_JSZC')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_LDWC')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_QXGL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_SBGL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_SHCC')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_SJAL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_SJBS')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_WORKFLOW')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_WWWW')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_WYWX')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_YDBG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_YSCG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_YZGL')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1701N1701', N'综合保障管理应用', N'HPZB2017_ZWGG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202035001P1801N1801', N'业务操作指引应用', N'ZCFG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202038001P2001N2001', N'科技管理应用', N'KJGLPT')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202044001P1601N1601', N'黄埔海关监控管理应用', N'NBJKGL_MAIN')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5202077001P1901N1901', N'黄埔海关智慧监督应用', N'ZHJD')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5203048001P1501N1901', N'网上海关应用', N'WSHG')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201001002P1401N1401', N'事中验估台账管理应用', N'AISS2011_MAIN_DB')
GO
INSERT [dbo].[System_Database_Relation] ([FeatureCode], [SystemName], [DataBaseName]) VALUES (N'R1Z5201016001P0601N0601', N'智慧监管应用', N'SMART_SCALE')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLDeliveryList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'Files')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLSupplyProve')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLSupplyQuickTestDetail')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLDeliveryHead')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLSupplyQuickTest')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CLCorpBaseRelation')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CLCustomerList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CUSTOMS')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'VegetableTask')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLPlantingBase')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CLPlantingBase')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CLPesticidesList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'PesticideBannedAndRestrict')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLProcessingEnterprise')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLLeadSealWriteOff')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'RickWarning')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'CLProcessingEnterprise')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLTwoGuideUpload')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'DZBDCLLeadSealUse')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201068002P2001N2001', N'供港蔬菜管理应用', N'WSHG', N'PesticideOtherMeasure')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'Files')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyEntryList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyAuditLog')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyContainer')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyNotice')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'CLCustomerList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JYJYProject_Log')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'CUSTOMS')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineSchemeLog')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineScheme')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyRegScheme')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineReport')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyReportMedicineList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyReportInspectionList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineReportLog')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineList')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'HPRoleMenuRelation')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'HPMenu')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyQuarantineExportApply')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'HPRoles')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyParaHandleObj')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyCompany')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyRule')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JySwitch')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'JyCompanyInspection')
GO
INSERT [dbo].[System_Database_Table_Relation] ([FeatureCode], [SystemName], [DataBaseName], [TableName]) VALUES (N'R1Z5201063001P2001N2101', N'检疫处理管理应用', N'WSHG', N'HPProject')
GO
