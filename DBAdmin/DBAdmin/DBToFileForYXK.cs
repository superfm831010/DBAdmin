using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Data;
using System.Drawing;
using System.Text;
using System.Windows.Forms;
using System.Threading;
using DbObjects;

namespace DBAdmin
{
    public partial class DBToFileForYXK : Form
    {
        #region 多线程属性定义
        //声明委托类型,用于返回信息
        delegate void delegeteMessage();
        delegate void delegeteFinish();
        //为委托类型创建新的实例
        private delegeteMessage Message = null;
        private delegeteFinish Finish = null;
        //作业线程
        Thread JobThread = null;
        //监控线程
        Thread MessageThread = null;
        //导出作业操作类
        ThreadDBToFileForYXK ExportJob = new ThreadDBToFileForYXK();
        #endregion


        public DBToFileForYXK()
        {
            InitializeComponent();
            LoadDB();
            //初始化委托线程
            Message = new delegeteMessage(ShowMessage);
            Finish = new delegeteFinish(FinishJob);
        }
        #region 控件加载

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
            this.btnRowNum.Enabled = false;
            this.listTable1.Items.Clear();
            this.listTable2.Items.Clear();
            if (cmbDB.SelectedItem != null)
            {
                //DbSettings dbs = DbConfig.GetSetting(cmbDB.SelectedItem.ToString());
                //DbObjects.DbObject dbobj = new DbObjects.DbObject();
                //dbobj.DbConnectStr = dbs.ConnectStr;

                DbObjects.IDbObject dbobj = DbConfig.GetDbObject(cmbDB.SelectedItem.ToString());
                List<string> tabNames = dbobj.GetTables();
                if (tabNames.Count > 0)
                {
                    foreach (string tabname in tabNames)
                    {
                        listTable1.Items.Add(tabname);
                    }
                    this.btnRowNum.Enabled = true;
                }

            }
            IsHasItem();
        }

        private void cmbDB_SelectedIndexChanged(object sender, EventArgs e)
        {
            BindListTable();
        }
        #endregion

        #region 按钮操作

        private void btn_Addlist_Click(object sender, System.EventArgs e)
        {
            int c = this.listTable1.Items.Count;
            for (int i = 0; i < c; i++)
            {
                this.listTable2.Items.Add(this.listTable1.Items[i]);
            }
            this.listTable1.Items.Clear();

            IsHasItem();
        }

        private void btn_Add_Click(object sender, System.EventArgs e)
        {

            int c = this.listTable1.SelectedItems.Count;
            ListBox.SelectedObjectCollection objs = this.listTable1.SelectedItems;
            for (int i = 0; i < c; i++)
            {
                this.listTable2.Items.Add(listTable1.SelectedItems[i]);

            }
            for (int i = 0; i < c; i++)
            {
                if (this.listTable1.SelectedItems.Count > 0)
                {
                    this.listTable1.Items.Remove(listTable1.SelectedItems[0]);
                }
            }
            IsHasItem();
        }

        private void btn_Del_Click(object sender, System.EventArgs e)
        {
            int c = this.listTable2.SelectedItems.Count;
            ListBox.SelectedObjectCollection objs = this.listTable2.SelectedItems;
            for (int i = 0; i < c; i++)
            {
                this.listTable1.Items.Add(listTable2.SelectedItems[i]);

            }
            for (int i = 0; i < c; i++)
            {
                if (this.listTable2.SelectedItems.Count > 0)
                {
                    this.listTable2.Items.Remove(listTable2.SelectedItems[0]);
                }
            }

            IsHasItem();
        }

        private void btn_Dellist_Click(object sender, System.EventArgs e)
        {
            int c = this.listTable2.Items.Count;
            for (int i = 0; i < c; i++)
            {
                this.listTable1.Items.Add(this.listTable2.Items[i]);
            }
            this.listTable2.Items.Clear();
            IsHasItem();
        }
        #endregion


        #region listbox操作
        private void listTable1_Click(object sender, EventArgs e)
        {
            if (this.listTable1.SelectedItem != null)
            {
                IsHasItem();
            }
        }

        private void listTable1_DoubleClick(object sender, System.EventArgs e)
        {
            if (this.listTable1.SelectedItem != null)
            {
                this.listTable2.Items.Add(listTable1.SelectedItem);
                this.listTable1.Items.Remove(this.listTable1.SelectedItem);
                IsHasItem();
            }
        }

        private void listTable2_DoubleClick(object sender, System.EventArgs e)
        {
            if (this.listTable2.SelectedItem != null)
            {
                this.listTable1.Items.Add(listTable2.SelectedItem);
                this.listTable2.Items.Remove(this.listTable2.SelectedItem);
                IsHasItem();
            }
        }

