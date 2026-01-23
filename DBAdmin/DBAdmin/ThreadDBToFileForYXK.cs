using System;
using System.Collections.Generic;
using System.Text;
using Word = Microsoft.Office.Interop.Word;
using System.Reflection;
using System.IO;
using System.Windows.Forms;
using DbObjects;

namespace DBAdmin
{
    public class ThreadDBToFileForYXK
    {
        #region 计算属性
        public bool IsFinish = false;
        //public DbSettings dbs = new DbSettings();
        public IDbObject dbobj;
        public string ExportType = "Word";
        public System.Windows.Forms.ListBox.ObjectCollection Items;
        #endregion
        #region 监控属性
        public int Total = 0;
        public int Count = 0;
        public StringBuilder log = new StringBuilder();
        public bool isErr = false;
        public string ErrMsg = "";
        #endregion
        public void Run()
        {
            Total = Items.Count;
            Count = 0;
            log = new StringBuilder();
            isErr = false;
            ErrMsg = "";
            try
            {
                switch (ExportType)
                {
                    case "Word":
                        ToWord();
                        break;
                    case "Excel":
                        ToExcel();
                        break;
                    case "DB":
                        ToDB();
                        break;
                    default:
                        //ToHtml();
                        break;
                }
            }
            catch (Exception ex)
            {
                isErr = true;
                ErrMsg = ex.ToString();
            }
            IsFinish = true;
        }
        private void ToWord()
        {
            //DbObject dbobj = new DbObject();
            //dbobj.DbConnectStr = dbs.ConnectStr;
            string strtitle = "数据库名：" + dbobj.DbName;

            #region 产生文档，写入标题

            object oMissing = System.Reflection.Missing.Value;
            object oEndOfDoc = "\\endofdoc"; /* \endofdoc is a predefined bookmark */

            //创建文档
            Word._Application oWord = new Word.Application();
            Word._Document oDoc;
            oWord.Visible = false;
            oDoc = oWord.Documents.Add(ref oMissing, ref oMissing, ref oMissing, ref oMissing);

            //设置页眉
            oWord.ActiveWindow.View.Type = Microsoft.Office.Interop.Word.WdViewType.wdOutlineView;
            oWord.ActiveWindow.View.SeekView = Microsoft.Office.Interop.Word.WdSeekView.wdSeekPrimaryHeader;
            oWord.ActiveWindow.ActivePane.Selection.InsertAfter("愉快永恒自动生成器");
            oWord.Selection.ParagraphFormat.Alignment = Microsoft.Office.Interop.Word.WdParagraphAlignment.wdAlignParagraphRight;//设置右对齐
            oWord.ActiveWindow.View.SeekView = Microsoft.Office.Interop.Word.WdSeekView.wdSeekMainDocument;//跳出页眉设置

            //库名
            Word.Paragraph oPara1;
            oPara1 = oDoc.Content.Paragraphs.Add(ref oMissing);
            oPara1.Range.Text = strtitle;
            oPara1.Range.Font.Bold = 1;
            oPara1.Range.Font.Name = "宋体";
            oPara1.Range.Font.Size = 12;
            oPara1.Range.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;
            oPara1.Format.SpaceAfter = 5;    //24 pt spacing after paragraph.
            oPara1.Range.InsertParagraphAfter();

            #endregion

            #region 循环每个表

            for (int i = 0; i < Total; i++)
            {
                string tablename = getName(Items[i].ToString());
                WriteLog(string.Format("开始导出表:{0}", tablename));
                //this.listTable2.SelectedIndex = i;
                string tabletitle = "表名：" + tablename;

                #region 循环每一个列，产生一行数据

                List<ColumnInfo> collist = dbobj.GetColumnInfoList(tablename);
                int rc = collist.Count;
                if ((collist != null) && (collist.Count > 0))
                {
                    //表名
                    Word.Paragraph oPara2;
                    object oRng = oDoc.Bookmarks.get_Item(ref oEndOfDoc).Range;
                    oPara2 = oDoc.Content.Paragraphs.Add(ref oRng);
                    oPara2.Range.Text = tablename + "(" + dbobj.GetTableName(tablename) + ")";
                    oPara2.Range.Font.Bold = 1;
                    oPara2.Range.Font.Name = "宋体";
                    oPara2.Range.Font.Size = 10;
                    oPara2.Range.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;
                    oPara2.Format.SpaceBefore = 15;
                    oPara2.Format.SpaceAfter = 1;
                    oPara2.Range.InsertParagraphAfter();

                    //描述信息
                    Word.Paragraph oPara3;
                    oRng = oDoc.Bookmarks.get_Item(ref oEndOfDoc).Range;
                    oPara3 = oDoc.Content.Paragraphs.Add(ref oRng);
                    oPara3.Range.Text = "";
                    oPara3.Range.Font.Bold = 0;
                    oPara3.Range.Font.Name = "宋体";
                    oPara3.Range.Font.Size = 9;
                    oPara3.Range.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;
                    oPara3.Format.SpaceBefore = 1;
                    oPara3.Format.SpaceAfter = 1;
                    oPara3.Range.InsertParagraphAfter();

                    //插入表格          
                    Word.Table oTable;
                    Word.Range wrdRng = oDoc.Bookmarks.get_Item(ref oEndOfDoc).Range;
                    oTable = oDoc.Tables.Add(wrdRng, rc + 1, 8, ref oMissing, ref oMissing);
                    oTable.Range.Font.Name = "宋体";
                    oTable.Range.Font.Size = 9;
                    oTable.Borders.Enable = 1;
                    oTable.Rows.Height = 10;
                    oTable.AllowAutoFit = true;
                    //wrdRng.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;
                    //oTable.Borders.OutsideLineStyle = Word.WdLineStyle.wdLineStyleThickThinLargeGap;
                    //oTable.Borders.InsideLineStyle = Word.WdLineStyle.wdLineStyleSingle;
                    //oTable.Range.ParagraphFormat.SpaceAfter = 2;//表格里面的内容段落后空格

                    //填充表格内容
                    oTable.Cell(1, 1).Range.Text = "序号"; //在表格的第一行第一列填入内容。                
                    oTable.Cell(1, 2).Range.Text = "列名";
                    oTable.Cell(1, 3).Range.Text = "说明";
                    oTable.Cell(1, 4).Range.Text = "数据类型";
                    oTable.Cell(1, 5).Range.Text = "主键";
                    oTable.Cell(1, 6).Range.Text = "允许空";
                    oTable.Cell(1, 7).Range.Text = "默认值";
                    oTable.Cell(1, 8).Range.Text = "标识";
                    //oTable.Cell(1, 4).Range.Text = "长度";
                    //oTable.Cell(1, 5).Range.Text = "小数位";

                    oTable.Columns[1].Width = 33;
                    oTable.Columns[2].Width=80;
                    oTable.Columns[3].Width = 100;
                    oTable.Columns[4].Width = 50;
                    oTable.Columns[5].Width = 40;
                    oTable.Columns[6].Width = 40;
                    oTable.Columns[7].Width = 40;
                    oTable.Columns[8].Width = 40;
                    //tbl.Columns[9].Width=80;

                    int r;
                    for (r = 0; r < rc; r++)
                    {
                        ColumnInfo col = (ColumnInfo)collist[r];
                        string order = col.Colorder;
                        string colum = col.ColumnName;
                        string typename = col.TypeName;
                        string length = col.Length;
                        string Preci = col.Preci;
                        string scale = col.Scale;
                        string IsIdentity = col.IsIdentity.ToString().ToLower() == "true" ? "Y" : "";
                        string PK = col.IsPK.ToString().ToLower() == "true" ? "Y" : "";
                        string isnull = col.cisNull.ToString().ToLower() == "true" ? "" : "N";
                        string defaultstr = col.DefaultVal.ToString();
                        string description = col.DeText.ToString();
                        string columntype = getTypeDesc(typename, length, Preci, scale);
                        if (length.Trim() == "-1")
                        {
                            length = "MAX";
                        }

                        oTable.Cell(r + 2, 1).Range.Text = order;
                        oTable.Cell(r + 2, 2).Range.Text = colum;
                        oTable.Cell(r + 2, 3).Range.Text = description;
                        oTable.Cell(r + 2, 4).Range.Text = columntype;
                        oTable.Cell(r + 2, 5).Range.Text = PK;
                        oTable.Cell(r + 2, 6).Range.Text = isnull;
                        oTable.Cell(r + 2, 7).Range.Text = defaultstr;
                        oTable.Cell(r + 2, 8).Range.Text = IsIdentity;
                        //oTable.Cell(r + 2, 4).Range.Text = length;
                        //oTable.Cell(r + 2, 5).Range.Text = scale;
                    }
                    oTable.Rows[1].Range.Font.Bold = 1;
                    oTable.Rows[1].Range.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;
                    //oTable.Rows[1].Range.Font.Italic = 1;
                    //oTable.Columns[1].Width = oWord.InchesToPoints(2); //Change width of columns 1 & 2
                    //oTable.Columns[2].Width = oWord.InchesToPoints(3);
                    oTable.Rows.First.Shading.Texture = Word.WdTextureIndex.wdTexture25Percent;//设置阴影
                    //oTable.Rows.First.Range.Font.Bold = 1;
                    //oTable.Rows.First.Range.ParagraphFormat.Alignment = Word.WdParagraphAlignment.wdAlignParagraphCenter;

                }
                #endregion


                Count++;
            }

            ////在后面插入文本
            //wrdRng = oDoc.Bookmarks.get_Item(ref oEndOfDoc).Range;
            //wrdRng.InsertParagraphAfter();
            //wrdRng.InsertAfter("本文结束");

            #endregion

            oWord.Visible = true;
            oDoc.Activate();


        }
        private void ToExcel2()
        {
            //DbObject dbobj = new DbObject();
            //dbobj.DbConnectStr = dbs.ConnectStr;
            string strtitle = "数据库名：" + dbobj.DbName;
            int tblCount = Items.Count;

            #region 产生文档，写入标题

            object oMissing = System.Reflection.Missing.Value;
            object oEndOfDoc = "\\endofdoc"; /* \endofdoc is a predefined bookmark */

            //创建文档
            System.Reflection.Missing miss = System.Reflection.Missing.Value;
            Excel.Application xlApp = new Excel.Application();
            Excel.Workbooks workbooks = xlApp.Workbooks;
            //Excel.Workbook workbook = workbooks.Add(miss);
            //while (workbook.Worksheets.Count < 2)
            //{
            //    workbook.Worksheets.Add(miss);
            //}

            Excel.Workbook workbook = workbooks.Add(System.AppDomain.CurrentDomain.BaseDirectory + "黄埔海关数据资产表.xls");//根据现有excel模板产生新的Workbook

            Excel.Worksheet sheetList = (Excel.Worksheet)workbook.Worksheets[1];
            Excel.Worksheet sheetData = (Excel.Worksheet)workbook.Worksheets[2];

            int rowList = 4;
            int rowData = 4;
            #endregion

            #region 设置列宽

            //((Excel.Range)sheetList.Columns["A:A", miss]).ColumnWidth = 25;
            //((Excel.Range)sheetList.Columns["B:B", miss]).ColumnWidth = 30;
            //((Excel.Range)sheetData.Columns["A:A", miss]).ColumnWidth = 7.13;
            //((Excel.Range)sheetData.Columns["B:B", miss]).ColumnWidth = 25;
            //((Excel.Range)sheetData.Columns["C:C", miss]).ColumnWidth = 30;
            //((Excel.Range)sheetData.Columns["D:D", miss]).ColumnWidth = 15;
            //((Excel.Range)sheetData.Columns["E:H", miss]).ColumnWidth = 8;
            #endregion


            #region 写表头
            //sheetData.Cells[rowData, colData] = "序号"; //在表格的第一行第一列填入内容。                
            //sheetData.Cells[rowData, colData + 1] = "字段名称";
            //sheetData.Cells[rowData, colData + 2] = "字段含义";
            //sheetData.Cells[rowData, colData + 3] = "数据类型";
            //sheetData.Cells[rowData, colData + 4] = "是否主键";
            //sheetData.Cells[rowData, colData + 5] = "允许为空";
            //sheetData.Cells[rowData, colData + 6] = "缺省值";
            //sheetData.Cells[rowData, colData + 7] = "是否标识";
            ////sheetData.Cells[rowData, colData + 3] = "长度";
            ////sheetData.Cells[rowData, colData + 4] = "小数位";

            //Excel.Range rangeHead = sheetData.get_Range(sheetData.Cells[rowData, colData], sheetData.Cells[rowData, colData + 7]);
            //rangeHead.Cells.Interior.Color = System.Drawing.Color.FromArgb(192, 192, 192).ToArgb();
            //rowData++;
            #endregion


            #region 循环每个表

            for (int i = 0; i < tblCount; i++)
            {
                string tablename = getName(this.Items[i].ToString());
                WriteLog(string.Format("开始导出表:{0}", tablename));
                string tabletitle = "表名：" + tablename;
                //string rowsCount = dbobj.getTableRowsCount(tablename);
                //string spaceCount = dbobj.getTableSpace(tablename);
                //表名
                //sheetList.Cells[rowList, 1] = tablename;
                sheetList.Cells[rowList, 3] = dbobj.DbName;
                sheetList.Cells[rowList, 6] = string.Format("=HYPERLINK(\"#'{2}'!A{0}\",\"{1}\")", rowData, tablename, sheetData.Name);
                sheetList.Cells[rowList, 7] = dbobj.GetTableName(tablename);
                //sheetList.Cells[rowList, 24] = spaceCount;
                //sheetList.Cells[rowList, 26] = rowsCount;
                rowList++;
              
                #region 循环每一个列，产生一行数据

                List<ColumnInfo> collist = dbobj.GetColumnInfoList(tablename);
                int rc = collist.Count;



                if ((collist != null) && (collist.Count > 0))
                {
                    //插入表格  

                    int r;
                    for (r = 0; r < rc; r++)
                    {
                        ColumnInfo col = (ColumnInfo)collist[r];
                        string order = col.Colorder;
                        string colum = col.ColumnName;
                        columnType type = getType(col);
                        //string typename = col.TypeName;
                        //string length = col.Length;
                        //string Preci = col.Preci;
                        //string scale = col.Scale;
                        //string IsIdentity = col.IsIdentity.ToString().ToLower() == "true" ? "Y" : "";
                        //string PK = col.IsPK.ToString().ToLower() == "true" ? "Y" : "";
                        //string isnull = col.cisNull.ToString().ToLower() == "true" ? "" : "N";
                        //string defaultstr = col.DefaultVal.ToString();
                        //string description = col.DeText.ToString();
                        //string columnType = getTypeDesc(typename, length, Preci, scale);

                        //if (length.Trim() == "-1")
                        //{
                        //    length = "MAX";
                        //}

                        sheetData.Cells[rowData, 1] = tablename;
                        sheetData.Cells[rowData, 2] = dbobj.GetTableName(tablename);
                        //sheetData.Cells[rowData, colData] = order;
                        sheetData.Cells[rowData, 3] = colum;
                        sheetData.Cells[rowData, 4] = col.DeText;

                        sheetData.Cells[rowData, 6] = type.TypeName;
                        sheetData.Cells[rowData, 7] = type.Length;
                        sheetData.Cells[rowData, 8] = type.Scale;
                        //sheetData.Cells[rowData, colData + 3] = length;
                        //sheetData.Cells[rowData, colData + 4] = scale;
                        rowData++;
                    }
                    //rowData++;

                }
                #endregion

                Count++;

            }
            //Excel.Range rangeLine = sheetData.get_Range(sheetData.Cells[1, colData], sheetData.Cells[rowData - 2, colData + 7]);
            //rangeLine.Borders.LineStyle = 1;

            #endregion

            //[1]
            //oWord.Visible = true;
            //oDoc.Activate();

            xlApp.Visible = true;
            workbook.Activate();

        }


