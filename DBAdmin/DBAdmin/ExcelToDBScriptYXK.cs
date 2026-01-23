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
    public partial class ExcelToDBScriptYXK : Form
    {
        public ExcelToDBScriptYXK()
        {
            InitializeComponent();
        }

        private void btnSelect_Click(object sender, EventArgs e)
        {
            //openFileDialog1.InitialDirectory = Application.StartupPath;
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
            StringBuilder sbExtend = new StringBuilder();
            string strExtend = @"
IF NOT EXISTS (SELECT * FROM ::fn_listextendedproperty(N'{3}' , N'SCHEMA',N'dbo', N'TABLE',N'{0}', N'COLUMN',N'{1}'))
EXEC sys.sp_addextendedproperty @name=N'{3}', @value=N'{2}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}', @level2type=N'COLUMN',@level2name=N'{1}'
ELSE
EXEC sys.sp_updateextendedproperty @name=N'{3}', @value=N'{2}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}', @level2type=N'COLUMN',@level2name=N'{1}'
GO";
            int EmptyRowNo = 0;
            string tableName = "";
            for (int row = 6; EmptyRowNo <= 3; row++)
            {
                //读取表名
                tableName = wsh.GetValueStr(string.Format("I{0}", row));
                string tableDesc = wsh.GetValueStr(string.Format("J{0}", row));
                if (string.IsNullOrEmpty(tableName))
                {
                    //空行则跳过处理
                    EmptyRowNo++;
                }
                else
                {
                    EmptyRowNo = 0;
                    string ColName = wsh.GetValueStr(string.Format("L{0}", row));
                    string ColDesc = wsh.GetValueStr(string.Format("M{0}", row));
                    if (!string.IsNullOrEmpty(ColDesc))
                    {
                        sbExtend.AppendFormat(strExtend, tableName, ColName, ColDesc, "MS_Description");
                    }
                }
            }
            txtSQL.Text = sbExtend.ToString();
            MessageBox.Show("OK");
        }
        #endregion

        #region [生成ORACLE]

        private void CreateORACLE(WorkSheetHelper wsh)
        {
            StringBuilder sbExtend = new StringBuilder();
            string strDesc = @"
comment on column ""{0}"".""{1}""  is '{2}';";

            int EmptyRowNo = 0;
            string tableName = "";

            for (int row = 6; EmptyRowNo <= 3; row++)
            {
                //读取表名
                tableName = wsh.GetValueStr(string.Format("I{0}", row));
                string tableDesc = wsh.GetValueStr(string.Format("J{0}", row));
                if (string.IsNullOrEmpty(tableName))
                {
                    //空行则跳过处理
                    EmptyRowNo++;
                }
                else
                {
                    EmptyRowNo = 0;
                    string ColName = wsh.GetValueStr(string.Format("L{0}", row));
                    string ColDesc = wsh.GetValueStr(string.Format("M{0}", row));
                    if (!string.IsNullOrEmpty(ColDesc))
                    {
                        sbExtend.AppendFormat(strDesc, tableName, ColName, ColDesc);
                    }
                }
            }
            txtSQL.Text = sbExtend.ToString();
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
