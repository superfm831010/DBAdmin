using System;
using System.Collections.Generic;
using System.Text;

namespace DbObjects
{

    /// <summary>
    /// 表的详细信息
    /// </summary>
    public class TableInfo
    {
        private string _tabName = "";
        private string _tabUser = "";
        private string _tabType = "";
        private string _tabDate = "";
        private string _tabDesc = "";

        public string TabName
        {
            set { _tabName = value; }
            get { return _tabName; }
        }
        public string TabUser
        {
            set { _tabUser = value; }
            get { return _tabUser; }
        }
        public string TabType
        {
            set { _tabType = value; }
            get { return _tabType; }
        }
        public string TabDate
        {
            set { _tabDate = value; }
            get { return _tabDate; }
        }
        public string TabDesc
        {
            set { _tabDesc = value; }
            get { return _tabDesc; }
        }
        public string ToString()
        {
            return _tabName;
        }
    }
}