        private string getName(string tabname)
        {
            if (!string.IsNullOrEmpty(tabname))
            {
                return tabname.Split('(')[0];
            }
            return tabname;
        }
        private void ToExcel()
        {
            //DbObject dbobj = new DbObject();
            //dbobj.DbConnectStr = dbs.ConnectStr;
            string strtitle = "数据库名：" + dbobj.DbName;
            int tblCount = Items.Count;

            #region 产生文档，写入标题

            object oMissing = System.Reflection.Missing.Value;
            object oEndOfDoc = "\\endofdoc"; /* \endofdoc is a predefined bookmark */

            //创建文档
            System.Reflection.Missing miss = System.Reflection.Missing.Value;
            Excel.Application xlApp = new Excel.Application();
            Excel.Workbooks workbooks = xlApp.Workbooks;
            //Excel.Workbook workbook = workbooks.Add(miss);
            //while (workbook.Worksheets.Count < 2)
            //{
            //    workbook.Worksheets.Add(miss);
            //}

            Excel.Workbook workbook = workbooks.Add(System.AppDomain.CurrentDomain.BaseDirectory + "关级海关数据情况表.xlsx");//根据现有excel模板产生新的Workbook

            //Excel.Worksheet sheetList = (Excel.Worksheet)workbook.Worksheets[1];
            Excel.Worksheet sheetData = (Excel.Worksheet)workbook.Worksheets[1];

            int rowData = 2;
            #endregion

            #region 设置列宽

            #endregion



            #region 循环每个表
            int num = 0;
            for (int i = 0; i < tblCount; i++)
            {
                string tablename = getName(this.Items[i].ToString());
                WriteLog(string.Format("开始导出表:{0}", tablename));
                string tabletitle = "表名：" + tablename;
              
                #region 循环每一个列，产生一行数据

                List<ColumnInfo> collist = dbobj.GetColumnInfoList(tablename);
                int rc = collist.Count;

                string tableCnName = dbobj.GetTableName(tablename);
                int rowsCount = dbobj.getTableRowsCount(tablename);
                decimal tableSize = dbobj.getTableSize(tablename);

                if ((collist != null) && (collist.Count > 0))
                {
                    //插入表格  

                    int r;
                    for (r = 0; r < rc; r++)
                    {
                        ColumnInfo col = (ColumnInfo)collist[r];
                        string order = col.Colorder;
                        string colum = col.ColumnName;
                        columnType type = getType(col);
                        //string typename = col.TypeName;
                        //string length = col.Length;
                        //string Preci = col.Preci;
                        //string scale = col.Scale;
                        //string IsIdentity = col.IsIdentity.ToString().ToLower() == "true" ? "Y" : "";
                        //string PK = col.IsPK.ToString().ToLower() == "true" ? "Y" : "";
                        //string isnull = col.cisNull.ToString().ToLower() == "true" ? "" : "N";
                        //string defaultstr = col.DefaultVal.ToString();
                        //string description = col.DeText.ToString();
                        //string columnType = getTypeDesc(typename, length, Preci, scale);

                        //if (length.Trim() == "-1")
                        //{
                        //    length = "MAX";
                        //}
                        num++;
                        sheetData.Cells[rowData, 1] = num;
                        sheetData.Cells[rowData, 6] = dbobj.DbName;
                        sheetData.Cells[rowData, 12] = tablename;
                        sheetData.Cells[rowData, 13] = tableCnName;
                        //sheetData.Cells[rowData, colData] = order;
                        sheetData.Cells[rowData, 15] = colum;
                        sheetData.Cells[rowData, 16] = col.DeText.Replace("\r\n", " ").Replace("\n\r", " ");

                        sheetData.Cells[rowData, 18] = (tableSize / 1024 / 1024).ToString("0.########GB");
                        sheetData.Cells[rowData, 19] = rowsCount;
                        sheetData.Cells[rowData, 20] = type.TypeName;
                        sheetData.Cells[rowData, 21] = type.Length;
                        sheetData.Cells[rowData, 22] = type.Scale;
                        //sheetData.Cells[rowData, colData + 3] = length;
                        //sheetData.Cells[rowData, colData + 4] = scale;
                        rowData++;
                    }
                    //rowData++;

                }
                #endregion

                Count++;

            }
            //Excel.Range rangeLine = sheetData.get_Range(sheetData.Cells[1, colData], sheetData.Cells[rowData - 2, colData + 7]);
            //rangeLine.Borders.LineStyle = 1;

            #endregion

            //[1]
            //oWord.Visible = true;
            //oDoc.Activate();

            xlApp.Visible = true;
            workbook.Activate();

        }

