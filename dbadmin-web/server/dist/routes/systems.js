/**
 * 系统管理路由
 */
import { Router } from 'express';
import * as systemService from '../services/system.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
const router = Router();
// 所有路由需要认证
router.use(authMiddleware);
/**
 * GET /api/systems - 获取系统列表
 */
router.get('/', (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const keyword = req.query.keyword;
        const result = systemService.getSystems({ page, pageSize, keyword });
        res.json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/systems/all - 获取所有系统（不分页）
 */
router.get('/all', (_req, res, next) => {
    try {
        const systems = systemService.getAllSystems();
        res.json({
            success: true,
            data: systems,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/systems/:id - 获取系统详情
 */
router.get('/:id', (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const system = systemService.getSystemById(id);
        if (!system) {
            throw new AppError('系统不存在', 404, 'NOT_FOUND');
        }
        res.json({
            success: true,
            data: system,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/systems/:id/databases - 获取系统关联的数据库
 */
router.get('/:id/databases', (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const databases = systemService.getSystemDatabases(id);
        res.json({
            success: true,
            data: databases,
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * POST /api/systems - 创建系统
 */
router.post('/', (req, res, next) => {
    try {
        const system = req.body;
        // 验证必填字段
        if (!system.code || !system.name) {
            throw new AppError('系统代码和名称不能为空', 400, 'INVALID_INPUT');
        }
        const created = systemService.createSystem(system);
        res.status(201).json({
            success: true,
            data: created,
            message: '系统创建成功',
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/systems/:id - 更新系统
 */
router.put('/:id', (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const system = req.body;
        const updated = systemService.updateSystem(id, system);
        if (!updated) {
            throw new AppError('系统不存在', 404, 'NOT_FOUND');
        }
        res.json({
            success: true,
            data: updated,
            message: '系统更新成功',
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * DELETE /api/systems/:id - 删除系统
 */
router.delete('/:id', (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const success = systemService.deleteSystem(id);
        if (!success) {
            throw new AppError('系统不存在', 404, 'NOT_FOUND');
        }
        res.json({
            success: true,
            message: '系统删除成功',
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/systems/:id/databases - 更新系统-数据库关联
 */
router.put('/:id/databases', (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        const { connectionIds } = req.body;
        // 检查系统是否存在
        const system = systemService.getSystemById(id);
        if (!system) {
            throw new AppError('系统不存在', 404, 'NOT_FOUND');
        }
        systemService.updateSystemDatabases(id, connectionIds || []);
        res.json({
            success: true,
            message: '关联更新成功',
        });
    }
    catch (error) {
        next(error);
    }
});
export default router;
//# sourceMappingURL=systems.js.map