        /// <summary>
        /// 判断listbox有没有项目
        /// </summary>
        private void IsHasItem()
        {
            if (this.listTable1.Items.Count > 0)
            {
                this.btn_Add.Enabled = true;
                this.btn_Addlist.Enabled = true;
            }
            else
            {
                this.btn_Add.Enabled = false;
                this.btn_Addlist.Enabled = false;
            }
            if (this.listTable2.Items.Count > 0)
            {
                this.btn_Del.Enabled = true;
                this.btn_Dellist.Enabled = true;
                this.btn_Creat.Enabled = true;
                this.btnToDB.Enabled = true;
            }
            else
            {
                this.btn_Del.Enabled = false;
                this.btn_Dellist.Enabled = false;
                this.btn_Creat.Enabled = false;
                this.btnToDB.Enabled = false;
            }
        }
        #endregion

        private void btn_Creat_Click(object sender, EventArgs e)
        {
            groupBox1.Enabled = false;
            groupBox2.Enabled = false;
            //groupBox3.Enabled = false;
            btnToDB.Enabled = false;
            btn_Creat.Enabled = false;

            ExportJob.IsFinish = false;
            //ExportJob.dbs = DbConfig.GetSetting(cmbDB.SelectedItem.ToString());
            ExportJob.dbobj = DbConfig.GetDbObject(cmbDB.SelectedItem.ToString());
            ExportJob.Items = listTable2.Items;

            ExportJob.ExportType = "Excel";
            JobThread = new Thread(new ThreadStart(ExportJob.Run));
            JobThread.Start();
            MessageThread = new Thread(RunState);
            MessageThread.Start();

            groupBox4.Visible = true;

        }
        #region 异步导出过程监控
        //异步导出过程中的消息提示
        protected void ShowMessage()
        {
            lbltime.Text = DateTime.Now.ToString();
            lblMessage.Text = string.Format("共{0}个表,已完成{1}个", ExportJob.Total, ExportJob.Count);
            txtLog.Text = ExportJob.log.ToString();
        }
        //异步过程的监控
        private void RunState()
        {
            while (!ExportJob.IsFinish)
            {
                Thread.Sleep(1000);
                this.Invoke(Message);
            }
            this.Invoke(Finish);
        }
        //异步过程终结事件
        private void FinishJob()
        {
            if (!ExportJob.isErr)
            {
                lbltime.Text = "导出结束  " + DateTime.Now.ToString();
            }
            else
            {
                MessageBox.Show("出错了,信息如下:" + ExportJob.ErrMsg);
            }
            groupBox1.Enabled = true;
            groupBox2.Enabled = true;
            //groupBox3.Enabled = true;
            btnToDB.Enabled = true;
            btn_Creat.Enabled = true;
        }
        #endregion

        private void btnRefrush_Click(object sender, EventArgs e)
        {
            LoadDB();
        }

        private void btnRowNum_Click(object sender, EventArgs e)
        {
            DbObjects.IDbObject dbobj = DbConfig.GetDbObject(cmbDB.SelectedItem.ToString());
            DataTable dt = new DataTable();
            dt.Columns.Add("tableName", typeof(string));
            dt.Columns.Add("num", typeof(int));
            foreach (string tname in listTable1.Items)
            {
                string tabname = getName(tname);
                dt.Rows.Add(tabname, dbobj.getTableRowsCount(tabname));
            }
            dt.DefaultView.Sort = "num desc";
            this.listTable1.Items.Clear();
            foreach (DataRow dr in dt.DefaultView.ToTable().Rows)
            {
                this.listTable1.Items.Add(string.Format("{0}({1})",dr["tableName"],dr["num"]));
            }
        }

        private string getName(string tabname)
        {
            if (!string.IsNullOrEmpty(tabname))
            {
                return tabname.Split('(')[0];
            }
            return tabname;
        }

        private void btnToDB_Click(object sender, EventArgs e)
        {
            groupBox1.Enabled = false;
            groupBox2.Enabled = false;
            //groupBox3.Enabled = false;
            btnToDB.Enabled = false;
            btn_Creat.Enabled = false;

            ExportJob.IsFinish = false;
            //ExportJob.dbs = DbConfig.GetSetting(cmbDB.SelectedItem.ToString());
            ExportJob.dbobj = DbConfig.GetDbObject(cmbDB.SelectedItem.ToString());
            ExportJob.Items = listTable2.Items;

            ExportJob.ExportType = "DB";
            JobThread = new Thread(new ThreadStart(ExportJob.Run));
            JobThread.Start();
            MessageThread = new Thread(RunState);
            MessageThread.Start();

            groupBox4.Visible = true;


        }

    }
}