        private void ToDB()
        {
            //DbObject dbobj = new DbObject();
            //dbobj.DbConnectStr = dbs.ConnectStr;
            string strtitle = "数据库名：" + dbobj.DbName;
            int tblCount = Items.Count;


            #region 循环每个表
            int num = 0;
            for (int i = 0; i < tblCount; i++)
            {


                string tablename = getName(this.Items[i].ToString());
                WriteLog(string.Format("开始导出表:{0}", tablename));
                string tabletitle = "表名：" + tablename;


                #region 循环每一个列，产生一行数据

                List<ColumnInfo> collist = dbobj.GetColumnInfoList(tablename);
                int rc = collist.Count;

                string tableCnName = dbobj.GetTableName(tablename);
                int rowsCount = dbobj.getTableRowsCount(tablename);
                decimal tableSize = dbobj.getTableSize(tablename);

                if ((collist != null) && (collist.Count > 0))
                {
                    //插入表格  

                    int r;
                    for (r = 0; r < rc; r++)
                    {
                        ColumnInfo col = (ColumnInfo)collist[r];




                        ZCB_TableInfo obj = new ZCB_TableInfo();
                        obj.Server = dbobj.Server;
                        obj.DbName = dbobj.DbName;
                        obj.TableName = tablename;
                        obj.TableDesc = tableCnName;

                        obj.ColName = col.ColumnName;

                        string order = col.Colorder;
                        string colum = col.ColumnName;
                        columnType type = getType(col);
                        obj.ColDesc = col.DeText.Replace("\r\n", " ").Replace("\n\r", " ");
                        obj.DataSize = tableSize;
                        obj.RowNum = rowsCount;
                        obj.ColType = col.TypeName;
                        obj.ColTypeDesc = type.TypeName;
                        decimal colLength = 0;
                        decimal.TryParse(type.Length, out colLength);
                        obj.ColLength = colLength;
                        decimal colScale = 0;
                        decimal.TryParse(type.Scale, out colScale);
                        obj.ColScale = colScale;
                        ZCB_TableInfoAdapter.Update(obj);
                    }
                    //rowData++;

                }
                #endregion

                Count++;

            }
            #endregion


        }
        private static string getTypeDesc(string typename, string length, string Preci, string Scale)
        {
            string columnType = typename;
            switch (typename.ToLower())
            {
                case "decimal":
                case "numeric":
                    columnType = columnType + "(" + Preci + "," + Scale + ")";
                    break;
                case "varchar":
                case "char":
                case "nchar":
                case "binary":
                case "nvarchar":
                case "varbinary":
                    {
                        string len = Helper.DBHelper.GetDataTypeLenVal(columnType.Trim(), length);
                        columnType = columnType + "(" + len + ")";
                    }
                    break;
                default:
                    break;
            }
            return columnType;
        }
        private columnType getType(ColumnInfo ci)
        {
            columnType type = new columnType();
            switch (ci.TypeName.ToLower())
            {
                case "int":
                case "tinyint":
                case "smallint":
                case "bigint":
                case "number":
                    type.TypeName = "数值型";
                    type.Length = ci.Length;
                    type.Preci = "";
                    type.Scale = "0";
                    break;


                case "datetime":
                case "smalldatetime":
                case "timestamp":
                case "date":
                    type.TypeName = "文本型";
                    type.Length = ci.Length;
                    type.Preci = "";
                    type.Scale = "";
                    break;

                case "decimal":
                case "float":
                case "money":
                case "smallmoney":
                case "numeric":
                    type.TypeName = "数值型";
                    type.Length = ci.Length;
                    type.Preci = ci.Preci;
                    type.Scale = ci.Scale;
                    break;


                case "char":
                case "nchar":
                case "varchar":
                case "text":
                case "ntext":
                case "nvarchar":
                case "uniqueidentifier":
                case "varchar2":
                case "nvarchar2":
                case "nclob":
                case "blob":
                case "clob":
                    type.TypeName = "文本型";
                    type.Length = Helper.DBHelper.GetDataTypeLenVal(ci.TypeName.Trim(), ci.Length);
                    type.Preci = "";
                    type.Scale = "";
                    break;


                //case "binary":
                //case "bit":
                //case "image":
                //case "real":
                //case "varbinary":
                //case "Variant":
                //    break;
                default:
                    //type.TypeName = ci.TypeName;
                    type.TypeName = "文本型";
                    type.Length = ci.Length;
                    type.Preci = "";
                    type.Scale = "";
                    break;
            }
            return type;
        }
        #region toHtml
        //private void ToHtml()
        //{
        //    DbObject dbobj = new DbObject();
        //    dbobj.DbConnectStr = dbs.ConnectStr;
        //    string strtitle = "数据库名：" + dbs.DbName;
        //    int tblCount = Items.Count;


