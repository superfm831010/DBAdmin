using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;
using Helper;

namespace DBAdmin
{
    public partial class ExcelToDBScript : Form
    {
        public ExcelToDBScript()
        {
            InitializeComponent();
        }

        private void btnSelect_Click(object sender, EventArgs e)
        {
            openFileDialog1.InitialDirectory = Application.StartupPath;
            openFileDialog1.ShowDialog();
            txtFile.Text = openFileDialog1.FileName;

        }

        private void btnBuild_Click(object sender, EventArgs e)
        {
            using (ExcelHelper eh = new ExcelHelper(txtFile.Text))
            {
                using (WorkSheetHelper wsh = new WorkSheetHelper((Excel.Worksheet)eh.workbook.Sheets[1]))
                {
                    CreateMSSQL(wsh);
                }
            }
        }

        private void btnOra_Click(object sender, EventArgs e)
        {
            using (ExcelHelper eh = new ExcelHelper(txtFile.Text))
            {
                using (WorkSheetHelper wsh = new WorkSheetHelper((Excel.Worksheet)eh.workbook.Sheets[1]))
                {
                    CreateORACLE(wsh);
                }
            }
        }

        #region [生成MSSQL]
        private void CreateMSSQL(WorkSheetHelper wsh)
        {
            StringBuilder sbSQL = new StringBuilder("SET NOCOUNT ON");
            StringBuilder sbColomn = new StringBuilder();
            StringBuilder sbKey = new StringBuilder();
            StringBuilder sbIndex = new StringBuilder();
            StringBuilder sbDesc = new StringBuilder();
            StringBuilder sbExtend = new StringBuilder();
            string strHead = @"

CREATE TABLE dbo.{0}
(
";
            string strColomn = @"
        {0}                      {1}      {3}   {2}  {4},";
            string strKey = @"
ALTER TABLE {0} ADD CONSTRAINT PK_{0} PRIMARY KEY CLUSTERED ({1})
GO";
            string strDesc = @"
EXEC sp_addextendedproperty 'MS_Description','{2}','user','dbo','table','{0}','column','{1}'
GO";
            string strTableDesc = @"
EXEC sp_addextendedproperty 'MS_Description','{1}','user','dbo','table','{0}'
GO";
            string strExtendTable = @"
IF NOT EXISTS (SELECT * FROM ::fn_listextendedproperty(N'MS_Description' , N'SCHEMA',N'dbo', N'TABLE',N'{0}', null,null))
EXEC sys.sp_addextendedproperty @name=N'MS_Description', @value=N'{1}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}'
ELSE
EXEC sys.sp_updateextendedproperty @name=N'MS_Description', @value=N'{1}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}'
GO";
            string strExtend = @"
IF NOT EXISTS (SELECT * FROM ::fn_listextendedproperty(N'{3}' , N'SCHEMA',N'dbo', N'TABLE',N'{0}', N'COLUMN',N'{1}'))
EXEC sys.sp_addextendedproperty @name=N'{3}', @value=N'{2}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}', @level2type=N'COLUMN',@level2name=N'{1}'
ELSE
EXEC sys.sp_updateextendedproperty @name=N'{3}', @value=N'{2}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}', @level2type=N'COLUMN',@level2name=N'{1}'
GO";
            bool isStart = false;
            int EmptyRowNo = 0;
            string tableName = "";
            bool hasExtend = true;
            int ExtendCol = 0;
            for (int ii = 9; hasExtend; ii++)
            {
                string ExtendName = wsh.GetValueStr(1, ii);
                if (!string.IsNullOrEmpty(ExtendName))
                {
                    ExtendCol++;
                }
                else
                {
                    hasExtend = false;
                }
            }
            for (int row = 2; EmptyRowNo <= 3; row++)
            {
                //尚未开始生成脚本
                if (!isStart)
                {
                    //读取表名
                    tableName = wsh.GetValueStr(string.Format("B{0}", row));
                    string tableDesc = wsh.GetValueStr(string.Format("C{0}", row));
                    if (string.IsNullOrEmpty(tableName))
                    {
                        //空行则跳过处理
                        EmptyRowNo++;
                    }
                    else
                    {
                        EmptyRowNo = 0;
                        //置开始标记
                        isStart = true;
                        sbColomn = new StringBuilder();
                        sbKey = new StringBuilder();
                        sbIndex = new StringBuilder();
                        if (string.IsNullOrEmpty(tableName))
                        {
                            sbDesc = new StringBuilder();
                        }
                        else
                        {
                            sbDesc = new StringBuilder(string.Format(strTableDesc, tableName, tableDesc));
                            sbExtend.AppendFormat(strExtendTable, tableName, tableDesc);
                        }
                    }
                    continue;
                }
                else //开始读取字段
                {
                    string ID = wsh.GetValueStr(string.Format("A{0}", row));
                    if (string.IsNullOrEmpty(ID.Trim()) || ID.Trim() == "")
                    {
                        //没有编号则代表字段结束, 开始下一表格循环
                        isStart = false;
                        if (!string.IsNullOrEmpty(sbColomn.ToString()))
                        {
                            sbSQL.AppendFormat(strHead, tableName);
                            sbSQL.Append(sbColomn.ToString().TrimEnd(','));
                            sbSQL.Append(@"
)
GO
");
                            sbSQL.AppendFormat(strKey, tableName, sbKey.ToString().TrimEnd(','));
                            sbSQL.Append(sbDesc);
                            //sbSQL.Append(sbExtend);
                        }

                        continue;
                    }
                    string ColName = wsh.GetValueStr(string.Format("B{0}", row));
                    string ColDesc = wsh.GetValueStr(string.Format("C{0}", row));
                    string ColType = wsh.GetValueStr(string.Format("D{0}", row));
                    string KeyNo = wsh.GetValueStr(string.Format("E{0}", row));
                    string IsNull = wsh.GetValueStr(string.Format("F{0}", row));
                    string DefaultValue = wsh.GetValueStr(string.Format("G{0}", row));
                    string IsIdentity = wsh.GetValueStr(string.Format("H{0}", row));
                    sbColomn.AppendFormat(strColomn, ColName, ColType
                        , IsNull.ToUpper().Equals("N") ? "NOT NULL" : ""
                        , DefaultValue.Equals("") ? "" : string.Format("DEFAULT {0}", DefaultValue)
                        , IsIdentity.Equals("") ? "" : "IDENTITY (1, 1)"

                        );
                    sbKey.Append(KeyNo.Equals("") || KeyNo.Contains("索引") ? "" : ColName + ",");

                    sbDesc.AppendFormat(strDesc, tableName, ColName, ColDesc);
                    //sbDesc.AppendFormat(strExtend, tableName, ColName, ColDesc, "MS_Description");
                    sbExtend.AppendFormat(strExtend, tableName, ColName, ColDesc, "MS_Description");
                    for (int ii = 0; ii < ExtendCol; ii++)
                    {
                        string ExtendName = wsh.GetValueStr(1, ii + 9);
                        string ExtendValue = wsh.GetValueStr(row, ii + 9);
                        if (!string.IsNullOrEmpty(ExtendValue))
                        {
                            sbDesc.AppendFormat(strExtend, tableName, ColName, ExtendValue, ExtendName);
                            sbExtend.AppendFormat(strExtend, tableName, ColName, ExtendValue, ExtendName);
                        }
                    }
                }
            }

            if (rbTable.Checked)
            {
                txtSQL.Text = sbSQL.ToString();
            }
            else
            {
                txtSQL.Text = sbExtend.ToString();
            }
            MessageBox.Show("OK");
        }
        #endregion

        #region [生成ORACLE]

        private void CreateORACLE(WorkSheetHelper wsh)
        {
            StringBuilder sbSQL = new StringBuilder();
            StringBuilder sbColomn = new StringBuilder();
            StringBuilder sbKey = new StringBuilder();
            StringBuilder sbDesc = new StringBuilder();
            StringBuilder sbStyleDesc = new StringBuilder();
            StringBuilder sbExtend = new StringBuilder();
            string strHead = @"

CREATE TABLE ""{0}""
(
";
            string strColomn = @"
        ""{0}""                      {1}      {3}   {2}  {4},";
            string strKey = @"
        ,primary key ({1})";

            string strDesc = @"
comment on column ""{0}"".""{1}""  is '{2}';";

            /*string strStyleDesc = @"
EXEC sp_addextendedproperty 'MS_StyleDescription','{2}','user','dbo','table','{0}','column','{1}'
GO";*/
            //string strStyleDesc = "";

            string strTableDesc = @"
COMMENT ON TABLE ""{0}"" IS '{1}';";

            bool isStart = false;
            int EmptyRowNo = 0;
            string tableName = "";


            StringBuilder TableSpace = new StringBuilder();
            TableSpace.Append(@"
);
");

            for (int row = 2; EmptyRowNo <= 3; row++)
            {
                //尚未开始生成脚本
                if (!isStart)
                {
                    //读取表名
                    tableName = wsh.GetValueStr(string.Format("B{0}", row));
                    string tableDesc = wsh.GetValueStr(string.Format("C{0}", row));
                    if (string.IsNullOrEmpty(tableName))
                    {
                        //空行则跳过处理
                        EmptyRowNo++;
                    }
                    else
                    {
                        EmptyRowNo = 0;
                        //置开始标记
                        isStart = true;
                        sbColomn = new StringBuilder();
                        sbKey = new StringBuilder();
                        sbStyleDesc = new StringBuilder();
                        if (string.IsNullOrEmpty(tableName))
                        {
                            sbDesc = new StringBuilder();
                        }
                        else
                        {
                            sbDesc = new StringBuilder(string.Format(strTableDesc, tableName, tableDesc));
                            sbExtend.AppendFormat(strTableDesc, tableName, tableDesc);
                        }

                    }
                    continue;
                }
                else //开始读取字段
                {
                    string ID = wsh.GetValueStr(string.Format("A{0}", row));
                    if (string.IsNullOrEmpty(ID.Trim()) || ID.Trim() == "")
                    {
                        //没有编号则代表字段结束, 开始下一表格循环
                        isStart = false;
                        if (!string.IsNullOrEmpty(sbColomn.ToString()))
                        {
                            sbSQL.AppendFormat(strHead, tableName);
                            sbSQL.Append(sbColomn.ToString().TrimEnd(','));
                            if (!string.IsNullOrEmpty(sbKey.ToString()))
                            {
                                sbSQL.AppendFormat(strKey, tableName, sbKey.ToString().TrimEnd(','));
                            }
                            sbSQL.Append(@"
");
                            sbSQL.Append(TableSpace.ToString());
                            sbSQL.Append(sbDesc);
                            sbSQL.Append(sbStyleDesc);
                        }

                        continue;
                    }
                    string ColName = wsh.GetValueStr(string.Format("B{0}", row));
                    string ColDesc = wsh.GetValueStr(string.Format("C{0}", row));
                    string ColType = wsh.GetValueStr(string.Format("D{0}", row));
                    string KeyNo = wsh.GetValueStr(string.Format("E{0}", row));
                    string IsNull = wsh.GetValueStr(string.Format("F{0}", row));
                    string DefaultValue = wsh.GetValueStr(string.Format("G{0}", row));
                    string IsIdentity = wsh.GetValueStr(string.Format("H{0}", row)).Trim();
                    string ColStyleDesc = wsh.GetValueStr(string.Format("I{0}", row));
                    sbColomn.AppendFormat(strColomn, ColName, ColType
                        , IsNull.ToUpper().Equals("N") ? "NOT NULL" : ""
                        , DefaultValue.Equals("") ? "" : string.Format("DEFAULT {0}", DefaultValue)
                        , IsIdentity.Equals("") ? "" : "IDENTITY (1, 1)"

                        );
                    sbKey.Append(KeyNo.Equals("") ? "" : "\"" + ColName + "\",");
                    sbDesc.AppendFormat(strDesc, tableName, ColName, ColDesc);
                    sbExtend.AppendFormat(strDesc, tableName, ColName, ColDesc);
                    if (!string.IsNullOrEmpty(ColStyleDesc))
                    {
                        //sbStyleDesc.AppendFormat(strStyleDesc, tableName, ColName, ColStyleDesc);
                    }
                }
            }
            //txtSQL.Text = sbSQL.ToString();
            if (rbTable.Checked)
            {
                txtSQL.Text = sbSQL.ToString();
            }
            else
            {
                txtSQL.Text = sbExtend.ToString();
            }
            MessageBox.Show("OK");
        }
        #endregion

        private void btnCopy_Click(object sender, EventArgs e)
        {
            Clipboard.SetDataObject(txtSQL.Text, true);
        }

        private void btnSave_Click(object sender, EventArgs e)
        {
            saveFileDialog1.InitialDirectory = Application.StartupPath;
            if (saveFileDialog1.ShowDialog() == DialogResult.OK)
            {
                //获得文件路径 
                string FilePath = saveFileDialog1.FileName;
                System.IO.File.WriteAllText(FilePath, txtSQL.Text);
                System.Diagnostics.Process.Start(FilePath, "");
            }


        }
    }
}
