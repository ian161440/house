const express = require('express');
const supabase = require('../config/supabase');
const { authenticateToken } = require('./auth-supabase');

const router = express.Router();

// 管理员权限验证中间件
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: '需要管理员权限' });
    }
    next();
}

// 获取系统统计信息
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
    try {
        // 用户统计
        const { data: userStats } = await supabase
            .from('users')
            .select('role');
        
        const totalUsers = userStats.length;
        const landlordCount = userStats.filter(u => u.role === 'landlord').length;
        const tenantCount = userStats.filter(u => u.role === 'tenant').length;
        
        // 房源统计
        const { data: propertyStats } = await supabase
            .from('properties')
            .select('status');
        
        const pendingProperties = propertyStats.filter(p => p.status === 'pending').length;
        const approvedProperties = propertyStats.filter(p => p.status === 'approved').length;
        const rejectedProperties = propertyStats.filter(p => p.status === 'rejected').length;
        
        res.json({
            totalUsers,
            landlordCount,
            tenantCount,
            pendingProperties,
            approvedProperties,
            rejectedProperties
        });
    } catch (error) {
        console.error('获取统计信息失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取用户列表
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            role
        } = req.query;
        
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // 构建查询
        let query = supabase
            .from('users')
            .select('id, username, email, role, is_verified, created_at', { count: 'exact' })
            .order('created_at', { ascending: false });
        
        // 搜索条件
        if (search) {
            query = query.or(`username.ilike.%${search}%,email.ilike.%${search}%`);
        }
        
        // 角色筛选
        if (role) {
            query = query.eq('role', role);
        }
        
        // 分页
        query = query.range(offset, offset + parseInt(limit) - 1);
        
        const { data: users, error, count } = await query;
        
        if (error) {
            console.error('获取用户列表失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        res.json({
            users: users || [],
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil((count || 0) / parseInt(limit)),
                total: count || 0,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取用户列表失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取单个用户详情
router.get('/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from('users')
            .select('id, username, email, role, is_verified, phone, avatar, created_at')
            .eq('id', req.params.id)
            .single();
        
        if (error || !user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        // 获取用户的房源数量
        const { count: propertyCount } = await supabase
            .from('properties')
            .select('*', { count: 'exact', head: true })
            .eq('landlord_id', req.params.id);
        
        res.json({
            ...user,
            propertyCount: propertyCount || 0
        });
    } catch (error) {
        console.error('获取用户详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 切换用户认证状态
router.put('/users/:id/verify', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { data: user, error: fetchError } = await supabase
            .from('users')
            .select('is_verified')
            .eq('id', req.params.id)
            .single();
        
        if (fetchError || !user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        const { error } = await supabase
            .from('users')
            .update({ is_verified: !user.is_verified })
            .eq('id', req.params.id);
        
        if (error) {
            console.error('更新用户认证状态失败:', error);
            return res.status(500).json({ message: '更新失败，请稍后重试' });
        }
        
        res.json({
            message: `用户认证状态已更新为：${!user.is_verified ? '已认证' : '未认证'}`,
            isVerified: !user.is_verified
        });
    } catch (error) {
        console.error('更新用户认证状态失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

// 删除用户
router.delete('/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { data: user, error: fetchError } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.params.id)
            .single();
        
        if (fetchError || !user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        // 不能删除管理员账户
        if (user.role === 'admin') {
            return res.status(403).json({ message: '不能删除管理员账户' });
        }
        
        // 删除用户（由于设置了外键约束，相关数据会自动删除）
        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', req.params.id);
        
        if (error) {
            console.error('删除用户失败:', error);
            return res.status(500).json({ message: '删除失败，请稍后重试' });
        }
        
        res.json({ message: '用户删除成功' });
    } catch (error) {
        console.error('删除用户失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取房源列表（管理员）
router.get('/properties', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // 构建查询
        let query = supabase
            .from('properties')
            .select(`
                *,
                landlord:landlord_id (
                    username,
                    email,
                    phone
                )
            `, { count: 'exact' })
            .order('created_at', { ascending: false });
        
        // 状态筛选
        if (status && status !== 'all') {
            query = query.eq('status', status);
        }
        
        // 分页
        query = query.range(offset, offset + parseInt(limit) - 1);
        
        const { data: properties, error, count } = await query;
        
        if (error) {
            console.error('获取房源列表失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        res.json({
            properties: properties || [],
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil((count || 0) / parseInt(limit)),
                total: count || 0,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取房源列表失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取单个房源详情（管理员）
router.get('/properties/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { data: property, error } = await supabase
            .from('properties')
            .select(`
                *,
                landlord:landlord_id (
                    username,
                    email,
                    phone,
                    avatar
                )
            `)
            .eq('id', req.params.id)
            .single();
        
        if (error || !property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        res.json(property);
    } catch (error) {
        console.error('获取房源详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 审核房源 - 通过
router.put('/properties/:id/approve', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { error } = await supabase
            .from('properties')
            .update({ status: 'approved' })
            .eq('id', req.params.id);
        
        if (error) {
            console.error('审核房源失败:', error);
            return res.status(500).json({ message: '审核失败，请稍后重试' });
        }
        
        res.json({ message: '房源已通过审核' });
    } catch (error) {
        console.error('审核房源失败:', error);
        res.status(500).json({ message: '审核失败，请稍后重试' });
    }
});

// 审核房源 - 拒绝
router.put('/properties/:id/reject', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { reason } = req.body;
        
        const updateData = { status: 'rejected' };
        if (reason) {
            updateData.reject_reason = reason;
        }
        
        const { error } = await supabase
            .from('properties')
            .update(updateData)
            .eq('id', req.params.id);
        
        if (error) {
            console.error('拒绝房源失败:', error);
            return res.status(500).json({ message: '操作失败，请稍后重试' });
        }
        
        res.json({ message: '房源已拒绝' });
    } catch (error) {
        console.error('拒绝房源失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

// 发布公告
router.post('/announcements', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content } = req.body;
        const adminId = req.user.userId;
        
        if (!title || !content) {
            return res.status(400).json({ message: '标题和内容不能为空' });
        }
        
        const { data: announcement, error } = await supabase
            .from('announcements')
            .insert({
                title,
                content,
                admin_id: adminId
            })
            .select(`
                *,
                admin:admin_id (
                    username
                )
            `)
            .single();
        
        if (error) {
            console.error('发布公告失败:', error);
            return res.status(500).json({ message: '发布失败，请稍后重试' });
        }
        
        res.status(201).json({
            message: '公告发布成功',
            announcement
        });
    } catch (error) {
        console.error('发布公告失败:', error);
        res.status(500).json({ message: '发布失败，请稍后重试' });
    }
});

// 获取公告列表
router.get('/announcements', async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        const { data: announcements, error, count } = await supabase
            .from('announcements')
            .select(`
                *,
                admin:admin_id (
                    username
                )
            `, { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(offset, offset + parseInt(limit) - 1);
        
        if (error) {
            console.error('获取公告列表失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        res.json({
            announcements: announcements || [],
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil((count || 0) / parseInt(limit)),
                total: count || 0,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取公告列表失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取单个公告详情
router.get('/announcements/:id', async (req, res) => {
    try {
        const { data: announcement, error } = await supabase
            .from('announcements')
            .select(`
                *,
                admin:admin_id (
                    username
                )
            `)
            .eq('id', req.params.id)
            .single();
        
        if (error || !announcement) {
            return res.status(404).json({ message: '公告不存在' });
        }
        
        res.json(announcement);
    } catch (error) {
        console.error('获取公告详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 更新公告
router.put('/announcements/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content } = req.body;
        
        const updateData = {};
        if (title) updateData.title = title;
        if (content) updateData.content = content;
        
        const { data: announcement, error } = await supabase
            .from('announcements')
            .update(updateData)
            .eq('id', req.params.id)
            .select(`
                *,
                admin:admin_id (
                    username
                )
            `)
            .single();
        
        if (error || !announcement) {
            return res.status(404).json({ message: '公告不存在' });
        }
        
        res.json({
            message: '公告更新成功',
            announcement
        });
    } catch (error) {
        console.error('更新公告失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

// 删除公告
router.delete('/announcements/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { error } = await supabase
            .from('announcements')
            .delete()
            .eq('id', req.params.id);
        
        if (error) {
            console.error('删除公告失败:', error);
            return res.status(500).json({ message: '删除失败，请稍后重试' });
        }
        
        res.json({ message: '公告删除成功' });
    } catch (error) {
        console.error('删除公告失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

module.exports = router;