        //    StringBuilder htmlBody = new StringBuilder();


        //    #region 产生文档，写入标题

        //    htmlBody.Append("<div class=\"styledb\">" + strtitle + "</div>");

        //    #endregion

        //    #region 循环每个表

        //    for (int i = 0; i < tblCount; i++)
        //    {
        //        string tablename = Items[i].ToString();
        //        string tabletitle = "表名：" + tablename;

        //        #region 循环每一个列，产生一行数据

        //        List<ColumnInfo> collist = dbobj.GetColumnInfoList(tablename);
        //        int rc = collist.Count;
        //        if ((collist != null) && (collist.Count > 0))
        //        {
        //            htmlBody.Append("<div class=\"styletab\">" + tabletitle + "</div>");
        //            htmlBody.Append("<div><table border=\"0\" cellpadding=\"5\" cellspacing=\"0\" width=\"90%\">");

        //            if (htmlType == 0)
        //            {
        //                htmlBody.Append("<tr><td bgcolor=\"#FBFBFB\">");
        //                htmlBody.Append("<table cellspacing=\"0\" cellpadding=\"5\" border=\"1\" width=\"100%\" bordercolorlight=\"#D7D7E5\" bordercolordark=\"#D3D8E0\">");
        //                htmlBody.Append("<tr bgcolor=\"#F0F0F0\">");
        //            }
        //            else
        //            {
        //                htmlBody.Append("<tr><td bgcolor=\"#F5F9FF\">");
        //                htmlBody.Append("<table cellspacing=\"0\" cellpadding=\"5\" border=\"1\" width=\"100%\" bordercolorlight=\"#4F7FC9\" bordercolordark=\"#D3D8E0\">");
        //                htmlBody.Append("<tr bgcolor=\"#E3EFFF\">");
        //            }

