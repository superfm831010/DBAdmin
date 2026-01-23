using System;
using System.Collections.Generic;
using System.Text;

namespace Helper
{
    public class StrHelper
    { /// <summary>
        /// 将对象转换成string类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">string默认值</param>
        /// <returns>转换之后的结果</returns>
        public static string ConvertValue(object obj, string defaultValue)
        {
            string returnValue = string.Empty;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToString(obj);
            }
            return returnValue;
        }

        /// <summary>
        /// 将对象转换成int类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">int默认值</param>
        /// <returns>转换之后的结果</returns>
        public static int ConvertValue(object obj, int defaultValue)
        {
            int returnValue = int.MinValue;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToInt32(obj);
            }
            return returnValue;
        }

        /// <summary>
        /// 将对象转换成DateTime类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">DateTime默认值</param>
        /// <returns>转换之后的结果</returns>
        public static DateTime ConvertValue(object obj, DateTime defaultValue)
        {
            DateTime returnValue = DateTime.MinValue;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToDateTime(obj);
            }
            return returnValue;
        }

        /// <summary>
        /// 将对象转换成bool类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">bool默认值</param>
        /// <returns>转换之后的结果</returns>
        public static bool ConvertValue(object obj, bool defaultValue)
        {
            bool returnValue = false;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToBoolean(obj);
            }
            return returnValue;
        }

        /// <summary>
        /// 将对象转换成decimal类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">decimal默认值</param>
        /// <returns>转换之后的结果</returns>
        public static decimal ConvertValue(object obj, decimal defaultValue)
        {
            decimal returnValue = decimal.MinValue;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToDecimal(obj);
            }
            return returnValue;
        }

        /// <summary>
        /// 将对象转换成double类型值,如果对象为空则转换成默认值
        /// </summary>
        /// <param name="obj">对象</param>
        /// <param name="defaultValue">double默认值</param>
        /// <returns>转换之后的结果</returns>
        public static double ConvertValue(object obj, double defaultValue)
        {
            double returnValue = double.MinValue;

            if (obj == null || obj is DBNull)
            {
                returnValue = defaultValue;
            }
            else
            {
                returnValue = Convert.ToDouble(obj);
            }
            return returnValue;
        }
    }
}
