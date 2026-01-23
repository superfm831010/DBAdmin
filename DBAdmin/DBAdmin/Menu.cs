using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;

namespace DBAdmin
{
    public partial class Menu : Form
    {
        private int childFormNumber = 0;

        public Menu()
        {
            InitializeComponent();
            string formTitle = "生成建表脚本";
            OpenForm(new ExcelToDBScript(), formTitle);
        }

        private void ShowNewForm(object sender, EventArgs e)
        {
            Form childForm = new Form();
            childForm.MdiParent = this;
            childForm.Text = "Window " + childFormNumber++;
            childForm.Show();
        }

        private void CloseAll()
        {
            foreach (Form childForm in MdiChildren)
            {
                childForm.Close();
            }
        }
        private void OpenForm(Form childForm, string FormTitle)
        {
            //CloseAll();
            childForm.MdiParent = this;
            childForm.Text = FormTitle;
            childForm.WindowState = FormWindowState.Maximized;
            childForm.Show();
        }
        private bool ActivateForm(string FormTitle)
        {

            foreach (Form cF in MdiChildren)
            {
                if (cF.Text.Equals(FormTitle))
                {
                    cF.Activate();
                    return true;
                }
            }
            return false;
        }
        private void excelToDBScriptToolStripMenuItem_Click(object sender, EventArgs e)
        {
            string formTitle = "生成建表脚本";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new ExcelToDBScript(), formTitle);
            }
        }

        private void DBToFile_Click(object sender, EventArgs e)
        {
            string formTitle = "生成数据字典";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new DBToFile(), formTitle);
            }
        }

        private void dBConnAdminToolStripMenuItem_Click(object sender, EventArgs e)
        {
            string formTitle = "连接串管理";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new DBConnAdmin(), formTitle);
            }
        }

        private void tableDescAdminToolStripMenuItem_Click(object sender, EventArgs e)
        {
            string formTitle = "中文表名维护";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new TableDescAdmin(), formTitle);
            }
        }

        private void 生成数据资产表ToolStripMenuItem_Click(object sender, EventArgs e)
        {
            string formTitle = "生成数据资产表";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new DBToFileForYXK(), formTitle);
            }
        }

        private void 数据资产表生成脚本ToolStripMenuItem_Click(object sender, EventArgs e)
        {
            string formTitle = "数据资产表生成脚本";
            if (!ActivateForm(formTitle))
            {
                OpenForm(new ExcelToDBScriptYXK(), formTitle);
            }
        }

    }
}
