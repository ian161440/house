const express = require('express');
const User = require('../models/User');
const Property = require('../models/Property');
const Announcement = require('../models/Announcement');
const auth = require('./auth');

const router = express.Router();

// 管理员权限验证中间件
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: '需要管理员权限' });
    }
    next();
}

// 获取系统统计信息
router.get('/stats', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        // 用户统计
        const userStats = await User.aggregate([
            {
                $group: {
                    _id: '$role',
                    count: { $sum: 1 }
                }
            }
        ]);
        
        const totalUsers = userStats.reduce((sum, stat) => sum + stat.count, 0);
        const landlordCount = userStats.find(stat => stat._id === 'landlord')?.count || 0;
        const tenantCount = userStats.find(stat => stat._id === 'tenant')?.count || 0;
        
        // 房源统计
        const pendingProperties = await Property.countDocuments({ status: 'pending' });
        const approvedProperties = await Property.countDocuments({ status: 'approved' });
        const rejectedProperties = await Property.countDocuments({ status: 'rejected' });
        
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
router.get('/users', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search,
            role
        } = req.query;
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // 构建查询条件
        const query = {};
        
        if (search) {
            query.$or = [
                { username: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        
        if (role) {
            query.role = role;
        }
        
        const users = await User.find(query)
            .select('-password')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        const total = await User.countDocuments(query);
        
        res.json({
            users,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取用户列表失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取单个用户详情
router.get('/users/:id', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        
        if (!user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        // 获取用户的房源数量
        const Property = require('../models/Property');
        const propertyCount = await Property.countDocuments({ landlord: user._id });
        
        res.json({
            ...user.toObject(),
            propertyCount
        });
    } catch (error) {
        console.error('获取用户详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 切换用户认证状态
router.put('/users/:id/verify', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        user.isVerified = !user.isVerified;
        await user.save();
        
        res.json({
            message: `用户认证状态已更新为：${user.isVerified ? '已认证' : '未认证'}`,
            isVerified: user.isVerified
        });
    } catch (error) {
        console.error('更新用户认证状态失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

// 删除用户
router.delete('/users/:id', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ message: '用户不存在' });
        }
        
        // 不能删除管理员账户
        if (user.role === 'admin') {
            return res.status(403).json({ message: '不能删除管理员账户' });
        }
        
        // 删除用户相关的房源和消息
        const Property = require('../models/Property');
        const Message = require('../models/Message');
        
        await Property.deleteMany({ landlord: user._id });
        await Message.deleteMany({ $or: [{ sender: user._id }, { receiver: user._id }] });
        
        await User.findByIdAndDelete(req.params.id);
        
        res.json({ message: '用户删除成功' });
    } catch (error) {
        console.error('删除用户失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取房源列表（管理员）
router.get('/properties', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // 构建查询条件
        const query = {};
        if (status && status !== 'all') {
            query.status = status;
        }
        
        const properties = await Property.find(query)
            .populate('landlord', 'username email phone')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        const total = await Property.countDocuments(query);
        
        res.json({
            properties,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取房源列表失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取单个房源详情（管理员）
router.get('/properties/:id', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)
            .populate('landlord', 'username email phone avatar');
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        res.json(property);
    } catch (error) {
        console.error('获取房源详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 审核房源 - 通过
router.put('/properties/:id/approve', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        property.status = 'approved';
        await property.save();
        
        res.json({ message: '房源已通过审核' });
    } catch (error) {
        console.error('审核房源失败:', error);
        res.status(500).json({ message: '审核失败，请稍后重试' });
    }
});

// 审核房源 - 拒绝
router.put('/properties/:id/reject', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { reason } = req.body;
        const property = await Property.findById(req.params.id);
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        property.status = 'rejected';
        if (reason) {
            property.rejectReason = reason;
        }
        
        await property.save();
        
        res.json({ message: '房源已拒绝' });
    } catch (error) {
        console.error('拒绝房源失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

// 发布公告
router.post('/announcements', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content } = req.body;
        const adminId = req.user.userId;
        
        if (!title || !content) {
            return res.status(400).json({ message: '标题和内容不能为空' });
        }
        
        const announcement = new Announcement({
            title,
            content,
            admin: adminId
        });
        
        await announcement.save();
        await announcement.populate('admin', 'username');
        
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
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        const announcements = await Announcement.find()
            .populate('admin', 'username')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        const total = await Announcement.countDocuments();
        
        res.json({
            announcements,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                total,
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
        const announcement = await Announcement.findById(req.params.id)
            .populate('admin', 'username');
        
        if (!announcement) {
            return res.status(404).json({ message: '公告不存在' });
        }
        
        res.json(announcement);
    } catch (error) {
        console.error('获取公告详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 更新公告
router.put('/announcements/:id', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content } = req.body;
        
        const announcement = await Announcement.findById(req.params.id);
        if (!announcement) {
            return res.status(404).json({ message: '公告不存在' });
        }
        
        if (title) announcement.title = title;
        if (content) announcement.content = content;
        
        await announcement.save();
        await announcement.populate('admin', 'username');
        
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
router.delete('/announcements/:id', auth.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.params.id);
        
        if (!announcement) {
            return res.status(404).json({ message: '公告不存在' });
        }
        
        await Announcement.findByIdAndDelete(req.params.id);
        
        res.json({ message: '公告删除成功' });
    } catch (error) {
        console.error('删除公告失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

module.exports = router;
