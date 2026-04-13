/**
 * 数据库适配器基类
 */
export class BaseAdapter {
    connection;
    isConnected = false;
    constructor(connection) {
        this.connection = connection;
    }
    /**
     * 格式化查询结果
     */
    formatResult(rows) {
        if (!rows || rows.length === 0) {
            return {
                columns: [],
                rows: [],
                rowCount: 0,
                executionTime: 0,
            };
        }
        const columns = Object.keys(rows[0]);
        const formattedRows = rows.map(row => columns.map(col => {
            const val = row[col];
            // ODBC 驱动可能返回 BigInt，JSON.stringify 不支持，需转为 Number
            if (typeof val === 'bigint') {
                return Number(val);
            }
            return val;
        }));
        return {
            columns,
            rows: formattedRows,
            rowCount: rows.length,
            executionTime: 0,
        };
    }
}
//# sourceMappingURL=base.js.map