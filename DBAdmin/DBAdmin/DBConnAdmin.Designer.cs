namespace DBAdmin
{
    partial class DBConnAdmin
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
            this.btnAddSql = new System.Windows.Forms.Button();
            this.dataGridView1 = new System.Windows.Forms.DataGridView();
            this.Server = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.DbName = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ConnectStr = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.btnDel = new System.Windows.Forms.Button();
            this.btnAddOracle = new System.Windows.Forms.Button();
            ((System.ComponentModel.ISupportInitialize)(this.dataGridView1)).BeginInit();
            this.SuspendLayout();
            // 
            // btnAddSql
            // 
            this.btnAddSql.Location = new System.Drawing.Point(37, 30);
            this.btnAddSql.Name = "btnAddSql";
            this.btnAddSql.Size = new System.Drawing.Size(124, 23);
            this.btnAddSql.TabIndex = 0;
            this.btnAddSql.Text = "添加MSSql连接串";
            this.btnAddSql.UseVisualStyleBackColor = true;
            this.btnAddSql.Click += new System.EventHandler(this.btnAdd_Click);
            // 
            // dataGridView1
            // 
            this.dataGridView1.AllowUserToAddRows = false;
            this.dataGridView1.AllowUserToDeleteRows = false;
            this.dataGridView1.Anchor = ((System.Windows.Forms.AnchorStyles)((((System.Windows.Forms.AnchorStyles.Top | System.Windows.Forms.AnchorStyles.Bottom) 
            | System.Windows.Forms.AnchorStyles.Left) 
            | System.Windows.Forms.AnchorStyles.Right)));
            this.dataGridView1.AutoSizeColumnsMode = System.Windows.Forms.DataGridViewAutoSizeColumnsMode.Fill;
            this.dataGridView1.ColumnHeadersHeightSizeMode = System.Windows.Forms.DataGridViewColumnHeadersHeightSizeMode.AutoSize;
            this.dataGridView1.Columns.AddRange(new System.Windows.Forms.DataGridViewColumn[] {
            this.Server,
            this.DbName,
            this.ConnectStr});
            this.dataGridView1.Location = new System.Drawing.Point(37, 70);
            this.dataGridView1.MultiSelect = false;
            this.dataGridView1.Name = "dataGridView1";
            this.dataGridView1.ReadOnly = true;
            this.dataGridView1.RowTemplate.Height = 23;
            this.dataGridView1.SelectionMode = System.Windows.Forms.DataGridViewSelectionMode.FullRowSelect;
            this.dataGridView1.Size = new System.Drawing.Size(742, 287);
            this.dataGridView1.TabIndex = 1;
            // 
            // Server
            // 
            this.Server.AutoSizeMode = System.Windows.Forms.DataGridViewAutoSizeColumnMode.AllCells;
            this.Server.DataPropertyName = "Server";
            this.Server.HeaderText = "服务器";
            this.Server.Name = "Server";
            this.Server.ReadOnly = true;
            this.Server.Width = 66;
            // 
            // DbName
            // 
            this.DbName.AutoSizeMode = System.Windows.Forms.DataGridViewAutoSizeColumnMode.AllCells;
            this.DbName.DataPropertyName = "DbName";
            this.DbName.HeaderText = "数据库";
            this.DbName.Name = "DbName";
            this.DbName.ReadOnly = true;
            this.DbName.Width = 66;
            // 
            // ConnectStr
            // 
            this.ConnectStr.DataPropertyName = "ConnectStr";
            this.ConnectStr.HeaderText = "连接串";
            this.ConnectStr.Name = "ConnectStr";
            this.ConnectStr.ReadOnly = true;
            // 
            // btnDel
            // 
            this.btnDel.Location = new System.Drawing.Point(338, 30);
            this.btnDel.Name = "btnDel";
            this.btnDel.Size = new System.Drawing.Size(75, 23);
            this.btnDel.TabIndex = 2;
            this.btnDel.Text = "删除";
            this.btnDel.UseVisualStyleBackColor = true;
            this.btnDel.Click += new System.EventHandler(this.btnDel_Click);
            // 
            // btnAddOracle
            // 
            this.btnAddOracle.Location = new System.Drawing.Point(183, 30);
            this.btnAddOracle.Name = "btnAddOracle";
            this.btnAddOracle.Size = new System.Drawing.Size(135, 23);
            this.btnAddOracle.TabIndex = 3;
            this.btnAddOracle.Text = "添加Oracle连接串";
            this.btnAddOracle.UseVisualStyleBackColor = true;
            this.btnAddOracle.Click += new System.EventHandler(this.btnAddOracle_Click);
            // 
            // DBConnAdmin
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 12F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.ClientSize = new System.Drawing.Size(816, 409);
            this.Controls.Add(this.btnAddOracle);
            this.Controls.Add(this.btnDel);
            this.Controls.Add(this.dataGridView1);
            this.Controls.Add(this.btnAddSql);
            this.Name = "DBConnAdmin";
            this.Text = "DBConnAdmin";
            ((System.ComponentModel.ISupportInitialize)(this.dataGridView1)).EndInit();
            this.ResumeLayout(false);

        }

        #endregion

        private System.Windows.Forms.Button btnAddSql;
        private System.Windows.Forms.DataGridView dataGridView1;
        private System.Windows.Forms.Button btnDel;
        private System.Windows.Forms.DataGridViewTextBoxColumn Server;
        private System.Windows.Forms.DataGridViewTextBoxColumn DbName;
        private System.Windows.Forms.DataGridViewTextBoxColumn ConnectStr;
        private System.Windows.Forms.Button btnAddOracle;
    }
}