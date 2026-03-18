const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('./config/supabase');

const app = express();
app.use(express.json());

// 简化的登录接口
app.post('/debug-login', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        console.log('登录请求:', { username, role });
        
        // 查找用户
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .single();
        
        console.log('数据库查询结果:', { user, error });
        
        if (error || !user) {
            return res.json({ 
                success: false, 
                message: '用户不存在',
                error: error?.message 
            });
        }
        
        // 验证角色
        if (user.role !== role) {
            return res.json({ 
                success: false, 
                message: '角色不匹配',
                userRole: user.role,
                requestRole: role
            });
        }
        
        // 验证密码
        const isPasswordValid = await bcrypt.compare(password, user.password);
        console.log('密码验证结果:', isPasswordValid);
        
        if (!isPasswordValid) {
            return res.json({ 
                success: false, 
                message: '密码错误',
                storedHash: user.password.substring(0, 20) + '...'
            });
        }
        
        res.json({ 
            success: true, 
            message: '登录成功',
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.json({ 
            success: false, 
            message: '服务器错误',
            error: error.message 
        });
    }
});

// 查看所有用户
app.get('/debug-users', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, email, role, is_verified, created_at');
        
        res.json({ users: data, error });
    } catch (error) {
        res.json({ error: error.message });
    }
});

app.listen(3001, () => {
    console.log('调试服务器运行在 http://localhost:3001');
    console.log('测试登录: POST http://localhost:3001/debug-login');
    console.log('查看用户: GET http://localhost:3001/debug-users');
});
