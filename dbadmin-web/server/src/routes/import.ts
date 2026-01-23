/**
 * 导入路由
 */
import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import * as importService from '../services/import.service.js';
import { authMiddleware } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import { config } from '../config/index.js';
import type { ApiResponse, ParsedTable, DbType } from '../types/index.js';

const router = Router();

// 配置文件上传
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const uploadDir = path.join(config.dataDir, 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    const allowedExts = ['.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedTypes.includes(file.mimetype) || allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 Excel 文件 (.xlsx, .xls)'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// 所有路由需要认证
router.use(authMiddleware);

/**
 * POST /api/import/parse - 解析 Excel 文件
 */
router.post('/parse', upload.single('file'), async (req: Request, res: Response<ApiResponse<ParsedTable[]>>, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError('请上传文件', 400, 'NO_FILE');
    }

    const tables = await importService.parseExcel(req.file.path);

    // 删除临时文件
    fs.unlinkSync(req.file.path);

    if (tables.length === 0) {
      throw new AppError('未能解析出有效的表结构', 400, 'PARSE_ERROR');
    }

    res.json({
      success: true,
      data: tables,
      message: `成功解析 ${tables.length} 个表`,
    });
  } catch (error) {
    // 清理临时文件
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
});

/**
 * POST /api/import/generate-script - 生成建表脚本
 */
router.post('/generate-script', (req: Request, res: Response<ApiResponse<{ script: string }>>, next: NextFunction) => {
  try {
    const { tables, dbType } = req.body as {
      tables: ParsedTable[];
      dbType: DbType;
    };

    if (!tables || tables.length === 0) {
      throw new AppError('表结构数据不能为空', 400, 'INVALID_INPUT');
    }

    const validTypes: DbType[] = ['sqlserver', 'oracle', 'dameng', 'gbase'];
    if (!dbType || !validTypes.includes(dbType)) {
      throw new AppError('请指定有效的数据库类型', 400, 'INVALID_TYPE');
    }

    const script = importService.generateCreateScript(tables, dbType);

    res.json({
      success: true,
      data: { script },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/import/template - 下载 Excel 模板
 */
router.get('/template', (req: Request, res: Response, next: NextFunction) => {
  try {
    const templatePath = importService.getExcelTemplate();

    res.download(templatePath, 'table_structure_template.xlsx', err => {
      if (err) {
        if (!res.headersSent) {
          next(new AppError('模板文件不存在', 404, 'NOT_FOUND'));
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
