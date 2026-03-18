const express = require('express');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());

// 模拟用户数据 - 使用正确的密码哈希 "123456"
const users = [
    {
        id: '1',
        username: 'admin',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
        role: 'admin',
        email: 'admin@xiaoyu.com',
        isVerified: true
    },
    {
        id: '2',
        username: 'landlord1',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
        role: 'landlord',
        email: 'landlord1@xiaoyu.com',
        isVerified: true
    },
    {
        id: '3',
        username: 'tenant1',
        password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
        role: 'tenant',
        email: 'tenant1@xiaoyu.com',
        isVerified: true
    }
];

// 登录接口
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        console.log('登录请求:', { username, role });
        
        // 查找用户
        const user = users.find(u => u.username === username);
        
        if (!user) {
            return res.status(400).json({ message: '用户名或密码错误' });
        }
        
        // 验证角色
        if (user.role !== role) {
            return res.status(400).json({ message: '用户角色不匹配' });
        }
        
        // 验证密码
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: '用户名或密码错误' });
        }
        
        // 生成简单 token
        const token = 'temp-token-' + Date.now();
        
        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified
            }
        });
        
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ message: '登录失败，请稍后重试' });
    }
});

// 静态文件服务
app.use(express.static('public'));

// 测试页面路由
app.get('/test-login.html', (req, res) => {
    res.sendFile(__dirname + '/test-login.html');
});

app.get('/simple-test.html', (req, res) => {
    res.sendFile(__dirname + '/simple-test.html');
});

// 仪表板路由
app.get('/landlord-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/landlord-dashboard.html');
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/admin-dashboard.html');
});

app.get('/property-detail.html', (req, res) => {
    res.sendFile(__dirname + '/public/property-detail.html');
});

app.listen(3004, () => {
    console.log('🚀 临时服务器运行在端口 3004');
    console.log('📱 访问地址: http://localhost:3004');
    console.log('🧪 测试页面: http://localhost:3004/test-login.html');
    console.log('👤 测试账号:');
    console.log('   管理员: admin / 123456');
    console.log('   房东: landlord1 / 123456');
    console.log('   租客: tenant1 / 123456');
    console.log('🔧 这是一个临时版本，用于测试前端功能');
});
