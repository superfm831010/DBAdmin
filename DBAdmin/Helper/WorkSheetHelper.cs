using System;
using System.Collections.Generic;
using System.Text;

namespace Helper
{
    public class WorkSheetHelper : IDisposable
    {
        public System.Reflection.Missing miss = System.Reflection.Missing.Value;
        public Excel.Worksheet worksheet;
        public WorkSheetHelper(Excel.Worksheet ws)
        {
            worksheet = ws;
        }
        #region 获取单元格值
        private object GetValueObj(string range)
        {
            return worksheet.get_Range(range, miss).Value2;
        }
        public int GetValueInt(string range)
        {
            return StrHelper.ConvertValue(GetValueObj(range), 0);
        }
        public string GetValueStr(string range)
        {
            return StrHelper.ConvertValue(GetValueObj(range), string.Empty);
        }
        public string GetValueStr(int row, int col)
        {
            object obj = ((Excel.Range)worksheet.Cells[row, col]).Value2;
            return StrHelper.ConvertValue(obj, string.Empty);
        }
        public DateTime GetValueDate(string range)
        {
            return StrHelper.ConvertValue(GetValueObj(range), DateTime.Now);
        }
        public decimal GetValuedecimal(string range)
        {
            return StrHelper.ConvertValue(GetValueObj(range), decimal.Parse("0"));
        }
        #endregion
        #region 设置单元格值
        public void SetValue(string range, object value)
        {
            worksheet.get_Range(range, miss).Value2 = value;
            worksheet.get_Range(range, miss).Font.Size = 9;
        }
        public void SetValueByCell(int row, int col, object value)
        {
            worksheet.Cells[row, col] = value;
            ((Excel.Range)worksheet.Cells[row, col]).Font.Size = 9;
        }
        #endregion
        #region 设置单元格样式
        public void SetColor(string range, int red, int green, int blue)
        {
            worksheet.get_Range(range, miss).Cells.Interior.Color = System.Drawing.Color.FromArgb(red, green, blue).ToArgb();
        }
        public void SetColorByCell(int row, int col, int red, int green, int blue)
        {
            ((Excel.Range)worksheet.Cells[row, col]).Cells.Interior.Color = System.Drawing.Color.FromArgb(red, green, blue).ToArgb();
        }
        public void SetColorByRange(int row1, int col1, int row2, int col2, int red, int green, int blue)
        {
            Excel.Range range = worksheet.get_Range(worksheet.Cells[row1, col1], worksheet.Cells[row2, col2]);
            range.Cells.Interior.Color = System.Drawing.Color.FromArgb(red, green, blue).ToArgb();
        }
        public void SetBorder(string startRange, string endRange)
        {
            Excel.Range range = worksheet.get_Range(startRange, endRange);
            range.Cells.BorderAround(Excel.XlLineStyle.xlContinuous, Excel.XlBorderWeight.xlThick,
                                                     Excel.XlColorIndex.xlColorIndexAutomatic, System.Drawing.Color.Black.ToArgb());
            range.Borders.LineStyle = 1;
        }
        public void SetBorder(int row1, int col1, int row2, int col2)
        {
            Excel.Range range = worksheet.get_Range(worksheet.Cells[row1, col1], worksheet.Cells[row2, col2]);
            //range.Cells.BorderAround(Excel.XlLineStyle.xlContinuous, Excel.XlBorderWeight.xlThin,
            //                                         Excel.XlColorIndex.xlColorIndexAutomatic, System.Drawing.Color.Black.ToArgb());
            range.Borders.LineStyle = 1;
        }
        public void SetHCenter(int row1, int col1, int row2, int col2)
        {
            Excel.Range range = worksheet.get_Range(worksheet.Cells[row1, col1], worksheet.Cells[row2, col2]);
            //range.Cells.BorderAround(Excel.XlLineStyle.xlContinuous, Excel.XlBorderWeight.xlThin,
            //                                         Excel.XlColorIndex.xlColorIndexAutomatic, System.Drawing.Color.Black.ToArgb());
            range.Cells.HorizontalAlignment = Excel.XlHAlign.xlHAlignCenter;   
        }

        #endregion
        #region 合并单元格
        public void Marge(string startRange, string endRange)
        {
            Excel.Range range = worksheet.get_Range(startRange, endRange);
            range.Merge(range.MergeCells);
        }
        public void Marge(int row1, int col1, int row2, int col2)
        {
            Excel.Range range = worksheet.get_Range(worksheet.Cells[row1, col1], worksheet.Cells[row2, col2]);
            range.Merge(range.MergeCells);
        }
        #endregion
        #region IDisposable 成员
        public void Dispose()
        {
            worksheet = null;
        }
        #endregion
    }
}
