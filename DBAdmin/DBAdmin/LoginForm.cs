using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Data.SqlClient;
using System.Drawing;
using System.Text;
using System.Windows.Forms;

namespace DBAdmin
{
    public partial class LoginForm : Form
    {
        DbSettings dbobj = new DbSettings();
        public string constr;
        public string dbname = "master";

        public LoginForm()
        {
            InitializeComponent();
            comboBox_Verified.SelectedIndex = 0;

        }

        #region 公共方法

        //得到选择的版本
        public string GetSelVerified()
        {
            if (comboBox_Verified.SelectedItem.ToString() == "Windows 身份认证")
            {
                return "Windows";
            }
            else
            {
                return "SQL";
            }

        }

        #endregion
        #region 选择身份类型
        private void comboBox_Verified_SelectedIndexChanged(object sender, EventArgs e)
        {
            if (GetSelVerified() == "Windows")
            {
                this.label2.Enabled = false;
                this.label3.Enabled = false;
                this.txtUser.Enabled = false;
                this.txtPass.Enabled = false;
            }
            else
            {
                this.label2.Enabled = true;
                this.label3.Enabled = true;
                this.txtUser.Enabled = true;
                this.txtPass.Enabled = true;
            }
        }
        #endregion


        #region 验证登录信息

        private void btn_Ok_Click(object sender, System.EventArgs e)
        {
            try
            {
                string server = this.comboBoxServer.Text.Trim();
                string user = this.txtUser.Text.Trim();
                string pass = this.txtPass.Text.Trim();
                if ((user == "") || (server == ""))
                {
                    MessageBox.Show(this, "服务器或用户名不能为空！", "错误", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }

                //if (this.cmbDBlist.SelectedIndex > 0)
                //{
                //    dbname = cmbDBlist.Text;
                //}
                //else
                //{
                //    dbname = "master";
                //}
                dbname = cmbDBlist.Text;
                if (dbname == "")
                {
                    MessageBox.Show(this, "请测试链接并选择数据库！", "错误", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }

                if (GetSelVerified() == "Windows")
                {
                    constr = "Integrated Security=SSPI;Data Source=" + server + ";Initial Catalog=" + dbname;
                }
                else
                {
                    if (pass == "")
                    {
                        constr = "user id=" + user + ";initial catalog=" + dbname + ";data source=" + server;
                    }
                    else
                    {
                        constr = "user id=" + user + ";password=" + pass + ";initial catalog=" + dbname + ";data source=" + server;
                    }
                }

                //测试连接
                SqlConnection myCn = new SqlConnection(constr);
                try
                {
                    this.Text = "正在连接服务器，请稍候...";
                    myCn.Open();
                }
                catch (System.Exception ex)
                {
                    this.Text = "连接服务器失败！";
                    MessageBox.Show(this, "连接服务器失败！请检查服务器地址或用户名密码是否正确！", "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }
                finally
                {
                    myCn.Close();
                }

                this.Text = "连接服务器成功！";

                if (dbobj == null)
                {
                    dbobj = new DbSettings();
                }

                //string strtype="SQL2000";
                //if (this.comboBoxServerVer.Text == "SQL Server2005")
                //{
                //    strtype="SQL2005";
                //}

                //将当前配置写入配置文件
                dbobj.DbType = "SQL2005";
                dbobj.Server = server;
                dbobj.ConnectStr = constr;
                dbobj.DbName = dbname;
                dbobj.ConnectSimple = chk_Simple.Checked;
                bool succ = DbConfig.AddSettings(dbobj);
                if (!succ)
                {
                    MessageBox.Show(this, "该服务器已经存在！请更换服务器地址或检查输入是否正确！", "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                this.DialogResult = DialogResult.OK;
                this.Close();

            }
            catch (System.Exception ex)
            {
                MessageBox.Show(this, ex.Message, "错误", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        #endregion


        #region 测试连接
        private void btn_ConTest_Click(object sender, System.EventArgs e)
        {
            try
            {
                string server = this.comboBoxServer.Text.Trim();
                string user = this.txtUser.Text.Trim();
                string pass = this.txtPass.Text.Trim();
                if ((user == "") || (server == ""))
                {
                    MessageBox.Show(this, "服务器或用户名不能为空！", "错误", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }
                if (GetSelVerified() == "Windows")
                {
                    constr = "Integrated Security=SSPI;Data Source=" + server + ";Initial Catalog=master";
                }
                else
                {
                    if (pass == "")
                    {
                        constr = "user id=" + user + ";initial catalog=master;data source=" + server;
                    }
                    else
                    {
                        constr = "user id=" + user + ";password=" + pass + ";initial catalog=master;data source=" + server;
                    }
                }

                try
                {
                    this.Text = "正在连接服务器，请稍候...";

                    DbObjects.DbObject dbobj = new DbObjects.DbObject();

                    dbobj.DbConnectStr = constr;
                    List<string> dblist = dbobj.GetDBList();

                    this.cmbDBlist.Enabled = true;
                    this.cmbDBlist.Items.Clear();
                    if (dblist != null)
                    {
                        if (dblist.Count > 0)
                        {
                            foreach (string dbname in dblist)
                            {
                                this.cmbDBlist.Items.Add(dbname);
                            }
                        }
                    }
                    this.cmbDBlist.SelectedIndex = 0;
                    this.Text = "连接服务器成功！";

                }
                catch (System.Exception ex)
                {
                    this.Text = "连接服务器或获取数据信息失败！";
                    string strinfo = "连接服务器或获取数据信息失败！\r\n";
                    strinfo += "请检查服务器地址或用户名密码是否正确！\r\n";
                    strinfo += "如果连接失败，服务器名可以用 “(local)”或是“.” 或者“机器名” 试一下！\r\n";
                    MessageBox.Show(this, strinfo, "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);

                    return;
                }

            }
            catch (System.Exception ex)
            {
                MessageBox.Show(this, ex.Message, "错误", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }

        }
        #endregion

        private void btn_Cancel_Click(object sender, System.EventArgs e)
        {
            this.Close();
        }

    }
}