        //            htmlBody.Append("<td>序号</td>");
        //            htmlBody.Append("<td>列名</td>");
        //            htmlBody.Append("<td>数据类型</td>");
        //            htmlBody.Append("<td>长度</td>");
        //            htmlBody.Append("<td>小数位</td>");
        //            htmlBody.Append("<td>标识</td>");
        //            htmlBody.Append("<td>主键</td>");
        //            htmlBody.Append("<td>允许空</td>");
        //            htmlBody.Append("<td>默认值</td>");
        //            htmlBody.Append("<td>说明</td>");
        //            htmlBody.Append("</tr>");

        //            int r, c;
        //            //string strText;
        //            for (r = 0; r < rc; r++)
        //            {
        //                ColumnInfo col = (ColumnInfo)collist[r];
        //                string order = col.Colorder;
        //                string colum = col.ColumnName;
        //                string typename = col.TypeName;
        //                string length = col.Length == "" ? "&nbsp;" : col.Length;
        //                string scale = col.Scale == "" ? "&nbsp;" : col.Scale;
        //                string IsIdentity = col.IsIdentity.ToString().ToLower() == "true" ? "是" : "&nbsp;";
        //                string PK = col.IsPK.ToString().ToLower() == "true" ? "是" : "&nbsp;";
        //                string isnull = col.cisNull.ToString().ToLower() == "true" ? "是" : "否";
        //                string defaultstr = col.DefaultVal.ToString().Trim() == "" ? "&nbsp;" : col.DefaultVal.ToString();
        //                string description = col.DeText.ToString().Trim() == "" ? "&nbsp;" : col.DeText.ToString();
        //                if (length.Trim() == "-1")
        //                {
        //                    length = "MAX";
        //                }

