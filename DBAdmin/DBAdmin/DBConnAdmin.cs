using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;

namespace DBAdmin
{
    public partial class DBConnAdmin : Form
    {
        public DBConnAdmin()
        {
            InitializeComponent();
            loadConn();
        }

        private void btnAdd_Click(object sender, EventArgs e)
        {
            LoginForm lf = new LoginForm();

            DialogResult result = lf.ShowDialog(this);
            if (result == DialogResult.OK)
            {
                loadConn();
            }
        }
        private void loadConn()
        {
            dataGridView1.AutoGenerateColumns = false;
            DataSet ds = DbConfig.GetSettingDs();
            DataTable dt = null;
            if (ds != null && ds.Tables.Count > 0)
            {
                dt = ds.Tables[0];
            }
            dataGridView1.DataSource = dt;
            
        }

        private void btnDel_Click(object sender, EventArgs e)
        {
            if (dataGridView1.SelectedRows.Count <1)
            {
                MessageBox.Show("请选择要删除的记录");
                return;
            }
            DataGridViewRow row = dataGridView1.SelectedRows[0];
            string DelInfo = string.Format("您确定要删除[{0}].[{1}]的连接串记录吗?", row.Cells[0].Value, row.Cells[1].Value);
            DialogResult drs = MessageBox.Show(this, DelInfo, "提示", MessageBoxButtons.OKCancel, MessageBoxIcon.Error);
            if (drs == DialogResult.OK)
            {
                DbConfig.DelSetting("SQL2005", row.Cells[0].Value.ToString(), row.Cells[1].Value.ToString());
                DbConfig.DelSetting("ORACLE", row.Cells[0].Value.ToString(), row.Cells[1].Value.ToString());

                MessageBox.Show("删除成功");
                loadConn();
            }
        }

        private void btnAddOracle_Click(object sender, EventArgs e)
        {
            OracleLogin ol = new OracleLogin();
            DialogResult result = ol.ShowDialog(this);
            if (result == DialogResult.OK)
            {
                loadConn();
            }
        }
    }
}
