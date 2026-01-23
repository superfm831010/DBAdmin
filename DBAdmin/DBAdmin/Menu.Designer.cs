namespace DBAdmin
{
    partial class Menu
    {
        /// <summary>
        /// Required designer variable.
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// Clean up any resources being used.
        /// </summary>
        /// <param name="disposing">true if managed resources should be disposed; otherwise, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        /// <summary>
        /// Required method for Designer support - do not modify
        /// the contents of this method with the code editor.
        /// </summary>
        private void InitializeComponent()
        {
            this.components = new System.ComponentModel.Container();
            this.menuStrip = new System.Windows.Forms.MenuStrip();
            this.excelToDBScriptToolStripMenuItem = new System.Windows.Forms.ToolStripMenuItem();
            this.DBToFile = new System.Windows.Forms.ToolStripMenuItem();
            this.tableDescAdminToolStripMenuItem = new System.Windows.Forms.ToolStripMenuItem();
            this.dBConnAdminToolStripMenuItem = new System.Windows.Forms.ToolStripMenuItem();
            this.生成数据资产表ToolStripMenuItem = new System.Windows.Forms.ToolStripMenuItem();
            this.statusStrip = new System.Windows.Forms.StatusStrip();
            this.toolStripStatusLabel = new System.Windows.Forms.ToolStripStatusLabel();
            this.toolTip = new System.Windows.Forms.ToolTip(this.components);
            this.数据资产表生成脚本ToolStripMenuItem = new System.Windows.Forms.ToolStripMenuItem();
            this.menuStrip.SuspendLayout();
            this.statusStrip.SuspendLayout();
            this.SuspendLayout();
            // 
            // menuStrip
            // 
            this.menuStrip.Items.AddRange(new System.Windows.Forms.ToolStripItem[] {
            this.excelToDBScriptToolStripMenuItem,
            this.DBToFile,
            this.tableDescAdminToolStripMenuItem,
            this.dBConnAdminToolStripMenuItem,
            this.生成数据资产表ToolStripMenuItem,
            this.数据资产表生成脚本ToolStripMenuItem});
            this.menuStrip.Location = new System.Drawing.Point(0, 0);
            this.menuStrip.Name = "menuStrip";
            this.menuStrip.Size = new System.Drawing.Size(944, 24);
            this.menuStrip.TabIndex = 0;
            this.menuStrip.Text = "MenuStrip";
            // 
            // excelToDBScriptToolStripMenuItem
            // 
            this.excelToDBScriptToolStripMenuItem.Name = "excelToDBScriptToolStripMenuItem";
            this.excelToDBScriptToolStripMenuItem.Size = new System.Drawing.Size(89, 20);
            this.excelToDBScriptToolStripMenuItem.Text = "生成建表脚本";
            this.excelToDBScriptToolStripMenuItem.Click += new System.EventHandler(this.excelToDBScriptToolStripMenuItem_Click);
            // 
            // DBToFile
            // 
            this.DBToFile.Name = "DBToFile";
            this.DBToFile.Size = new System.Drawing.Size(89, 20);
            this.DBToFile.Text = "生成数据字典";
            this.DBToFile.Click += new System.EventHandler(this.DBToFile_Click);
            // 
            // tableDescAdminToolStripMenuItem
            // 
            this.tableDescAdminToolStripMenuItem.Name = "tableDescAdminToolStripMenuItem";
            this.tableDescAdminToolStripMenuItem.Size = new System.Drawing.Size(89, 20);
            this.tableDescAdminToolStripMenuItem.Text = "中文表名维护";
            this.tableDescAdminToolStripMenuItem.Visible = false;
            this.tableDescAdminToolStripMenuItem.Click += new System.EventHandler(this.tableDescAdminToolStripMenuItem_Click);
            // 
            // dBConnAdminToolStripMenuItem
            // 
            this.dBConnAdminToolStripMenuItem.Name = "dBConnAdminToolStripMenuItem";
            this.dBConnAdminToolStripMenuItem.Size = new System.Drawing.Size(77, 20);
            this.dBConnAdminToolStripMenuItem.Text = "连接串管理";
            this.dBConnAdminToolStripMenuItem.Click += new System.EventHandler(this.dBConnAdminToolStripMenuItem_Click);
            // 
            // 生成数据资产表ToolStripMenuItem
            // 
            this.生成数据资产表ToolStripMenuItem.Name = "生成数据资产表ToolStripMenuItem";
            this.生成数据资产表ToolStripMenuItem.Size = new System.Drawing.Size(101, 20);
            this.生成数据资产表ToolStripMenuItem.Text = "生成数据资产表";
            this.生成数据资产表ToolStripMenuItem.Click += new System.EventHandler(this.生成数据资产表ToolStripMenuItem_Click);
            // 
            // statusStrip
            // 
            this.statusStrip.Items.AddRange(new System.Windows.Forms.ToolStripItem[] {
            this.toolStripStatusLabel});
            this.statusStrip.Location = new System.Drawing.Point(0, 540);
            this.statusStrip.Name = "statusStrip";
            this.statusStrip.Size = new System.Drawing.Size(944, 22);
            this.statusStrip.TabIndex = 2;
            this.statusStrip.Text = "StatusStrip";
            // 
            // toolStripStatusLabel
            // 
            this.toolStripStatusLabel.Name = "toolStripStatusLabel";
            this.toolStripStatusLabel.Size = new System.Drawing.Size(41, 17);
            this.toolStripStatusLabel.Text = "Status";
            // 
            // 数据资产表生成脚本ToolStripMenuItem
            // 
            this.数据资产表生成脚本ToolStripMenuItem.Name = "数据资产表生成脚本ToolStripMenuItem";
            this.数据资产表生成脚本ToolStripMenuItem.Size = new System.Drawing.Size(125, 20);
            this.数据资产表生成脚本ToolStripMenuItem.Text = "数据资产表生成脚本";
            this.数据资产表生成脚本ToolStripMenuItem.Click += new System.EventHandler(this.数据资产表生成脚本ToolStripMenuItem_Click);
            // 
            // Menu
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 12F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(944, 562);
            this.Controls.Add(this.statusStrip);
            this.Controls.Add(this.menuStrip);
            this.IsMdiContainer = true;
            this.MainMenuStrip = this.menuStrip;
            this.Name = "Menu";
            this.Text = "愉快永恒";
            this.menuStrip.ResumeLayout(false);
            this.menuStrip.PerformLayout();
            this.statusStrip.ResumeLayout(false);
            this.statusStrip.PerformLayout();
            this.ResumeLayout(false);
            this.PerformLayout();

        }
        #endregion


        private System.Windows.Forms.MenuStrip menuStrip;
        private System.Windows.Forms.StatusStrip statusStrip;
        private System.Windows.Forms.ToolStripStatusLabel toolStripStatusLabel;
        private System.Windows.Forms.ToolTip toolTip;
        private System.Windows.Forms.ToolStripMenuItem excelToDBScriptToolStripMenuItem;
        private System.Windows.Forms.ToolStripMenuItem DBToFile;
        private System.Windows.Forms.ToolStripMenuItem dBConnAdminToolStripMenuItem;
        private System.Windows.Forms.ToolStripMenuItem tableDescAdminToolStripMenuItem;
        private System.Windows.Forms.ToolStripMenuItem 生成数据资产表ToolStripMenuItem;
        private System.Windows.Forms.ToolStripMenuItem 数据资产表生成脚本ToolStripMenuItem;
    }
}