        //                htmlBody.Append("<tr>");
        //                htmlBody.Append("<td>" + order + "</td>");
        //                htmlBody.Append("<td>" + colum + "</td>");
        //                htmlBody.Append("<td>" + typename + "</td>");
        //                htmlBody.Append("<td>" + length + "</td>");
        //                htmlBody.Append("<td>" + scale + "</td>");
        //                htmlBody.Append("<td>" + IsIdentity + "</td>");
        //                htmlBody.Append("<td>" + PK + "</td>");
        //                htmlBody.Append("<td>" + isnull + "</td>");
        //                htmlBody.Append("<td>" + defaultstr + "</td>");
        //                htmlBody.Append("<td>" + description + "</td>");
        //                htmlBody.Append("</tr>");

        //            }

        //        }
        //        htmlBody.Append("</table>");
        //        htmlBody.Append("</td>");
        //        htmlBody.Append("</tr>");
        //        htmlBody.Append("</table>");
        //        htmlBody.Append("</div>");

        //        #endregion

        //    }
        //    #endregion

        //    string tempstr = "";
        //    string temphtml = Application.StartupPath + @"\Template\table.htm";
        //    if (File.Exists(temphtml))
        //    {
        //        using (StreamReader sr = new StreamReader(temphtml, Encoding.Default))
        //        {
        //            tempstr = sr.ReadToEnd().Replace("<$$tablestruct$$>", htmlBody.ToString());
        //            sr.Close();
        //        }

