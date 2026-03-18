const express = require('express');

const app = express();
app.use(express.json());

// 简化登录接口 - 不验证密码
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        console.log('=== 简化登录调试 ===');
        console.log('收到请求:', { username, password: '***', role });
        
        // 简单的用户验证 - 只检查用户名和角色
        const validUsers = [
            { username: 'admin', role: 'admin' },
            { username: 'landlord1', role: 'landlord' },
            { username: 'tenant1', role: 'tenant' }
        ];
        
        const user = validUsers.find(u => u.username === username && u.role === role);
        
        if (!user) {
            console.log('用户验证失败');
            return res.status(400).json({ 
                message: '用户名或角色错误',
                debug: { username, role, validUsers }
            });
        }
        
        console.log('用户验证成功');
        
        // 生成简单 token
        const token = 'simple-token-' + Date.now();
        
        const response = {
            message: '登录成功',
            token,
            user: {
                id: user.username + '-id',
                username: user.username,
                email: user.username + '@xiaoyu.com',
                role: user.role,
                isVerified: true
            }
        };
        
        console.log('返回响应:', response);
        res.json(response);
        
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ message: '服务器错误', error: error.message });
    }
});

// 测试接口
app.get('/api/test', (req, res) => {
    res.json({ 
        message: '服务器正常运行',
        time: new Date().toISOString()
    });
});

// 静态文件服务
app.use(express.static('public'));

// 页面路由
app.get('/test-login.html', (req, res) => {
    res.sendFile(__dirname + '/test-login.html');
});

app.get('/simple-test.html', (req, res) => {
    res.sendFile(__dirname + '/simple-test.html');
});

app.get('/landlord-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/landlord-dashboard.html');
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/admin-dashboard.html');
});

app.listen(3005, () => {
    console.log('🔧 超简化调试服务器运行在端口 3005');
    console.log('📱 访问地址: http://localhost:3005');
    console.log('🧪 简单测试: http://localhost:3005/simple-test.html');
    console.log('👤 测试账号 (密码任意):');
    console.log('   管理员: admin / 任意密码 / admin');
    console.log('   房东: landlord1 / 任意密码 / landlord');
    console.log('   租客: tenant1 / 任意密码 / tenant');
    console.log('🔍 这个版本不验证密码，只验证用户名和角色');
});
