using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;

namespace DBAdmin
{
    public partial class TableDescAdmin : Form
    {
        public TableDescAdmin()
        {
            InitializeComponent();
            LoadDB();
        }
        private void LoadDB()
        {
            DbSettings[] dbs = DbConfig.GetSettings();
            this.cmbDB.Items.Clear();
            if (dbs != null && dbs.Length > 0)
            {
                foreach (DbSettings set in dbs)
                {
                    this.cmbDB.Items.Add(string.Format("{0}({1})", set.Server, set.DbName));
                }
            }
            BindListTable();
        }
        private void BindListTable()
        {
            DataTable dt = new DataTable();
            if (cmbDB.SelectedItem != null)
            {
                DbSettings dbs = DbConfig.GetSetting(cmbDB.SelectedItem.ToString());
                DbObjects.DbObject dbobj = new DbObjects.DbObject();
                dbobj.DbConnectStr = dbs.ConnectStr;
                dt = dbobj.GetTableNames();
            }
            gvList.DataSource = dt;
            txtSQL.Text = "";
        }

        private void btnCreate_Click(object sender, EventArgs e)
        {
            string StrAdd = @"
EXEC sys.sp_addextendedproperty @name=N'Name', @value=N'{1}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}'
";
            string StrEdit = @"
EXEC sys.sp_updateextendedproperty @name=N'Name', @value=N'{1}' , @level0type=N'SCHEMA',@level0name=N'dbo', @level1type=N'TABLE',@level1name=N'{0}'
";
            StringBuilder sbSql = new StringBuilder();
            foreach (DataGridViewRow dr in gvList.Rows)
            {
                string TableName = dr.Cells["TableName"].Value.ToString();
                string DescName = dr.Cells["DescName"].Value.ToString();
                string DescValue = dr.Cells["DescValue"].Value.ToString();
                string Mark = dr.Cells["Mark"].Value == null ? "" : dr.Cells["Mark"].Value.ToString();
                if (Mark.Equals("1"))
                {
                    if (!string.IsNullOrEmpty(DescName))
                    {
                        sbSql.AppendFormat(StrEdit, TableName, DescValue);
                    }
                    else
                    {
                        sbSql.AppendFormat(StrAdd, TableName, DescValue);
                    }
                }
            }
            txtSQL.Text = sbSql.ToString();
            if (string.IsNullOrEmpty(txtSQL.Text))
            {
                MessageBox.Show("没有表名变更记录");
            }
        }

        private void btnRefrush_Click(object sender, EventArgs e)
        {
            LoadDB();
        }

        private void cmbDB_SelectedIndexChanged(object sender, EventArgs e)
        {
            BindListTable();
        }

        private void btnCopy_Click(object sender, EventArgs e)
        {
            Clipboard.SetDataObject(txtSQL.Text, true);
        }

        private void btnSave_Click(object sender, EventArgs e)
        {
            SaveFileDialog saveFileDialog1 = new SaveFileDialog();
            saveFileDialog1.InitialDirectory = Application.StartupPath;
            if (saveFileDialog1.ShowDialog() == DialogResult.OK)
            {
                //获得文件路径 
                string FilePath = saveFileDialog1.FileName;
                System.IO.File.WriteAllText(FilePath, txtSQL.Text);
                System.Diagnostics.Process.Start(FilePath, "");
            } 

        }

        private void gvList_CellValueChanged(object sender, DataGridViewCellEventArgs e)
        {
            if (e.RowIndex >= 0)
            {
                gvList.Rows[e.RowIndex].Cells["Mark"].Value = "1";
            }
        }

        private void btnExec_Click(object sender, EventArgs e)
        {
            if (!string.IsNullOrEmpty(txtSQL.Text))
            {
                try
                {
                    DbSettings dbs = DbConfig.GetSetting(cmbDB.SelectedItem.ToString());
                    DbObjects.DbObject dbobj = new DbObjects.DbObject();
                    dbobj.DbConnectStr = dbs.ConnectStr;
                    dbobj.ExecuteSql(txtSQL.Text);
                    MessageBox.Show("OK");
                    BindListTable();
                }
                catch(Exception ex)
                {
                    MessageBox.Show(ex.ToString());
                }
            }
            else
            {
                MessageBox.Show("请先生成脚本");
            }
        }
    }
}