        //        SaveFileDialog savedlg = new SaveFileDialog();
        //        savedlg.Title = "保存表结构";
        //        savedlg.Filter = "htm files (*.htm)|*.htm|All files (*.*)|*.*";
        //        DialogResult dlgresult = savedlg.ShowDialog(this);
        //        if (dlgresult == DialogResult.OK)
        //        {
        //            string filename = savedlg.FileName;
        //            StreamWriter sw = new StreamWriter(filename, false, Encoding.Default);//,false);
        //            sw.Write(tempstr);
        //            sw.Flush();
        //            sw.Close();
        //        }
        //    }                
        //}
        #endregion
        private void WriteLog(string msg)
        {
            log.AppendLine(string.Format("{0} {1}", DateTime.Now.ToString(), msg));
        }

    }
    public class columnType
    {
        private string _typeName = "";
        private string _length = "";
        private string _preci = "";
        private string _scale = "";

        /// <summary>
        /// 字段类型
        /// </summary>
        public string TypeName
        {
            set { _typeName = value; }
            get { return _typeName; }
        }
        /// <summary>
        /// 长度
        /// </summary>
        public string Length
        {
            set { _length = value; }
            get { return _length; }
        }
        /// <summary>
        /// 精度
        /// </summary>
        public string Preci
        {
            set { _preci = value; }
            get { return _preci; }
        }
        /// <summary>
        /// 小数位数
        /// </summary>
        public string Scale
        {
            set { _scale = value; }
            get { return _scale; }
        }
    }
}
