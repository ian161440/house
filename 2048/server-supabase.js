const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 静态文件服务 - 上传的文件
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 仪表板页面路由
app.get('/landlord-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'landlord-dashboard.html'));
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

app.get('/property-detail.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'property-detail.html'));
});

// 使用 Supabase 路由
app.use('/api/auth', require('./routes/auth-supabase').router);
app.use('/api/properties', require('./routes/properties-supabase'));
app.use('/api/messages', require('./routes/messages-supabase'));
app.use('/api/admin', require('./routes/admin-supabase'));

// 测试接口
app.get('/api/test', async (req, res) => {
    try {
        const supabase = require('./config/supabase');
        const { data, error } = await supabase
            .from('users')
            .select('count')
            .limit(1);
        
        res.json({ 
            message: 'Supabase 连接正常',
            userCount: data ? data.length : 0,
            error: error ? error.message : null
        });
    } catch (error) {
        res.status(500).json({ 
            message: 'Supabase 连接失败', 
            error: error.message 
        });
    }
});

// 健康检查端点
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        version: '2.0.0 (Supabase)'
    });
});

// 错误处理中间件
app.use((error, req, res, next) => {
    console.error('服务器错误:', error);
    
    // Multer 文件上传错误
    if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: '文件大小超过限制（5MB）' });
    }
    
    if (error.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ message: '文件数量超过限制（最多10个）' });
    }
    
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: '不支持的文件类型' });
    }
    
    // 默认错误
    res.status(500).json({ 
        message: '服务器内部错误',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
});

// 404 处理
app.use((req, res) => {
    res.status(404).json({ message: '接口不存在' });
});

app.listen(PORT, () => {
    console.log(`🚀 小鱼租房服务器运行在端口 ${PORT}`);
    console.log(`📱 访问地址: http://localhost:${PORT}`);
    console.log(`🔧 环境: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️ 数据库: Supabase`);
});

module.exports = app;
