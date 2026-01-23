/**
 * 元数据路由
 */
import { Router } from 'express';
import * as metadataService from '../services/metadata.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
const router = Router();
// 所有路由需要认证
router.use(authMiddleware);
/**
 * GET /api/metadata/:connId/tables - 获取表列表
 */
router.get('/:connId/tables', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const keyword = req.query.keyword;
        const tables = await metadataService.getTables(connId, keyword);
        res.json({
            success: true,
            data: tables,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/metadata/:connId/tables/:name - 获取表详情
 */
router.get('/:connId/tables/:name', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const tableName = req.params.name;
        const detail = await metadataService.getTableDetail(connId, tableName);
        res.json({
            success: true,
            data: detail,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/metadata/:connId/tables/:name/columns - 获取列信息
 */
router.get('/:connId/tables/:name/columns', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const tableName = req.params.name;
        const columns = await metadataService.getColumns(connId, tableName);
        res.json({
            success: true,
            data: columns,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/metadata/:connId/tables/:name/desc - 更新表描述
 */
router.put('/:connId/tables/:name/desc', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const tableName = req.params.name;
        const { description } = req.body;
        if (description === undefined) {
            throw new AppError('描述不能为空', 400, 'INVALID_INPUT');
        }
        await metadataService.updateTableDescription(connId, tableName, description);
        res.json({
            success: true,
            message: '表描述更新成功',
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/metadata/:connId/columns/:table/:column/desc - 更新列描述
 */
router.put('/:connId/columns/:table/:column/desc', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const tableName = req.params.table;
        const columnName = req.params.column;
        const { description } = req.body;
        if (description === undefined) {
            throw new AppError('描述不能为空', 400, 'INVALID_INPUT');
        }
        await metadataService.updateColumnDescription(connId, tableName, columnName, description);
        res.json({
            success: true,
            message: '列描述更新成功',
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * POST /api/metadata/:connId/query - 执行查询（只读）
 */
router.post('/:connId/query', async (req, res, next) => {
    try {
        const connId = parseInt(req.params.connId);
        const { sql } = req.body;
        if (!sql) {
            throw new AppError('SQL 语句不能为空', 400, 'INVALID_INPUT');
        }
        const result = await metadataService.executeQuery(connId, sql);
        res.json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
});
export default router;
//# sourceMappingURL=metadata.js.map