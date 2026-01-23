using System;
using System.Collections.Generic;
using System.Text;

namespace Helper
{
    public class DBHelper
    {

        /// <summary>
        /// 得到某种类型字段应该的长度
        /// </summary>
        public static string GetDataTypeLenVal(string datatype, string Length)
        {
            string LenVal = "";
            switch (datatype.Trim())
            {
                case "int":
                    LenVal = "4";
                    break;
                case "char":
                    {
                        if (Length.Trim() == "")
                        {
                            LenVal = "10";
                        }
                        else
                        {
                            LenVal = Length;
                        }
                    }
                    break;
                case "nchar":
                    {
                        LenVal = Length;
                        if (Length.Trim() == "")
                        {
                            LenVal = "10";
                        }
                        //else
                        //{
                        //    LenVal = (int.Parse(Length.Trim()) / 2).ToString();
                        //}   
                    }
                    break;
                case "varchar":
                    {
                        LenVal = Length;
                        if (Length.Trim() == "")
                        {
                            LenVal = "50";
                        }
                        else
                        {
                            if (int.Parse(Length.Trim()) < 1)
                            {
                                LenVal = "";
                            }
                        }
                    }
                    break;
                case "nvarchar":
                    {
                        LenVal = Length;
                        if (Length.Trim() == "")
                        {
                            LenVal = "50";
                        }
                        else
                        {
                            if (int.Parse(Length.Trim()) < 1)
                            {
                                LenVal = "";
                            }
                            //else
                            //{
                            //    LenVal = (int.Parse(Length.Trim()) / 2).ToString();
                            //}
                        }
                    }
                    break;
                case "varbinary":
                    {
                        LenVal = Length;
                        if (Length.Trim() == "")
                        {
                            LenVal = "50";
                        }
                        else
                        {
                            if (int.Parse(Length.Trim()) < 1)
                            {
                                LenVal = "";
                            }
                        }
                    }
                    break;
                case "bit":
                    LenVal = "1";
                    break;
                case "float":
                case "numeric":
                case "decimal":
                case "money":
                case "smallmoney":
                case "binary":
                case "smallint":
                case "bigint":
                    LenVal = Length;
                    break;
                case "image ":
                case "datetime":
                case "smalldatetime":
                case "ntext":
                case "text":
                    break;
                default:
                    LenVal = Length;
                    break;
            }
            return LenVal;
        }
    }
}
