-- GBase 8a 测试数据初始化脚本
-- 创建测试数据库

CREATE DATABASE IF NOT EXISTS testdb DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci;
USE testdb;

-- 创建业务系统表：系统信息表
CREATE TABLE sys_info (
    id INT PRIMARY KEY,
    sys_code VARCHAR(50) NOT NULL COMMENT '系统编码',
    sys_name VARCHAR(200) NOT NULL COMMENT '系统名称',
    sys_desc VARCHAR(500) COMMENT '系统描述',
    create_time DATETIME COMMENT '创建时间',
    status INT DEFAULT 1 COMMENT '状态：1-启用，0-禁用'
) COMMENT='业务系统信息表';

-- 创建用户表
CREATE TABLE sys_user (
    user_id INT PRIMARY KEY COMMENT '用户ID',
    user_name VARCHAR(100) NOT NULL COMMENT '用户名',
    real_name VARCHAR(100) COMMENT '真实姓名',
    email VARCHAR(200) COMMENT '邮箱',
    phone VARCHAR(20) COMMENT '手机号',
    dept_id INT COMMENT '部门ID',
    create_time DATETIME COMMENT '创建时间',
    update_time DATETIME COMMENT '更新时间',
    status INT DEFAULT 1 COMMENT '状态：1-启用，0-禁用'
) COMMENT='系统用户表';

-- 创建部门表
CREATE TABLE sys_dept (
    dept_id INT PRIMARY KEY COMMENT '部门ID',
    dept_name VARCHAR(100) NOT NULL COMMENT '部门名称',
    parent_id INT DEFAULT 0 COMMENT '父部门ID',
    sort_order INT DEFAULT 0 COMMENT '排序',
    leader VARCHAR(100) COMMENT '负责人',
    phone VARCHAR(20) COMMENT '联系电话',
    create_time DATETIME COMMENT '创建时间'
) COMMENT='部门信息表';

-- 创建订单表
CREATE TABLE biz_order (
    order_id VARCHAR(50) PRIMARY KEY COMMENT '订单ID',
    order_no VARCHAR(100) NOT NULL COMMENT '订单编号',
    customer_name VARCHAR(200) COMMENT '客户名称',
    total_amount DECIMAL(18,2) COMMENT '订单金额',
    order_status INT DEFAULT 0 COMMENT '订单状态：0-待支付，1-已支付，2-已发货，3-已完成',
    create_time DATETIME COMMENT '创建时间',
    ship_time DATETIME COMMENT '发货时间',
    complete_time DATETIME COMMENT '完成时间',
    remark VARCHAR(500) COMMENT '备注'
) COMMENT='业务订单表';

-- 创建订单明细表
CREATE TABLE biz_order_item (
    item_id INT PRIMARY KEY COMMENT '明细ID',
    order_id VARCHAR(50) NOT NULL COMMENT '订单ID',
    product_name VARCHAR(200) NOT NULL COMMENT '商品名称',
    quantity INT DEFAULT 1 COMMENT '数量',
    unit_price DECIMAL(18,2) COMMENT '单价',
    subtotal DECIMAL(18,2) COMMENT '小计'
) COMMENT='订单明细表';

-- 插入测试数据
INSERT INTO sys_info VALUES (1, 'OA', '办公自动化系统', 'OA办公自动化系统，支持审批流程', NOW(), 1);
INSERT INTO sys_info VALUES (2, 'ERP', '企业资源管理系统', 'ERP企业资源管理，包含财务、供应链等模块', NOW(), 1);
INSERT INTO sys_info VALUES (3, 'CRM', '客户关系管理系统', 'CRM客户关系管理系统', NOW(), 1);

INSERT INTO sys_dept VALUES (1, '总公司', 0, 1, '张总', '010-88888888', NOW());
INSERT INTO sys_dept VALUES (2, '研发部', 1, 1, '李经理', '010-88888801', NOW());
INSERT INTO sys_dept VALUES (3, '市场部', 1, 2, '王经理', '010-88888802', NOW());
INSERT INTO sys_dept VALUES (4, '财务部', 1, 3, '赵经理', '010-88888803', NOW());

INSERT INTO sys_user VALUES (1, 'admin', '系统管理员', 'admin@company.com', '13800000001', 1, NOW(), NULL, 1);
INSERT INTO sys_user VALUES (2, 'zhangsan', '张三', 'zhangsan@company.com', '13800000002', 2, NOW(), NULL, 1);
INSERT INTO sys_user VALUES (3, 'lisi', '李四', 'lisi@company.com', '13800000003', 2, NOW(), NULL, 1);
INSERT INTO sys_user VALUES (4, 'wangwu', '王五', 'wangwu@company.com', '13800000004', 3, NOW(), NULL, 1);

INSERT INTO biz_order VALUES ('ORD20240101001', 'DD-2024-0001', '北京某科技公司', 15680.00, 3, NOW(), NOW(), NOW(), '正常订单');
INSERT INTO biz_order VALUES ('ORD20240101002', 'DD-2024-0002', '上海某贸易公司', 8920.50, 2, NOW(), NOW(), NULL, '已发货');
INSERT INTO biz_order VALUES ('ORD20240101003', 'DD-2024-0003', '深圳某电子公司', 32100.00, 1, NOW(), NULL, NULL, '待发货');

INSERT INTO biz_order_item VALUES (1, 'ORD20240101001', '服务器 Dell R740', 2, 5800.00, 11600.00);
INSERT INTO biz_order_item VALUES (2, 'ORD20240101001', '网络交换机 H3C', 4, 1020.00, 4080.00);
INSERT INTO biz_order_item VALUES (3, 'ORD20240101002', '笔记本电脑 ThinkPad', 3, 2973.50, 8920.50);
INSERT INTO biz_order_item VALUES (4, 'ORD20240101003', '存储设备 EMC', 1, 32100.00, 32100.00);

COMMIT;
