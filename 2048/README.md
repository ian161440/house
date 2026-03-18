# 小鱼租房系统 (Supabase 版本)

一个完整的租房平台，支持房东发布房源、租客搜索房源、管理员审核等功能。**现在使用 Supabase 作为后端数据库！**

## 🎉 Supabase 版本优势

- ✅ **免费托管**：无需自己维护数据库服务器
- ✅ **实时功能**：内置实时订阅和通知
- ✅ **强一致性**：PostgreSQL 的 ACID 事务支持
- ✅ **自动备份**：Supabase 自动处理数据备份
- ✅ **全球 CDN**：数据访问速度更快
- ✅ **内置认证**：完整的用户认证系统
- ✅ **文件存储**：内置对象存储服务

## 功能特性

### 房东功能
- ✅ 注册登录（邮箱验证）
- ✅ 发布房源（位置、价格、设施、图片等）
- ✅ 查看和管理自己的房源
- ✅ 与租客消息交流
- ✅ 查看系统公告

### 租客功能
- ✅ 注册登录
- ✅ 搜索房源（位置、价格、类型筛选）
- ✅ 查看房源详情
- ✅ 联系房东
- ✅ 发送消息给房东

### 管理员功能
- ✅ 用户管理（查看、认证、删除）
- ✅ 房源审核（通过/拒绝）
- ✅ 发布系统公告
- ✅ 查看系统统计

## 技术栈

### 后端
- Node.js + Express
- **Supabase** (PostgreSQL + 实时 + 认证 + 存储)
- JWT 认证
- Multer 文件上传
- Nodemailer 邮件发送

### 前端
- 原生 HTML/CSS/JavaScript
- 响应式设计
- 地理位置获取
- 图片上传预览

### 数据库
- **PostgreSQL** (通过 Supabase)
- **PostGIS** 地理位置扩展
- **Row Level Security** 数据库级权限控制

## 安装和运行

### 1. 安装依赖
```bash
npm install
```

### 2. 配置环境变量
复制 `.env` 文件并配置以下信息：
- `SUPABASE_URL`: Supabase 项目 URL
- `SUPABASE_ANON_KEY`: Supabase 匿名密钥
- `SUPABASE_SERVICE_KEY`: Supabase 服务密钥
- `JWT_SECRET`: JWT 密钥
- `EMAIL_USER`: 邮箱地址
- `EMAIL_PASS`: 邮箱应用密码

### 3. 创建 Supabase 项目
1. 访问 [Supabase](https://supabase.com) 并创建新项目
2. 在项目设置中获取 URL 和 API 密钥
3. 在 SQL 编辑器中运行 `supabase-schema.sql` 文件内容
4. 配置邮箱验证（可选）

### 4. 启动服务器
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

### 5. 访问应用
打开浏览器访问 `http://localhost:3000`

## 项目结构

```
xiaoyu-rental/
├── public/                 # 前端静态文件
│   ├── css/               # 样式文件
│   ├── js/                # JavaScript 文件
│   ├── index.html         # 首页
│   ├── landlord-dashboard.html    # 房东后台
│   ├── property-detail.html       # 房源详情
│   └── admin-dashboard.html       # 管理员后台
├── routes/                # 后端路由 (Supabase 版本)
│   ├── auth-supabase.js      # 认证相关
│   ├── properties-supabase.js  # 房源相关
│   ├── messages-supabase.js    # 消息相关
│   └── admin-supabase.js       # 管理员相关
├── config/                # 配置文件
│   └── supabase.js      # Supabase 客户端配置
├── uploads/               # 文件上传目录
├── supabase-schema.sql   # 数据库表结构
├── server-supabase.js    # 服务器入口 (Supabase 版本)
├── package.json           # 项目配置
└── README.md              # 项目说明
```

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/send-verification` - 发送邮箱验证码
- `GET /api/auth/me` - 获取当前用户信息

### 房源接口
- `GET /api/properties/search` - 搜索房源
- `GET /api/properties/:id` - 获取房源详情
- `POST /api/properties` - 发布房源
- `GET /api/properties/my-properties` - 获取我的房源
- `PUT /api/properties/:id` - 更新房源
- `DELETE /api/properties/:id` - 删除房源

### 消息接口
- `POST /api/messages` - 发送消息
- `GET /api/messages` - 获取消息列表
- `GET /api/messages/conversation/:userId` - 获取对话
- `PUT /api/messages/:id/read` - 标记已读

### 管理员接口
- `GET /api/admin/stats` - 获取统计信息
- `GET /api/admin/users` - 获取用户列表
- `PUT /api/admin/users/:id/verify` - 用户认证
- `GET /api/admin/properties` - 获取房源列表
- `PUT /api/admin/properties/:id/approve` - 通过房源
- `POST /api/admin/announcements` - 发布公告

## 使用说明

### 1. 首次使用
1. 访问 [Supabase](https://supabase.com) 创建项目
2. 运行 `supabase-schema.sql` 创建数据库表
3. 配置 `.env` 文件中的 Supabase 连接信息
4. 访问首页，注册房东或租客账号
5. 房东登录后可以发布房源
6. 租客可以搜索和查看房源
7. 管理员账号需要手动在数据库中创建

### 2. 创建管理员账号
在 Supabase SQL 编辑器中执行：
```sql
-- 更新默认管理员密码（使用 bcrypt 加密）
UPDATE users 
SET password = '$2a$10$your-encrypted-password-here' 
WHERE username = 'admin';
```

### 3. 邮箱配置
- 使用 Gmail 需要开启两步验证并生成应用密码
- 其他邮箱服务请参考相应的 SMTP 配置
- 也可以使用 Supabase 内置的邮件服务

### 4. Supabase 配置要点
- **RLS 策略**：已配置行级安全策略
- **实时订阅**：可扩展实现实时消息通知
- **文件存储**：可替换本地文件上传为 Supabase Storage
- **地理位置**：使用 PostGIS 扩展进行地理查询

## 注意事项

1. **安全性**: 生产环境请修改 JWT_SECRET 和其他敏感配置
2. **Supabase 免费额度**: 注意 API 调用次数和存储限制
3. **文件上传**: 默认上传到本地，可改为 Supabase Storage
4. **地理位置**: 使用 PostGIS 进行精确的地理查询
5. **实时功能**: 可扩展使用 Supabase Realtime 实现实时通知
6. **RLS 策略**: 数据库级别的权限控制，确保数据安全

## 开发计划

- [ ] 添加租客仪表板
- [ ] 实现地图集成
- [ ] 添加收藏功能
- [ ] 实现在线支付
- [ ] 添加评价系统
- [ ] 移动端 APP
- [ ] 实时消息通知
- [ ] 使用 Supabase Storage 替换本地文件上传
- [ ] 添加地理位置自动填充
- [ ] 实现房源推荐算法

## 🆚 从 MongoDB 迁移

如果你有现有的 MongoDB 版本，可以：

1. **数据迁移**: 使用 Supabase CLI 导入数据
2. **API 兼容**: Supabase 版本保持相同的 API 接口
3. **渐进迁移**: 两个版本可以并行运行

## 🌟 为什么选择 Supabase？

- **零配置**: 无需安装和配置数据库
- **自动扩展**: 根据负载自动扩展
- **全球分布**: 数据在全球多个节点复制
- **开发者友好**: 优秀的文档和工具支持
- **成本效益**: 免费额度足够小型项目使用
- **现代技术栈**: PostgreSQL + GraphQL + 实时订阅

## 许可证

MIT License
