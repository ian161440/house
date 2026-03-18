const express = require('express');
const bcrypt = require('bcryptjs');
const supabase = require('./config/supabase');

const app = express();
app.use(express.json());

// 调试登录接口
app.post('/debug-auth', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        console.log('=== 登录调试信息 ===');
        console.log('请求参数:', { username, password: '***', role });
        
        // 查找用户
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .single();
        
        console.log('数据库查询结果:');
        console.log('- 用户存在:', !!user);
        console.log('- 查询错误:', error);
        
        if (user) {
            console.log('- 用户信息:', {
                id: user.id,
                username: user.username,
                role: user.role,
                is_verified: user.is_verified
            });
        }
        
        if (error || !user) {
            return res.json({ 
                success: false, 
                message: '用户不存在',
                debug: { error: error?.message, userFound: !!user }
            });
        }
        
        // 验证角色
        console.log('角色验证:');
        console.log('- 请求角色:', role);
        console.log('- 用户角色:', user.role);
        console.log('- 角色匹配:', user.role === role);
        
        if (user.role !== role) {
            return res.json({ 
                success: false, 
                message: '用户角色不匹配',
                debug: { 
                    requestRole: role, 
                    userRole: user.role,
                    match: user.role === role
                }
            });
        }
        
        // 验证密码
        console.log('密码验证:');
        console.log('- 输入密码:', password);
        console.log('- 存储哈希:', user.password.substring(0, 30) + '...');
        
        const isPasswordValid = await bcrypt.compare(password, user.password);
        console.log('- 密码验证结果:', isPasswordValid);
        
        if (!isPasswordValid) {
            return res.json({ 
                success: false, 
                message: '密码错误',
                debug: { 
                    inputPassword: password,
                    storedHash: user.password.substring(0, 30) + '...',
                    isValid: isPasswordValid
                }
            });
        }
        
        console.log('=== 登录成功 ===');
        
        res.json({ 
            success: true, 
            message: '登录成功',
            debug: {
                userId: user.id,
                username: user.username,
                role: user.role,
                isVerified: user.is_verified
            }
        });
        
    } catch (error) {
        console.error('=== 登录异常 ===');
        console.error(error);
        
        res.json({ 
            success: false, 
            message: '服务器错误',
            debug: { 
                error: error.message,
                stack: error.stack
            }
        });
    }
});

// 查看所有用户
app.get('/debug-users', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, email, role, is_verified, created_at')
            .order('created_at', { ascending: false });
        
        res.json({ 
            users: data || [],
            count: data ? data.length : 0,
            error: error?.message 
        });
    } catch (error) {
        res.json({ error: error.message });
    }
});

app.listen(3002, () => {
    console.log('🔍 调试认证服务器运行在 http://localhost:3002');
    console.log('📋 测试登录: POST http://localhost:3002/debug-auth');
    console.log('👥 查看用户: GET http://localhost:3002/debug-users');
    console.log('🧪 使用浏览器开发者工具查看详细日志');
});
