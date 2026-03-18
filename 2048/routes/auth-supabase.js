const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const supabase = require('../config/supabase');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 邮件发送器配置
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// 生成验证码
function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// 存储验证码（实际应用中应该使用Redis）
const verificationCodes = new Map();

// 发送邮箱验证码
router.post('/send-verification', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ message: '邮箱不能为空' });
        }
        
        // 检查邮箱是否已注册
        const { data: existingUser } = await supabase
            .from('users')
            .select('email')
            .eq('email', email)
            .single();
        
        if (existingUser) {
            return res.status(400).json({ message: '该邮箱已被注册' });
        }
        
        const code = generateVerificationCode();
        verificationCodes.set(email, { code, expires: Date.now() + 10 * 60 * 1000 }); // 10分钟过期
        
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: '小鱼租房 - 邮箱验证码',
            text: `您的验证码是：${code}，10分钟内有效。`
        };
        
        await transporter.sendMail(mailOptions);
        
        res.json({ message: '验证码发送成功' });
    } catch (error) {
        console.error('发送验证码失败:', error);
        res.status(500).json({ message: '发送失败，请稍后重试' });
    }
});

// 用户注册
router.post('/register', async (req, res) => {
    try {
        const { username, password, email, emailCode, role } = req.body;
        
        // 验证必填字段
        if (!username || !password || !email || !emailCode || !role) {
            return res.status(400).json({ message: '请填写完整信息' });
        }
        
        // 验证邮箱验证码
        const storedCode = verificationCodes.get(email);
        if (!storedCode || storedCode.code !== emailCode || storedCode.expires < Date.now()) {
            return res.status(400).json({ message: '验证码无效或已过期' });
        }
        
        // 检查用户名是否已存在
        const { data: existingUsername } = await supabase
            .from('users')
            .select('username')
            .eq('username', username)
            .single();
        
        if (existingUsername) {
            return res.status(400).json({ message: '用户名已存在' });
        }
        
        // 检查邮箱是否已注册
        const { data: existingEmail } = await supabase
            .from('users')
            .select('email')
            .eq('email', email)
            .single();
        
        if (existingEmail) {
            return res.status(400).json({ message: '该邮箱已被注册' });
        }
        
        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // 创建新用户
        const { data: user, error } = await supabase
            .from('users')
            .insert({
                username,
                password: hashedPassword,
                email,
                role,
                is_verified: true // 验证码正确则自动认证
            })
            .select()
            .single();
        
        if (error) {
            console.error('注册失败:', error);
            return res.status(500).json({ message: '注册失败，请稍后重试' });
        }
        
        // 清除验证码
        verificationCodes.delete(email);
        
        // 生成JWT token
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.status(201).json({
            message: '注册成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.is_verified
            }
        });
    } catch (error) {
        console.error('注册失败:', error);
        res.status(500).json({ message: '注册失败，请稍后重试' });
    }
});

// 用户登录
router.post('/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        // 验证必填字段
        if (!username || !password || !role) {
            return res.status(400).json({ message: '请填写完整信息' });
        }
        
        // 查找用户
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .single();
        
        if (error || !user) {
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
        
        // 生成JWT token
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.is_verified
            }
        });
    } catch (error) {
        console.error('登录失败:', error);
        res.status(500).json({ message: '登录失败，请稍后重试' });
    }
});

// 验证token中间件
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: '访问令牌缺失' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: '访问令牌无效' });
        }
        req.user = user;
        next();
    });
}

// 获取当前用户信息
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from('users')
            .select('id, username, email, role, is_verified, phone, avatar')
            .eq('id', req.user.userId)
            .single();
        
        if (error || !user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        res.json({
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.is_verified,
                phone: user.phone,
                avatar: user.avatar
            }
        });
    } catch (error) {
        console.error('获取用户信息失败:', error);
        res.status(500).json({ message: '获取用户信息失败' });
    }
});

// 更新用户信息
router.put('/profile', authenticateToken, async (req, res) => {
    try {
        const { phone, avatar } = req.body;
        const userId = req.user.userId;
        
        const updateData = {};
        if (phone !== undefined) updateData.phone = phone;
        if (avatar !== undefined) updateData.avatar = avatar;
        
        const { data: user, error } = await supabase
            .from('users')
            .update(updateData)
            .eq('id', userId)
            .select('id, username, email, role, is_verified, phone, avatar')
            .single();
        
        if (error || !user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        res.json({
            message: '更新成功',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.is_verified,
                phone: user.phone,
                avatar: user.avatar
            }
        });
    } catch (error) {
        console.error('更新用户信息失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

module.exports = { router, authenticateToken };
