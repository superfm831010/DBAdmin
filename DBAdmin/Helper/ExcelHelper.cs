using System;
using System.Collections.Generic;
using System.Text;
using System.Data;
using System.Data.SqlClient;
using System.IO;

namespace Helper
{
    public class ExcelHelper : IDisposable
    {
        public System.Reflection.Missing miss = System.Reflection.Missing.Value;
        private Excel.Application xlApp;
        private Excel.Workbooks workbooks;
        public Excel.Workbook workbook;
        public ExcelHelper()
        {
            xlApp = new Excel.Application();
            workbooks = xlApp.Workbooks;
            workbook = workbooks.Add();
        }
        public ExcelHelper(string filePath)
        {
            xlApp = new Excel.Application();
            if (xlApp == null)
            {
                throw new Exception("无法创建Excel对象，可能您的机子未安装Excel");
            }
            workbooks = xlApp.Workbooks;
            workbook = workbooks.Open(filePath, miss, miss, miss, miss, miss, miss, miss, miss, miss, miss, miss, miss, miss, miss);
        }
        public void SaveAs(string filePath, string fileName)
        {
            if (!Directory.Exists(filePath))
            {
                Directory.CreateDirectory(filePath);
            }
            workbook.SaveAs(filePath.TrimEnd('\\') + "\\" + fileName, miss, miss, miss, miss, miss, Excel.XlSaveAsAccessMode.xlNoChange, miss, miss, miss, miss, miss);
        }

        #region IDisposable 成员
        public void Dispose()
        {
            workbook.Close(false, miss, miss);
            workbook = null;
            workbooks = null;
            xlApp.Quit();
            GC.Collect();//强行销毁
        }

        public void Activate()
        {
            xlApp.Visible = true;
            workbook.Activate();
        }
        #endregion


    }
}
