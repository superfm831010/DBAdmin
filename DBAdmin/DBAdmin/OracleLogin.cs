using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;
using System.Data.OracleClient;

namespace DBAdmin
{
    public partial class OracleLogin : Form
    {
        DbSettings dbobj = new DbSettings();

        public OracleLogin()
        {
            InitializeComponent();
        }

        private void btnQuit_Click(object sender, EventArgs e)
        {
            this.Close();
        }

        private void btnOk_Click(object sender, EventArgs e)
        {
            string server = this.txtIP.Text.Trim();
            string user = this.txtUser.Text.Trim();

            if (!TestConn())
            {
                return;
            }
            string strOrcl = getConnStr();

            //将当前配置写入配置文件
            dbobj.DbType = "ORACLE";
            dbobj.Server = server;
            dbobj.ConnectStr = strOrcl;
            dbobj.DbName = user;
            dbobj.ConnectSimple = false;
            bool succ = DbConfig.AddSettings(dbobj);
            if (!succ)
            {
                MessageBox.Show(this, "该服务器已经存在！请更换服务器地址或检查输入是否正确！", "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }

            this.DialogResult = DialogResult.OK;
            this.Close();
        }

        #region [测试链接]
        
        /// <summary>
        /// 测试链接
        /// </summary>
        /// <param name="server"></param>
        /// <param name="user"></param>
        /// <param name="pass"></param>
        /// <returns></returns>
        private bool TestConn()
        {
            if ((txtIP.Text == "") || (txtUser.Text == ""))
            {
                MessageBox.Show(this, "IP和用户名不能为空！", "错误", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return false;
            }
            string strOrcl = getConnStr();
            //MessageBox.Show(this, strOrcl, "提示");
            OracleConnection cn = new OracleConnection(strOrcl);
            try
            {
                cn.Open();
            }
            catch (System.Exception ex)
            {
                this.Text = "连接服务器失败！";
                MessageBox.Show(this, "连接服务器失败！请检查服务器地址或用户名密码是否正确！详细信息: " + ex.ToString(), "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return false;
            }
            finally
            {
                cn.Close();
            }
            this.Text = "连接成功!";
            MessageBox.Show(this, "连接成功!", "提示", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return true;
        }
        #endregion

        private void btnTest_Click(object sender, EventArgs e)
        {
            TestConn();
        }

        private string getConnStr()
        {
            string ip = txtIP.Text;
            string sType = rbSID.Checked ? "SID" : "SERVICE_NAME";
            string sName = txtServer.Text;
            string connStr = txtConnStr.Text;
            string port = txtPort.Text;
            string user = this.txtUser.Text.Trim();
            string pass = this.txtPass.Text.Trim();
            connStr = connStr.Replace("{IP}", ip);
            connStr = connStr.Replace("{SERVER_TYPE}", sType);
            connStr = connStr.Replace("{SERVER_NAME}", sName);
            connStr = connStr.Replace("{PORT}", port);
            connStr = connStr.Replace("{UID}", user);
            connStr = connStr.Replace("{PWD}", pass);
            return connStr;
        }
    }
}
